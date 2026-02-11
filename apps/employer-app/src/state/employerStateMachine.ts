import { logger } from '../services/logger';
import type { EmployerPhase } from '../state';

/**
 * Employer State Machine
 *
 * Deterministische Zustandsübergänge für die Employer-App.
 * Spiegelt Worker-Pattern, aber mit Employer-Flows.
 */

export type EmployerEvent =
  | { type: 'SESSION_RESTORED' }
  | { type: 'SESSION_LOST' }
  | { type: 'LOGIN_SUCCESS' }
  | { type: 'LOGOUT' }
  | { type: 'JOB_CREATED'; jobId: string }
  | { type: 'JOB_PUBLISHED'; jobId: string }
  | { type: 'APPLICATION_RECEIVED'; jobId: string }
  | { type: 'ASSIGNMENT_OFFERED'; assignmentId: string }
  | { type: 'ASSIGNMENT_ACCEPTED'; assignmentId: string }
  | { type: 'ASSIGNMENT_STARTED'; assignmentId: string }
  | { type: 'ASSIGNMENT_COMPLETED'; assignmentId: string }
  | { type: 'ASSIGNMENT_CANCELLED' }
  | { type: 'CONTRACT_CREATED'; contractId: string }
  | { type: 'CONTRACT_EMPLOYER_SIGNED'; contractId: string }
  | { type: 'CONTRACT_ACTIVATED'; contractId: string }
  | { type: 'COMPLETION_CONFIRMED' }
  | { type: 'ACCOUNT_SUSPENDED' }
  | { type: 'RESYNC'; phase: EmployerPhase };

const TRANSITIONS: Record<EmployerPhase, Partial<Record<EmployerEvent['type'], EmployerPhase>>> = {
  booting: {
    SESSION_RESTORED: 'idle',
    SESSION_LOST: 'unauthenticated',
    RESYNC: 'idle',
  },

  unauthenticated: {
    LOGIN_SUCCESS: 'idle',
  },

  idle: {
    LOGOUT: 'unauthenticated',
    JOB_CREATED: 'draft',
    ACCOUNT_SUSPENDED: 'suspended',
    RESYNC: 'idle',
  },

  draft: {
    LOGOUT: 'unauthenticated',
    JOB_PUBLISHED: 'published',
    ACCOUNT_SUSPENDED: 'suspended',
    RESYNC: 'idle',
  },

  published: {
    LOGOUT: 'unauthenticated',
    APPLICATION_RECEIVED: 'applicants_review',
    ACCOUNT_SUSPENDED: 'suspended',
    RESYNC: 'idle',
  },

  applicants_review: {
    LOGOUT: 'unauthenticated',
    ASSIGNMENT_OFFERED: 'assignment_offered',
    ACCOUNT_SUSPENDED: 'suspended',
    RESYNC: 'idle',
  },

  assignment_offered: {
    LOGOUT: 'unauthenticated',
    ASSIGNMENT_ACCEPTED: 'contract_pending',
    ASSIGNMENT_CANCELLED: 'applicants_review',
    ACCOUNT_SUSPENDED: 'suspended',
    RESYNC: 'idle',
  },

  assignment_active: {
    LOGOUT: 'unauthenticated',
    ASSIGNMENT_COMPLETED: 'completed',
    ACCOUNT_SUSPENDED: 'suspended',
    RESYNC: 'idle',
  },

  contract_pending: {
    LOGOUT: 'unauthenticated',
    CONTRACT_ACTIVATED: 'assignment_active',
    ASSIGNMENT_CANCELLED: 'applicants_review',
    ACCOUNT_SUSPENDED: 'suspended',
    RESYNC: 'idle',
  },

  completed: {
    LOGOUT: 'unauthenticated',
    COMPLETION_CONFIRMED: 'idle',
    RESYNC: 'idle',
  },

  suspended: {
    LOGOUT: 'unauthenticated',
    RESYNC: 'idle',
  },
};

export interface TransitionResult {
  from: EmployerPhase;
  to: EmployerPhase;
  event: EmployerEvent['type'];
  accepted: boolean;
}

export function transition(current: EmployerPhase, event: EmployerEvent): TransitionResult {
  const allowed = TRANSITIONS[current];
  let nextPhase = allowed?.[event.type];

  if (event.type === 'RESYNC' && 'phase' in event) {
    nextPhase = event.phase;
  }

  if (nextPhase === undefined) {
    logger.warn('stateMachine', 'transition_rejected', {
      from: current,
      event: event.type,
    });
    return { from: current, to: current, event: event.type, accepted: false };
  }

  logger.info('stateMachine', 'transition_accepted', {
    from: current,
    to: nextPhase,
    event: event.type,
  });

  return { from: current, to: nextPhase, event: event.type, accepted: true };
}

export function canTransition(current: EmployerPhase, eventType: EmployerEvent['type']): boolean {
  return TRANSITIONS[current]?.[eventType] !== undefined;
}
