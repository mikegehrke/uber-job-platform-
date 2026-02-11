import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { spacing } from '../../design/tokens';
import { typography } from '../../design/tokens';
import { useColors } from '../../design/theme';

interface OfflineStateProps {
  message?: string;
}

export function OfflineState({ message = 'Keine Internetverbindung' }: OfflineStateProps) {
  const colors = useColors();

  return (
    <View style={styles.container} accessibilityRole="alert" accessibilityLabel={message}>
      <Text style={{ fontSize: 48, marginBottom: spacing.lg }}>📡</Text>
      <Text style={[typography.header, { color: colors.textMuted, marginBottom: spacing.sm }]}>
        Offline
      </Text>
      <Text style={[typography.body, { color: colors.textMuted, textAlign: 'center' }]}>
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
