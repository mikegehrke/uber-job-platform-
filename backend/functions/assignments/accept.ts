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
      .select('id, worker_id, status, job_id')
      .eq('id', assignmentId)
      .single();

    if (!assignment || assignment.worker_id !== user.id) {
      return new Response('Forbidden', { status: 403 });
    }

    if (assignment.status !== 'offered') {
      return new Response('Invalid status transition', { status: 409 });
    }

    // Update assignment + job atomically
    const { error: aErr } = await supabase
      .from('assignments')
      .update({ status: 'accepted' })
      .eq('id', assignmentId);

    if (aErr) throw aErr;

    const { error: jErr } = await supabase
      .from('jobs')
      .update({ status: 'assigned' })
      .eq('id', assignment.job_id);

    if (jErr) throw jErr;

    await auditLog(user.id, 'assignment', assignmentId, 'accept');

    return Response.json({ ok: true });
  } catch (err) {
    return new Response(String(err), { status: 400 });
  }
});
