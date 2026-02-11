import type { EmployerPhase } from '../state';

/**
 * Employer Phase Router
 *
 * Pure Function: EmployerPhase → Route
 *
 * Route Map:
 * EmployerPhase               → Route
 * ───────────────────────────────────────────
 * booting                     → null
 * unauthenticated             → /auth
 * idle                        → /(tabs)/jobs
 * draft                       → /(tabs)/jobs
 * published                   → /(tabs)/jobs
 * applicants_review           → /(tabs)/jobs
 * assignment_offered          → /modal/offer
 * assignment_active           → /(tabs)/activity
 * contract_pending            → /modal/contract
 * completed                   → /(tabs)/activity
 * suspended                   → /modal/suspended
 */

const PHASE_ROUTES: Record<EmployerPhase, string | null> = {
  booting: null,
  unauthenticated: '/auth',
  idle: '/(tabs)/jobs',
  draft: '/(tabs)/jobs',
  published: '/(tabs)/jobs',
  applicants_review: '/(tabs)/jobs',
  assignment_offered: '/modal/offer',
  assignment_active: '/(tabs)/activity',
  contract_pending: '/modal/contract',
  completed: '/(tabs)/activity',
  suspended: '/modal/suspended',
};

export function getRouteForPhase(phase: EmployerPhase): string | null {
  return PHASE_ROUTES[phase];
}

type RouteGroup = 'auth' | 'tabs' | 'modal' | 'other';

function detectGroup(segments: string[]): RouteGroup {
  const first = segments[0];
  if (first === 'auth' || first === 'signup' || first === 'reset-password') return 'auth';
  if (first === '(tabs)') return 'tabs';
  if (first === 'modal') return 'modal';
  return 'other';
}

export function computeRedirect(phase: EmployerPhase, segments: string[]): string | null {
  if (phase === 'booting') return null;

  const currentGroup = detectGroup(segments);
  const targetRoute = PHASE_ROUTES[phase];

  if (!targetRoute) return null;

  if (phase === 'unauthenticated') {
    return currentGroup !== 'auth' ? targetRoute : null;
  }

  if (currentGroup === 'auth') {
    return targetRoute;
  }

  if (isBlockingPhase(phase)) {
    return currentGroup !== 'modal' ? targetRoute : null;
  }

  if (currentGroup === 'modal') {
    return targetRoute;
  }

  return null;
}

const BLOCKING_PHASES: ReadonlySet<EmployerPhase> = new Set([
  'assignment_offered',
  'contract_pending',
  'suspended',
]);

export function isBlockingPhase(phase: EmployerPhase): boolean {
  return BLOCKING_PHASES.has(phase);
}

const TAB_PHASES: ReadonlySet<EmployerPhase> = new Set([
  'idle',
  'draft',
  'published',
  'applicants_review',
  'assignment_active',
  'completed',
]);

export function isTabPhase(phase: EmployerPhase): boolean {
  return TAB_PHASES.has(phase);
}

export function canNavigateFreely(phase: EmployerPhase): boolean {
  return isTabPhase(phase);
}
