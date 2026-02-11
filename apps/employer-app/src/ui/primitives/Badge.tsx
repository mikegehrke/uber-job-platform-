import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { spacing } from '../../design/tokens';
import { radius } from '../../design/tokens';
import { useColors } from '../../design/theme';

type BadgeVariant = 'neutral' | 'success' | 'warning' | 'danger' | 'accent';

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  accessibilityLabel?: string;
}

export function Badge({
  label,
  variant = 'neutral',
  accessibilityLabel,
}: BadgeProps) {
  const colors = useColors();

  const variantStyles = {
    neutral: { bg: colors.surface, text: colors.textSecondary },
    success: { bg: colors.success, text: colors.textOnSuccess },
    warning: { bg: colors.warning, text: colors.textPrimary },
    danger: { bg: colors.danger, text: colors.textOnDanger },
    accent: { bg: colors.accent, text: colors.textOnAccent },
  }[variant];

  return (
    <View
      style={[styles.badge, { backgroundColor: variantStyles.bg }]}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityRole="text"
    >
      <Text style={[styles.text, { color: variantStyles.text }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
});
