import { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useAppStore } from '../../src/state';
import { callEdgeFunction, getSupabaseClient } from '../../src/services';
import { toErrorToast } from '../../src/services/errorMapping';
import { spacing, typography, radius, useColors } from '../../src/design';
import { Button } from '../../src/ui/primitives';
import { Card } from '../../src/ui/primitives';
import { LoadingState } from '../../src/ui/states';
import { ErrorBoundary } from '../../src/ui/states/ErrorBoundary';

/**
 * W08/W09: ContractModal — Blueprint Screen Catalog (Blocking Modal)
 *
 * Responsibility: Vertrag anzeigen, unterschreiben
 * Reads: contracts WHERE assignment_id=activeAssignmentId
 * Writes: Edge Function contracts/sign
 * Transitions: contract_pending → assigned (after both sign)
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
  const router = useRouter();
  const activeAssignmentId = useAppStore((s) => s.activeAssignmentId);
  const pendingContractId = useAppStore((s) => s.pendingContractId);
  const setPhase = useAppStore((s) => s.setPhase);
  const setPendingContract = useAppStore((s) => s.setPendingContract);
  const actionInFlight = useAppStore((s) => s.actionInFlight);
  const setActionInFlight = useAppStore((s) => s.setActionInFlight);
  const showToast = useAppStore((s) => s.showToast);

  const [contract, setContract] = useState<ContractData | null>(null);

  useEffect(() => {
    if (!pendingContractId) return;
    let cancelled = false;
    const fetchContract = async () => {
      try {
        const supabase = getSupabaseClient();
        const { data, error } = await supabase
          .from('contracts')
          .select('id, status, created_at')
          .eq('id', pendingContractId)
          .single();
        if (error) throw error;
        if (!cancelled) setContract(data);
      } catch {
        // Silent fail
      }
    };
    fetchContract();
    return () => { cancelled = true; };
  }, [pendingContractId]);

  const handleSign = useCallback(async () => {
    if (actionInFlight || !pendingContractId) return;
    setActionInFlight(true);
    try {
      await callEdgeFunction({
        functionName: 'contracts/sign',
        body: { contractId: pendingContractId },
      });
      setContract((prev) => prev ? { ...prev, status: 'signed' } : prev);
      setPendingContract(null);
      setPhase('assigned');
      showToast('Vertrag unterschrieben', 'success');
      router.back();
    } catch (err) {
      const toast = toErrorToast(err);
      showToast(toast.message, toast.variant === 'warning' ? 'info' : toast.variant);
    } finally {
      setActionInFlight(false);
    }
  }, [actionInFlight, setActionInFlight, pendingContractId, setPendingContract, setPhase, showToast, router]);

  return (
    <View style={[styles.overlay, { backgroundColor: colors.overlay }]}>
      <View style={[styles.modal, { backgroundColor: colors.surfaceElevated, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl }]}>
        <ScrollView showsVerticalScrollIndicator={false}>
          <Text style={[typography.header, { color: colors.textPrimary, marginBottom: spacing.md }]}>
            Vertrag prüfen
          </Text>
          <Text style={[typography.body, { color: colors.textSecondary, marginBottom: spacing.xl }]}>
            Bitte lies den Vertrag sorgfältig durch und bestätige mit deiner Unterschrift.
          </Text>

          <Card variant="flat" style={styles.detailCard}>
            <Text style={[typography.caption, { color: colors.textSecondary, marginBottom: spacing.xs }]}>
              Vertrags-ID
            </Text>
            <Text style={[typography.subheader, { color: colors.textPrimary, fontFamily: 'monospace' }]}>
              {pendingContractId ?? '—'}
            </Text>
          </Card>

          <Card variant="flat" style={styles.detailCard}>
            <Text style={[typography.caption, { color: colors.textSecondary, marginBottom: spacing.xs }]}>
              Assignment-ID
            </Text>
            <Text style={[typography.subheader, { color: colors.textPrimary, fontFamily: 'monospace' }]}>
              {activeAssignmentId ?? '—'}
            </Text>
          </Card>

          <View style={[styles.contractPreview, { borderColor: colors.border }]}>
            {contract ? (
              <Text style={[typography.body, { color: colors.textPrimary }]}>
                Status: {contract.status} · Erstellt: {new Date(contract.created_at).toLocaleDateString('de-DE')}
              </Text>
            ) : (
              <LoadingState message="Vertragsinhalt wird geladen…" />
            )}
          </View>

          <Button
            label="Vertrag unterschreiben"
            onPress={handleSign}
            variant="primary"
            size="lg"
            loading={actionInFlight}
            disabled={!pendingContractId || contract?.status !== 'draft'}
          />
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modal: {
    padding: spacing['2xl'],
    paddingBottom: spacing['3xl'],
    maxHeight: '90%',
  },
  detailCard: {
    marginBottom: spacing.md,
  },
  contractPreview: {
    borderWidth: 1,
    padding: spacing.xl,
    marginTop: spacing.lg,
    marginBottom: spacing.xl,
    minHeight: 200,
  },
});
