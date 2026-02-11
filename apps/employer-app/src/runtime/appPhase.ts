import { getSupabaseClient } from '../services/supabase';
import { logger } from '../services/logger';
import type { EmployerPhase } from '../state';

/**
 * Employer AppPhase Computation
 *
 * Liest Backend-Status und berechnet deterministische Phase.
 *
 * Mapping:
 * job.status    | assignment.status | contract.status | EmployerPhase
 * ──────────────────────────────────────────────────────────────────────
 * draft         | -                 | -               | draft
 * published     | -                 | -               | published
 * published     | (applications)    | -               | applicants_review
 * *             | offered           | -               | assignment_offered
 * *             | accepted          | draft/signed    | contract_pending
 * *             | accepted/in_prog  | active          | assignment_active
 * *             | completed         | *               | completed
 * (suspended)   | -                 | -               | suspended
 */

export interface PhaseResult {
  phase: EmployerPhase;
  activeJobId: string | null;
  activeAssignmentId: string | null;
  activeContractId: string | null;
}

export async function computePhaseFromBackend(userId: string): Promise<PhaseResult> {
  const supabase = getSupabaseClient();

  const empty: PhaseResult = {
    phase: 'idle',
    activeJobId: null,
    activeAssignmentId: null,
    activeContractId: null,
  };

  try {
    // 1. Aktive Assignments prüfen (Employer-Perspektive via Job)
    const { data: assignments, error: aErr } = await supabase
      .from('assignments')
      .select('id, status, job_id, worker_id')
      .in('status', ['offered', 'accepted', 'in_progress'])
      .order('created_at', { ascending: false })
      .limit(1);

    if (aErr) {
      logger.error('appPhase', 'assignment_fetch_failed', { error: String(aErr) });
      return empty;
    }

    // Filter by employer's jobs
    const { data: employerJobs } = await supabase
      .from('jobs')
      .select('id')
      .eq('employer_id', userId);

    const employerJobIds = new Set((employerJobs ?? []).map((j: { id: string }) => j.id));
    const assignment = assignments?.find((a: { job_id: string }) => employerJobIds.has(a.job_id)) ?? null;

    if (assignment) {
      // Contract für dieses Assignment
      const { data: contracts } = await supabase
        .from('contracts')
        .select('id, status')
        .eq('job_id', assignment.job_id)
        .in('status', ['draft', 'signed', 'active'])
        .limit(1);

      const contract = contracts?.[0] ?? null;

      const result: PhaseResult = {
        phase: 'idle',
        activeJobId: assignment.job_id as string,
        activeAssignmentId: assignment.id as string,
        activeContractId: contract?.id ?? null,
      };

      switch (assignment.status) {
        case 'offered':
          result.phase = 'assignment_offered';
          break;
        case 'accepted':
          if (!contract || contract.status === 'draft' || contract.status === 'signed') {
            result.phase = 'contract_pending';
          } else if (contract.status === 'active') {
            result.phase = 'assignment_active';
          }
          break;
        case 'in_progress':
          result.phase = 'assignment_active';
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
    }

    // 2. Completed assignments prüfen
    const { data: completed } = await supabase
      .from('assignments')
      .select('id, job_id')
      .eq('status', 'completed')
      .order('updated_at', { ascending: false })
      .limit(1);

    const completedAssignment = completed?.find((a: { job_id: string }) => employerJobIds.has(a.job_id)) ?? null;
    if (completedAssignment) {
      return {
        phase: 'completed',
        activeJobId: completedAssignment.job_id as string,
        activeAssignmentId: completedAssignment.id as string,
        activeContractId: null,
      };
    }

    // 3. Prüfe Jobs (draft, published, mit applications)
    const { data: jobs, error: jErr } = await supabase
      .from('jobs')
      .select('id, status')
      .eq('employer_id', userId)
      .in('status', ['draft', 'published'])
      .order('created_at', { ascending: false })
      .limit(1);

    if (jErr) {
      logger.error('appPhase', 'jobs_fetch_failed', { error: String(jErr) });
      return empty;
    }

    const activeJob = jobs?.[0] ?? null;

    if (activeJob) {
      if (activeJob.status === 'draft') {
        return { ...empty, phase: 'draft', activeJobId: activeJob.id };
      }

      if (activeJob.status === 'published') {
        // Prüfe ob Applications vorhanden
        const { data: apps } = await supabase
          .from('applications')
          .select('id')
          .eq('job_id', activeJob.id)
          .eq('status', 'applied')
          .limit(1);

        if (apps && apps.length > 0) {
          return { ...empty, phase: 'applicants_review', activeJobId: activeJob.id };
        }

        return { ...empty, phase: 'published', activeJobId: activeJob.id };
      }
    }

    return empty;
  } catch (error) {
    logger.error('appPhase', 'compute_failed', { error: String(error) });
    return empty;
  }
}
