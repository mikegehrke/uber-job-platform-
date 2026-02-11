import Constants from 'expo-constants';

interface AppConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
  edgeFunctionBaseUrl: string;
  stripePublishableKey: string;
}

function getConfig(): AppConfig {
  const extra = Constants.expirationDate ? {} : (Constants.expoConfig?.extra ?? {});

  const supabaseUrl = extra.supabaseUrl ?? process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
  const supabaseAnonKey = extra.supabaseAnonKey ?? process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';
  const edgeFunctionBaseUrl = extra.edgeFunctionBaseUrl ?? process.env.EXPO_PUBLIC_EDGE_FUNCTION_BASE_URL ?? '';
  const stripePublishableKey = process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? '';

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Missing Supabase configuration. Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY.');
  }

  return { supabaseUrl, supabaseAnonKey, edgeFunctionBaseUrl, stripePublishableKey };
}

export const config = getConfig();
