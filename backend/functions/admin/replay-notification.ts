import { serve } from 'https://deno.land/std/http/server.ts';
import { getServiceClient } from '../_shared/supabase.ts';
import { requireUser } from '../_shared/auth.ts';
import { auditLog } from '../_shared/audit.ts';

serve(async (req) => {
  try {
    const user = await requireUser(req);
    const { queueId } = await req.json();
    const supabase = getServiceClient();

    // Admin-Check
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (profile?.role !== 'admin') {
      return new Response('Forbidden', { status: 403 });
    }

    // Get failed job
    const { data: job } = await supabase
      .from('notification_queue')
      .select('*')
      .eq('id', queueId)
      .single();

    if (!job) {
      return new Response('Not found', { status: 404 });
    }

    // Reset to pending for retry
    const { error } = await supabase
      .from('notification_queue')
      .update({
        status: 'pending',
        attempts: 0,
        last_error: null,
        scheduled_at: new Date().toISOString(),
      })
      .eq('id', queueId);

    if (error) throw error;

    await auditLog(user.id, 'notification_queue', queueId, 'replay', {
      original_status: job.status,
      original_attempts: job.attempts,
    });

    return Response.json({ ok: true, job });
  } catch (err) {
    return new Response(String(err), { status: 400 });
  }
});
