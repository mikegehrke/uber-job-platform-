import { serve } from 'https://deno.land/std/http/server.ts';
import { getServiceClient } from '../_shared/supabase.ts';
import { requireUser } from '../_shared/auth.ts';
import { auditLog } from '../_shared/audit.ts';

serve(async (req) => {
  try {
    const user = await requireUser(req);
    const { jobId } = await req.json();

    const supabase = getServiceClient();

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (profile?.role !== 'worker') {
      return new Response('Forbidden', { status: 403 });
    }

    const { data: job } = await supabase
      .from('jobs')
      .select('status')
      .eq('id', jobId)
      .single();

    if (!job || job.status !== 'published') {
      return new Response('Job not available', { status: 409 });
    }

    const { data, error } = await supabase.from('applications').insert({
      job_id: jobId,
      worker_id: user.id,
      status: 'applied',
    }).select().single();

    if (error) throw error;

    await auditLog(user.id, 'application', data.id, 'apply');

    return Response.json(data);
  } catch (err) {
    return new Response(String(err), { status: 400 });
  }
});
