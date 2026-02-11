import { serve } from 'https://deno.land/std/http/server.ts';
import { getServiceClient } from '../_shared/supabase.ts';
import { requireUser } from '../_shared/auth.ts';
import { auditLog } from '../_shared/audit.ts';
import { setDefaultPaymentMethod as stripeSetDefault } from '../_shared/stripe.ts';

/**
 * POST /payments/set-default-payment-method
 * Body: { paymentMethodId: string }
 *
 * Sets a payment method as the default for the employer.
 */
serve(async (req) => {
  try {
    const user = await requireUser(req);
    const { paymentMethodId } = await req.json();
    const supabase = getServiceClient();

    if (!paymentMethodId) {
      return new Response('paymentMethodId required', { status: 400 });
    }

    // Verify ownership
    const { data: pm } = await supabase
      .from('payment_methods')
      .select('id, stripe_pm_id')
      .eq('employer_id', user.id)
      .eq('stripe_pm_id', paymentMethodId)
      .single();

    if (!pm) {
      return new Response('Payment method not found', { status: 404 });
    }

    // Get stripe customer
    const { data: customer } = await supabase
      .from('payment_customers')
      .select('stripe_customer_id')
      .eq('employer_id', user.id)
      .single();

    if (!customer) {
      return new Response('No payment customer', { status: 404 });
    }

    // Update Stripe
    await stripeSetDefault(customer.stripe_customer_id, paymentMethodId);

    // Update DB: reset all, then set selected
    await supabase
      .from('payment_methods')
      .update({ is_default: false })
      .eq('employer_id', user.id);

    await supabase
      .from('payment_methods')
      .update({ is_default: true })
      .eq('employer_id', user.id)
      .eq('stripe_pm_id', paymentMethodId);

    await auditLog(user.id, 'payment_method', paymentMethodId, 'set_default');

    return Response.json({ ok: true });
  } catch (err) {
    return new Response(String(err), { status: 400 });
  }
});
