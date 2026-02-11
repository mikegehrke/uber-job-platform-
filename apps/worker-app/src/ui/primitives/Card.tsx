import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { spacing } from '../../design/tokens';
import { radius } from '../../design/tokens';
import { elevation } from '../../design/tokens';
import { useColors } from '../../design/theme';

type CardVariant = 'flat' | 'elevated';

interface CardProps {
  children: React.ReactNode;
  variant?: CardVariant;
  style?: ViewStyle;
  accessibilityLabel?: string;
}

export function Card({
  children,
  variant = 'flat',
  style,
  accessibilityLabel,
}: CardProps) {
  const colors = useColors();

  const variantStyles: ViewStyle =
    variant === 'elevated'
      ? {
          backgroundColor: colors.surfaceElevated,
          ...elevation.md,
        }
      : {
          backgroundColor: colors.surface,
        };

  return (
    <View
      style={[styles.base, variantStyles, style]}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="summary"
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
});
