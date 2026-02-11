import React from 'react';
import { Pressable, Text, ActivityIndicator, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { spacing } from '../../design/tokens';
import { typography } from '../../design/tokens';
import { radius } from '../../design/tokens';
import { useColors } from '../../design/theme';
import type { ColorRoles } from '../../design/tokens';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  loading?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
}

const SIZE_CONFIG: Record<ButtonSize, { height: number; paddingHorizontal: number; text: TextStyle }> = {
  sm: { height: 36, paddingHorizontal: spacing.lg, text: { fontSize: 13, fontWeight: '600' } },
  md: { height: 44, paddingHorizontal: spacing['2xl'], text: { fontSize: 15, fontWeight: '600' } },
  lg: { height: 52, paddingHorizontal: spacing['3xl'], text: { fontSize: 17, fontWeight: '600' } },
};

function getVariantStyles(variant: ButtonVariant, colors: ColorRoles, pressed: boolean) {
  const base: { container: ViewStyle; text: TextStyle } = {
    container: {},
    text: {},
  };

  switch (variant) {
    case 'primary':
      base.container = {
        backgroundColor: pressed ? colors.accent : colors.accent,
        opacity: pressed ? 0.85 : 1,
      };
      base.text = { color: colors.textOnAccent };
      break;
    case 'secondary':
      base.container = {
        backgroundColor: pressed ? colors.border : colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
      };
      base.text = { color: colors.textPrimary };
      break;
    case 'ghost':
      base.container = {
        backgroundColor: pressed ? colors.surface : 'transparent',
      };
      base.text = { color: colors.accent };
      break;
    case 'danger':
      base.container = {
        backgroundColor: pressed ? colors.danger : colors.danger,
        opacity: pressed ? 0.85 : 1,
      };
      base.text = { color: colors.textOnDanger };
      break;
  }

  return base;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  accessibilityLabel,
  accessibilityHint,
}: ButtonProps) {
  const colors = useColors();
  const sizeConfig = SIZE_CONFIG[size];

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      style={({ pressed }) => {
        const variantStyles = getVariantStyles(variant, colors, pressed);
        return [
          styles.base,
          {
            height: sizeConfig.height,
            paddingHorizontal: sizeConfig.paddingHorizontal,
            borderRadius: radius.md,
          },
          variantStyles.container,
          disabled && { backgroundColor: colors.disabled, borderColor: colors.disabled },
        ];
      }}
    >
      {({ pressed }) => {
        const variantStyles = getVariantStyles(variant, colors, pressed);
        if (loading) {
          return (
            <ActivityIndicator
              color={variant === 'ghost' ? colors.accent : colors.textOnAccent}
              size="small"
            />
          );
        }
        return (
          <Text
            style={[
              sizeConfig.text,
              variantStyles.text,
              disabled && { color: colors.textMuted },
            ]}
            numberOfLines={1}
          >
            {label}
          </Text>
        );
      }}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 44,
    minHeight: 44,
  },
});
