import { serve } from 'https://deno.land/std/http/server.ts';
import { getServiceClient } from '../_shared/supabase.ts';
import { auditLog } from '../_shared/audit.ts';
import { verifyWebhookSignature, getAccount } from '../_shared/stripe.ts';

/**
 * POST /payments/stripe-webhook
 *
 * Handles Stripe webhook events. Signature-verified.
 * No auth token — Stripe sends directly.
 *
 * Handled events:
 *   - payment_intent.succeeded → status = captured
 *   - payment_intent.payment_failed → status = failed + notify
 *   - payment_intent.amount_capturable_updated → status = authorized
 *   - charge.refunded → status = refunded
 *   - account.updated → onboarding status sync
 *   - transfer.paid → payout status = paid
 */
serve(async (req) => {
  try {
    const payload = await req.text();
    const sigHeader = req.headers.get('stripe-signature') ?? '';

    const isValid = await verifyWebhookSignature(payload, sigHeader);
    if (!isValid) {
      return new Response('Invalid signature', { status: 401 });
    }

    const event = JSON.parse(payload);
    const supabase = getServiceClient();

    switch (event.type) {
      case 'payment_intent.amount_capturable_updated': {
        // Manual capture → funds held
        const pi = event.data.object;
        await supabase
          .from('payment_intents')
          .update({ status: 'authorized' })
          .eq('stripe_pi_id', pi.id);

        await auditLog(null, 'payment_intent', pi.id, 'webhook_authorized', {
          stripeEvent: event.id,
        });
        break;
      }

      case 'payment_intent.succeeded': {
        const pi = event.data.object;
        await supabase
          .from('payment_intents')
          .update({ status: 'captured' })
          .eq('stripe_pi_id', pi.id);

        await auditLog(null, 'payment_intent', pi.id, 'webhook_captured', {
          stripeEvent: event.id,
          amount: pi.amount,
        });
        break;
      }

      case 'payment_intent.payment_failed': {
        const pi = event.data.object;
        await supabase
          .from('payment_intents')
          .update({ status: 'failed' })
          .eq('stripe_pi_id', pi.id);

        // Find the employer to notify
        const { data: piRecord } = await supabase
          .from('payment_intents')
          .select('id, employer_id')
          .eq('stripe_pi_id', pi.id)
          .single();

        if (piRecord) {
          await supabase.from('notification_queue').insert({
            channel: `payments:employer:${piRecord.employer_id}`,
            event_type: 'payment_failed',
            payload: {
              entity: 'payment_intent',
              entityId: piRecord.id,
              recipientId: piRecord.employer_id,
              error: pi.last_payment_error?.message ?? 'Payment failed',
            },
            scheduled_at: new Date().toISOString(),
          });
        }

        await auditLog(null, 'payment_intent', pi.id, 'webhook_failed', {
          stripeEvent: event.id,
          error: pi.last_payment_error?.message,
        });
        break;
      }

      case 'payment_intent.canceled': {
        const pi = event.data.object;
        await supabase
          .from('payment_intents')
          .update({ status: 'cancelled' })
          .eq('stripe_pi_id', pi.id);

        await auditLog(null, 'payment_intent', pi.id, 'webhook_cancelled', {
          stripeEvent: event.id,
        });
        break;
      }

      case 'charge.refunded': {
        const charge = event.data.object;
        const piId = charge.payment_intent;
        if (piId) {
          const isPartial = charge.amount_refunded < charge.amount;
          await supabase
            .from('payment_intents')
            .update({ status: isPartial ? 'partially_refunded' : 'refunded' })
            .eq('stripe_pi_id', piId);

          await auditLog(null, 'payment_intent', piId, 'webhook_refunded', {
            stripeEvent: event.id,
            refundedAmount: charge.amount_refunded,
          });
        }
        break;
      }

      case 'account.updated': {
        // Connected account onboarding status
        const account = event.data.object;
        const stripeAccountId = account.id;

        // Refresh account details from Stripe
        const freshAccount = await getAccount(stripeAccountId);

        let onboardingStatus = 'in_progress';
        if (freshAccount.details_submitted && freshAccount.payouts_enabled) {
          onboardingStatus = 'complete';
        } else if (!freshAccount.charges_enabled && !freshAccount.payouts_enabled) {
          onboardingStatus = 'restricted';
        }

        await supabase
          .from('connected_accounts')
          .update({
            onboarding_status: onboardingStatus,
            payouts_enabled: freshAccount.payouts_enabled,
          })
          .eq('stripe_account_id', stripeAccountId);

        await auditLog(null, 'connected_account', stripeAccountId, 'webhook_updated', {
          stripeEvent: event.id,
          onboardingStatus,
          payoutsEnabled: freshAccount.payouts_enabled,
        });
        break;
      }

      case 'transfer.paid': {
        const transfer = event.data.object;
        await supabase
          .from('payouts')
          .update({ status: 'paid' })
          .eq('stripe_transfer_id', transfer.id);

        // Notify worker
        const { data: payout } = await supabase
          .from('payouts')
          .select('worker_id, amount, currency')
          .eq('stripe_transfer_id', transfer.id)
          .single();

        if (payout) {
          await supabase.from('notification_queue').insert({
            channel: `payments:worker:${payout.worker_id}`,
            event_type: 'payout_completed',
            payload: {
              entity: 'payout',
              entityId: transfer.id,
              recipientId: payout.worker_id,
              amount: payout.amount,
              currency: payout.currency,
            },
            scheduled_at: new Date().toISOString(),
          });
        }

        await auditLog(null, 'payout', transfer.id, 'webhook_paid', {
          stripeEvent: event.id,
          amount: transfer.amount,
        });
        break;
      }

      default:
        // Unhandled event type — log and ignore
        await auditLog(null, 'stripe_webhook', event.id, 'unhandled', {
          type: event.type,
        });
    }

    return Response.json({ received: true });
  } catch (err) {
    return new Response(String(err), { status: 400 });
  }
});
