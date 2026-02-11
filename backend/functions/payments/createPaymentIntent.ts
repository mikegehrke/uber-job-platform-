import { serve } from 'https://deno.land/std/http/server.ts';
import { getServiceClient } from '../_shared/supabase.ts';
import { requireUser } from '../_shared/auth.ts';
import { auditLog } from '../_shared/audit.ts';
import { createPaymentIntent as stripeCreatePI } from '../_shared/stripe.ts';

const PLATFORM_FEE_PERCENT = 15; // 15% platform fee

/**
 * POST /payments/create-payment-intent
 * Body: { assignmentId: string, idempotencyKey: string }
 *
 * Creates a PaymentIntent with manual capture (escrow-like).
 * Amount = job.hourlyRate * 100 (cents), in EUR.
 * Employer must have a default payment method and Stripe customer.
 *
 * Flow:
 *   1. Validate assignment + job ownership
 *   2. Lookup worker connected account (for transfer destination)
 *   3. Calculate amount + platform fee
 *   4. Create Stripe PI with manual capture
 *   5. Store in payment_intents table
 *   6. Audit + notify
 */
serve(async (req) => {
  try {
    const user = await requireUser(req);
    const { assignmentId, idempotencyKey } = await req.json();
    const supabase = getServiceClient();

    if (!assignmentId || !idempotencyKey) {
      return new Response('assignmentId and idempotencyKey required', { status: 400 });
    }

    // Idempotency: check if already exists
    const { data: existingPI } = await supabase
      .from('payment_intents')
      .select('*')
      .eq('idempotency_key', idempotencyKey)
      .maybeSingle();

    if (existingPI) {
      return Response.json(existingPI);
    }

    // Get assignment + job
    const { data: assignment } = await supabase
      .from('assignments')
      .select('id, job_id, worker_id, status')
      .eq('id', assignmentId)
      .single();

    if (!assignment) {
      return new Response('Assignment not found', { status: 404 });
    }

    const { data: job } = await supabase
      .from('jobs')
      .select('id, employer_id, title, hourly_rate')
      .eq('id', assignment.job_id)
      .single();

    if (!job || job.employer_id !== user.id) {
      return new Response('Forbidden', { status: 403 });
    }

    // Get employer Stripe customer + default PM
    const { data: customer } = await supabase
      .from('payment_customers')
      .select('stripe_customer_id')
      .eq('employer_id', user.id)
      .single();

    if (!customer) {
      return new Response('No payment customer. Set up billing first.', { status: 422 });
    }

    const { data: defaultPM } = await supabase
      .from('payment_methods')
      .select('stripe_pm_id')
      .eq('employer_id', user.id)
      .eq('is_default', true)
      .single();

    if (!defaultPM) {
      return new Response('No default payment method. Add a card first.', { status: 422 });
    }

    // Amount in cents (hourly_rate is in EUR as decimal)
    const amountCents = Math.round(Number(job.hourly_rate) * 100);
    const platformFee = Math.round(amountCents * PLATFORM_FEE_PERCENT / 100);

    // Check worker connected account (optional — transfers work without it but payout requires it)
    const { data: connectedAccount } = await supabase
      .from('connected_accounts')
      .select('stripe_account_id, onboarding_status, payouts_enabled')
      .eq('worker_id', assignment.worker_id)
      .maybeSingle();

    const transferDestination = connectedAccount?.stripe_account_id;

    // Create Stripe PaymentIntent (manual capture = escrow)
    const stripePI = await stripeCreatePI({
      amount: amountCents,
      currency: 'eur',
      customerId: customer.stripe_customer_id,
      paymentMethodId: defaultPM.stripe_pm_id,
      captureMethod: 'manual',
      description: `Job: ${job.title} (Assignment ${assignmentId})`,
      applicationFeeAmount: transferDestination ? platformFee : undefined,
      transferDestination,
      idempotencyKey,
    });

    // Map Stripe status
    const mappedStatus = mapStripeStatus(stripePI.status);

    // Store in DB
    const { data: piRecord, error: insertError } = await supabase
      .from('payment_intents')
      .insert({
        assignment_id: assignmentId,
        job_id: job.id,
        employer_id: user.id,
        worker_id: assignment.worker_id,
        stripe_pi_id: stripePI.id,
        status: mappedStatus,
        amount: amountCents,
        currency: 'eur',
        platform_fee: platformFee,
        capture_method: 'manual',
        idempotency_key: idempotencyKey,
        description: `Job: ${job.title}`,
      })
      .select()
      .single();

    if (insertError) throw insertError;

    await auditLog(user.id, 'payment_intent', piRecord.id, 'created', {
      stripePiId: stripePI.id,
      amount: amountCents,
      platformFee,
      status: mappedStatus,
    });

    // Notify employer about payment authorization
    await supabase.from('notification_queue').insert({
      channel: `payments:employer:${user.id}`,
      event_type: 'payment_authorized',
      payload: {
        entity: 'payment_intent',
        entityId: piRecord.id,
        recipientId: user.id,
        amount: amountCents,
        currency: 'eur',
      },
      scheduled_at: new Date().toISOString(),
    });

    return Response.json(piRecord);
  } catch (err) {
    return new Response(String(err), { status: 400 });
  }
});

function mapStripeStatus(stripeStatus: string): string {
  const map: Record<string, string> = {
    requires_payment_method: 'requires_payment_method',
    requires_confirmation: 'requires_confirmation',
    requires_action: 'requires_action',
    processing: 'processing',
    requires_capture: 'authorized', // manual capture → funds held
    succeeded: 'captured',
    canceled: 'cancelled',
  };
  return map[stripeStatus] ?? 'requires_payment_method';
}
