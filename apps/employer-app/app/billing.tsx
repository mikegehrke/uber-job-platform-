import { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useEmployerStore } from '../src/state';
import { spacing, typography, useColors } from '../src/design';
import { Card } from '../src/ui/primitives';
import { Badge } from '../src/ui/primitives';
import { Button } from '../src/ui/primitives';
import { EmptyState } from '../src/ui/states';
import { ErrorBoundary } from '../src/ui/states/ErrorBoundary';
import { isEnabled } from '../src/services/featureFlags';
import { toErrorToast } from '../src/services/errorMapping';
import {
  createPaymentCustomer,
  getPaymentMethods,
  getPaymentIntents,
} from '../src/services/payments';
import type { PaymentMethod, PaymentIntent } from '@shared/domain/payment';

/**
 * Employer Billing Screen — Payment Methods + Payment History
 *
 * Minimal UI für v1.0:
 * - Stripe Customer anlegen (falls nötig)
 * - Zahlungsmethoden anzeigen (Karten kommen via Stripe.js Setup)
 * - Payment-Intent-Historie (authorized, captured, refunded etc.)
 */
export default function BillingScreen() {
  if (!isEnabled('enablePayments')) {
    return (
      <View style={styles.container}>
        <EmptyState
          title="Zahlungen"
          message="Zahlungen sind derzeit nicht aktiviert."
        />
      </View>
    );
  }

  return (
    <ErrorBoundary screen="Billing">
      <BillingContent />
    </ErrorBoundary>
  );
}

function BillingContent() {
  const colors = useColors();
  const actionInFlight = useEmployerStore((s) => s.actionInFlight);
  const setActionInFlight = useEmployerStore((s) => s.setActionInFlight);
  const showToast = useEmployerStore((s) => s.showToast);

  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [intents, setIntents] = useState<PaymentIntent[]>([]);
  const [customerReady, setCustomerReady] = useState(false);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const [m, pi] = await Promise.all([
        getPaymentMethods(),
        getPaymentIntents(),
      ]);
      setMethods(m);
      setIntents(pi);
      setCustomerReady(true);
    } catch {
      // Customer may not exist yet — that's OK
      setCustomerReady(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const handleSetupCustomer = useCallback(async () => {
    if (actionInFlight) return;
    setActionInFlight(true);
    try {
      await createPaymentCustomer();
      setCustomerReady(true);
      showToast('Zahlungskonto erstellt', 'success');
      await refresh();
    } catch (err) {
      const toast = toErrorToast(err);
      showToast(toast.message, toast.variant === 'warning' ? 'info' : toast.variant);
    } finally {
      setActionInFlight(false);
    }
  }, [actionInFlight, setActionInFlight, showToast, refresh]);

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Text style={[typography.body, { color: colors.textSecondary, textAlign: 'center', marginTop: spacing.xl }]}>
          Laden…
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      <Text style={[typography.title, { color: colors.textPrimary, marginBottom: spacing.md }]}>
        Abrechnung
      </Text>

      {/* Customer Setup */}
      {!customerReady && (
        <Card variant="elevated" style={styles.cardSpacing}>
          <Text style={[typography.subheader, { color: colors.textPrimary, marginBottom: spacing.sm }]}>
            Zahlungskonto einrichten
          </Text>
          <Text style={[typography.body, { color: colors.textSecondary, marginBottom: spacing.md }]}>
            Erstelle dein Zahlungskonto, um Jobs bezahlen zu können.
          </Text>
          <Button
            label="Konto erstellen"
            onPress={handleSetupCustomer}
            variant="primary"
            size="lg"
            loading={actionInFlight}
          />
        </Card>
      )}

      {/* Payment Methods */}
      <Card variant="flat" style={styles.cardSpacing}>
        <Text style={[typography.micro, { color: colors.textSecondary, marginBottom: spacing.md }]}>
          ZAHLUNGSMETHODEN
        </Text>
        {methods.length === 0 ? (
          <Text style={[typography.body, { color: colors.textMuted, fontStyle: 'italic' }]}>
            {customerReady
              ? 'Noch keine Zahlungsmethode hinterlegt.'
              : 'Erstelle zuerst dein Zahlungskonto.'}
          </Text>
        ) : (
          methods.map((m) => (
            <View key={m.id} style={[styles.methodRow, { borderBottomColor: colors.border }]}>
              <View style={{ flex: 1 }}>
                <Text style={[typography.body, { color: colors.textPrimary, fontWeight: '600' }]}>
                  {m.brand.toUpperCase()} •••• {m.last4}
                </Text>
                <Text style={[typography.caption, { color: colors.textMuted }]}>
                  Gültig bis {String(m.expMonth).padStart(2, '0')}/{m.expYear}
                </Text>
              </View>
              {m.isDefault && (
                <Badge label="Standard" variant="success" />
              )}
            </View>
          ))
        )}
      </Card>

      {/* Payment History */}
      <Card variant="flat" style={styles.cardSpacing}>
        <Text style={[typography.micro, { color: colors.textSecondary, marginBottom: spacing.md }]}>
          ZAHLUNGSHISTORIE
        </Text>
        {intents.length === 0 ? (
          <Text style={[typography.body, { color: colors.textMuted, fontStyle: 'italic' }]}>
            Noch keine Zahlungen.
          </Text>
        ) : (
          intents.slice(0, 20).map((pi) => (
            <View key={pi.id} style={[styles.methodRow, { borderBottomColor: colors.border }]}>
              <View style={{ flex: 1 }}>
                <Text style={[typography.body, { color: colors.textPrimary }]}>
                  {formatAmount(pi.amount, pi.currency)}
                </Text>
                <Text style={[typography.caption, { color: colors.textMuted }]}>
                  {new Date(pi.createdAt).toLocaleDateString('de-DE')}
                </Text>
              </View>
              <Badge
                label={statusLabel(pi.status)}
                variant={statusVariant(pi.status)}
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

function statusLabel(status: string): string {
  const labels: Record<string, string> = {
    authorized: 'Autorisiert',
    captured: 'Bezahlt',
    cancelled: 'Storniert',
    refunded: 'Erstattet',
    partially_refunded: 'Teilerstattet',
    failed: 'Fehlgeschlagen',
    processing: 'Verarbeitung',
    requires_payment_method: 'Offen',
    requires_confirmation: 'Bestätigung',
    requires_action: 'Aktion nötig',
  };
  return labels[status] ?? status;
}

function statusVariant(status: string): 'success' | 'accent' | 'neutral' {
  if (status === 'captured') return 'success';
  if (status === 'authorized' || status === 'processing') return 'accent';
  return 'neutral';
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing['3xl'] },
  cardSpacing: { marginBottom: spacing.md },
  methodRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
