import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { spacing } from '../../design/tokens';
import { typography } from '../../design/tokens';
import { useColors } from '../../design/theme';
import { Button } from '../primitives';

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export function ErrorState({ title = 'Fehler', message, onRetry }: ErrorStateProps) {
  const colors = useColors();

  return (
    <View style={styles.container} accessibilityRole="alert">
      <Text style={[typography.header, { color: colors.danger, marginBottom: spacing.sm }]}>
        {title}
      </Text>
      <Text style={[typography.body, { color: colors.textSecondary, textAlign: 'center', marginBottom: spacing.xl }]}>
        {message}
      </Text>
      {onRetry && (
        <Button label="Erneut versuchen" onPress={onRetry} variant="secondary" size="md" />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing['2xl'],
  },
});
