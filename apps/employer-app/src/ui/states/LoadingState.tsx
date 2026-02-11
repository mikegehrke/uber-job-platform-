import React from 'react';
import { View, ActivityIndicator, Text, StyleSheet } from 'react-native';
import { spacing } from '../../design/tokens';
import { typography } from '../../design/tokens';
import { useColors } from '../../design/theme';

interface LoadingStateProps {
  message?: string;
}

export function LoadingState({ message = 'Laden…' }: LoadingStateProps) {
  const colors = useColors();

  return (
    <View style={styles.container} accessibilityRole="progressbar" accessibilityLabel={message}>
      <ActivityIndicator size="large" color={colors.accent} />
      <Text style={[typography.body, { color: colors.textSecondary, marginTop: spacing.lg }]}>
        {message}
      </Text>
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
