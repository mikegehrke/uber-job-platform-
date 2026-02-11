export { getSupabaseClient } from './supabase';
export { signIn, signOut, restoreSession, getProfile, signUp, resetPassword, updateProfile } from './auth';
export type { SignUpResult } from './auth';
export { callEdgeFunction } from './api';
export { logger } from './logger';
export { realtimeManager } from './realtime';
export { getFlags, isEnabled, getFlagEntries } from './featureFlags';
export type { FeatureFlags } from './featureFlags';
export { logCurrentUser, dumpSubscriptions, pingEdgeHealth, getEnvInfo, isDevToolsActive } from './devTools';
export { mapError, toErrorToast } from './errorMapping';
export type { ErrorCategory, MappedError } from './errorMapping';
export { registerPushToken, removePushToken } from './pushToken';
export { initSentry, captureError, addBreadcrumb, setSentryUser, clearSentryUser, getSentryDiagnostics, isSentryActive } from './sentry';
export {
  createPaymentCustomer,
  attachPaymentMethod,
  setDefaultPaymentMethod,
  authorizePayment,
  capturePayment,
  voidOrRefundPayment,
  getPaymentMethods,
  getPaymentIntents,
} from './payments';
