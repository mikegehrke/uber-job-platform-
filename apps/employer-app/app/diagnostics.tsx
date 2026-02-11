import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useEmployerStore } from '../src/state';
import { spacing, typography, useColors } from '../src/design';
import { Button } from '../src/ui/primitives';
import { Badge } from '../src/ui/primitives';
import { logger } from '../src/services/logger';
import { realtimeManager } from '../src/services/realtime';
import { getFlagEntries } from '../src/services/featureFlags';
import { getEnvInfo } from '../src/services/devTools';
import { getSentryDiagnostics } from '../src/services/sentry';
import Constants from 'expo-constants';

/**
 * E11: Diagnostics Screen — Release-Ready
 */
export default function DiagnosticsScreen() {
  const colors = useColors();
  const phase = useEmployerStore((s) => s.phase);
  const userId = useEmployerStore((s) => s.user?.id ?? null);
  const activeJobId = useEmployerStore((s) => s.activeJobId);
  const profile = useEmployerStore((s) => s.profile);
  const actionInFlight = useEmployerStore((s) => s.actionInFlight);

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
      <Text style={[typography.title, { color: colors.textPrimary, marginBottom: spacing.md, fontFamily: 'monospace' }]}>
        Diagnostics
      </Text>

      <View style={styles.statusRow}>
        <Text style={[typography.caption, { color: colors.textSecondary }]}>Runtime</Text>
        <Badge label={phase} variant={phase === 'booting' ? 'neutral' : 'success'} />
      </View>

      <Section title="App State" colors={colors}>
        <Row label="Phase" value={phase} colors={colors} />
        <Row label="User ID" value={userId ?? '—'} colors={colors} />
        <Row label="Active Job" value={activeJobId ?? '—'} colors={colors} />
        <Row label="Profile Role" value={profile?.role ?? '—'} colors={colors} />
        <Row label="Profile Name" value={profile?.displayName ?? '—'} colors={colors} />
        <Row label="Action in Flight" value={String(actionInFlight)} colors={colors} />
      </Section>

      <Section title="Realtime" colors={colors}>
        <Row label="Connection" value={connectionStatus} colors={colors} />
      </Section>

      <Section title="Environment" colors={colors}>
        <Row label="Env" value={envInfo.env} colors={colors} />
        <Row label="Supabase URL" value={envInfo.supabaseUrl} colors={colors} />
        <Row label="Realtime" value={envInfo.realtimeStatus} colors={colors} />
      </Section>

      <Section title="App" colors={colors}>
        <Row label="Version" value={appVersion} colors={colors} />
        <Row label="Build" value={buildMode} colors={colors} />
        <Row label="SDK" value="Expo 51" colors={colors} />
      </Section>

      <Section title="Feature Flags" colors={colors}>
        {flags.map((f) => (
          <Row key={f.key} label={f.key} value={f.value ? '✅ ON' : '❌ OFF'} colors={colors} />
        ))}
      </Section>

      <Section title="Sentry" colors={colors}>
        <Row label="Active" value={sentryInfo.active ? '✅ ON' : '❌ OFF'} colors={colors} />
        <Row label="DSN" value={sentryInfo.dsn} colors={colors} />
        <Row label="Environment" value={sentryInfo.environment} colors={colors} />
        <Row label="Release" value={sentryInfo.release} colors={colors} />
      </Section>

      <Section title="Payments" colors={colors}>
        <Row label="FF Enabled" value={flags.find(f => f.key === 'enablePayments')?.value ? '✅ ON' : '❌ OFF'} colors={colors} />
        <Row label="Customer" value={useEmployerStore.getState().hasPaymentCustomer ? '✅' : '❌'} colors={colors} />
        <Row label="Payment Method" value={useEmployerStore.getState().hasPaymentMethod ? '✅' : '❌'} colors={colors} />
      </Section>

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
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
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
