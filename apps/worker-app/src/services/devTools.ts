/**
 * DevTools — Debug Helpers (development/staging only)
 *
 * Provides runtime inspection utilities for integration smoke tests.
 * All functions are no-ops in production builds.
 */
import { logger } from './logger';
import { realtimeManager } from './realtime';
import { config } from '../config/env';

const IS_ACTIVE = __DEV__ || (process.env.APP_ENV === 'staging');

function guard<T>(fn: () => T, fallback: T): T {
  if (!IS_ACTIVE) return fallback;
  return fn();
}

/** Log current user id and role to console + logger */
export function logCurrentUser(userId: string | null, role: string): void {
  guard(() => {
    const info = { userId, role, timestamp: new Date().toISOString() };
    logger.info('devTools', 'current_user', info);
    if (__DEV__) {
      // eslint-disable-next-line no-console
      console.log('[DevTools] Current User:', info);
    }
  }, undefined);
}

/** Dump active realtime subscriptions to console + logger */
export function dumpSubscriptions(): string[] {
  return guard(() => {
    const channels = realtimeManager.getActiveChannels();
    logger.info('devTools', 'active_subscriptions', { channels, count: channels.length });
    if (__DEV__) {
      // eslint-disable-next-line no-console
      console.log('[DevTools] Active Subscriptions:', channels);
    }
    return channels;
  }, []);
}

/** Ping edge function health endpoint */
export async function pingEdgeHealth(): Promise<{ ok: boolean; latencyMs: number }> {
  if (!IS_ACTIVE) return { ok: false, latencyMs: -1 };

  const url = `${config.edgeFunctionBaseUrl}/health`;
  const start = Date.now();

  try {
    const res = await fetch(url);
    const latencyMs = Date.now() - start;
    const ok = res.ok;
    logger.info('devTools', 'edge_health_ping', { ok, latencyMs, status: res.status });
    if (__DEV__) {
      // eslint-disable-next-line no-console
      console.log('[DevTools] Edge Health:', { ok, latencyMs });
    }
    return { ok, latencyMs };
  } catch (err) {
    const latencyMs = Date.now() - start;
    logger.error('devTools', 'edge_health_ping_failed', { latencyMs, error: String(err) });
    return { ok: false, latencyMs };
  }
}

/** Get current environment info (safe for display — URL is masked) */
export function getEnvInfo(): { env: string; supabaseUrl: string; realtimeStatus: string } {
  return guard(() => {
    const url = config.supabaseUrl;
    const masked = url.length > 20
      ? `${url.slice(0, 12)}...${url.slice(-8)}`
      : url.replace(/\/\/.*@/, '//**@');

    return {
      env: process.env.APP_ENV ?? (__DEV__ ? 'development' : 'production'),
      supabaseUrl: masked,
      realtimeStatus: realtimeManager.getStatus(),
    };
  }, { env: 'production', supabaseUrl: '***', realtimeStatus: 'unknown' });
}

/** Check if devTools are active */
export function isDevToolsActive(): boolean {
  return IS_ACTIVE;
}
