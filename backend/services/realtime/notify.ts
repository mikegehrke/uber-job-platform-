import { RealtimeEventType } from './events.ts';

export async function notify(
  channel: string,
  event: RealtimeEventType,
  payload: unknown
) {
  // v1: Supabase Realtime (DB Events)
  // v2: zusätzlich Push/Email
  // Hier bewusst leer: Wiring passiert über DB-Changes
  console.log('notify', channel, event, payload);
}
