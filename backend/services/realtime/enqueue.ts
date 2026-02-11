import { getServiceClient } from '../../functions/_shared/supabase.ts';
import { RealtimeEventType } from './events.ts';

export async function enqueue(
  channel: string,
  eventType: RealtimeEventType,
  payload: unknown,
  scheduledAt?: string
) {
  const supabase = getServiceClient();
  await supabase.from('notification_queue').insert({
    channel,
    event_type: eventType,
    payload,
    scheduled_at: scheduledAt ?? new Date().toISOString(),
  });
}
