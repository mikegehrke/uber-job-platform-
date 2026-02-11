import { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useAppStore } from '../../src/state';
import { updateProfile } from '../../src/services/auth';
import { spacing, typography, useColors } from '../../src/design';
import { Card } from '../../src/ui/primitives';
import { ListRow } from '../../src/ui/primitives';
import { Button } from '../../src/ui/primitives';
import { Input } from '../../src/ui/primitives';

/**
 * W13/W14: ProfileScreen — Blueprint Screen Catalog
 *
 * Responsibility: Eigenes Profil anzeigen + bearbeiten, Logout
 * Reads: profiles WHERE id=me
 * Writes: profiles.update(display_name)
 */
export default function ProfileScreen() {
  const colors = useColors();
  const profile = useAppStore((s) => s.profile);
  const user = useAppStore((s) => s.user);
  const logout = useAppStore((s) => s.logout);
  const showToast = useAppStore((s) => s.showToast);
  const actionInFlight = useAppStore((s) => s.actionInFlight);
  const setActionInFlight = useAppStore((s) => s.setActionInFlight);
  const router = useRouter();

  const [displayName, setDisplayName] = useState(profile?.displayName ?? '');
  const [editing, setEditing] = useState(false);

  const handleSaveProfile = async () => {
    if (!user?.id || actionInFlight) return;
    setActionInFlight(true);
    try {
      await updateProfile(user.id, { display_name: displayName.trim() || undefined });
      useAppStore.setState({
        profile: profile
          ? { ...profile, displayName: displayName.trim() || null }
          : null,
      });
      setEditing(false);
      showToast('Profil gespeichert', 'success');
    } catch {
      showToast('Speichern fehlgeschlagen', 'error');
    } finally {
      setActionInFlight(false);
    }
  };

  const handleLogout = async () => {
    if (actionInFlight) return;
    setActionInFlight(true);
    try {
      await logout();
    } finally {
      setActionInFlight(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[typography.title, { color: colors.textPrimary, marginBottom: spacing.xl }]}>
        Profil
      </Text>

      <Card variant="flat" style={styles.cardSpacing}>
        <Text style={[typography.caption, { color: colors.textSecondary, marginBottom: spacing.xs }]}>
          Name
        </Text>
        {editing ? (
          <Input
            label="Anzeigename"
            value={displayName}
            onChangeText={setDisplayName}
            placeholder="Dein Name"
          />
        ) : (
          <Text style={[typography.subheader, { color: colors.textPrimary }]}>
            {profile?.displayName ?? '—'}
          </Text>
        )}
      </Card>

      <Card variant="flat" style={styles.cardSpacing}>
        <Text style={[typography.caption, { color: colors.textSecondary, marginBottom: spacing.xs }]}>
          Email
        </Text>
        <Text style={[typography.subheader, { color: colors.textPrimary }]}>
          {user?.email ?? '—'}
        </Text>
      </Card>

      <Card variant="flat" style={styles.cardSpacing}>
        <Text style={[typography.caption, { color: colors.textSecondary, marginBottom: spacing.xs }]}>
          Rolle
        </Text>
        <Text style={[typography.subheader, { color: colors.textPrimary }]}>
          {profile?.role ?? '—'}
        </Text>
      </Card>

      <View style={{ marginBottom: spacing.md }}>
        {editing ? (
          <View style={styles.editActions}>
            <Button
              label="Speichern"
              onPress={handleSaveProfile}
              variant="primary"
              size="sm"
              loading={actionInFlight}
            />
            <View style={{ width: spacing.sm }} />
            <Button
              label="Abbrechen"
              onPress={() => {
                setDisplayName(profile?.displayName ?? '');
                setEditing(false);
              }}
              variant="ghost"
              size="sm"
            />
          </View>
        ) : (
          <Button
            label="Profil bearbeiten"
            onPress={() => setEditing(true)}
            variant="ghost"
            size="sm"
          />
        )}
      </View>

      <View style={styles.menuSection}>
        <ListRow
          title="Datenschutz"
          trailing={<Text style={[typography.body, { color: colors.textMuted }]}>›</Text>}
          onPress={() => router.push('/privacy')}
        />
        <ListRow
          title="Account & Daten"
          trailing={<Text style={[typography.body, { color: colors.textMuted }]}>›</Text>}
          onPress={() => router.push('/account')}
        />
        <ListRow
          title="KI-Hinweis"
          trailing={<Text style={[typography.body, { color: colors.textMuted }]}>›</Text>}
          onPress={() => router.push('/ai-disclosure')}
        />
        <ListRow
          title="Diagnostics"
          trailing={<Text style={[typography.body, { color: colors.textMuted }]}>›</Text>}
          onPress={() => router.push('/diagnostics')}
        />
      </View>

      <View style={styles.logoutArea}>
        <Button
          label="Abmelden"
          onPress={handleLogout}
          variant="danger"
          size="lg"
          loading={actionInFlight}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: spacing.lg },
  cardSpacing: { marginBottom: spacing.md },
  editActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuSection: { marginTop: spacing.xl },
  logoutArea: { marginTop: spacing['3xl'] },
});
