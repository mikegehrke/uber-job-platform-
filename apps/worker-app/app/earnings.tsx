import { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Linking } from 'react-native';
import { useAppStore } from '../src/state';
import { spacing, typography, useColors } from '../src/design';
import { Card } from '../src/ui/primitives';
import { Badge } from '../src/ui/primitives';
import { Button } from '../src/ui/primitives';
import { EmptyState } from '../src/ui/states';
import { ErrorBoundary } from '../src/ui/states/ErrorBoundary';
import { isEnabled } from '../src/services/featureFlags';
import { toErrorToast } from '../src/services/errorMapping';
import {
  createConnectedAccount,
  getOnboardingLink,
  getConnectedAccount,
  getPayouts,
} from '../src/services/payments';
import type { ConnectedAccount, Payout } from '@shared/domain/payment';

/**
 * Worker Earnings Screen — Payout Setup + Earnings History
 *
 * Minimal UI für v1.0:
 * - Stripe Connected Account anlegen
 * - Onboarding-Link öffnen (KYC/Banking)
 * - Auszahlungsstatus + Historie
 */
export default function EarningsScreen() {
  if (!isEnabled('enablePayments')) {
    return (
      <View style={styles.container}>
        <EmptyState
          title="Verdienste"
          message="Auszahlungen sind derzeit nicht aktiviert."
        />
      </View>
    );
  }

  return (
    <ErrorBoundary screen="Earnings">
      <EarningsContent />
    </ErrorBoundary>
  );
}

