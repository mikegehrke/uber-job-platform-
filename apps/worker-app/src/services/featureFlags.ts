/**
 * Feature Flags — Runtime-basiert, read-only.
 *
 * Quelle: Environment-Variablen (EXPO_PUBLIC_FF_*).
 * Kein Remote-Fetch, kein App-Restart nötig.
 * Flags sind zur Startzeit gesetzt und danach immutable.
 */

export interface FeatureFlags {
  enableRealtime: boolean;
  enableContracts: boolean;
  enableNotifications: boolean;
  enableDiagnostics: boolean;
  enablePayments: boolean;
}

function parseBool(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined || value === '') return fallback;
  return value === 'true' || value === '1';
}

function loadFlags(): FeatureFlags {
  return {
    enableRealtime: parseBool(process.env.EXPO_PUBLIC_FF_REALTIME, true),
    enableContracts: parseBool(process.env.EXPO_PUBLIC_FF_CONTRACTS, true),
    enableNotifications: parseBool(process.env.EXPO_PUBLIC_FF_NOTIFICATIONS, false),
    enableDiagnostics: parseBool(process.env.EXPO_PUBLIC_FF_DIAGNOSTICS, __DEV__),
    enablePayments: parseBool(process.env.EXPO_PUBLIC_FF_PAYMENTS, false),
  };
}

const flags: FeatureFlags = loadFlags();

export function getFlags(): Readonly<FeatureFlags> {
  return flags;
}

export function isEnabled(flag: keyof FeatureFlags): boolean {
  return flags[flag];
}

export function getFlagEntries(): { key: string; value: boolean }[] {
  return Object.entries(flags).map(([key, value]) => ({ key, value }));
}
