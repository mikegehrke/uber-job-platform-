import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { spacing, typography, radius, useColors } from '../../src/design';

/**
 * ContractWaitingModal — Blocking Modal
 *
 * Phase: contract_awaiting_counter
 * Worker hat unterschrieben, wartet auf Employer-Unterschrift.
 * Kein Action-Button — rein informativ mit Realtime-Listener.
 */
export default function ContractWaitingModal() {
  const colors = useColors();

  return (
    <View style={[styles.overlay, { backgroundColor: colors.overlay }]}>
      <View style={[styles.modal, { backgroundColor: colors.surfaceElevated, borderRadius: radius.xl }]}>
        <ActivityIndicator size="large" color={colors.accent} style={{ marginBottom: spacing.xl }} />
        <Text style={[typography.header, styles.centered, { color: colors.textPrimary, marginBottom: spacing.md }]}>
          Warte auf Gegenunterschrift
        </Text>
        <Text style={[typography.body, styles.centered, { color: colors.textSecondary }]}>
          Du hast den Vertrag unterschrieben. Sobald der Arbeitgeber ebenfalls unterzeichnet,
          wird der Vertrag aktiviert und du kannst starten.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modal: {
    padding: spacing['2xl'],
    marginHorizontal: spacing.xl,
    alignItems: 'center',
  },
  centered: {
    textAlign: 'center',
  },
});
