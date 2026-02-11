import { View, Text, StyleSheet } from 'react-native';
import { useEmployerStore } from '../../src/state';
import { spacing, typography, useColors } from '../../src/design';
import { ModalSheet } from '../../src/ui/primitives';
import { Card } from '../../src/ui/primitives';
import { Badge } from '../../src/ui/primitives';

/**
 * E-Suspended: Account Suspended Modal
 *
 * Responsibility: Konto gesperrt — Blocking-Phase, kein Dismiss
 * Phase-Gate: suspended
 * Keine Writes — read-only Anzeige
 */
export default function SuspendedModal() {
  const colors = useColors();
  const userId = useEmployerStore((s) => s.user?.id ?? null);

  return (
    <ModalSheet>
      <View style={styles.content}>
        <Text style={[typography.title, { color: colors.danger, marginBottom: spacing.md }]}>
          Konto gesperrt
        </Text>
        <Card variant="elevated" style={styles.cardSpacing}>
          <View style={styles.statusRow}>
            <Text style={[typography.subheader, { color: colors.danger }]}>
              Account gesperrt
            </Text>
            <Badge label="Gesperrt" variant="danger" />
          </View>
          <Text style={[typography.body, { color: colors.textSecondary, marginTop: spacing.md }]}>
            Dein Employer-Konto wurde vorübergehend gesperrt.
            Bitte kontaktiere den Support.
          </Text>
          {userId && (
            <Text style={[typography.caption, { color: colors.textMuted, fontFamily: 'monospace', marginTop: spacing.md }]}>
              ID: {userId}
            </Text>
          )}
        </Card>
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
});
