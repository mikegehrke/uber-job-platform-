import { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useEmployerStore } from '../../src/state';
import { callEdgeFunction, getSupabaseClient } from '../../src/services';
import { toErrorToast } from '../../src/services/errorMapping';
import { spacing, typography, useColors } from '../../src/design';
import { ModalSheet } from '../../src/ui/primitives';
import { Button } from '../../src/ui/primitives';
import { Card } from '../../src/ui/primitives';
import { Badge } from '../../src/ui/primitives';
import { ErrorBoundary } from '../../src/ui/states/ErrorBoundary';

/**
 * E09: Contract Lifecycle Viewer
 *
 * Responsibility: Vertrag anzeigen, Employer unterschreibt
 * Phase-Gate: contract_pending
 * Writes: Edge Function contracts/sign
 * Realtime: Channel contracts:employer:{userId}
 */
export default function ContractModal() {
  return (
    <ErrorBoundary screen="Contract">
      <ContractContent />
    </ErrorBoundary>
  );
}

interface ContractData {
  id: string;
  status: string;
  created_at: string;
}

function ContractContent() {
  const colors = useColors();
  const phase = useEmployerStore((s) => s.phase);
  const activeJobId = useEmployerStore((s) => s.activeJobId);
  const activeContractId = useEmployerStore((s) => s.activeContractId);
  const actionInFlight = useEmployerStore((s) => s.actionInFlight);
  const setActionInFlight = useEmployerStore((s) => s.setActionInFlight);
  const showToast = useEmployerStore((s) => s.showToast);
  const setPhase = useEmployerStore((s) => s.setPhase);

  const [contract, setContract] = useState<ContractData | null>(null);

  useEffect(() => {
    if (!activeContractId) return;
    let cancelled = false;
    const fetchContract = async () => {
      try {
        const supabase = getSupabaseClient();
        const { data, error } = await supabase
          .from('contracts')
          .select('id, status, created_at')
          .eq('id', activeContractId)
          .single();
        if (error) throw error;
        if (!cancelled) setContract(data);
      } catch {
        if (!cancelled) showToast('Vertrag konnte nicht geladen werden', 'error');
      }
    };
    fetchContract();
    return () => { cancelled = true; };
  }, [activeContractId, showToast]);

  const handleSign = useCallback(async () => {
    if (actionInFlight || !activeContractId) return;
    setActionInFlight(true);
    try {
      await callEdgeFunction({
        functionName: 'contracts/sign',
        body: { contractId: activeContractId },
      });
      setContract((prev) => prev ? { ...prev, status: 'signed' } : prev);
      setPhase('completed');
      showToast('Vertrag unterschrieben', 'success');
    } catch (err) {
      const toast = toErrorToast(err);
      showToast(toast.message, toast.variant === 'warning' ? 'info' : toast.variant);
    } finally {
      setActionInFlight(false);
    }
  }, [actionInFlight, setActionInFlight, showToast, activeContractId, setPhase]);

  return (
    <ModalSheet>
      <View style={styles.content}>
        <Text style={[typography.title, { color: colors.textPrimary, marginBottom: spacing.md }]}>
          Vertrag
        </Text>
        <Card variant="elevated" style={styles.cardSpacing}>
          <View style={styles.statusRow}>
            <Text style={[typography.subheader, { color: colors.textPrimary }]}>
              Vertrag
            </Text>
            <Badge
              label={phase === 'contract_pending' ? 'Ausstehend' : 'Unterschrieben'}
              variant={phase === 'contract_pending' ? 'accent' : 'success'}
            />
          </View>
          {activeJobId && (
            <Text style={[typography.caption, { color: colors.textMuted, fontFamily: 'monospace', marginTop: spacing.sm }]}>
              Job: {activeJobId}
            </Text>
          )}
        </Card>

        <Card variant="flat" style={styles.cardSpacing}>
          <Text style={[typography.caption, { color: colors.textSecondary, marginBottom: spacing.xs }]}>
            Vertragsdetails
          </Text>
          {contract ? (
            <Text style={[typography.body, { color: colors.textPrimary }]}>
              Status: {contract.status} · Erstellt: {new Date(contract.created_at).toLocaleDateString('de-DE')}
            </Text>
          ) : (
            <Text style={[typography.body, { color: colors.textSecondary }]}>
              {activeContractId ? 'Laden…' : 'Kein Vertrag ausgewählt.'}
            </Text>
          )}
        </Card>

        {phase === 'contract_pending' && (
          <View style={styles.actionArea}>
            <Button
              label="Vertrag unterschreiben"
              onPress={handleSign}
              variant="primary"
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
