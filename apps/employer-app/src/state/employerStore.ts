import { create } from 'zustand';
import { signIn, signOut, getProfile } from '../services/auth';
import { logger } from '../services/logger';

/**
 * Employer App Global States
 *
 * Employer-Phasen spiegeln den Lifecycle eines Jobs:
 * draft → published → applicants_review → assignment_offered →
 * assignment_active → contract_pending → completed
 */

export type EmployerPhase =
  | 'booting'
  | 'unauthenticated'
  | 'idle'
  | 'draft'
  | 'published'
  | 'applicants_review'
  | 'assignment_offered'
  | 'assignment_active'
  | 'contract_pending'
  | 'completed'
  | 'suspended';

export interface UserProfile {
  id: string;
  role: string;
  displayName: string | null;
}

export interface EmployerState {
  phase: EmployerPhase;
  user: { id: string; email: string } | null;
  profile: UserProfile | null;
  activeJobId: string | null;
  activeAssignmentId: string | null;
  activeContractId: string | null;
  hasPaymentCustomer: boolean;
  hasPaymentMethod: boolean;
  error: string | null;
  toastMessage: string | null;
  toastVariant: 'info' | 'success' | 'error';
  actionInFlight: boolean;

  // Actions
  boot: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  setPhase: (phase: EmployerPhase) => void;
  setActiveJob: (jobId: string | null) => void;
  setActiveAssignment: (assignmentId: string | null) => void;
  setActiveContract: (contractId: string | null) => void;
  setPaymentReady: (customer: boolean, method: boolean) => void;
  setError: (error: string | null) => void;
  showToast: (message: string, variant?: 'info' | 'success' | 'error') => void;
  hideToast: () => void;
  setActionInFlight: (inFlight: boolean) => void;
}

export const useEmployerStore = create<EmployerState>((set, get) => ({
  phase: 'booting',
  user: null,
  profile: null,
  activeJobId: null,
  activeAssignmentId: null,
  activeContractId: null,
  hasPaymentCustomer: false,
  hasPaymentMethod: false,
  error: null,
  toastMessage: null,
  toastVariant: 'info',
  actionInFlight: false,

  boot: async () => {
    const { bootstrap } = await import('../runtime/bootstrap');
    await bootstrap();
  },

  login: async (email: string, password: string) => {
    logger.info('store', 'login_start');
    try {
      const authResult = await signIn(email, password);
      const profile = await getProfile(authResult.user.id);

      if (profile.role !== 'employer') {
        await signOut();
        set({ phase: 'unauthenticated', error: 'Nur Employer-Accounts erlaubt' });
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
        activeJobId: null,
        activeAssignmentId: null,
        activeContractId: null,
        hasPaymentCustomer: false,
        hasPaymentMethod: false,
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

  setActiveJob: (jobId) => set({ activeJobId: jobId }),
  setActiveAssignment: (assignmentId) => set({ activeAssignmentId: assignmentId }),
  setActiveContract: (contractId) => set({ activeContractId: contractId }),
  setPaymentReady: (customer, method) => set({ hasPaymentCustomer: customer, hasPaymentMethod: method }),
  setError: (error) => set({ error }),
  showToast: (message, variant = 'info') => set({ toastMessage: message, toastVariant: variant }),
  hideToast: () => set({ toastMessage: null }),
  setActionInFlight: (inFlight) => set({ actionInFlight: inFlight }),
}));
