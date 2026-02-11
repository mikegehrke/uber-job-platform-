import React, { useState } from 'react';
import { TextInput, View, Text, StyleSheet } from 'react-native';
import { spacing } from '../../design/tokens';
import { typography } from '../../design/tokens';
import { radius } from '../../design/tokens';
import { useColors } from '../../design/theme';

type InputState = 'default' | 'focused' | 'error' | 'disabled';

interface InputProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  label?: string;
  error?: string;
  disabled?: boolean;
  secureTextEntry?: boolean;
  keyboardType?: 'default' | 'email-address' | 'numeric' | 'phone-pad';
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  textContentType?: string;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  multiline?: boolean;
  numberOfLines?: number;
}

export function Input({
  value,
  onChangeText,
  placeholder,
  label,
  error,
  disabled = false,
  secureTextEntry,
  keyboardType,
  autoCapitalize,
  textContentType,
  accessibilityLabel,
  accessibilityHint,
  multiline,
  numberOfLines,
}: InputProps) {
  const colors = useColors();
  const [focused, setFocused] = useState(false);

  const state: InputState = disabled ? 'disabled' : error ? 'error' : focused ? 'focused' : 'default';

  const borderColor = {
    default: colors.border,
    focused: colors.accent,
    error: colors.danger,
    disabled: colors.disabled,
  }[state];

  const bgColor = disabled ? colors.surface : colors.surfaceElevated;

  return (
    <View style={styles.container}>
      {label && (
        <Text
          style={[
            typography.caption,
            { color: state === 'error' ? colors.danger : colors.textSecondary, marginBottom: spacing.xs },
          ]}
        >
          {label}
        </Text>
      )}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        editable={!disabled}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        textContentType={textContentType as any}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        multiline={multiline}
        numberOfLines={numberOfLines}
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityHint={accessibilityHint}
        accessibilityState={{ disabled }}
        style={[
          styles.input,
          typography.body,
          {
            backgroundColor: bgColor,
            borderColor,
            color: disabled ? colors.textMuted : colors.textPrimary,
            borderRadius: radius.md,
          },
          multiline && { minHeight: 100, textAlignVertical: 'top' },
        ]}
      />
      {error && (
        <Text
          style={[
            typography.caption,
            { color: colors.danger, marginTop: spacing.xs },
          ]}
          accessibilityRole="alert"
        >
          {error}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  input: {
    minHeight: 48,
    borderWidth: 1,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
});
