import { serve } from 'https://deno.land/std/http/server.ts';
import { getServiceClient } from '../_shared/supabase.ts';
import { requireUser } from '../_shared/auth.ts';
import { auditLog } from '../_shared/audit.ts';
import { capturePaymentIntent as stripeCapture, createTransfer } from '../_shared/stripe.ts';

/**
 * POST /payments/capture-payment-intent
 * Body: { paymentIntentId: string }
 *
 * Captures a previously authorized PaymentIntent (escrow release).
 * Called after assignment completion.
 * Automatically creates a Transfer to the worker's connected account.
 */
serve(async (req) => {
  try {
    const user = await requireUser(req);
    const { paymentIntentId } = await req.json();
    const supabase = getServiceClient();

    if (!paymentIntentId) {
      return new Response('paymentIntentId required', { status: 400 });
    }

    // Get PI record
    const { data: pi } = await supabase
      .from('payment_intents')
      .select('*')
      .eq('id', paymentIntentId)
      .single();

    if (!pi) {
      return new Response('Payment intent not found', { status: 404 });
    }

    if (pi.employer_id !== user.id) {
      return new Response('Forbidden', { status: 403 });
    }

    if (pi.status !== 'authorized') {
      return new Response(`Cannot capture: status is ${pi.status}`, { status: 409 });
    }

    // Capture on Stripe
    const captured = await stripeCapture(pi.stripe_pi_id);

    // Update local status
    await supabase
      .from('payment_intents')
      .update({ status: 'captured' })
      .eq('id', paymentIntentId);

    await auditLog(user.id, 'payment_intent', paymentIntentId, 'captured', {
      stripePiId: pi.stripe_pi_id,
      amount: pi.amount,
    });

    // Create payout/transfer to worker if connected account exists
    const { data: connectedAccount } = await supabase
      .from('connected_accounts')
      .select('stripe_account_id, payouts_enabled')
      .eq('worker_id', pi.worker_id)
      .maybeSingle();

    const workerAmount = pi.amount - pi.platform_fee;

    if (connectedAccount?.payouts_enabled && connectedAccount.stripe_account_id) {
      try {
        const transfer = await createTransfer({
          amount: workerAmount,
          currency: pi.currency,
          destination: connectedAccount.stripe_account_id,
          idempotencyKey: `transfer-${paymentIntentId}`,
        });

        await supabase.from('payouts').insert({
          worker_id: pi.worker_id,
          assignment_id: pi.assignment_id,
          payment_intent_id: paymentIntentId,
          stripe_transfer_id: transfer.id,
          amount: workerAmount,
          currency: pi.currency,
          status: 'processing',
        });

        await auditLog(user.id, 'payout', pi.worker_id, 'transfer_created', {
          transferId: transfer.id,
          amount: workerAmount,
        });

        // Notify worker about payout
        await supabase.from('notification_queue').insert({
          channel: `payments:worker:${pi.worker_id}`,
          event_type: 'payout_initiated',
          payload: {
            entity: 'payout',
            entityId: paymentIntentId,
            recipientId: pi.worker_id,
            amount: workerAmount,
            currency: pi.currency,
          },
          scheduled_at: new Date().toISOString(),
        });
      } catch (transferErr) {
        // Transfer failed — payout stays pending, can be retried
        await supabase.from('payouts').insert({
          worker_id: pi.worker_id,
          assignment_id: pi.assignment_id,
          payment_intent_id: paymentIntentId,
          amount: workerAmount,
          currency: pi.currency,
          status: 'pending',
        });

        await auditLog(user.id, 'payout', pi.worker_id, 'transfer_failed', {
          error: String(transferErr),
        });
      }
    } else {
      // No connected account, create pending payout record
      await supabase.from('payouts').insert({
        worker_id: pi.worker_id,
        assignment_id: pi.assignment_id,
        payment_intent_id: paymentIntentId,
        amount: workerAmount,
        currency: pi.currency,
        status: 'pending',
      });
    }

    // Notify employer
    await supabase.from('notification_queue').insert({
      channel: `payments:employer:${user.id}`,
      event_type: 'payment_captured',
      payload: {
        entity: 'payment_intent',
        entityId: paymentIntentId,
        recipientId: user.id,
        amount: pi.amount,
      },
      scheduled_at: new Date().toISOString(),
    });

    return Response.json({
      ok: true,
      status: captured.status,
      workerAmount,
      platformFee: pi.platform_fee,
    });
  } catch (err) {
    return new Response(String(err), { status: 400 });
  }
});
