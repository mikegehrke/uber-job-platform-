import { serve } from 'https://deno.land/std/http/server.ts';
import { getServiceClient } from '../_shared/supabase.ts';
import { requireUser } from '../_shared/auth.ts';
import { auditLog } from '../_shared/audit.ts';

serve(async (req) => {
  try {
    const user = await requireUser(req);
    const { jobId } = await req.json();

    const supabase = getServiceClient();

    const { data: job } = await supabase
      .from('jobs')
      .select('status, employer_id')
      .eq('id', jobId)
      .single();

    if (!job || job.employer_id !== user.id) {
      return new Response('Forbidden', { status: 403 });
    }

    if (job.status !== 'draft') {
      return new Response('Invalid status transition', { status: 409 });
    }

    const { data, error } = await supabase
      .from('jobs')
      .update({ status: 'published' })
      .eq('id', jobId)
      .select()
      .single();

    if (error) throw error;

    await auditLog(user.id, 'job', jobId, 'publish');

    return Response.json(data);
  } catch (err) {
    return new Response(String(err), { status: 400 });
  }
});
