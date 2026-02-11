import { serve } from 'https://deno.land/std/http/server.ts';
import { getServiceClient } from '../_shared/supabase.ts';
import { requireUser } from '../_shared/auth.ts';
import { auditLog } from '../_shared/audit.ts';

serve(async (req) => {
  try {
    const user = await requireUser(req);
    const { assignmentId } = await req.json();
    const supabase = getServiceClient();

    const { data: assignment } = await supabase
      .from('assignments')
      .select('id, status, job_id')
      .eq('id', assignmentId)
      .single();

    if (!assignment || assignment.status !== 'in_progress') {
      return new Response('Invalid status', { status: 409 });
    }

    const { data: job } = await supabase
      .from('jobs')
      .select('employer_id')
      .eq('id', assignment.job_id)
      .single();

    if (!job || job.employer_id !== user.id) {
      return new Response('Forbidden', { status: 403 });
    }

    await supabase.from('assignments')
      .update({ status: 'completed', completed_at: new Date().toISOString() })
      .eq('id', assignmentId);

    await supabase.from('jobs')
      .update({ status: 'completed' })
      .eq('id', assignment.job_id);

    await auditLog(user.id, 'assignment', assignmentId, 'complete');

    // Enqueue push notification for worker
    const { data: assignData } = await supabase
      .from('assignments').select('worker_id').eq('id', assignmentId).single();
    if (assignData) {
      await supabase.from('notification_queue').insert({
        channel: `assignments:worker:${assignData.worker_id}`,
        event_type: 'assignment_completed',
        payload: { entity: 'assignment', entityId: assignmentId, recipientId: assignData.worker_id, jobId: assignment.job_id },
        scheduled_at: new Date().toISOString(),
      });
    }

    return Response.json({ ok: true });
  } catch (err) {
    return new Response(String(err), { status: 400 });
  }
});
