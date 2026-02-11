import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { spacing } from '../../design/tokens';
import { radius } from '../../design/tokens';
import { useColors } from '../../design/theme';
import type { ColorRoles } from '../../design/tokens';

type BadgeVariant = 'neutral' | 'success' | 'warning' | 'danger';

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  accessibilityLabel?: string;
}

function getBadgeColors(variant: BadgeVariant, colors: ColorRoles) {
  switch (variant) {
    case 'success':
      return { bg: colors.success, text: colors.textOnSuccess };
    case 'warning':
      return { bg: colors.warning, text: colors.textInverse };
    case 'danger':
      return { bg: colors.danger, text: colors.textOnDanger };
    case 'neutral':
    default:
      return { bg: colors.surface, text: colors.textSecondary };
  }
}

export function Badge({
  label,
  variant = 'neutral',
  accessibilityLabel,
}: BadgeProps) {
  const colors = useColors();
  const badgeColors = getBadgeColors(variant, colors);

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: badgeColors.bg, borderRadius: radius.full },
      ]}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityRole="text"
    >
      <Text
        style={[
          styles.label,
          { color: badgeColors.text },
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    minHeight: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
});
