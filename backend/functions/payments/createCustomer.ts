import { serve } from 'https://deno.land/std/http/server.ts';
import { getServiceClient } from '../_shared/supabase.ts';
import { requireUser } from '../_shared/auth.ts';
import { auditLog } from '../_shared/audit.ts';
import { createCustomer } from '../_shared/stripe.ts';

/**
 * POST /payments/create-customer
 *
 * Creates a Stripe Customer for the authenticated employer.
 * Idempotent: returns existing customer if already created.
 */
serve(async (req) => {
  try {
    const user = await requireUser(req);
    const supabase = getServiceClient();

    // Check if already exists
    const { data: existing } = await supabase
      .from('payment_customers')
      .select('stripe_customer_id')
      .eq('employer_id', user.id)
      .maybeSingle();

    if (existing) {
      return Response.json({ customerId: existing.stripe_customer_id });
    }

    // Verify role
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (!profile || profile.role !== 'employer') {
      return new Response('Forbidden: employer only', { status: 403 });
    }

    const customer = await createCustomer(user.email ?? '', {
      platform_user_id: user.id,
    });

    await supabase.from('payment_customers').insert({
      employer_id: user.id,
      stripe_customer_id: customer.id,
    });

    await auditLog(user.id, 'payment_customer', user.id, 'created', {
      stripeCustomerId: customer.id,
    });

    return Response.json({ customerId: customer.id });
  } catch (err) {
    return new Response(String(err), { status: 400 });
  }
});
