import type { AppPhase } from '../state';

/**
 * 14.4 — Phase Router
 *
 * Zentrale, zustandsgetriebene Navigation.
 * Pure Function: AppPhase → Route
 *
 * Wird von app/_layout.tsx konsumiert.
 * Kein Screen entscheidet über seine eigene Sichtbarkeit.
 *
 * Route Map (1:1 Blueprint Section 3.1):
 *
 * AppPhase                    → Route
 * ─────────────────────────────────────────────
 * booting                     → null (Slot leer)
 * unauthenticated             → /auth
 * idle                        → /(tabs)/jobs
 * offer_pending               → /modal/offer
 * contract_pending             → /modal/contract
 * contract_awaiting_counter    → /modal/contract-waiting
 * assigned                    → /(tabs)/activity
 * working                     → /(tabs)/activity
 * completed                   → /(tabs)/activity
 * suspended                   → /modal/suspended
 */

// ─── Route Resolution ──────────────────────────────────────────

const PHASE_ROUTES: Record<AppPhase, string | null> = {
  booting: null,
  unauthenticated: '/auth',
  idle: '/(tabs)/jobs',
  offer_pending: '/modal/offer',
  contract_pending: '/modal/contract',
  contract_awaiting_counter: '/modal/contract-waiting',
  assigned: '/(tabs)/activity',
  working: '/(tabs)/activity',
  completed: '/(tabs)/activity',
  suspended: '/modal/suspended',
};

/**
 * Gibt die Ziel-Route für eine Phase zurück.
 * null = kein Redirect (booting).
 */
export function getRouteForPhase(phase: AppPhase): string | null {
  return PHASE_ROUTES[phase];
}

// ─── Redirect Logic ────────────────────────────────────────────

/**
 * Route-Gruppen für Segment-Erkennung.
 */
type RouteGroup = 'auth' | 'tabs' | 'modal' | 'other';

function detectGroup(segments: string[]): RouteGroup {
  const first = segments[0];
  if (first === 'auth' || first === 'signup' || first === 'reset-password') return 'auth';
  if (first === '(tabs)') return 'tabs';
  if (first === 'modal') return 'modal';
  return 'other';
}

/**
 * Berechnet ob ein Redirect nötig ist und welche Ziel-Route.
 *
 * Returns:
 * - null → kein Redirect nötig (User ist in korrekter Gruppe)
 * - string → Ziel-Route für router.replace()
 *
 * Entscheidungslogik:
 * 1. booting → nie redirecten
 * 2. unauthenticated + nicht in auth → redirect
 * 3. authenticated + in auth → redirect
 * 4. blocking phase + nicht in modal → redirect
 * 5. nicht-blocking + in modal → redirect zurück zu tabs
 */
export function computeRedirect(phase: AppPhase, segments: string[]): string | null {
  // Booting: nichts tun
  if (phase === 'booting') return null;

  const currentGroup = detectGroup(segments);
  const targetRoute = PHASE_ROUTES[phase];

  if (!targetRoute) return null;

  // Unauthenticated: muss in auth sein
  if (phase === 'unauthenticated') {
    return currentGroup !== 'auth' ? targetRoute : null;
  }

  // Authenticated aber noch in auth: raus
  if (currentGroup === 'auth') {
    return targetRoute;
  }

  // Blocking Phase: muss in modal sein
  if (isBlockingPhase(phase)) {
    return currentGroup !== 'modal' ? targetRoute : null;
  }

  // Nicht-blocking aber in modal: zurück zu tabs
  if (currentGroup === 'modal') {
    return targetRoute;
  }

  // Alles ok — kein Redirect nötig
  return null;
}

// ─── Phase Classification ──────────────────────────────────────

const BLOCKING_PHASES: ReadonlySet<AppPhase> = new Set([
  'offer_pending',
  'contract_pending',
  'contract_awaiting_counter',
  'suspended',
]);

export function isBlockingPhase(phase: AppPhase): boolean {
  return BLOCKING_PHASES.has(phase);
}

const TAB_PHASES: ReadonlySet<AppPhase> = new Set([
  'idle',
  'assigned',
  'working',
  'completed',
]);

export function isTabPhase(phase: AppPhase): boolean {
  return TAB_PHASES.has(phase);
}

/**
 * Prüft ob der User frei navigieren darf (kein Blocking).
 */
export function canNavigateFreely(phase: AppPhase): boolean {
  return isTabPhase(phase);
}
