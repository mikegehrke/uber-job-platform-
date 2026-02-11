import { logger } from '../services/logger';
import { restoreSessionFromStore } from './session';
import { computePhaseFromBackend } from './appPhase';
import { useAppStore } from '../state';
import { isEnabled } from '../services/featureFlags';
import { registerPushToken } from '../services/pushToken';
import { setSentryUser, addBreadcrumb } from '../services/sentry';

/**
 * 14.1 — App Bootstrap
 *
 * Deterministische Startsequenz:
 * 1. Token aus SecureStore laden
 * 2. User validieren (Supabase getUser)
 * 3. Profil laden + Rolle prüfen
 * 4. Backend-Status abfragen → AppPhase berechnen
 *
 * Ergebnis: App befindet sich in exakt einer Phase.
 * Kein Race-Condition, kein halber State.
 */
export async function bootstrap(): Promise<void> {
  const { setPhase, setPendingOffer, setPendingContract } = useAppStore.getState();

  logger.info('bootstrap', 'start');

  // 1. Session restore
  const sessionResult = await restoreSessionFromStore();

  if (!sessionResult) {
    logger.info('bootstrap', 'no_session');
    setPhase('unauthenticated');
    return;
  }

  const { user, profile } = sessionResult;

  // 2. Role guard
  if (profile.role !== 'worker') {
    logger.warn('bootstrap', 'wrong_role', { role: profile.role });
    setPhase('suspended');
    useAppStore.setState({ error: 'Account ist kein Worker-Account' });
    return;
  }

  // 3. Hydrate user + profile into store
  useAppStore.setState({
    user: { id: user.id, email: user.email ?? '' },
    profile: {
      id: profile.id,
      role: profile.role,
      displayName: profile.display_name,
    },
    error: null,
  });

  setSentryUser(user.id);
  addBreadcrumb('lifecycle', 'bootstrap_session_restored', { userId: user.id });

  // 4. Compute phase from backend state
  const phaseResult = await computePhaseFromBackend(user.id);

  useAppStore.setState({
    phase: phaseResult.phase,
    activeAssignmentId: phaseResult.activeAssignmentId,
    activeContractId: phaseResult.activeContractId,
    pendingOfferId: phaseResult.pendingOfferId,
    pendingContractId: phaseResult.pendingContractId,
  });

  logger.info('bootstrap', 'complete', {
    phase: phaseResult.phase,
    userId: user.id,
    assignmentId: phaseResult.activeAssignmentId,
  });
  addBreadcrumb('lifecycle', 'bootstrap_complete', { phase: phaseResult.phase });

  // Push token registration (fire-and-forget)
  if (isEnabled('enableNotifications')) {
    registerPushToken(user.id).catch((err) => {
      logger.warn('bootstrap', 'push_token_failed', { error: String(err) });
    });
  }
}

/**
 * Post-login bootstrap — gleiche Logik, aber User ist bereits authentifiziert.
 * Wird nach erfolgreichem signIn aufgerufen.
 */
export async function bootstrapAfterLogin(userId: string): Promise<void> {
  logger.info('bootstrap', 'post_login_start');
  setSentryUser(userId);
  addBreadcrumb('lifecycle', 'post_login_bootstrap', { userId });

  const phaseResult = await computePhaseFromBackend(userId);

  useAppStore.setState({
    phase: phaseResult.phase,
    activeAssignmentId: phaseResult.activeAssignmentId,
    activeContractId: phaseResult.activeContractId,
    pendingOfferId: phaseResult.pendingOfferId,
    pendingContractId: phaseResult.pendingContractId,
  });

  logger.info('bootstrap', 'post_login_complete', { phase: phaseResult.phase });

  // Push token registration (fire-and-forget)
  if (isEnabled('enableNotifications')) {
    registerPushToken(userId).catch((err) => {
      logger.warn('bootstrap', 'push_token_failed', { error: String(err) });
    });
  }
}
