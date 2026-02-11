import { serve } from 'https://deno.land/std/http/server.ts';
import { getServiceClient } from '../_shared/supabase.ts';
import { sendExpoPush } from './push.ts';
import { getPushContent } from './content.ts';

serve(async () => {
  const supabase = getServiceClient();

  // 1) Nächste Jobs holen
  const { data: jobs } = await supabase
    .from('notification_queue')
    .select('*')
    .eq('status', 'pending')
    .lte('scheduled_at', new Date().toISOString())
    .order('created_at', { ascending: true })
    .limit(10);

  if (!jobs || jobs.length === 0) {
    return new Response('No jobs', { status: 200 });
  }

  let delivered = 0;

  for (const job of jobs) {
    try {
      // 2) Lock
      await supabase.from('notification_queue')
        .update({ status: 'processing', attempts: job.attempts + 1 })
        .eq('id', job.id)
        .eq('status', 'pending');

      // 3) Resolve recipient push tokens
      const recipientId = job.payload?.recipientId as string | undefined;
      if (!recipientId) {
        console.warn('No recipientId in payload, skipping push', job.id);
        await supabase.from('notification_queue')
          .update({ status: 'sent', last_error: 'no_recipient_id' })
          .eq('id', job.id);
        continue;
      }

      const { data: tokens } = await supabase
        .from('push_tokens')
        .select('expo_token')
        .eq('user_id', recipientId);

      if (!tokens || tokens.length === 0) {
        console.log('No push tokens for user', recipientId);
        await supabase.from('notification_queue')
          .update({ status: 'sent', last_error: 'no_push_tokens' })
          .eq('id', job.id);
        continue;
      }

      // 4) Build push content
      const content = getPushContent(job.event_type);

      // 5) Send to all registered devices
      for (const { expo_token } of tokens) {
        await sendExpoPush(expo_token, content.title, content.body, {
          eventType: job.event_type,
          entityId: job.payload?.entityId,
          channel: job.channel,
        });
      }

      delivered++;

      // 6) Erfolg
      await supabase.from('notification_queue')
        .update({ status: 'sent' })
        .eq('id', job.id);
    } catch (e) {
      // 7) Retry / Fail
      const failed = job.attempts + 1 >= 5;
      await supabase.from('notification_queue')
        .update({
          status: failed ? 'failed' : 'pending',
          last_error: String(e),
          scheduled_at: new Date(Date.now() + 60_000).toISOString(),
        })
        .eq('id', job.id);
    }
  }

  return new Response(`Processed ${jobs.length}, delivered ${delivered}`, { status: 200 });
});
