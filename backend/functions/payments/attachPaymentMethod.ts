import { serve } from 'https://deno.land/std/http/server.ts';
import { getServiceClient } from '../_shared/supabase.ts';
import { requireUser } from '../_shared/auth.ts';
import { auditLog } from '../_shared/audit.ts';
import { attachPaymentMethod } from '../_shared/stripe.ts';

/**
 * POST /payments/attach-payment-method
 * Body: { paymentMethodId: string }
 *
 * Attaches a Stripe PaymentMethod to the employer's Customer.
 * Client creates the PM via Stripe.js / Stripe SDK, sends only the PM ID.
 */
serve(async (req) => {
  try {
    const user = await requireUser(req);
    const { paymentMethodId } = await req.json();
    const supabase = getServiceClient();

    if (!paymentMethodId) {
      return new Response('paymentMethodId required', { status: 400 });
    }

    // Get stripe customer
    const { data: customer } = await supabase
      .from('payment_customers')
      .select('stripe_customer_id')
      .eq('employer_id', user.id)
      .single();

    if (!customer) {
      return new Response('No payment customer found. Create customer first.', { status: 404 });
    }

    const pm = await attachPaymentMethod(paymentMethodId, customer.stripe_customer_id);

    // Check if first method → set as default
    const { count } = await supabase
      .from('payment_methods')
      .select('id', { count: 'exact', head: true })
      .eq('employer_id', user.id);

    const isFirst = (count ?? 0) === 0;

    await supabase.from('payment_methods').insert({
      employer_id: user.id,
      stripe_pm_id: pm.id,
      brand: pm.card?.brand ?? '',
      last4: pm.card?.last4 ?? '',
      exp_month: pm.card?.exp_month ?? 0,
      exp_year: pm.card?.exp_year ?? 0,
      is_default: isFirst,
    });

    await auditLog(user.id, 'payment_method', pm.id, 'attached', {
      brand: pm.card?.brand,
      last4: pm.card?.last4,
    });

    return Response.json({
      id: pm.id,
      brand: pm.card?.brand ?? '',
      last4: pm.card?.last4 ?? '',
      isDefault: isFirst,
    });
  } catch (err) {
    return new Response(String(err), { status: 400 });
  }
});