function EarningsContent() {
  const colors = useColors();
  const actionInFlight = useAppStore((s) => s.actionInFlight);
  const setActionInFlight = useAppStore((s) => s.setActionInFlight);
  const showToast = useAppStore((s) => s.showToast);

  const [account, setAccount] = useState<ConnectedAccount | null>(null);
  const [payouts, setPayouts] = useState<Payout[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const [acc, p] = await Promise.all([
        getConnectedAccount(),
        getPayouts(),
      ]);
      setAccount(acc);
      setPayouts(p);
    } catch {
      // OK — no account yet
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const handleCreateAccount = useCallback(async () => {
    if (actionInFlight) return;
    setActionInFlight(true);
    try {
      const acc = await createConnectedAccount();
      setAccount(acc);
      showToast('Auszahlungskonto erstellt', 'success');
    } catch (err) {
      const toast = toErrorToast(err);
      showToast(toast.message, toast.variant === 'warning' ? 'info' : toast.variant);
    } finally {
      setActionInFlight(false);
    }
  }, [actionInFlight, setActionInFlight, showToast]);

  const handleOpenOnboarding = useCallback(async () => {
    if (actionInFlight) return;
    setActionInFlight(true);
    try {
      const { url } = await getOnboardingLink();
      await Linking.openURL(url);
      showToast('Onboarding geöffnet', 'info');
    } catch (err) {
      const toast = toErrorToast(err);
      showToast(toast.message, toast.variant === 'warning' ? 'info' : toast.variant);
    } finally {
      setActionInFlight(false);
    }
  }, [actionInFlight, setActionInFlight, showToast]);

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Text style={[typography.body, { color: colors.textSecondary, textAlign: 'center', marginTop: spacing.xl }]}>
          Laden…
        </Text>
      </View>
    );
  }

  const totalEarnings = payouts
    .filter((p) => p.status === 'paid')
    .reduce((sum, p) => sum + p.amount, 0);

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      <Text style={[typography.title, { color: colors.textPrimary, marginBottom: spacing.md }]}>
        Verdienste
      </Text>

      {/* Total Earnings */}
      <Card variant="elevated" style={styles.cardSpacing}>
        <Text style={[typography.micro, { color: colors.textSecondary, marginBottom: spacing.xs }]}>
          GESAMTVERDIENST
        </Text>
        <Text style={[typography.title, { color: colors.textPrimary }]}>
          {formatAmount(totalEarnings, 'eur')}
        </Text>
      </Card>

      {/* Connected Account Setup */}
      {!account && (
        <Card variant="elevated" style={styles.cardSpacing}>
          <Text style={[typography.subheader, { color: colors.textPrimary, marginBottom: spacing.sm }]}>
            Auszahlung einrichten
          </Text>
          <Text style={[typography.body, { color: colors.textSecondary, marginBottom: spacing.md }]}>
            Richte dein Auszahlungskonto ein, um Zahlungen für abgeschlossene Jobs zu erhalten.
          </Text>
          <Button
            label="Konto erstellen"
            onPress={handleCreateAccount}
            variant="primary"
            size="lg"
            loading={actionInFlight}
          />
        </Card>
      )}

      {/* Account Status */}
      {account && (
        <Card variant="flat" style={styles.cardSpacing}>
          <Text style={[typography.micro, { color: colors.textSecondary, marginBottom: spacing.md }]}>
            AUSZAHLUNGSKONTO
          </Text>
          <View style={[styles.statusRow, { borderBottomColor: colors.border }]}>
            <Text style={[typography.body, { color: colors.textSecondary }]}>Status</Text>
            <Badge
              label={onboardingLabel(account.onboardingStatus)}
              variant={account.payoutsEnabled ? 'success' : 'warning'}
            />
          </View>
          <View style={[styles.statusRow, { borderBottomColor: colors.border }]}>
            <Text style={[typography.body, { color: colors.textSecondary }]}>Auszahlungen</Text>
            <Text style={[typography.body, { color: colors.textPrimary, fontWeight: '600' }]}>
              {account.payoutsEnabled ? 'Aktiv' : 'Nicht aktiv'}
            </Text>
          </View>

          {!account.payoutsEnabled && (
            <View style={{ marginTop: spacing.md }}>
              <Button
                label="Onboarding fortsetzen"
                onPress={handleOpenOnboarding}
                variant="primary"
                size="lg"
                loading={actionInFlight}
              />
            </View>
          )}
        </Card>
      )}

      {/* Payout History */}
      <Card variant="flat" style={styles.cardSpacing}>
        <Text style={[typography.micro, { color: colors.textSecondary, marginBottom: spacing.md }]}>
          AUSZAHLUNGEN
        </Text>
        {payouts.length === 0 ? (
          <Text style={[typography.body, { color: colors.textMuted, fontStyle: 'italic' }]}>
            Noch keine Auszahlungen.
          </Text>
        ) : (
          payouts.slice(0, 20).map((p) => (
            <View key={p.id} style={[styles.payoutRow, { borderBottomColor: colors.border }]}>
              <View style={{ flex: 1 }}>
                <Text style={[typography.body, { color: colors.textPrimary }]}>
                  {formatAmount(p.amount, p.currency)}
                </Text>
                <Text style={[typography.caption, { color: colors.textMuted }]}>
                  {new Date(p.createdAt).toLocaleDateString('de-DE')}
                </Text>
              </View>
              <Badge
                label={payoutLabel(p.status)}
                variant={payoutVariant(p.status)}
              />
            </View>
          ))
        )}
      </Card>

      <View style={{ height: spacing.xl }} />
    </ScrollView>
  );
}

// ─── Helpers ──────────────────────────────────────────

function formatAmount(cents: number, currency: string): string {
  const amount = (cents / 100).toFixed(2);
  return `${amount} ${currency.toUpperCase()}`;
}

function onboardingLabel(status: string): string {
  const map: Record<string, string> = {
    not_started: 'Nicht gestartet',
    pending: 'In Bearbeitung',
    complete: 'Abgeschlossen',
    restricted: 'Eingeschränkt',
  };
  return map[status] ?? status;
}

function payoutLabel(status: string): string {
  const map: Record<string, string> = {
    pending: 'Ausstehend',
    processing: 'Verarbeitung',
    paid: 'Ausgezahlt',
    failed: 'Fehlgeschlagen',
    cancelled: 'Storniert',
  };
  return map[status] ?? status;
}

function payoutVariant(status: string): 'success' | 'warning' | 'neutral' {
  if (status === 'paid') return 'success';
  if (status === 'processing') return 'warning';
  return 'neutral';
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing['3xl'] },
  cardSpacing: { marginBottom: spacing.md },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  payoutRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
