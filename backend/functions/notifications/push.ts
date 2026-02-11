const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

interface ExpoPushMessage {
  to: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  sound?: 'default' | null;
  channelId?: string;
}

interface ExpoPushTicket {
  status: 'ok' | 'error';
  id?: string;
  message?: string;
  details?: { error?: string };
}

/**
 * Sends an Expo Push Notification via the Expo Push API.
 *
 * @param expoToken - Target device ExpoPushToken
 * @param title - Notification title
 * @param body - Notification body text
 * @param data - Optional data payload (delivered to app)
 * @returns The push ticket from Expo
 */
export async function sendExpoPush(
  expoToken: string,
  title: string,
  body: string,
  data?: Record<string, unknown>,
): Promise<ExpoPushTicket> {
  const message: ExpoPushMessage = {
    to: expoToken,
    title,
    body,
    data,
    sound: 'default',
    channelId: 'default',
  };

  const response = await fetch(EXPO_PUSH_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    },
    body: JSON.stringify(message),
  });

  if (!response.ok) {
    throw new Error(`Expo Push API error: ${response.status}`);
  }

  const result = await response.json();
  const ticket = result.data?.[0] as ExpoPushTicket | undefined;

  if (ticket?.status === 'error') {
    const errorCode = ticket.details?.error ?? 'UNKNOWN';
    throw new Error(`Push failed [${errorCode}]: ${ticket.message ?? 'No message'}`);
  }

  return ticket ?? { status: 'ok' };
}
