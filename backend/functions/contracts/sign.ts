import { serve } from 'https://deno.land/std/http/server.ts';
import { getServiceClient } from '../_shared/supabase.ts';
import { requireUser } from '../_shared/auth.ts';
import { auditLog } from '../_shared/audit.ts';

serve(async (req) => {
  try {
    const user = await requireUser(req);
    const { contractId } = await req.json();
    const supabase = getServiceClient();

    const { data: contract } = await supabase
      .from('contracts')
      .select('id, status, worker_id, employer_id')
      .eq('id', contractId)
      .single();

    if (!contract) {
      return new Response('Not found', { status: 404 });
    }

    if (![contract.worker_id, contract.employer_id].includes(user.id)) {
      return new Response('Forbidden', { status: 403 });
    }

    if (contract.status !== 'draft') {
      return new Response('Invalid status', { status: 409 });
    }

    const { error } = await supabase
      .from('contracts')
      .update({ status: 'signed' })
      .eq('id', contractId);

    if (error) throw error;

    await auditLog(user.id, 'contract', contractId, 'sign');

    // Enqueue push notification for the other party
    const otherPartyId = user.id === contract.worker_id
      ? contract.employer_id
      : contract.worker_id;
    await supabase.from('notification_queue').insert({
      channel: `contracts:${contractId}`,
      event_type: 'contract_signed',
      payload: { entity: 'contract', entityId: contractId, recipientId: otherPartyId },
      scheduled_at: new Date().toISOString(),
    });

    return Response.json({ ok: true });
  } catch (err) {
    return new Response(String(err), { status: 400 });
  }
});
