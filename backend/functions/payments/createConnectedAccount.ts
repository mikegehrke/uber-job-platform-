import { serve } from 'https://deno.land/std/http/server.ts';
import { getServiceClient } from '../_shared/supabase.ts';
import { requireUser } from '../_shared/auth.ts';
import { auditLog } from '../_shared/audit.ts';
import { createConnectAccount } from '../_shared/stripe.ts';

/**
 * POST /payments/create-connected-account
 *
 * Creates a Stripe Express Connected Account for the worker.
 * Idempotent: returns existing account if already created.
 */
serve(async (req) => {
  try {
    const user = await requireUser(req);
    const supabase = getServiceClient();

    // Check if already exists
    const { data: existing } = await supabase
      .from('connected_accounts')
      .select('stripe_account_id, onboarding_status, payouts_enabled')
      .eq('worker_id', user.id)
      .maybeSingle();

    if (existing) {
      return Response.json({
        accountId: existing.stripe_account_id,
        onboardingStatus: existing.onboarding_status,
        payoutsEnabled: existing.payouts_enabled,
      });
    }

    // Verify role
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (!profile || profile.role !== 'worker') {
      return new Response('Forbidden: worker only', { status: 403 });
    }

    const account = await createConnectAccount(user.email ?? '', {
      platform_user_id: user.id,
    });

    await supabase.from('connected_accounts').insert({
      worker_id: user.id,
      stripe_account_id: account.id,
      onboarding_status: 'not_started',
      payouts_enabled: false,
    });

    await auditLog(user.id, 'connected_account', user.id, 'created', {
      stripeAccountId: account.id,
    });

    return Response.json({
      accountId: account.id,
      onboardingStatus: 'not_started',
      payoutsEnabled: false,
    });
  } catch (err) {
    return new Response(String(err), { status: 400 });
  }
});
