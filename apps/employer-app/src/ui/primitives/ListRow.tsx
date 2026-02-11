import React from 'react';
import { Pressable, View, Text, StyleSheet } from 'react-native';
import { spacing } from '../../design/tokens';
import { typography } from '../../design/tokens';
import { useColors } from '../../design/theme';

interface ListRowProps {
  title: string;
  subtitle?: string;
  trailing?: React.ReactNode;
  onPress?: () => void;
  accessibilityLabel?: string;
  accessibilityHint?: string;
}

export function ListRow({
  title,
  subtitle,
  trailing,
  onPress,
  accessibilityLabel,
  accessibilityHint,
}: ListRowProps) {
  const colors = useColors();

  const content = (
    <View style={styles.row}>
      <View style={styles.textContainer}>
        <Text style={[typography.body, { color: colors.textPrimary }]} numberOfLines={1}>
          {title}
        </Text>
        {subtitle && (
          <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 2 }]} numberOfLines={1}>
            {subtitle}
          </Text>
        )}
      </View>
      {trailing && <View style={styles.trailing}>{trailing}</View>}
    </View>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? title}
        accessibilityHint={accessibilityHint}
        style={({ pressed }) => [
          styles.pressable,
          { borderBottomColor: colors.border },
          pressed && { backgroundColor: colors.surface },
        ]}
      >
        {content}
      </Pressable>
    );
  }

  return (
    <View
      style={[styles.pressable, { borderBottomColor: colors.border }]}
      accessibilityLabel={accessibilityLabel ?? title}
    >
      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  pressable: {
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    minHeight: 48,
  },
  textContainer: {
    flex: 1,
  },
  trailing: {
    marginLeft: spacing.md,
  },
});
