import { logger } from '../services/logger';
import { restoreSessionFromStore } from './session';
import { computePhaseFromBackend } from './appPhase';
import { useEmployerStore } from '../state';
import { isEnabled } from '../services/featureFlags';
import { registerPushToken } from '../services/pushToken';
import { setSentryUser, addBreadcrumb } from '../services/sentry';

/**
 * Employer App Bootstrap
 *
 * Deterministische Startsequenz:
 * 1. Token aus SecureStore laden
 * 2. User validieren (Supabase getUser)
 * 3. Profil laden + Rolle prüfen
 * 4. Backend-Status abfragen → EmployerPhase berechnen
 */
export async function bootstrap(): Promise<void> {
  const { setPhase } = useEmployerStore.getState();

  logger.info('bootstrap', 'start');

  const sessionResult = await restoreSessionFromStore();

  if (!sessionResult) {
    logger.info('bootstrap', 'no_session');
    setPhase('unauthenticated');
    return;
  }

  const { user, profile } = sessionResult;

  if (profile.role !== 'employer') {
    logger.warn('bootstrap', 'wrong_role', { role: profile.role });
    setPhase('suspended');
    useEmployerStore.setState({ error: 'Account ist kein Employer-Account' });
    return;
  }

  useEmployerStore.setState({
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

  const phaseResult = await computePhaseFromBackend(user.id);

  useEmployerStore.setState({
    phase: phaseResult.phase,
    activeJobId: phaseResult.activeJobId,
    activeAssignmentId: phaseResult.activeAssignmentId,
    activeContractId: phaseResult.activeContractId,
  });

  logger.info('bootstrap', 'complete', {
    phase: phaseResult.phase,
    userId: user.id,
    jobId: phaseResult.activeJobId,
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
 * Post-login bootstrap
 */
export async function bootstrapAfterLogin(userId: string): Promise<void> {
  logger.info('bootstrap', 'post_login_start');
  setSentryUser(userId);
  addBreadcrumb('lifecycle', 'post_login_bootstrap', { userId });

  const phaseResult = await computePhaseFromBackend(userId);

  useEmployerStore.setState({
    phase: phaseResult.phase,
    activeJobId: phaseResult.activeJobId,
    activeAssignmentId: phaseResult.activeAssignmentId,
    activeContractId: phaseResult.activeContractId,
  });

  logger.info('bootstrap', 'post_login_complete', { phase: phaseResult.phase });

  // Push token registration (fire-and-forget)
  if (isEnabled('enableNotifications')) {
    registerPushToken(userId).catch((err) => {
      logger.warn('bootstrap', 'push_token_failed', { error: String(err) });
    });
  }
}
