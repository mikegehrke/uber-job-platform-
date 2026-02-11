import { useCallback } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useEmployerStore } from '../../src/state';
import { callEdgeFunction } from '../../src/services';
import { toErrorToast } from '../../src/services/errorMapping';
import { spacing, typography, useColors } from '../../src/design';
import { ModalSheet } from '../../src/ui/primitives';
import { Button } from '../../src/ui/primitives';
import { Card } from '../../src/ui/primitives';
import { Badge } from '../../src/ui/primitives';

/**
 * E06: Offer Assignment Modal
 *
 * Responsibility: Employer bestätigt Angebot an Worker
 * Phase-Gate: assignment_offered
 * Writes: Edge Function assignments/confirm-offer
 * Realtime: Wartet auf Worker-Antwort über assignments channel
 */
export default function OfferModal() {
  const colors = useColors();
  const phase = useEmployerStore((s) => s.phase);
  const activeJobId = useEmployerStore((s) => s.activeJobId);
  const activeAssignmentId = useEmployerStore((s) => s.activeAssignmentId);
  const actionInFlight = useEmployerStore((s) => s.actionInFlight);
  const setActionInFlight = useEmployerStore((s) => s.setActionInFlight);
  const showToast = useEmployerStore((s) => s.showToast);
  const setPhase = useEmployerStore((s) => s.setPhase);

  const handleConfirmOffer = useCallback(async () => {
    if (actionInFlight || !activeAssignmentId) return;
    setActionInFlight(true);
    try {
      await callEdgeFunction({
        functionName: 'assignments/start',
        body: { assignmentId: activeAssignmentId },
      });
      setPhase('assignment_active');
      showToast('Assignment gestartet', 'success');
    } catch (err) {
      const toast = toErrorToast(err);
      showToast(toast.message, toast.variant === 'warning' ? 'info' : toast.variant);
    } finally {
      setActionInFlight(false);
    }
  }, [actionInFlight, setActionInFlight, showToast, activeAssignmentId, setPhase]);

  const handleWithdraw = useCallback(async () => {
    // Withdraw is a local-only action for now (no backend edge function)
    if (actionInFlight) return;
    setActionInFlight(true);
    try {
      setPhase('idle');
      showToast('Angebot zurückgezogen', 'success');
    } finally {
      setActionInFlight(false);
    }
  }, [actionInFlight, setActionInFlight, showToast, setPhase]);

  return (
    <ModalSheet>
      <View style={styles.content}>
        <Text style={[typography.title, { color: colors.textPrimary, marginBottom: spacing.md }]}>
          Angebot
        </Text>
        <Card variant="elevated" style={styles.cardSpacing}>
          <View style={styles.statusRow}>
            <Text style={[typography.subheader, { color: colors.textPrimary }]}>
              Assignment Angebot
            </Text>
            <Badge label="Offen" variant="accent" />
          </View>
          {activeJobId && (
            <Text style={[typography.caption, { color: colors.textMuted, fontFamily: 'monospace', marginTop: spacing.sm }]}>
              Job: {activeJobId}
            </Text>
          )}
          <Text style={[typography.body, { color: colors.textSecondary, marginTop: spacing.md }]}>
            Warte auf Antwort des Workers.
          </Text>
        </Card>

        {phase === 'assignment_offered' && (
          <View style={styles.actionArea}>
            <Button
              label="Angebot bestätigen"
              onPress={handleConfirmOffer}
              variant="primary"
              size="lg"
              loading={actionInFlight}
            />
            <View style={{ height: spacing.md }} />
            <Button
              label="Zurückziehen"
              onPress={handleWithdraw}
              variant="secondary"
              size="lg"
              loading={actionInFlight}
            />
          </View>
        )}
      </View>
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg },
  cardSpacing: { marginBottom: spacing.md },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  actionArea: { marginTop: spacing.lg },
});
