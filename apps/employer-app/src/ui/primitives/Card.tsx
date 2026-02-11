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

  const bg = variant === 'elevated' ? colors.surfaceElevated : colors.surface;
  const elev = variant === 'elevated' ? elevation.md : elevation.none;

  return (
    <View
      style={[
        styles.base,
        { backgroundColor: bg, borderColor: colors.border },
        elev,
        style,
      ]}
      accessibilityLabel={accessibilityLabel}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.lg,
  },
});
