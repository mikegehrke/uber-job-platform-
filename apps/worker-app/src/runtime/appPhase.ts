import { getSupabaseClient } from '../services/supabase';
import { logger } from '../services/logger';
import type { AppPhase } from '../state';

/**
 * 14.1 — AppPhase Computation
 *
 * Einzige Quelle für die initiale AppPhase.
 * Liest Backend-Status und berechnet deterministische Phase.
 *
 * Mapping (1:1 Blueprint Section 2.1):
 *
 * assignment.status | contract.status | AppPhase
 * ───────────────────────────────────────────────────
 * (keine)           | -               | idle
 * offered           | -               | offer_pending
 * accepted          | draft           | contract_pending
 * accepted          | signed          | contract_awaiting_counter
 * accepted          | active          | assigned
 * in_progress       | active          | working
 * completed         | *               | completed
 * (suspended flag)  | -               | suspended
 */

export interface PhaseResult {
  phase: AppPhase;
  activeAssignmentId: string | null;
  activeContractId: string | null;
  pendingOfferId: string | null;
  pendingContractId: string | null;
}

export async function computePhaseFromBackend(userId: string): Promise<PhaseResult> {
  const supabase = getSupabaseClient();

  const empty: PhaseResult = {
    phase: 'idle',
    activeAssignmentId: null,
    activeContractId: null,
    pendingOfferId: null,
    pendingContractId: null,
  };

  try {
    // 1. Aktive Assignments abholen (neueste zuerst)
    const { data: assignments, error: aErr } = await supabase
      .from('assignments')
      .select('id, status, job_id')
      .eq('worker_id', userId)
      .in('status', ['offered', 'accepted', 'in_progress'])
      .order('created_at', { ascending: false })
      .limit(1);

    if (aErr) {
      logger.error('appPhase', 'assignment_fetch_failed', { error: String(aErr) });
      return empty;
    }

    const assignment = assignments?.[0];

    if (!assignment) {
      // Prüfe ob kürzlich abgeschlossen
      const { data: completed } = await supabase
        .from('assignments')
        .select('id')
        .eq('worker_id', userId)
        .eq('status', 'completed')
        .order('updated_at', { ascending: false })
        .limit(1);

      if (completed?.[0]) {
        return { ...empty, phase: 'completed', activeAssignmentId: completed[0].id };
      }

      return empty;
    }

    // 2. Contract für dieses Assignment
    const { data: contracts, error: cErr } = await supabase
      .from('contracts')
      .select('id, status')
      .eq('job_id', assignment.job_id)
      .eq('worker_id', userId)
      .in('status', ['draft', 'signed', 'active'])
      .limit(1);

    if (cErr) {
      logger.error('appPhase', 'contract_fetch_failed', { error: String(cErr) });
    }

    const contract = contracts?.[0] ?? null;

    // 3. Phase berechnen
    const result: PhaseResult = {
      phase: 'idle',
      activeAssignmentId: assignment.id,
      activeContractId: contract?.id ?? null,
      pendingOfferId: null,
      pendingContractId: null,
    };

    switch (assignment.status) {
      case 'offered':
        result.phase = 'offer_pending';
        result.pendingOfferId = assignment.id;
        break;

      case 'accepted':
        if (!contract || contract.status === 'draft') {
          result.phase = 'contract_pending';
          result.pendingContractId = contract?.id ?? null;
        } else if (contract.status === 'signed') {
          result.phase = 'contract_awaiting_counter';
          result.pendingContractId = contract.id;
        } else if (contract.status === 'active') {
          result.phase = 'assigned';
        }
        break;

      case 'in_progress':
        result.phase = 'working';
        break;

      default:
        result.phase = 'idle';
    }

    logger.info('appPhase', 'computed', {
      phase: result.phase,
      assignmentStatus: assignment.status,
      contractStatus: contract?.status ?? 'none',
    });

    return result;
  } catch (error) {
    logger.error('appPhase', 'compute_failed', { error: String(error) });
    return empty;
  }
}
