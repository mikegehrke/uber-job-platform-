import { serve } from 'https://deno.land/std/http/server.ts';
import { getServiceClient } from '../_shared/supabase.ts';
import { auditLog } from '../_shared/audit.ts';

serve(async (req) => {
  try {
    if (req.headers.get('x-service-secret') !== Deno.env.get('SERVICE_SECRET')) {
      return new Response('Forbidden', { status: 403 });
    }

    const { contractId } = await req.json();
    const supabase = getServiceClient();

    const { data: contract } = await supabase
      .from('contracts')
      .select('status')
      .eq('id', contractId)
      .single();

    if (!contract || contract.status !== 'active') {
      return new Response('Invalid status', { status: 409 });
    }

    const { error } = await supabase
      .from('contracts')
      .update({ status: 'archived' })
      .eq('id', contractId);

    if (error) throw error;

    await auditLog(null, 'contract', contractId, 'archive');

    return Response.json({ ok: true });
  } catch (err) {
    return new Response(String(err), { status: 400 });
  }
});
