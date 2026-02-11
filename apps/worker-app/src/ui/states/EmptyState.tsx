import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { spacing } from '../../design/tokens';
import { typography } from '../../design/tokens';
import { useColors } from '../../design/theme';

interface EmptyStateProps {
  title: string;
  message?: string;
  action?: React.ReactNode;
  accessibilityLabel?: string;
}

export function EmptyState({
  title,
  message,
  action,
  accessibilityLabel,
}: EmptyStateProps) {
  const colors = useColors();

  return (
    <View
      style={[styles.container, { backgroundColor: colors.background }]}
      accessibilityLabel={accessibilityLabel ?? title}
    >
      <Text style={[typography.header, styles.title, { color: colors.textPrimary }]}>
        {title}
      </Text>
      {message && (
        <Text style={[typography.body, styles.message, { color: colors.textSecondary }]}>
          {message}
        </Text>
      )}
      {action && <View style={styles.action}>{action}</View>}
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
