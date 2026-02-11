import { useEffect, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { Slot, useRouter, useSegments } from 'expo-router';
import { useAppStore } from '../src/state';
import { bootstrap } from '../src/runtime';
import { startRealtimeSubscriptions, stopRealtimeSubscriptions } from '../src/realtime/realtimeController';
import { onAppForeground } from '../src/runtime/resync';
import { computeRedirect } from '../src/navigation/phaseRouter';
import { logger } from '../src/services/logger';
import { isEnabled } from '../src/services/featureFlags';
import { ErrorBoundary } from '../src/ui/states/ErrorBoundary';
import { Toast } from '../src/ui/primitives';
import { initSentry, addBreadcrumb, sentryWrap } from '../src/services/sentry';

// Initialize Sentry as early as possible
initSentry();

/**
 * Root Layout — Blueprint Section 3.1 + Step 14 Wiring
 *
 * Verantwortung:
 * 1. Bootstrap bei Mount (Session Restore → Phase)
 * 2. Realtime Subscriptions starten nach Auth
 * 3. State-driven Redirects via phaseRouter
 * 4. App-Foreground Resync
 *
 * Screens entscheiden NIE über ihre Sichtbarkeit — dieses Layout tut es.
 */
function RootLayout() {
  const phase = useAppStore((s) => s.phase);
  const userId = useAppStore((s) => s.user?.id ?? null);
  const toastMessage = useAppStore((s) => s.toastMessage);
  const toastVariant = useAppStore((s) => s.toastVariant);
  const hideToast = useAppStore((s) => s.hideToast);
  const router = useRouter();
  const segments = useSegments();
  const prevPhaseRef = useRef(phase);
  const hasBooted = useRef(false);

  // ─── 1. Bootstrap bei Mount ──────────────────────────────────
  useEffect(() => {
    if (hasBooted.current) return;
    hasBooted.current = true;

    bootstrap().catch((err) => {
      logger.error('RootLayout', 'bootstrap_failed', { error: String(err) });
    });
  }, []);

  // ─── 2. Realtime Subscriptions ───────────────────────────────
  useEffect(() => {
    if (userId && isEnabled('enableRealtime')) {
      startRealtimeSubscriptions(userId);
    } else {
      stopRealtimeSubscriptions();
    }

    return () => {
      stopRealtimeSubscriptions();
    };
  }, [userId]);

  // ─── 3. App Foreground Resync ────────────────────────────────
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      if (nextState === 'active' && userId) {
        onAppForeground();
      }
    });

    return () => {
      subscription.remove();
    };
  }, [userId]);

  // ─── 4. State-driven Redirects ───────────────────────────────
  useEffect(() => {
    const redirect = computeRedirect(phase, segments as string[]);

    if (redirect) {
      logger.info('RootLayout', 'redirect', {
        from: prevPhaseRef.current,
        to: phase,
        target: redirect,
      });
      addBreadcrumb('phase', `phase_transition: ${prevPhaseRef.current} → ${phase}`, {
        from: prevPhaseRef.current,
        to: phase,
        target: redirect,
      });
      router.replace(redirect as '/auth');
    }

    prevPhaseRef.current = phase;
  }, [phase, segments, router]);

  return (
    <ErrorBoundary>
      <Slot />
      <Toast
        message={toastMessage ?? ''}
        variant={toastVariant}
        visible={!!toastMessage}
        onDismiss={hideToast}
      />
    </ErrorBoundary>
  );
}

export default sentryWrap(RootLayout);
