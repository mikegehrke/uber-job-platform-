import { getServiceClient } from '../../functions/_shared/supabase.ts';

const WINDOW_MINUTES = 1;
const MAX_PER_WINDOW = 10;

export async function allow(userId: string): Promise<boolean> {
  const supabase = getServiceClient();
  const now = new Date();

  const { data } = await supabase
    .from('notification_rate_limits')
    .select('*')
    .eq('user_id', userId)
    .single();

  if (!data) {
    await supabase.from('notification_rate_limits').insert({
      user_id: userId,
      window_start: now.toISOString(),
      count: 1,
    });
    return true;
  }

  const windowStart = new Date(data.window_start);
  const diffMin = (now.getTime() - windowStart.getTime()) / 60000;

  if (diffMin > WINDOW_MINUTES) {
    await supabase.from('notification_rate_limits').update({
      window_start: now.toISOString(),
      count: 1,
    }).eq('user_id', userId);
    return true;
  }

  if (data.count >= MAX_PER_WINDOW) return false;

  await supabase.from('notification_rate_limits')
    .update({ count: data.count + 1 })
    .eq('user_id', userId);

  return true;
}
