import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';
import { config } from '../config/env';

const AUTH_TOKEN_KEY = 'supabase-auth-token-employer';

/**
 * Platform-aware storage adapter:
 * - Native: expo-secure-store (encrypted)
 * - Web: localStorage (fallback)
 */
function createStorageAdapter() {
  if (Platform.OS === 'web') {
    return {
      getItem: async (key: string): Promise<string | null> => {
        try { return localStorage.getItem(key); } catch { return null; }
      },
      setItem: async (key: string, value: string): Promise<void> => {
        try { localStorage.setItem(key, value); } catch { /* noop */ }
      },
      removeItem: async (key: string): Promise<void> => {
        try { localStorage.removeItem(key); } catch { /* noop */ }
      },
    };
  }

  // Lazy-require SecureStore only on native to avoid web bundling issues
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const SecureStore = require('expo-secure-store');
  return {
    getItem: async (key: string): Promise<string | null> => {
      return SecureStore.getItemAsync(key);
    },
    setItem: async (key: string, value: string): Promise<void> => {
      await SecureStore.setItemAsync(key, value);
    },
    removeItem: async (key: string): Promise<void> => {
      await SecureStore.deleteItemAsync(key);
    },
  };
}

const storageAdapter = createStorageAdapter();

let client: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient {
  if (!client) {
    client = createClient(config.supabaseUrl, config.supabaseAnonKey, {
      auth: {
        storage: storageAdapter,
        storageKey: AUTH_TOKEN_KEY,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    });
  }
  return client;
}
