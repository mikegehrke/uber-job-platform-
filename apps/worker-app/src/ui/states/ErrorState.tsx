import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { spacing } from '../../design/tokens';
import { typography } from '../../design/tokens';
import { useColors } from '../../design/theme';
import { Button } from '../primitives/Button';

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  accessibilityLabel?: string;
}

export function ErrorState({
  title = 'Fehler aufgetreten',
  message,
  onRetry,
  retryLabel = 'Erneut versuchen',
  accessibilityLabel,
}: ErrorStateProps) {
  const colors = useColors();

  return (
    <View
      style={[styles.container, { backgroundColor: colors.background }]}
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityRole="alert"
    >
      <Text style={[typography.header, styles.title, { color: colors.danger }]}>
        {title}
      </Text>
      <Text style={[typography.body, styles.message, { color: colors.textSecondary }]}>
        {message}
      </Text>
      {onRetry && (
        <View style={styles.action}>
          <Button label={retryLabel} onPress={onRetry} variant="secondary" size="md" />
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
