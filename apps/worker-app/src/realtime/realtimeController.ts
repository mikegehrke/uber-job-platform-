import { realtimeManager } from '../services/realtime';
import { useAppStore } from '../state';
import { transition } from '../state/appStateMachine';
import type { AppEvent } from '../state/appStateMachine';
import { logger } from '../services/logger';

/**
 * 14.3 — Realtime Controller (Herzstück)
 *
 * DB-Änderung → Domain Event → State Machine → AppPhase
 *
 * Verantwortung:
 * - Abos starten nach Auth
 * - Postgres Changes → Domain Events mappen
 * - State Machine Transition feuern
 * - Navigation reagiert automatisch (über _layout.tsx)
 *
 * Channels (Blueprint Section 5):
 * - assignments:worker:{userId} — Offer/Accept/Start/Complete
 * - contracts:worker:{userId} — Created/Signed/Activated
 * - jobs:public — Job Feed Updates (Info, keine Phase-Änderung)
 */

interface PostgresPayload {
  eventType: 'INSERT' | 'UPDATE' | 'DELETE';
  new: Record<string, unknown>;
  old: Record<string, unknown>;
}

// ─── Event Dispatch ────────────────────────────────────────────

/**
 * Wendet ein Domain Event auf die State Machine an und
 * aktualisiert den Zustand wenn die Transition akzeptiert wird.
 */
function dispatch(event: AppEvent): void {
  const store = useAppStore.getState();
  const result = transition(store.phase, event);

  if (!result.accepted) return;

  // Phase aktualisieren
  store.setPhase(result.to);

  // Kontextdaten aktualisieren
  switch (event.type) {
    case 'ASSIGNMENT_OFFERED':
      store.setPendingOffer(event.assignmentId);
      store.setActiveAssignment(event.assignmentId);
      break;

    case 'ASSIGNMENT_ACCEPTED':
      store.setPendingOffer(null);
      store.setActiveAssignment(event.assignmentId);
      break;

    case 'ASSIGNMENT_STARTED':
      store.setActiveAssignment(event.assignmentId);
      break;

    case 'ASSIGNMENT_COMPLETED':
      store.setActiveAssignment(event.assignmentId);
      break;

    case 'ASSIGNMENT_CANCELLED':
      store.setActiveAssignment(null);
      store.setActiveContract(null);
      store.setPendingOffer(null);
      store.setPendingContract(null);
      break;

    case 'CONTRACT_CREATED':
      store.setPendingContract(event.contractId);
      store.setActiveContract(event.contractId);
      break;

    case 'CONTRACT_WORKER_SIGNED':
      store.setActiveContract(event.contractId);
      break;

    case 'CONTRACT_ACTIVATED':
      store.setActiveContract(event.contractId);
      store.setPendingContract(null);
      break;

    case 'LOGOUT':
    case 'SESSION_LOST':
      // Reset durch logout() im Store
      break;
  }
}

// ─── Payload → Event Mapping ───────────────────────────────────

function mapAssignmentPayload(payload: PostgresPayload): AppEvent | null {
  const status = payload.new.status as string | undefined;
  const id = payload.new.id as string | undefined;

  if (!status || !id) return null;

  switch (status) {
    case 'offered':
      return { type: 'ASSIGNMENT_OFFERED', assignmentId: id };
    case 'accepted':
      return { type: 'ASSIGNMENT_ACCEPTED', assignmentId: id };
    case 'in_progress':
      return { type: 'ASSIGNMENT_STARTED', assignmentId: id };
    case 'completed':
      return { type: 'ASSIGNMENT_COMPLETED', assignmentId: id };
    case 'cancelled':
      return { type: 'ASSIGNMENT_CANCELLED' };
    default:
      logger.debug('realtimeCtrl', 'unmapped_assignment_status', { status });
      return null;
  }
}

function mapContractPayload(payload: PostgresPayload): AppEvent | null {
  const status = payload.new.status as string | undefined;
  const id = payload.new.id as string | undefined;

  if (!status || !id) return null;

  switch (status) {
    case 'draft':
      return { type: 'CONTRACT_CREATED', contractId: id };
    case 'signed':
      return { type: 'CONTRACT_WORKER_SIGNED', contractId: id };
    case 'active':
      return { type: 'CONTRACT_ACTIVATED', contractId: id };
    default:
      logger.debug('realtimeCtrl', 'unmapped_contract_status', { status });
      return null;
  }
}

// ─── Channel Management ────────────────────────────────────────

let activeUserId: string | null = null;

/**
 * Startet Realtime-Subscriptions für den authentifizierten Worker.
 * Idempotent — ruft unsubscribeAll() falls bereits aktiv.
 */
export function startRealtimeSubscriptions(userId: string): void {
  if (activeUserId === userId) {
    logger.debug('realtimeCtrl', 'already_subscribed', { userId });
    return;
  }

  // Alte Subscriptions aufräumen
  if (activeUserId) {
    stopRealtimeSubscriptions();
  }

  activeUserId = userId;
  logger.info('realtimeCtrl', 'starting_subscriptions', { userId });

  // Assignment-Channel: worker-spezifisch
  realtimeManager.subscribe(`assignments:worker:${userId}`, {
    table: 'assignments',
    filter: `worker_id=eq.${userId}`,
    event: '*',
    onPayload: (raw: unknown) => {
      const payload = raw as PostgresPayload;
      const event = mapAssignmentPayload(payload);
      if (event) {
        logger.info('realtimeCtrl', 'assignment_event', { type: event.type });
        dispatch(event);
      }
    },
  });

  // Contract-Channel: worker-spezifisch
  realtimeManager.subscribe(`contracts:worker:${userId}`, {
    table: 'contracts',
    filter: `worker_id=eq.${userId}`,
    event: '*',
    onPayload: (raw: unknown) => {
      const payload = raw as PostgresPayload;
      const event = mapContractPayload(payload);
      if (event) {
        logger.info('realtimeCtrl', 'contract_event', { type: event.type });
        dispatch(event);
      }
    },
  });

  // Jobs-Channel: öffentlich (nur für Feed-Updates, keine Phase-Änderung)
  realtimeManager.subscribe('jobs:public', {
    table: 'jobs',
    filter: `status=eq.published`,
    event: '*',
    onPayload: (_raw: unknown) => {
      // Jobs-Events aktualisieren nur den Feed, nicht die Phase.
      // Feed-Invalidierung wird in Step 15+ implementiert.
      logger.debug('realtimeCtrl', 'job_feed_event');
    },
  });
}

/**
 * Beendet alle Realtime-Subscriptions.
 * Wird bei Logout oder Reconnect aufgerufen.
 */
export function stopRealtimeSubscriptions(): void {
  logger.info('realtimeCtrl', 'stopping_subscriptions', { userId: activeUserId });
  realtimeManager.unsubscribeAll();
  activeUserId = null;
}

/**
 * Gibt zurück ob Subscriptions aktiv sind.
 */
export function isSubscribed(): boolean {
  return activeUserId !== null;
}

/**
 * Gibt die aktive User-ID zurück (oder null).
 */
export function getSubscribedUserId(): string | null {
  return activeUserId;
}
