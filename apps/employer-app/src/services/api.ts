import { getSupabaseClient } from './supabase';
import { config } from '../config/env';
import { addBreadcrumb } from './sentry';

interface EdgeCallOptions {
  functionName: string;
  body: Record<string, unknown>;
}

export async function callEdgeFunction<T = unknown>({ functionName, body }: EdgeCallOptions): Promise<T> {
  const supabase = getSupabaseClient();
  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData?.session?.access_token;

  if (!token) {
    throw new Error('Not authenticated');
  }

  const url = `${config.edgeFunctionBaseUrl}/${functionName}`;

  addBreadcrumb('api', `edge_call: ${functionName}`, {
    url,
    method: 'POST',
  });

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const text = await response.text();
    const error = new Error(text || `Edge function error: ${response.status}`);
    (error as unknown as Record<string, unknown>).status = response.status;
    addBreadcrumb('api', `edge_error: ${functionName}`, {
      status: response.status,
    }, 'error');
    throw error;
  }

  return response.json() as Promise<T>;
}
