import { useState } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { resetPassword } from '../src/services/auth';
import { spacing, typography, useColors } from '../src/design';
import { Button } from '../src/ui/primitives';
import { Input } from '../src/ui/primitives';

/**
 * Password Reset Screen — Employer
 *
 * Responsibility: Passwort-Reset per E-Mail anfordern
 * Writes: supabase.auth.resetPasswordForEmail
 * Nach Erfolg: Bestätigungsmeldung → zurück zu Login
 */
export default function ResetPasswordScreen() {
  const colors = useColors();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleReset = async () => {
    setError(null);
    setLoading(true);
    try {
      await resetPassword(email);
      setSuccess(true);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Anfrage fehlgeschlagen';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.inner}>
          <Text style={[typography.display, styles.centered, { color: colors.textPrimary }]}>
            E-Mail gesendet
          </Text>
          <Text
            style={[
              typography.body,
              styles.centered,
              { color: colors.textSecondary, marginTop: spacing.lg, marginBottom: spacing['3xl'] },
            ]}
          >
            Falls ein Account mit dieser E-Mail existiert, erhältst du einen Link zum Zurücksetzen deines Passworts.
          </Text>
          <Button
            label="Zum Login"
            onPress={() => router.replace('/auth')}
            variant="primary"
            size="lg"
          />
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.inner}>
        <Text style={[typography.display, styles.centered, { color: colors.textPrimary }]}>
          Passwort zurücksetzen
        </Text>
        <Text
          style={[
            typography.subheader,
            styles.centered,
            { color: colors.textSecondary, marginBottom: spacing['3xl'] },
          ]}
        >
          Wir senden dir einen Reset-Link per E-Mail
        </Text>

        {error && (
          <View style={[styles.errorBox, { backgroundColor: colors.accentMuted }]}>
            <Text style={[typography.caption, { color: colors.danger }]}>{error}</Text>
          </View>
        )}

        <Input
          label="Email"
          value={email}
          onChangeText={setEmail}
          placeholder="Deine registrierte E-Mail"
          autoCapitalize="none"
          keyboardType="email-address"
          textContentType="emailAddress"
        />

        <View style={{ height: spacing.xl }} />

        <Button
          label="Reset-Link senden"
          onPress={handleReset}
          variant="primary"
          size="lg"
          loading={loading}
          disabled={!email}
        />

        <View style={{ height: spacing.lg }} />

        <Button
          label="Zurück zum Login"
          onPress={() => router.replace('/auth')}
          variant="ghost"
          size="md"
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  inner: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing['2xl'],
  },
  centered: {
    textAlign: 'center',
  },
  errorBox: {
    padding: spacing.md,
    borderRadius: 8,
    marginBottom: spacing.lg,
  },
});
