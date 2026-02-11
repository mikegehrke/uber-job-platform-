import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { spacing } from '../../design/tokens';
import { typography } from '../../design/tokens';
import { useColors } from '../../design/theme';
import { Button } from '../primitives/Button';

interface OfflineStateProps {
  onRetry?: () => void;
  accessibilityLabel?: string;
}

export function OfflineState({
  onRetry,
  accessibilityLabel,
}: OfflineStateProps) {
  const colors = useColors();

  return (
    <View
      style={[styles.container, { backgroundColor: colors.background }]}
      accessibilityLabel={accessibilityLabel ?? 'Keine Internetverbindung'}
      accessibilityRole="alert"
    >
      <Text style={[typography.header, styles.title, { color: colors.textPrimary }]}>
        Keine Verbindung
      </Text>
      <Text style={[typography.body, styles.message, { color: colors.textSecondary }]}>
        Bitte prüfe deine Internetverbindung und versuche es erneut.
      </Text>
      {onRetry && (
        <View style={styles.action}>
          <Button label="Erneut verbinden" onPress={onRetry} variant="primary" size="md" />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing['3xl'],
  },
  title: {
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  message: {
    textAlign: 'center',
  },
  action: {
    marginTop: spacing['2xl'],
  },
});
