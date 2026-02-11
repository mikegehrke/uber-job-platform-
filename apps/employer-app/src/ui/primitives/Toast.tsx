import React, { useEffect, useRef } from 'react';
import { Animated, Text, StyleSheet, ViewStyle } from 'react-native';
import { spacing } from '../../design/tokens';
import { radius } from '../../design/tokens';
import { elevation } from '../../design/tokens';
import { useColors } from '../../design/theme';

type ToastVariant = 'info' | 'success' | 'error';

interface ToastProps {
  message: string;
  variant?: ToastVariant;
  visible: boolean;
  onDismiss?: () => void;
  duration?: number;
  style?: ViewStyle;
}

export function Toast({
  message,
  variant = 'info',
  visible,
  onDismiss,
  duration = 3000,
  style,
}: ToastProps) {
  const colors = useColors();
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.timing(opacity, {
        toValue: 1,
        duration: 250,
        useNativeDriver: true,
      }).start();

      if (onDismiss) {
        const timer = setTimeout(onDismiss, duration);
        return () => clearTimeout(timer);
      }
    } else {
      Animated.timing(opacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
    return undefined;
  }, [visible, onDismiss, duration, opacity]);

  const variantStyles = {
    info: { bg: colors.surfaceElevated, text: colors.textPrimary },
    success: { bg: colors.success, text: colors.textOnSuccess },
    error: { bg: colors.danger, text: colors.textOnDanger },
  }[variant];

  if (!visible) return null;

  return (
    <Animated.View
      style={[
        styles.toast,
        elevation.md,
        { backgroundColor: variantStyles.bg, opacity },
        style,
      ]}
      accessibilityRole="alert"
      accessibilityLiveRegion="assertive"
    >
      <Text style={[styles.text, { color: variantStyles.text }]} numberOfLines={2}>
        {message}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    bottom: spacing['5xl'],
    left: spacing.xl,
    right: spacing.xl,
    borderRadius: radius.md,
    padding: spacing.lg,
    alignItems: 'center',
  },
  text: {
    fontSize: 15,
    fontWeight: '500',
    textAlign: 'center',
  },
});
