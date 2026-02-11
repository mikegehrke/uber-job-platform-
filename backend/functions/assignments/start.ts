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

    if (!assignment || assignment.status !== 'accepted') {
      return new Response('Invalid status', { status: 409 });
    }

    // Verify employer owns job
    const { data: job } = await supabase
      .from('jobs')
      .select('employer_id')
      .eq('id', assignment.job_id)
      .single();

    if (!job || job.employer_id !== user.id) {
      return new Response('Forbidden', { status: 403 });
    }

    const { error } = await supabase
      .from('assignments')
      .update({ status: 'in_progress', started_at: new Date().toISOString() })
      .eq('id', assignmentId);

    if (error) throw error;

    await auditLog(user.id, 'assignment', assignmentId, 'start');

    return Response.json({ ok: true });
  } catch (err) {
    return new Response(String(err), { status: 400 });
  }
});
