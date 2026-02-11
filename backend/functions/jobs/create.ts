import { serve } from 'https://deno.land/std/http/server.ts';
import { getServiceClient } from '../_shared/supabase.ts';
import { requireUser } from '../_shared/auth.ts';
import { auditLog } from '../_shared/audit.ts';

serve(async (req) => {
  try {
    const user = await requireUser(req);
    const body = await req.json();

    const supabase = getServiceClient();

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (profile?.role !== 'employer') {
      return new Response('Forbidden', { status: 403 });
    }

    const { data, error } = await supabase.from('jobs').insert({
      employer_id: user.id,
      title: body.title,
      description: body.description,
      location: body.location,
      hourly_rate: body.hourlyRate,
      status: 'draft',
    }).select().single();

    if (error) throw error;

    await auditLog(user.id, 'job', data.id, 'create', body);

    return Response.json(data);
  } catch (err) {
    return new Response(String(err), { status: 400 });
  }
});
