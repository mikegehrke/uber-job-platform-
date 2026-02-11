import { serve } from 'https://deno.land/std/http/server.ts';
import { getServiceClient } from '../_shared/supabase.ts';
import { requireUser } from '../_shared/auth.ts';
import { auditLog } from '../_shared/audit.ts';
import { cancelPaymentIntent as stripeCancel, createRefund } from '../_shared/stripe.ts';

/**
 * POST /payments/void-or-refund
 * Body: { paymentIntentId: string, reason?: string }
 *
 * Cancel/refund rules:
 *   - authorized (not yet captured) → void/cancel on Stripe (no charge)
 *   - captured → full refund via Stripe Refund API
 *   - other statuses → error
 */
serve(async (req) => {
  try {
    const user = await requireUser(req);
    const { paymentIntentId, reason } = await req.json();
    const supabase = getServiceClient();

    if (!paymentIntentId) {
      return new Response('paymentIntentId required', { status: 400 });
    }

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

    if (pi.status === 'authorized') {
      // Void — cancel the PI on Stripe (no money moved)
      await stripeCancel(pi.stripe_pi_id);

      await supabase
        .from('payment_intents')
        .update({ status: 'cancelled' })
        .eq('id', paymentIntentId);

      // Cancel any pending payouts
      await supabase
        .from('payouts')
        .update({ status: 'cancelled' })
        .eq('payment_intent_id', paymentIntentId)
        .eq('status', 'pending');

      await auditLog(user.id, 'payment_intent', paymentIntentId, 'voided', { reason });

      return Response.json({ ok: true, action: 'voided' });
    }

    if (pi.status === 'captured') {
      // Full refund
      const refund = await createRefund(
        pi.stripe_pi_id,
        undefined, // full amount
        `refund-${paymentIntentId}`,
      );

      await supabase
        .from('payment_intents')
        .update({ status: 'refunded' })
        .eq('id', paymentIntentId);

      // Cancel associated payouts
      await supabase
        .from('payouts')
        .update({ status: 'cancelled' })
        .eq('payment_intent_id', paymentIntentId)
        .neq('status', 'paid');

      await auditLog(user.id, 'payment_intent', paymentIntentId, 'refunded', {
        refundId: refund.id,
        amount: refund.amount,
        reason,
      });

      // Notify employer
      await supabase.from('notification_queue').insert({
        channel: `payments:employer:${user.id}`,
        event_type: 'payment_refunded',
        payload: {
          entity: 'payment_intent',
          entityId: paymentIntentId,
          recipientId: user.id,
          amount: pi.amount,
        },
        scheduled_at: new Date().toISOString(),
      });

      return Response.json({ ok: true, action: 'refunded', refundId: refund.id });
    }

    return new Response(`Cannot void/refund: status is ${pi.status}`, { status: 409 });
  } catch (err) {
    return new Response(String(err), { status: 400 });
  }
});
