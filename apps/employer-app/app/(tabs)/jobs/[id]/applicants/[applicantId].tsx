import { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEmployerStore } from '../../../../../src/state';
import { getSupabaseClient, callEdgeFunction } from '../../../../../src/services';
import { toErrorToast } from '../../../../../src/services/errorMapping';
import { spacing, typography, useColors } from '../../../../../src/design';
import { Card } from '../../../../../src/ui/primitives';
import { Button } from '../../../../../src/ui/primitives';
import { Badge } from '../../../../../src/ui/primitives';
import { ErrorBoundary } from '../../../../../src/ui/states/ErrorBoundary';

/**
 * E05: Applicant Detail
 *
 * Responsibility: Worker-Details + Offer-Button
 * Reads: profiles WHERE id=workerId, applications WHERE id=applicationId
 * Writes: Edge Function assignments/offer
 */
export default function ApplicantDetailScreen() {
  return (
    <ErrorBoundary screen="ApplicantDetail">
      <ApplicantDetailContent />
    </ErrorBoundary>
  );
}

interface ApplicationDetail {
  id: string;
  worker_id: string;
  job_id: string;
  status: string;
  worker_name: string;
}

function ApplicantDetailContent() {
  const colors = useColors();
  const router = useRouter();
  const { id, applicantId } = useLocalSearchParams<{ id: string; applicantId: string }>();
  const actionInFlight = useEmployerStore((s) => s.actionInFlight);
  const setActionInFlight = useEmployerStore((s) => s.setActionInFlight);
  const showToast = useEmployerStore((s) => s.showToast);
  const setPhase = useEmployerStore((s) => s.setPhase);
  const setActiveAssignment = useEmployerStore((s) => s.setActiveAssignment);

  const [application, setApplication] = useState<ApplicationDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const fetch = async () => {
      try {
        const supabase = getSupabaseClient();
        const { data, error } = await supabase
          .from('applications')
          .select('id, worker_id, job_id, status, profiles!applications_worker_id_fkey(display_name)')
          .eq('id', applicantId)
          .single();
        if (error) throw error;
        if (!cancelled) {
          const d = data as Record<string, unknown>;
          setApplication({
            id: d.id as string,
            worker_id: d.worker_id as string,
            job_id: d.job_id as string,
            status: d.status as string,
            worker_name: ((d.profiles as Record<string, unknown>)?.display_name as string) ?? 'Worker',
          });
        }
      } catch {
        if (!cancelled) showToast('Bewerbung konnte nicht geladen werden', 'error');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetch();
    return () => { cancelled = true; };
  }, [applicantId, showToast]);

  const handleOffer = useCallback(async () => {
    if (actionInFlight || !application) return;
    setActionInFlight(true);
    try {
      const result = await callEdgeFunction<{ id: string }>({
        functionName: 'assignments/offer',
        body: { jobId: application.job_id, workerId: application.worker_id },
      });
      setActiveAssignment(result.id);
      setPhase('assignment_offered');
      showToast('Angebot gesendet', 'success');
      router.back();
    } catch (err) {
      const toast = toErrorToast(err);
      showToast(toast.message, toast.variant === 'warning' ? 'info' : toast.variant);
    } finally {
      setActionInFlight(false);
    }
  }, [actionInFlight, setActionInFlight, showToast, application, setActiveAssignment, setPhase, router]);

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      <Text style={[typography.title, { color: colors.textPrimary, marginBottom: spacing.sm }]}>
        Bewerber-Detail
      </Text>
      <Text style={[typography.caption, { color: colors.textMuted, fontFamily: 'monospace', marginBottom: spacing.xl }]}>
        ID: {applicantId}
      </Text>

      <Card variant="flat" style={styles.cardSpacing}>
        <View style={styles.statusRow}>
          <Text style={[typography.caption, { color: colors.textSecondary }]}>Status</Text>
          <Badge label="Beworben" variant="accent" />
        </View>
      </Card>

      <Card variant="flat" style={styles.cardSpacing}>
        <Text style={[typography.caption, { color: colors.textSecondary, marginBottom: spacing.xs }]}>
          Profil
        </Text>
        {loading ? (
          <Text style={[typography.body, { color: colors.textSecondary }]}>Laden…</Text>
        ) : application ? (
          <Text style={[typography.body, { color: colors.textPrimary }]}>{application.worker_name}</Text>
        ) : (
          <Text style={[typography.body, { color: colors.textSecondary }]}>Nicht gefunden.</Text>
        )}
      </Card>

      <View style={styles.actionArea}>
        <Button
          label="Job anbieten"
          onPress={handleOffer}
          variant="primary"
          size="lg"
          loading={actionInFlight}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing['3xl'] },
  cardSpacing: { marginBottom: spacing.md },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  actionArea: { marginTop: spacing.xl },
});
