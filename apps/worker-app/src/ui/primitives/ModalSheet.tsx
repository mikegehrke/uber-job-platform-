import React from 'react';
import { View, Pressable, StyleSheet, Dimensions } from 'react-native';
import { spacing } from '../../design/tokens';
import { radius } from '../../design/tokens';
import { elevation } from '../../design/tokens';
import { useColors } from '../../design/theme';

const SCREEN_HEIGHT = Dimensions.get('window').height;

interface ModalSheetProps {
  children: React.ReactNode;
  visible: boolean;
  onClose?: () => void;
  maxHeightRatio?: number;
  accessibilityLabel?: string;
}

/**
 * ModalSheet — Blocking Modal für Contract, Offer etc.
 * Overlay + Bottom Sheet. Schließen nur wenn onClose gesetzt.
 */
export function ModalSheet({
  children,
  visible,
  onClose,
  maxHeightRatio = 0.9,
  accessibilityLabel,
}: ModalSheetProps) {
  const colors = useColors();

  if (!visible) return null;

  return (
    <View style={styles.overlay} accessibilityViewIsModal>
      <Pressable
        style={[styles.backdrop, { backgroundColor: colors.overlay }]}
        onPress={onClose}
        disabled={!onClose}
        accessibilityRole="button"
        accessibilityLabel="Schließen"
      />
      <View
        style={[
          styles.sheet,
          {
            backgroundColor: colors.surfaceElevated,
            maxHeight: SCREEN_HEIGHT * maxHeightRatio,
          },
          elevation.overlay,
        ]}
        accessibilityLabel={accessibilityLabel}
        accessibilityViewIsModal={true}
      >
        <View style={[styles.handle, { backgroundColor: colors.disabled }]} />
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-end',
    zIndex: 1000,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  sheet: {
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingTop: spacing.sm,
    paddingHorizontal: spacing['2xl'],
    paddingBottom: spacing['5xl'],
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: radius.full,
    alignSelf: 'center',
    marginBottom: spacing.lg,
  },
});
