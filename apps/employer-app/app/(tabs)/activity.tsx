import { useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useEmployerStore } from '../../src/state';
import { callEdgeFunction } from '../../src/services';
import { toErrorToast } from '../../src/services/errorMapping';
import { spacing, typography, useColors } from '../../src/design';
import { Card } from '../../src/ui/primitives';
import { Badge } from '../../src/ui/primitives';
import { Button } from '../../src/ui/primitives';
import { EmptyState } from '../../src/ui/states';

/**
 * E07: Activity — Active Assignment Monitor + Completion Flow
 *
 * Responsibility: Laufende Assignments, Completion bestätigen
 * Reads: assignments WHERE employer_id=me AND status IN('active','pending_completion')
 * Realtime: Channel assignments:employer:{userId}
 */
export default function ActivityScreen() {
  const colors = useColors();
  const phase = useEmployerStore((s) => s.phase);
  const activeAssignmentId = useEmployerStore((s) => s.activeAssignmentId);
  const activeJobId = useEmployerStore((s) => s.activeJobId);
  const actionInFlight = useEmployerStore((s) => s.actionInFlight);
  const setActionInFlight = useEmployerStore((s) => s.setActionInFlight);
  const showToast = useEmployerStore((s) => s.showToast);
  const setPhase = useEmployerStore((s) => s.setPhase);

  const handleConfirmCompletion = useCallback(async () => {
    if (actionInFlight || !activeAssignmentId) return;
    setActionInFlight(true);
    try {
      await callEdgeFunction({
        functionName: 'assignments/complete',
        body: { assignmentId: activeAssignmentId },
      });
      setPhase('completed');
      showToast('Abschluss bestätigt', 'success');
    } catch (err) {
      const toast = toErrorToast(err);
      showToast(toast.message, toast.variant === 'warning' ? 'info' : toast.variant);
    } finally {
      setActionInFlight(false);
    }
  }, [actionInFlight, setActionInFlight, showToast, activeAssignmentId, setPhase]);

  if (phase !== 'assignment_active' && phase !== 'completed') {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <EmptyState
          title="Keine Aktivität"
          message="Es läuft aktuell kein Assignment"
        />
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      <Text style={[typography.title, { color: colors.textPrimary, marginBottom: spacing.md }]}>
        Aktivität
      </Text>

      {phase === 'assignment_active' && (
        <Card variant="elevated" style={styles.cardSpacing}>
          <View style={styles.statusRow}>
            <Text style={[typography.subheader, { color: colors.textPrimary }]}>
              Laufendes Assignment
            </Text>
            <Badge label="Aktiv" variant="success" />
          </View>
          {activeJobId && (
            <Text style={[typography.caption, { color: colors.textMuted, fontFamily: 'monospace', marginTop: spacing.sm }]}>
              Job: {activeJobId}
            </Text>
          )}
          <View style={{ marginTop: spacing.lg }}>
            <Button
              label="Abschluss bestätigen"
              onPress={handleConfirmCompletion}
              variant="primary"
              size="lg"
              loading={actionInFlight}
            />
          </View>
        </Card>
      )}

      {phase === 'completed' && (
        <Card variant="elevated" style={styles.cardSpacing}>
          <View style={styles.statusRow}>
            <Text style={[typography.subheader, { color: colors.textPrimary }]}>
              Abgeschlossen
            </Text>
            <Badge label="Fertig" variant="neutral" />
          </View>
          <Text style={[typography.body, { color: colors.textSecondary, marginTop: spacing.sm }]}>
            Das Assignment wurde erfolgreich abgeschlossen.
          </Text>
        </Card>
      )}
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
});
