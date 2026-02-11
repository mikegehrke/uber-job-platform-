import React, { useEffect, useRef } from 'react';
import { Animated, Text, StyleSheet, Pressable } from 'react-native';
import { spacing } from '../../design/tokens';
import { radius } from '../../design/tokens';
import { elevation } from '../../design/tokens';
import { useColors } from '../../design/theme';
import type { ColorRoles } from '../../design/tokens';

type ToastVariant = 'success' | 'error' | 'info';

interface ToastProps {
  message: string;
  variant?: ToastVariant;
  visible: boolean;
  onDismiss: () => void;
  duration?: number;
  accessibilityLabel?: string;
}

function getToastColors(variant: ToastVariant, colors: ColorRoles) {
  switch (variant) {
    case 'success':
      return { bg: colors.success, text: colors.textOnSuccess };
    case 'error':
      return { bg: colors.danger, text: colors.textOnDanger };
    case 'info':
    default:
      return { bg: colors.textPrimary, text: colors.background };
  }
}

export function Toast({
  message,
  variant = 'info',
  visible,
  onDismiss,
  duration = 3000,
  accessibilityLabel,
}: ToastProps) {
  const colors = useColors();
  const toastColors = getToastColors(variant, colors);
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }),
        Animated.timing(translateY, { toValue: 0, duration: 200, useNativeDriver: true }),
      ]).start();

      const timer = setTimeout(() => {
        Animated.parallel([
          Animated.timing(opacity, { toValue: 0, duration: 150, useNativeDriver: true }),
          Animated.timing(translateY, { toValue: 20, duration: 150, useNativeDriver: true }),
        ]).start(() => onDismiss());
      }, duration);

      return () => clearTimeout(timer);
    } else {
      opacity.setValue(0);
      translateY.setValue(20);
    }
  }, [visible, duration, onDismiss, opacity, translateY]);

  if (!visible) return null;

  return (
    <Animated.View
      style={[
        styles.container,
        { backgroundColor: toastColors.bg, opacity, transform: [{ translateY }] },
        elevation.md,
      ]}
      accessibilityRole="alert"
      accessibilityLabel={accessibilityLabel ?? message}
    >
      <Pressable onPress={onDismiss} style={styles.pressable}>
        <Text style={[styles.message, { color: toastColors.text }]} numberOfLines={2}>
          {message}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: spacing['5xl'],
    left: spacing.lg,
    right: spacing.lg,
    borderRadius: radius.md,
    minHeight: 44,
    zIndex: 2000,
  },
  pressable: {
    padding: spacing.lg,
    minHeight: 44,
    justifyContent: 'center',
  },
  message: {
    fontSize: 15,
    fontWeight: '500',
    lineHeight: 20,
  },
});
