import React from 'react';
import { View, ActivityIndicator, Text, StyleSheet } from 'react-native';
import { spacing } from '../../design/tokens';
import { typography } from '../../design/tokens';
import { useColors } from '../../design/theme';

interface LoadingStateProps {
  message?: string;
  accessibilityLabel?: string;
}

export function LoadingState({
  message,
  accessibilityLabel,
}: LoadingStateProps) {
  const colors = useColors();

  return (
    <View
      style={[styles.container, { backgroundColor: colors.background }]}
      accessibilityLabel={accessibilityLabel ?? message ?? 'Wird geladen'}
      accessibilityRole="progressbar"
    >
      <ActivityIndicator size="large" color={colors.accent} />
      {message && (
        <Text style={[typography.body, styles.message, { color: colors.textSecondary }]}>
          {message}
        </Text>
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
  message: {
    marginTop: spacing.lg,
    textAlign: 'center',
  },
});
