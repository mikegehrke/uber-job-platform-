import { serve } from 'https://deno.land/std/http/server.ts';
import { getServiceClient } from '../_shared/supabase.ts';
import { requireUser } from '../_shared/auth.ts';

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

    const url = new URL(req.url);
    const status = url.searchParams.get('status') || undefined;
    const eventType = url.searchParams.get('event_type') || undefined;
    const limit = parseInt(url.searchParams.get('limit') || '50');

    let query = supabase
      .from('notification_queue')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (status) {
      query = query.eq('status', status);
    }

    if (eventType) {
      query = query.eq('event_type', eventType);
    }

    const { data, error } = await query;

    if (error) throw error;

    // Stats
    const { data: stats } = await supabase
      .from('notification_queue')
      .select('status', { count: 'exact', head: false });

    const grouped = (stats || []).reduce((acc, row) => {
      acc[row.status] = (acc[row.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return Response.json({
      queue: data,
      stats: grouped,
      total: data?.length || 0,
    });
  } catch (err) {
    return new Response(String(err), { status: 400 });
  }
});
