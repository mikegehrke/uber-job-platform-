import { useAppStore } from '../state';
import { computePhaseFromBackend } from './appPhase';
import { startRealtimeSubscriptions, stopRealtimeSubscriptions } from '../realtime/realtimeController';
import { logger } from '../services/logger';

/**
 * 14.5 — Resync & Recovery
 *
 * Sicherstellt dass die App nach jedem Unterbrechungsszenario
 * in einem korrekten Zustand ist. Kein Zombie-State möglich.
 *
 * Szenarien:
 * - Cold Start → bootstrap() (14.1)
 * - App Resume (foreground) → resync()
 * - Reconnect (Realtime disconnect/reconnect) → resync()
 * - Out-of-Order Events → resync() korrigiert
 * - Missed Events (App war offline) → resync() holt nach
 *
 * Strategie:
 * 1. Einmal fetchCurrentSnapshot() — Backend ist Single Source of Truth
 * 2. Phase neu berechnen (computePhaseFromBackend)
 * 3. Navigation korrigiert sich automatisch (phaseRouter in _layout)
 * 4. Realtime Subscriptions refreshen
 */

let resyncInProgress = false;

/**
 * Führt einen vollständigen Resync durch.
 * Idempotent — mehrfacher Aufruf ist sicher.
 * Verhindert parallele Resyncs.
 */
export async function resync(): Promise<void> {
  if (resyncInProgress) {
    logger.debug('resync', 'already_in_progress');
    return;
  }

  const store = useAppStore.getState();

  // Nur resyncen wenn authentifiziert
  if (!store.user) {
    logger.debug('resync', 'skipped_no_user');
    return;
  }

  resyncInProgress = true;
  const correlationId = `resync-${Date.now()}`;
  logger.info('resync', 'start', { correlationId, previousPhase: store.phase });

  try {
    // 1. Backend-Snapshot holen und Phase berechnen
    const phaseResult = await computePhaseFromBackend(store.user.id);

    // 2. State aktualisieren
    const previousPhase = store.phase;
    useAppStore.setState({
      phase: phaseResult.phase,
      activeAssignmentId: phaseResult.activeAssignmentId,
      activeContractId: phaseResult.activeContractId,
      pendingOfferId: phaseResult.pendingOfferId,
      pendingContractId: phaseResult.pendingContractId,
    });

    // 3. Realtime Subscriptions refreshen (falls Connection verloren war)
    stopRealtimeSubscriptions();
    startRealtimeSubscriptions(store.user.id);

    logger.info('resync', 'complete', {
      correlationId,
      previousPhase,
      newPhase: phaseResult.phase,
      changed: previousPhase !== phaseResult.phase,
    });
  } catch (error) {
    logger.error('resync', 'failed', {
      correlationId,
      error: String(error),
    });
    // Bei Resync-Fehler: State beibehalten, nicht crashen
    // Nächster Resync-Versuch wird es erneut probieren
  } finally {
    resyncInProgress = false;
  }
}

/**
 * App-Foreground-Handler.
 * Wird aufgerufen wenn die App aus dem Background zurückkehrt.
 */
export async function onAppForeground(): Promise<void> {
  logger.info('resync', 'app_foreground');
  await resync();
}

/**
 * Realtime-Reconnect-Handler.
 * Wird aufgerufen wenn Supabase Realtime die Verbindung wiederherstellt.
 */
export async function onRealtimeReconnect(): Promise<void> {
  logger.info('resync', 'realtime_reconnect');
  await resync();
}
