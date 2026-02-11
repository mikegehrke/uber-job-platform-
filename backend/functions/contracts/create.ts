import { serve } from 'https://deno.land/std/http/server.ts';
import { getServiceClient } from '../_shared/supabase.ts';
import { auditLog } from '../_shared/audit.ts';

serve(async (req) => {
  try {
    // Service role only
    if (req.headers.get('x-service-secret') !== Deno.env.get('SERVICE_SECRET')) {
      return new Response('Forbidden', { status: 403 });
    }

    const { jobId, workerId, employerId } = await req.json();
    const supabase = getServiceClient();

    const { data, error } = await supabase
      .from('contracts')
      .insert({
        job_id: jobId,
        worker_id: workerId,
        employer_id: employerId,
        status: 'draft',
      })
      .select()
      .single();

    if (error) throw error;

    await auditLog(null, 'contract', data.id, 'create', { jobId, workerId });

    // Enqueue push notification for worker (contract needs signing)
    await supabase.from('notification_queue').insert({
      channel: `contracts:${data.id}`,
      event_type: 'contract_created',
      payload: { entity: 'contract', entityId: data.id, recipientId: workerId, jobId },
      scheduled_at: new Date().toISOString(),
    });

    return Response.json(data);
  } catch (err) {
    return new Response(String(err), { status: 400 });
  }
});
