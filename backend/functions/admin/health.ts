import { serve } from 'https://deno.land/std/http/server.ts';
import { getServiceClient } from '../_shared/supabase.ts';

serve(async () => {
  try {
    const supabase = getServiceClient();

    // Queue stats
    const { data: queue, error: qErr } = await supabase
      .from('notification_queue')
      .select('status, created_at', { count: 'exact', head: false });

    if (qErr) throw qErr;

    const stats = (queue || []).reduce((acc, row) => {
      acc[row.status] = (acc[row.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Last worker run (estimate from last 'sent')
    const { data: lastSent } = await supabase
      .from('notification_queue')
      .select('created_at')
      .eq('status', 'sent')
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    // DB connection check
    const { data: dbCheck } = await supabase
      .from('profiles')
      .select('id', { count: 'exact', head: true });

    return Response.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      queue: {
        pending: stats.pending || 0,
        processing: stats.processing || 0,
        sent: stats.sent || 0,
        failed: stats.failed || 0,
        total: queue?.length || 0,
      },
      worker: {
        lastSeen: lastSent?.created_at || null,
      },
      database: {
        connected: !!dbCheck,
      },
    });
  } catch (err) {
    return Response.json(
      {
        status: 'error',
        error: String(err),
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
});
