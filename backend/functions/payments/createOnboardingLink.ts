import { serve } from 'https://deno.land/std/http/server.ts';
import { getServiceClient } from '../_shared/supabase.ts';
import { requireUser } from '../_shared/auth.ts';
import { createAccountLink } from '../_shared/stripe.ts';

/**
 * POST /payments/create-onboarding-link
 *
 * Creates a Stripe Connect onboarding link for the worker.
 * Worker opens this URL in a browser to complete KYC/banking setup.
 */
serve(async (req) => {
  try {
    const user = await requireUser(req);
    const supabase = getServiceClient();

    const { data: account } = await supabase
      .from('connected_accounts')
      .select('stripe_account_id')
      .eq('worker_id', user.id)
      .single();

    if (!account) {
      return new Response('No connected account. Create one first.', { status: 404 });
    }

    // URLs — deep link back to the app after onboarding
    const refreshUrl = 'https://uberjob.dev/stripe-refresh';
    const returnUrl = 'https://uberjob.dev/stripe-return';

    const link = await createAccountLink(
      account.stripe_account_id,
      refreshUrl,
      returnUrl,
    );

    return Response.json({ url: link.url, expiresAt: link.expires_at });
  } catch (err) {
    return new Response(String(err), { status: 400 });
  }
});
