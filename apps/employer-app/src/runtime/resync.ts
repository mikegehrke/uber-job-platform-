import { useEmployerStore } from '../state';
import { computePhaseFromBackend } from './appPhase';
import { startRealtimeSubscriptions, stopRealtimeSubscriptions } from '../realtime/realtimeController';
import { logger } from '../services/logger';

let resyncInProgress = false;

/**
 * Employer Resync & Recovery
 *
 * Stellt sicher dass die App nach jedem Unterbrechungsszenario
 * in einem korrekten Zustand ist.
 */
export async function resync(): Promise<void> {
  if (resyncInProgress) {
    logger.debug('resync', 'already_in_progress');
    return;
  }

  const store = useEmployerStore.getState();

  if (!store.user) {
    logger.debug('resync', 'skipped_no_user');
    return;
  }

  resyncInProgress = true;
  const correlationId = `resync-${Date.now()}`;
  logger.info('resync', 'start', { correlationId, previousPhase: store.phase });

  try {
    const phaseResult = await computePhaseFromBackend(store.user.id);

    const previousPhase = store.phase;
    useEmployerStore.setState({
      phase: phaseResult.phase,
      activeJobId: phaseResult.activeJobId,
      activeAssignmentId: phaseResult.activeAssignmentId,
      activeContractId: phaseResult.activeContractId,
    });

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
  } finally {
    resyncInProgress = false;
  }
}

export async function onAppForeground(): Promise<void> {
  logger.info('resync', 'app_foreground');
  await resync();
}

export async function onRealtimeReconnect(): Promise<void> {
  logger.info('resync', 'realtime_reconnect');
  await resync();
}
