import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useAppStore } from '../src/state';
import { spacing, typography, useColors } from '../src/design';
import { Card } from '../src/ui/primitives';
import { Button } from '../src/ui/primitives';
import { logger } from '../src/services/logger';
import { realtimeManager } from '../src/services/realtime';
import { getFlagEntries } from '../src/services/featureFlags';
import { getEnvInfo } from '../src/services/devTools';
import { getSentryDiagnostics } from '../src/services/sentry';
import Constants from 'expo-constants';

/**
 * W15: DiagnosticsScreen — Blueprint Screen Catalog
 *
 * Responsibility: Technische Übersicht für Debugging im Feld
 * - Verbindungsstatus Supabase Realtime
 * - Aktive Subscriptions
 * - Letzer Sync-Zeitpunkt
 * - Error Log (Ring Buffer)
 * - App Version
 * - Auth State
 *
 * Kein hübsches UI nötig — funktional und informativ.
 */
export default function DiagnosticsScreen() {
  const colors = useColors();
  const phase = useAppStore((s) => s.phase);
  const user = useAppStore((s) => s.user);
  const activeAssignmentId = useAppStore((s) => s.activeAssignmentId);
  const pendingOfferId = useAppStore((s) => s.pendingOfferId);
  const pendingContractId = useAppStore((s) => s.pendingContractId);

  const connectionStatus = realtimeManager.getStatus();
  const logEntries = logger.getEntries();
  const lastError = logger.getLastError();
  const flags = getFlagEntries();
  const appVersion = Constants.expoConfig?.version ?? '—';
  const buildMode = __DEV__ ? 'Development' : 'Production';
  const envInfo = getEnvInfo();
  const sentryInfo = getSentryDiagnostics();

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      <Text style={[typography.title, { color: colors.textPrimary, marginBottom: spacing.xl, fontFamily: 'monospace' }]}>
        Diagnostics
      </Text>

      {/* App State */}
      <Section title="App State" colors={colors}>
        <Row label="Phase" value={phase} colors={colors} />
        <Row label="User ID" value={user?.id ?? 'null'} colors={colors} />
        <Row label="Email" value={user?.email ?? 'null'} colors={colors} />
        <Row label="Active Assignment" value={activeAssignmentId ?? 'null'} colors={colors} />
        <Row label="Pending Offer" value={pendingOfferId ?? 'null'} colors={colors} />
        <Row label="Pending Contract" value={pendingContractId ?? 'null'} colors={colors} />
      </Section>

      {/* Realtime */}
      <Section title="Realtime" colors={colors}>
        <Row label="Connection" value={connectionStatus} colors={colors} />
      </Section>

      {/* Environment */}
      <Section title="Environment" colors={colors}>
        <Row label="Env" value={envInfo.env} colors={colors} />
        <Row label="Supabase URL" value={envInfo.supabaseUrl} colors={colors} />
        <Row label="Realtime" value={envInfo.realtimeStatus} colors={colors} />
      </Section>

      {/* App Info */}
      <Section title="App" colors={colors}>
        <Row label="Version" value={appVersion} colors={colors} />
        <Row label="Build" value={buildMode} colors={colors} />
        <Row label="SDK" value="Expo 51" colors={colors} />
        <Row label="TS Strict" value="true" colors={colors} />
      </Section>

      {/* Feature Flags */}
      <Section title="Feature Flags" colors={colors}>
        {flags.map((f) => (
          <Row key={f.key} label={f.key} value={f.value ? '✅ ON' : '❌ OFF'} colors={colors} />
        ))}
      </Section>

      {/* Sentry */}
      <Section title="Sentry" colors={colors}>
        <Row label="Active" value={sentryInfo.active ? '✅ ON' : '❌ OFF'} colors={colors} />
        <Row label="DSN" value={sentryInfo.dsn} colors={colors} />
        <Row label="Environment" value={sentryInfo.environment} colors={colors} />
        <Row label="Release" value={sentryInfo.release} colors={colors} />
      </Section>

      {/* Payments */}
      <Section title="Payments" colors={colors}>
        <Row label="FF Enabled" value={flags.find(f => f.key === 'enablePayments')?.value ? '✅ ON' : '❌ OFF'} colors={colors} />
        <Row label="Connected Account" value={useAppStore.getState().hasConnectedAccount ? '✅' : '❌'} colors={colors} />
        <Row label="Payouts Enabled" value={useAppStore.getState().payoutsEnabled ? '✅' : '❌'} colors={colors} />
      </Section>

      {/* Last Error */}
      <Section title="Last Error" colors={colors}>
        {lastError ? (
          <>
            <Row label="Time" value={new Date(lastError.timestamp).toLocaleTimeString()} colors={colors} />
            <Row label="Component" value={lastError.component} colors={colors} />
            <Row label="Action" value={lastError.action} colors={colors} />
          </>
        ) : (
          <Text style={[typography.caption, { color: colors.textMuted, fontStyle: 'italic' }]}>
            Kein Fehler aufgetreten
          </Text>
        )}
      </Section>

      {/* Error Log */}
      <Section title={`Log (${logEntries.length} Einträge)`} colors={colors}>
        {logEntries.length === 0 ? (
          <Text style={[typography.caption, { color: colors.textMuted, fontStyle: 'italic' }]}>
            Keine Log-Einträge
          </Text>
        ) : (
          logEntries.slice(-20).reverse().map((entry, i) => (
            <View key={i} style={styles.logEntry}>
              <Text style={[styles.logMono, { color: colors.accent, width: 50, fontWeight: '700' }]}>
                [{entry.level}]
              </Text>
              <Text style={[styles.logMono, { color: colors.textPrimary, flex: 1 }]} numberOfLines={2}>
                {entry.action}
              </Text>
              <Text style={[styles.logMono, { color: colors.textMuted }]}>
                {new Date(entry.timestamp).toLocaleTimeString()}
              </Text>
            </View>
          ))
        )}
      </Section>

      {/* Actions */}
      <Section title="Actions" colors={colors}>
        <Button
          label="Log leeren"
          onPress={() => logger.flush()}
          variant="secondary"
          size="md"
        />
      </Section>
    </ScrollView>
  );
}

interface ColorsProp {
  textSecondary: string;
  border: string;
  textPrimary: string;
  textMuted: string;
  accent: string;
}

function Section({ title, children, colors }: { title: string; children: React.ReactNode; colors: ColorsProp }) {
  return (
    <View style={styles.section}>
      <Text style={[typography.micro, { color: colors.textSecondary, marginBottom: spacing.md }]}>
        {title}
      </Text>
      {children}
    </View>
  );
}

function Row({ label, value, colors }: { label: string; value: string; colors: ColorsProp }) {
  return (
    <View style={[styles.row, { borderBottomColor: colors.border }]}>
      <Text style={[styles.logMono, { color: colors.textSecondary }]}>{label}</Text>
      <Text style={[styles.logMono, { color: colors.textPrimary, fontWeight: '500', maxWidth: '60%', textAlign: 'right' }]} selectable>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing['3xl'] },
  section: { marginBottom: spacing.xl },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  logEntry: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: spacing.xs,
    gap: spacing.sm,
  },
  logMono: {
    fontSize: 12,
    fontFamily: 'monospace',
  },
});
