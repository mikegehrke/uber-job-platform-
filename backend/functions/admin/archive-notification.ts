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

    // Archive (soft delete by status)
    const { error } = await supabase
      .from('notification_queue')
      .update({ status: 'archived' })
      .eq('id', queueId);

    if (error) throw error;

    await auditLog(user.id, 'notification_queue', queueId, 'archive');

    return Response.json({ ok: true });
  } catch (err) {
    return new Response(String(err), { status: 400 });
  }
});
