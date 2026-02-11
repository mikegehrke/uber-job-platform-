import { serve } from 'https://deno.land/std/http/server.ts';
import { getServiceClient } from '../_shared/supabase.ts';
import { requireUser } from '../_shared/auth.ts';
import { auditLog } from '../_shared/audit.ts';

serve(async (req) => {
  try {
    const user = await requireUser(req);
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

    // Get all failed
    const { data: failed } = await supabase
      .from('notification_queue')
      .select('*')
      .eq('status', 'failed')
      .order('created_at', { ascending: false });

    return Response.json({
      failed: failed || [],
      count: failed?.length || 0,
    });
  } catch (err) {
    return new Response(String(err), { status: 400 });
  }
});
