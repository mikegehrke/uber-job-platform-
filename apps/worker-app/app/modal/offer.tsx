import { useState, useCallback } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useAppStore } from '../../src/state';
import { callEdgeFunction } from '../../src/services';
import { toErrorToast } from '../../src/services/errorMapping';
import { spacing, typography, radius, useColors } from '../../src/design';
import { Button } from '../../src/ui/primitives';
import { Card } from '../../src/ui/primitives';
import { ErrorBoundary } from '../../src/ui/states/ErrorBoundary';

/**
 * W07: OfferModal — Blueprint Screen Catalog (Blocking Modal)
 *
 * Responsibility: Zeigt eingehendes Job-Angebot, Worker kann annehmen/ablehnen
 * Reads: assignments WHERE id=pendingOfferId AND status='offered'
 * Writes: Edge Function assign/accept or assign/reject
 * Transitions: offer_pending → assigned (accept) | idle (reject)
 *
 * Dies ist ein BLOCKING Modal — Worker kann nicht navigieren bis Entscheidung getroffen.
 */
export default function OfferModal() {
  return (
    <ErrorBoundary screen="Offer">
      <OfferContent />
    </ErrorBoundary>
  );
}

function OfferContent() {
  const colors = useColors();
  const router = useRouter();
  const pendingOfferId = useAppStore((s) => s.pendingOfferId);
  const setPhase = useAppStore((s) => s.setPhase);
  const setActiveAssignment = useAppStore((s) => s.setActiveAssignment);
  const setPendingOffer = useAppStore((s) => s.setPendingOffer);
  const actionInFlight = useAppStore((s) => s.actionInFlight);
  const setActionInFlight = useAppStore((s) => s.setActionInFlight);
  const showToast = useAppStore((s) => s.showToast);

  const handleAccept = useCallback(async () => {
    if (actionInFlight || !pendingOfferId) return;
    setActionInFlight(true);
    try {
      await callEdgeFunction({
        functionName: 'assignments/accept',
        body: { assignmentId: pendingOfferId },
      });
      setActiveAssignment(pendingOfferId);
      setPendingOffer(null);
      setPhase('assigned');
      showToast('Angebot angenommen', 'success');
      router.back();
    } catch (err) {
      const toast = toErrorToast(err);
      showToast(toast.message, toast.variant === 'warning' ? 'info' : toast.variant);
    } finally {
      setActionInFlight(false);
    }
  }, [actionInFlight, setActionInFlight, pendingOfferId, setActiveAssignment, setPendingOffer, setPhase, showToast, router]);

  const handleReject = useCallback(async () => {
    if (actionInFlight) return;
    setActionInFlight(true);
    try {
      // No backend reject endpoint yet — local state only
      setPendingOffer(null);
      setPhase('idle');
      showToast('Angebot abgelehnt', 'info');
      router.back();
    } finally {
      setActionInFlight(false);
    }
  }, [actionInFlight, setActionInFlight, setPendingOffer, setPhase, showToast, router]);

  return (
    <View style={[styles.overlay, { backgroundColor: colors.overlay }]}>
      <View style={[styles.modal, { backgroundColor: colors.surfaceElevated, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl }]}>
        <Text style={[typography.header, { color: colors.textPrimary, marginBottom: spacing.md }]}>
          Neues Jobangebot
        </Text>
        <Text style={[typography.body, { color: colors.textSecondary, marginBottom: spacing.xl }]}>
          Du hast ein neues Jobangebot erhalten. Prüfe die Details und entscheide.
        </Text>

        <Card variant="flat" style={styles.detailCard}>
          <Text style={[typography.caption, { color: colors.textSecondary, marginBottom: spacing.xs }]}>
            Angebots-ID
          </Text>
          <Text style={[typography.subheader, { color: colors.textPrimary, fontFamily: 'monospace' }]}>
            {pendingOfferId ?? '—'}
          </Text>
        </Card>

        <Button
          label="Annehmen"
          onPress={handleAccept}
          variant="primary"
          size="lg"
          loading={actionInFlight}
        />

        <View style={{ height: spacing.md }} />

        <Button
          label="Ablehnen"
          onPress={handleReject}
          variant="danger"
          size="lg"
          loading={actionInFlight}
        />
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
  },
  detailCard: {
    marginBottom: spacing.xl,
  },
});
