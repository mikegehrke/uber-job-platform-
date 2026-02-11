import { serve } from 'https://deno.land/std/http/server.ts';
import { getServiceClient } from '../_shared/supabase.ts';
import { requireUser } from '../_shared/auth.ts';
import { auditLog } from '../_shared/audit.ts';

serve(async (req) => {
  try {
    const user = await requireUser(req);
    const { jobId, workerId } = await req.json();
    const supabase = getServiceClient();

    // Check job ownership
    const { data: job } = await supabase
      .from('jobs')
      .select('id, employer_id, status')
      .eq('id', jobId)
      .single();

    if (!job || job.employer_id !== user.id) {
      return new Response('Forbidden', { status: 403 });
    }

    if (job.status !== 'published') {
      return new Response('Job not publishable for assignment', { status: 409 });
    }

    // Create assignment
    const { data, error } = await supabase
      .from('assignments')
      .insert({
        job_id: jobId,
        worker_id: workerId,
        status: 'offered',
      })
      .select()
      .single();

    if (error) throw error;

    await auditLog(user.id, 'assignment', data.id, 'offer', { jobId, workerId });

    // Enqueue push notification for worker
    await supabase.from('notification_queue').insert({
      channel: `assignments:worker:${workerId}`,
      event_type: 'assignment_offered',
      payload: { entity: 'assignment', entityId: data.id, recipientId: workerId, jobId },
      scheduled_at: new Date().toISOString(),
    });

    return Response.json(data);
  } catch (err) {
    return new Response(String(err), { status: 400 });
  }
});
