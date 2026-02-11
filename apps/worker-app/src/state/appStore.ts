import { create } from 'zustand';
import { signIn, signOut, getProfile } from '../services/auth';
import { logger } from '../services/logger';

/**
 * Blueprint Section 2.1: Worker App Global States
 *
 * Zentrale State-Verwaltung.
 * Boot-/Login-Logik ist nach src/runtime/ extrahiert (Step 14).
 * Dieser Store ist nur noch Zustandshalter + einfache Actions.
 */

export type AppPhase =
  | 'booting'
  | 'unauthenticated'
  | 'idle'
  | 'offer_pending'
  | 'contract_pending'
  | 'contract_awaiting_counter'
  | 'assigned'
  | 'working'
  | 'completed'
  | 'suspended';

export interface UserProfile {
  id: string;
  role: string;
  displayName: string | null;
}

export interface AppState {
  phase: AppPhase;
  user: { id: string; email: string } | null;
  profile: UserProfile | null;
  activeAssignmentId: string | null;
  activeContractId: string | null;
  pendingOfferId: string | null;
  pendingContractId: string | null;
  hasConnectedAccount: boolean;
  payoutsEnabled: boolean;
  error: string | null;
  toastMessage: string | null;
  toastVariant: 'info' | 'success' | 'error';
  actionInFlight: boolean;

  // Actions
  boot: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  setPhase: (phase: AppPhase) => void;
  setActiveAssignment: (assignmentId: string | null) => void;
  setActiveContract: (contractId: string | null) => void;
  setPendingOffer: (offerId: string | null) => void;
  setPendingContract: (contractId: string | null) => void;
  setPayoutStatus: (connected: boolean, enabled: boolean) => void;
  setError: (error: string | null) => void;
  showToast: (message: string, variant?: 'info' | 'success' | 'error') => void;
  hideToast: () => void;
  setActionInFlight: (inFlight: boolean) => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  phase: 'booting',
  user: null,
  profile: null,
  activeAssignmentId: null,
  activeContractId: null,
  pendingOfferId: null,
  pendingContractId: null,
  hasConnectedAccount: false,
  payoutsEnabled: false,
  error: null,
  toastMessage: null,
  toastVariant: 'info',
  actionInFlight: false,

  boot: async () => {
    // Delegiert an runtime/bootstrap.ts (Step 14.1)
    // bootstrap() liest Session, Profil, Backend-Status → setzt Phase
    const { bootstrap } = await import('../runtime/bootstrap');
    await bootstrap();
  },

  login: async (email: string, password: string) => {
    logger.info('store', 'login_start');
    try {
      const authResult = await signIn(email, password);
      const profile = await getProfile(authResult.user.id);

      if (profile.role !== 'worker') {
        await signOut();
        set({ phase: 'unauthenticated', error: 'Nur Worker-Accounts erlaubt' });
        return;
      }

      set({
        user: { id: authResult.user.id, email: authResult.user.email ?? '' },
        profile: {
          id: profile.id,
          role: profile.role,
          displayName: profile.display_name,
        },
        error: null,
      });

      // Phase-Berechnung delegiert an runtime/bootstrap.ts
      const { bootstrapAfterLogin } = await import('../runtime/bootstrap');
      await bootstrapAfterLogin(authResult.user.id);

      logger.info('store', 'login_complete');
    } catch (error) {
      logger.error('store', 'login_error', { error: String(error) });
      set({ error: String(error) });
      throw error;
    }
  },

  logout: async () => {
    logger.info('store', 'logout');
    try {
      await signOut();
    } finally {
      set({
        phase: 'unauthenticated',
        user: null,
        profile: null,
        activeAssignmentId: null,
        activeContractId: null,
        pendingOfferId: null,
        pendingContractId: null,
        hasConnectedAccount: false,
        payoutsEnabled: false,
        error: null,
        toastMessage: null,
        actionInFlight: false,
      });
    }
  },

  setPhase: (phase) => {
    logger.info('store', 'phase_change', { from: get().phase, to: phase });
    set({ phase });
  },

  setActiveAssignment: (assignmentId) => set({ activeAssignmentId: assignmentId }),
  setActiveContract: (contractId) => set({ activeContractId: contractId }),
  setPendingOffer: (offerId) => set({ pendingOfferId: offerId }),
  setPendingContract: (contractId) => set({ pendingContractId: contractId }),
  setPayoutStatus: (connected, enabled) => set({ hasConnectedAccount: connected, payoutsEnabled: enabled }),
  setError: (error) => set({ error }),
  showToast: (message, variant = 'info') => set({ toastMessage: message, toastVariant: variant }),
  hideToast: () => set({ toastMessage: null }),
  setActionInFlight: (inFlight) => set({ actionInFlight: inFlight }),
}));
