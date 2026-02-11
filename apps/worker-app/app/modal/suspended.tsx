import { View, Text, StyleSheet } from 'react-native';
import { spacing, typography, radius, useColors } from '../../src/design';

/**
 * SuspendedModal — Blocking Modal
 *
 * Phase: suspended
 * Account ist gesperrt, Worker kann nichts tun.
 */
export default function SuspendedModal() {
  const colors = useColors();

  return (
    <View style={[styles.overlay, { backgroundColor: colors.overlay }]}>
      <View style={[styles.modal, { backgroundColor: colors.surfaceElevated, borderRadius: radius.xl }]}>
        <Text style={styles.icon}>⚠️</Text>
        <Text style={[typography.header, styles.centered, { color: colors.danger, marginBottom: spacing.md }]}>
          Account gesperrt
        </Text>
        <Text style={[typography.body, styles.centered, { color: colors.textSecondary }]}>
          Dein Account wurde vorübergehend gesperrt. Bitte kontaktiere den Support.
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
  icon: {
    fontSize: 48,
    marginBottom: spacing.lg,
  },
  centered: {
    textAlign: 'center',
  },
});
