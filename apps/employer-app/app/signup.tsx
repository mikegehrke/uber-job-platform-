import { useState } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { signUp } from '../src/services/auth';
import { spacing, typography, useColors } from '../src/design';
import { Button } from '../src/ui/primitives';
import { Input } from '../src/ui/primitives';

/**
 * Employer Sign-Up Screen
 *
 * Responsibility: Neuen Employer-Account registrieren
 * Writes: supabase.auth.signUp mit role=employer
 * Nach Erfolg: Hinweis auf E-Mail-Bestätigung → zurück zu Login
 */
export default function SignUpScreen() {
  const colors = useColors();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSignUp = async () => {
    setError(null);

    if (password !== confirmPassword) {
      setError('Passwörter stimmen nicht überein');
      return;
    }

    if (password.length < 8) {
      setError('Passwort muss mindestens 8 Zeichen lang sein');
      return;
    }

    setLoading(true);
    try {
      await signUp(email, password, 'employer');
      setSuccess(true);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Registrierung fehlgeschlagen';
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
            Registrierung erfolgreich
          </Text>
          <Text
            style={[
              typography.body,
              styles.centered,
              { color: colors.textSecondary, marginTop: spacing.lg, marginBottom: spacing['3xl'] },
            ]}
          >
            Bitte prüfe deine E-Mails und bestätige deinen Account. Danach kannst du dich anmelden.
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
          Registrieren
        </Text>
        <Text
          style={[
            typography.subheader,
            styles.centered,
            { color: colors.textSecondary, marginBottom: spacing['3xl'] },
          ]}
        >
          Employer Account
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
          placeholder="Mindestens 8 Zeichen"
          secureTextEntry
          textContentType="newPassword"
        />

        <View style={{ height: spacing.md }} />

        <Input
          label="Passwort bestätigen"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          placeholder="Passwort wiederholen"
          secureTextEntry
          textContentType="newPassword"
        />

        <View style={{ height: spacing.xl }} />

        <Button
          label="Registrieren"
          onPress={handleSignUp}
          variant="primary"
          size="lg"
          loading={loading}
          disabled={!email || !password || !confirmPassword}
        />

        <View style={{ height: spacing.lg }} />

        <Button
          label="Bereits registriert? Anmelden"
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
