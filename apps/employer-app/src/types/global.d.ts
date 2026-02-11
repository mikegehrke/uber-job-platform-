/// <reference types="react-native" />

declare const __DEV__: boolean;

declare namespace NodeJS {
  interface ProcessEnv {
    EXPO_PUBLIC_SUPABASE_URL?: string;
    EXPO_PUBLIC_SUPABASE_ANON_KEY?: string;
    EXPO_PUBLIC_EDGE_FUNCTION_BASE_URL?: string;
    EXPO_PUBLIC_FF_REALTIME?: string;
    EXPO_PUBLIC_FF_CONTRACTS?: string;
    EXPO_PUBLIC_FF_NOTIFICATIONS?: string;
    EXPO_PUBLIC_FF_DIAGNOSTICS?: string;
    EXPO_PUBLIC_FF_PAYMENTS?: string;
    EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY?: string;
    EXPO_PUBLIC_SENTRY_DSN?: string;
    APP_ENV?: string;
    BUILD_NUMBER?: string;
    VERSION_CODE?: string;
    EAS_PROJECT_ID?: string;
  }
}

declare const process: { env: NodeJS.ProcessEnv };
