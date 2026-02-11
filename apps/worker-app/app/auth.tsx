import { useState } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { useAppStore } from '../src/state';
import { spacing, typography, useColors } from '../src/design';
import { Button } from '../src/ui/primitives';
import { Input } from '../src/ui/primitives';

/**
 * W01/W02: Auth Screen (Login / Register) — Blueprint Screen Catalog
 *
 * Responsibility: Email+Password Authentication via Supabase Auth
 * Writes: supabase.auth.signInWithPassword / signUp
 * Transitions: unauthenticated → idle (on success)
 */
export default function AuthScreen() {
  const colors = useColors();
  const router = useRouter();
  const login = useAppStore((s) => s.login);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async () => {
    setError(null);
    setLoading(true);
    try {
      await login(email, password);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Login fehlgeschlagen';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.inner}>
        <Text style={[typography.display, styles.centered, { color: colors.textPrimary }]}>
          Uber Job
        </Text>
        <Text style={[typography.subheader, styles.centered, { color: colors.textSecondary, marginBottom: spacing['3xl'] }]}>
          Worker Login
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
          placeholder="Email"
          autoCapitalize="none"
          keyboardType="email-address"
          textContentType="emailAddress"
        />

        <View style={{ height: spacing.md }} />

        <Input
          label="Passwort"
          value={password}
          onChangeText={setPassword}
          placeholder="Passwort"
          secureTextEntry
          textContentType="password"
        />

        <View style={{ height: spacing.xl }} />

        <Button
          label="Anmelden"
          onPress={handleLogin}
          variant="primary"
          size="lg"
          loading={loading}
          disabled={!email || !password}
        />

        <View style={{ height: spacing.md }} />

        <Button
          label="Passwort vergessen?"
          onPress={() => router.push('/reset-password')}
          variant="ghost"
          size="md"
        />

        <View style={{ height: spacing.sm }} />

        <Button
          label="Noch kein Account? Registrieren"
          onPress={() => router.push('/signup')}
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
    marginBottom: spacing.xs,
  },
  errorBox: {
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
});
