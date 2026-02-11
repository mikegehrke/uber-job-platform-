import { logger } from '../services/logger';
import type { AppPhase } from '../state';

/**
 * 14.2 — App State Machine
 *
 * Deterministische Zustandsübergänge für die Worker-App.
 * 1:1 Abbild von Blueprint Section 2.1.
 *
 * Regeln:
 * - Jede Transition muss explizit erlaubt sein
 * - Ungültige Transition → ignoriert + geloggt
 * - Kein Backend-Call hier — nur Reaktion auf Events
 */

// ─── Domain Events ─────────────────────────────────────────────

export type AppEvent =
  | { type: 'SESSION_RESTORED' }
  | { type: 'SESSION_LOST' }
  | { type: 'LOGIN_SUCCESS' }
  | { type: 'LOGOUT' }
  | { type: 'ASSIGNMENT_OFFERED'; assignmentId: string }
  | { type: 'ASSIGNMENT_ACCEPTED'; assignmentId: string }
  | { type: 'ASSIGNMENT_STARTED'; assignmentId: string }
  | { type: 'ASSIGNMENT_COMPLETED'; assignmentId: string }
  | { type: 'ASSIGNMENT_CANCELLED' }
  | { type: 'CONTRACT_CREATED'; contractId: string }
  | { type: 'CONTRACT_WORKER_SIGNED'; contractId: string }
  | { type: 'CONTRACT_ACTIVATED'; contractId: string }
  | { type: 'ACCOUNT_SUSPENDED' }
  | { type: 'RESYNC'; phase: AppPhase };

// ─── Transition Table ──────────────────────────────────────────

/**
 * Erlaubte Zustandsübergänge.
 * Key = aktuelle Phase → Set<Event.type> die zu neuer Phase führen.
 *
 * Nicht gelistet = verboten = ignoriert.
 */
const TRANSITIONS: Record<AppPhase, Partial<Record<AppEvent['type'], AppPhase>>> = {
  booting: {
    SESSION_RESTORED: 'idle', // wird durch computePhaseFromBackend überschrieben
    SESSION_LOST: 'unauthenticated',
    RESYNC: 'idle', // placeholder, wird durch payload.phase ersetzt
  },

  unauthenticated: {
    LOGIN_SUCCESS: 'idle', // wird durch bootstrapAfterLogin präzisiert
  },

  idle: {
    LOGOUT: 'unauthenticated',
    ASSIGNMENT_OFFERED: 'offer_pending',
    ACCOUNT_SUSPENDED: 'suspended',
    RESYNC: 'idle',
  },

  offer_pending: {
    LOGOUT: 'unauthenticated',
    ASSIGNMENT_ACCEPTED: 'contract_pending',
    ASSIGNMENT_CANCELLED: 'idle',
    ACCOUNT_SUSPENDED: 'suspended',
    RESYNC: 'idle',
  },

  contract_pending: {
    LOGOUT: 'unauthenticated',
    CONTRACT_WORKER_SIGNED: 'contract_awaiting_counter',
    ASSIGNMENT_CANCELLED: 'idle',
    ACCOUNT_SUSPENDED: 'suspended',
    RESYNC: 'idle',
  },

  contract_awaiting_counter: {
    LOGOUT: 'unauthenticated',
    CONTRACT_ACTIVATED: 'assigned',
    ASSIGNMENT_CANCELLED: 'idle',
    ACCOUNT_SUSPENDED: 'suspended',
    RESYNC: 'idle',
  },

  assigned: {
    LOGOUT: 'unauthenticated',
    ASSIGNMENT_STARTED: 'working',
    ASSIGNMENT_CANCELLED: 'idle',
    ACCOUNT_SUSPENDED: 'suspended',
    RESYNC: 'idle',
  },

  working: {
    LOGOUT: 'unauthenticated',
    ASSIGNMENT_COMPLETED: 'completed',
    ACCOUNT_SUSPENDED: 'suspended',
    RESYNC: 'idle',
  },

  completed: {
    LOGOUT: 'unauthenticated',
    ASSIGNMENT_OFFERED: 'offer_pending', // neuer Job sofort
    RESYNC: 'idle',
  },

  suspended: {
    LOGOUT: 'unauthenticated',
    RESYNC: 'idle', // Admin hebt Sperre auf
  },
};

// ─── Transition Function ───────────────────────────────────────

export interface TransitionResult {
  from: AppPhase;
  to: AppPhase;
  event: AppEvent['type'];
  accepted: boolean;
}

/**
 * Berechnet die nächste Phase basierend auf Current + Event.
 *
 * Pure Function — kein Seiteneffekt.
 * Der Aufrufer entscheidet, ob er das Ergebnis anwendet.
 */
export function transition(current: AppPhase, event: AppEvent): TransitionResult {
  const allowed = TRANSITIONS[current];
  let nextPhase = allowed?.[event.type];

  // RESYNC überschreibt mit Payload-Phase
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

/**
 * Prüft ob eine Transition erlaubt ist, ohne sie auszuführen.
 */
export function canTransition(current: AppPhase, eventType: AppEvent['type']): boolean {
  return TRANSITIONS[current]?.[eventType] !== undefined;
}
