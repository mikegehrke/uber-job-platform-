import { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEmployerStore } from '../../../../../src/state';
import { getSupabaseClient, callEdgeFunction } from '../../../../../src/services';
import { toErrorToast } from '../../../../../src/services/errorMapping';
import { spacing, typography, useColors } from '../../../../../src/design';
import { Card } from '../../../../../src/ui/primitives';
import { ListRow } from '../../../../../src/ui/primitives';
import { Button } from '../../../../../src/ui/primitives';
import { EmptyState } from '../../../../../src/ui/states';

/**
 * E04: Applicant List (pro Job)
 *
 * Responsibility: Alle Bewerber für einen Job anzeigen
 * Reads: applications WHERE job_id={jobId} AND status='applied'
 * Realtime: Channel applications:employer:{userId}
 */

interface Applicant {
  id: string;
  worker_id: string;
  status: string;
  created_at: string;
  worker_name: string;
}

export default function ApplicantsScreen() {
  const colors = useColors();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const actionInFlight = useEmployerStore((s) => s.actionInFlight);
  const setActionInFlight = useEmployerStore((s) => s.setActionInFlight);
  const showToast = useEmployerStore((s) => s.showToast);
  const setPhase = useEmployerStore((s) => s.setPhase);
  const setActiveAssignment = useEmployerStore((s) => s.setActiveAssignment);

  const [applicants, setApplicants] = useState<Applicant[]>([]);

  const fetchApplicants = useCallback(async () => {
    try {
      const supabase = getSupabaseClient();
      const { data, error } = await supabase
        .from('applications')
        .select('id, worker_id, status, created_at, profiles!applications_worker_id_fkey(display_name)')
        .eq('job_id', id)
        .eq('status', 'applied')
        .order('created_at', { ascending: false });
      if (error) throw error;
      const mapped = (data ?? []).map((a: Record<string, unknown>) => ({
        id: a.id as string,
        worker_id: a.worker_id as string,
        status: a.status as string,
        created_at: a.created_at as string,
        worker_name: ((a.profiles as Record<string, unknown>)?.display_name as string) ?? 'Worker',
      }));
      setApplicants(mapped);
    } catch {
      showToast('Bewerber konnten nicht geladen werden', 'error');
    }
  }, [id, showToast]);

  useEffect(() => { fetchApplicants(); }, [fetchApplicants]);

  const handleOffer = useCallback(async (workerId: string) => {
    if (actionInFlight) return;
    setActionInFlight(true);
    try {
      const result = await callEdgeFunction<{ id: string }>({
        functionName: 'assignments/offer',
        body: { jobId: id, workerId },
      });
      setActiveAssignment(result.id);
      setPhase('assignment_offered');
      showToast('Angebot gesendet', 'success');
      await fetchApplicants();
    } catch (err) {
      const toast = toErrorToast(err);
      showToast(toast.message, toast.variant === 'warning' ? 'info' : toast.variant);
    } finally {
      setActionInFlight(false);
    }
  }, [actionInFlight, setActionInFlight, showToast, id, setActiveAssignment, setPhase, fetchApplicants]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[typography.title, { color: colors.textPrimary, padding: spacing.lg, paddingBottom: spacing.sm }]}>
        Bewerber
      </Text>
      <Text style={[typography.caption, { color: colors.textMuted, paddingHorizontal: spacing.lg, fontFamily: 'monospace', marginBottom: spacing.md }]}>
        Job: {id}
      </Text>

      <FlatList
        data={applicants}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <Card variant="flat" style={styles.cardSpacing}>
            <ListRow
              title={item.worker_name}
              subtitle={`Beworben: ${new Date(item.created_at).toLocaleDateString('de-DE')}`}
              onPress={() => router.push(`/(tabs)/jobs/${id}/applicants/${item.id}`)}
              trailing={
                <Button
                  label="Anbieten"
                  onPress={() => handleOffer(item.worker_id)}
                  variant="primary"
                  size="sm"
                  disabled={actionInFlight}
                />
              }
            />
          </Card>
        )}
        ListEmptyComponent={
          <EmptyState
            title="Noch keine Bewerber"
            message="Warte auf Bewerbungen"
          />
        }
        contentContainerStyle={styles.list}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  list: { padding: spacing.lg, flexGrow: 1 },
  cardSpacing: { marginBottom: spacing.md },
});
