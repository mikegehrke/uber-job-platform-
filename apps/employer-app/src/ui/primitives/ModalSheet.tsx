import React from 'react';
import { View, Pressable, StyleSheet, ViewStyle } from 'react-native';
import { spacing } from '../../design/tokens';
import { radius } from '../../design/tokens';
import { elevation } from '../../design/tokens';
import { useColors } from '../../design/theme';

interface ModalSheetProps {
  children: React.ReactNode;
  onDismiss?: () => void;
  style?: ViewStyle;
}

export function ModalSheet({ children, onDismiss, style }: ModalSheetProps) {
  const colors = useColors();

  return (
    <View style={[styles.overlay, { backgroundColor: colors.overlay }]}>
      {onDismiss && (
        <Pressable style={styles.backdrop} onPress={onDismiss} accessibilityRole="button" accessibilityLabel="Schließen" />
      )}
      <View
        style={[
          styles.sheet,
          elevation.overlay,
          {
            backgroundColor: colors.surfaceElevated,
            borderTopLeftRadius: radius.xl,
            borderTopRightRadius: radius.xl,
          },
          style,
        ]}
      >
        <View style={[styles.handle, { backgroundColor: colors.disabled }]} />
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  sheet: {
    padding: spacing['2xl'],
    paddingBottom: spacing['3xl'],
    maxHeight: '90%',
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: spacing.lg,
  },
});
