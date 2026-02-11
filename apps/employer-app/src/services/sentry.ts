import * as Sentry from '@sentry/react-native';
import { Platform } from 'react-native';
import React from 'react';
import Constants from 'expo-constants';
import { connectSentryToLogger } from './logger';

/**
 * Sentry Observability — Employer App
 *
 * - Crash reporting + performance monitoring
 * - Release tags: APP_ENV, version, build
 * - PII redaction (same patterns as logger)
 * - Breadcrumbs for API calls and phase transitions
 */

const REDACT_KEYS = /email|phone|token|key|secret|password|passwd/i;

let initialized = false;

/** Scrub PII from event data before sending to Sentry */
function scrubData(data: Record<string, unknown>): Record<string, unknown> {
  const cleaned: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(data)) {
    if (REDACT_KEYS.test(k)) {
      cleaned[k] = '[REDACTED]';
    } else if (v && typeof v === 'object' && !Array.isArray(v)) {
      cleaned[k] = scrubData(v as Record<string, unknown>);
    } else {
      cleaned[k] = v;
    }
  }
  return cleaned;
}

/**
 * Initialize Sentry. Safe to call multiple times — only inits once.
 * When SENTRY_DSN is empty, Sentry stays disabled (no-ops).
 */
export function initSentry(): void {
  if (initialized) return;
  initialized = true;

  const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN ?? '';
  if (!dsn) return; // No DSN → Sentry disabled, all calls become no-ops

  const appEnv = Constants.expoConfig?.extra?.appEnv ?? 'development';
  const version = Constants.expoConfig?.version ?? '0.0.0';
  const buildNumber =
    Constants.expoConfig?.ios?.buildNumber ??
    String(Constants.expoConfig?.android?.versionCode ?? '0');

  Sentry.init({
    dsn,
    environment: appEnv,
    release: `employer@${version}+${buildNumber}`,
    dist: buildNumber,
    debug: __DEV__,
    enabled: !__DEV__, // Only send in staging/production

    tracesSampleRate: appEnv === 'production' ? 0.2 : 1.0,

    beforeSend(event) {
      // Scrub PII from extra/contexts
      if (event.extra) {
        event.extra = scrubData(event.extra as Record<string, unknown>);
      }
      // Remove user email/ip
      if (event.user) {
        delete event.user.email;
        delete event.user.ip_address;
      }
      return event;
    },

    beforeBreadcrumb(breadcrumb) {
      // Drop noisy console breadcrumbs in dev
      if (breadcrumb.category === 'console') return null;
      // Scrub data on breadcrumbs
      if (breadcrumb.data && typeof breadcrumb.data === 'object') {
        breadcrumb.data = scrubData(breadcrumb.data as Record<string, unknown>);
      }
      return breadcrumb;
    },
  });

  // Connect logger → Sentry forwarding
  connectSentryToLogger(captureError, addBreadcrumb);
}

/** Check if Sentry is active (DSN present + initialized) */
export function isSentryActive(): boolean {
  return initialized && !!(process.env.EXPO_PUBLIC_SENTRY_DSN ?? '');
}

/** Set user context on Sentry scope. Only user ID — no PII. */
export function setSentryUser(userId: string): void {
  Sentry.setUser({ id: userId });
}

/** Clear user context (on logout). */
export function clearSentryUser(): void {
  Sentry.setUser(null);
}

/** Capture an error with optional context. */
export function captureError(error: unknown, context?: Record<string, unknown>): void {
  const err = error instanceof Error ? error : new Error(String(error));
  Sentry.captureException(err, {
    extra: context ? scrubData(context) : undefined,
  });
}

/**
 * Add a breadcrumb for tracking user flow.
 * Categories: 'api', 'navigation', 'phase', 'action', 'lifecycle'
 */
export function addBreadcrumb(
  category: string,
  message: string,
  data?: Record<string, unknown>,
  level: Sentry.SeverityLevel = 'info',
): void {
  Sentry.addBreadcrumb({
    category,
    message,
    data: data ? scrubData(data) : undefined,
    level,
  });
}

/** Get diagnostic info for the Diagnostics screen */
export function getSentryDiagnostics(): {
  active: boolean;
  dsn: string;
  environment: string;
  release: string;
} {
  const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN ?? '';
  const appEnv = Constants.expoConfig?.extra?.appEnv ?? 'development';
  const version = Constants.expoConfig?.version ?? '0.0.0';
  const buildNumber =
    Constants.expoConfig?.ios?.buildNumber ??
    String(Constants.expoConfig?.android?.versionCode ?? '0');

  return {
    active: isSentryActive(),
    dsn: dsn ? `${dsn.slice(0, 20)}…` : '—',
    environment: appEnv,
    release: `employer@${version}+${buildNumber}`,
  };
}

/** Sentry.wrap() for root component — skipped on web where @sentry/react-native is not supported */
export function sentryWrap<P extends object>(component: React.ComponentType<P>): React.ComponentType<P> {
  if (Platform.OS === 'web') return component;
  return Sentry.wrap(component as React.ComponentType<Record<string, unknown>>) as unknown as React.ComponentType<P>;
}
