import { realtimeManager } from '../services/realtime';
import { useEmployerStore } from '../state';
import { transition } from '../state/employerStateMachine';
import type { EmployerEvent } from '../state/employerStateMachine';
import { logger } from '../services/logger';

/**
 * Employer Realtime Controller
 *
 * DB-Änderung → Domain Event → State Machine → EmployerPhase
 *
 * Channels:
 * - jobs:employer:{userId} — Job status changes
 * - assignments:employer:{userId} — Assignment lifecycle (via employer's jobs)
 * - contracts:employer:{userId} — Contract lifecycle
 * - applications:employer:{userId} — New applications
 */

interface PostgresPayload {
  eventType: 'INSERT' | 'UPDATE' | 'DELETE';
  new: Record<string, unknown>;
  old: Record<string, unknown>;
}

function dispatch(event: EmployerEvent): void {
  const store = useEmployerStore.getState();
  const result = transition(store.phase, event);

  if (!result.accepted) return;

  store.setPhase(result.to);

  switch (event.type) {
    case 'JOB_CREATED':
      store.setActiveJob(event.jobId);
      break;
    case 'JOB_PUBLISHED':
      store.setActiveJob(event.jobId);
      break;
    case 'APPLICATION_RECEIVED':
      store.setActiveJob(event.jobId);
      break;
    case 'ASSIGNMENT_OFFERED':
      store.setActiveAssignment(event.assignmentId);
      break;
    case 'ASSIGNMENT_ACCEPTED':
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
      break;
    case 'CONTRACT_CREATED':
      store.setActiveContract(event.contractId);
      break;
    case 'CONTRACT_EMPLOYER_SIGNED':
      store.setActiveContract(event.contractId);
      break;
    case 'CONTRACT_ACTIVATED':
      store.setActiveContract(event.contractId);
      break;
    case 'LOGOUT':
    case 'SESSION_LOST':
      break;
  }
}

function mapAssignmentPayload(payload: PostgresPayload): EmployerEvent | null {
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

function mapContractPayload(payload: PostgresPayload): EmployerEvent | null {
  const status = payload.new.status as string | undefined;
  const id = payload.new.id as string | undefined;

  if (!status || !id) return null;

  switch (status) {
    case 'draft':
      return { type: 'CONTRACT_CREATED', contractId: id };
    case 'signed':
      return { type: 'CONTRACT_EMPLOYER_SIGNED', contractId: id };
    case 'active':
      return { type: 'CONTRACT_ACTIVATED', contractId: id };
    default:
      logger.debug('realtimeCtrl', 'unmapped_contract_status', { status });
      return null;
  }
}

function mapApplicationPayload(payload: PostgresPayload): EmployerEvent | null {
  const jobId = payload.new.job_id as string | undefined;
  if (!jobId) return null;

  if (payload.eventType === 'INSERT') {
    return { type: 'APPLICATION_RECEIVED', jobId };
  }

  return null;
}

let activeUserId: string | null = null;

export function startRealtimeSubscriptions(userId: string): void {
  if (activeUserId === userId) {
    logger.debug('realtimeCtrl', 'already_subscribed', { userId });
    return;
  }

  if (activeUserId) {
    stopRealtimeSubscriptions();
  }

  activeUserId = userId;
  logger.info('realtimeCtrl', 'starting_subscriptions', { userId });

  // Assignment-Channel: employer sieht Assignments seiner Jobs
  realtimeManager.subscribe(`assignments:employer:${userId}`, {
    table: 'assignments',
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

  // Contract-Channel
  realtimeManager.subscribe(`contracts:employer:${userId}`, {
    table: 'contracts',
    filter: `employer_id=eq.${userId}`,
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

  // Application-Channel: neue Bewerbungen
  realtimeManager.subscribe(`applications:employer:${userId}`, {
    table: 'applications',
    event: 'INSERT',
    onPayload: (raw: unknown) => {
      const payload = raw as PostgresPayload;
      const event = mapApplicationPayload(payload);
      if (event) {
        logger.info('realtimeCtrl', 'application_event', { type: event.type });
        dispatch(event);
      }
    },
  });

  // Jobs-Channel: eigene Jobs beobachten
  realtimeManager.subscribe(`jobs:employer:${userId}`, {
    table: 'jobs',
    filter: `employer_id=eq.${userId}`,
    event: '*',
    onPayload: (_raw: unknown) => {
      logger.debug('realtimeCtrl', 'job_event');
    },
  });
}

export function stopRealtimeSubscriptions(): void {
  logger.info('realtimeCtrl', 'stopping_subscriptions', { userId: activeUserId });
  realtimeManager.unsubscribeAll();
  activeUserId = null;
}

export function isSubscribed(): boolean {
  return activeUserId !== null;
}

export function getSubscribedUserId(): string | null {
  return activeUserId;
}
