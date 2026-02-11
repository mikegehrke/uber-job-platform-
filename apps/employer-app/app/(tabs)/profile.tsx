import { useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useEmployerStore } from '../../src/state';
import { updateProfile } from '../../src/services/auth';
import { spacing, typography, useColors } from '../../src/design';
import { Card } from '../../src/ui/primitives';
import { Button } from '../../src/ui/primitives';
import { Input } from '../../src/ui/primitives';
import { ListRow } from '../../src/ui/primitives';
import { Badge } from '../../src/ui/primitives';

/**
 * E10: Employer Profile
 *
 * Responsibility: Profil anzeigen + bearbeiten, Logout, Diagnostics-Link
 * Reads: Profile aus Store (hydrated in bootstrap)
 * Writes: profiles.update(display_name)
 */
export default function ProfileScreen() {
  const colors = useColors();
  const router = useRouter();
  const profile = useEmployerStore((s) => s.profile);
  const phase = useEmployerStore((s) => s.phase);
  const userId = useEmployerStore((s) => s.user?.id ?? null);
  const logout = useEmployerStore((s) => s.logout);
  const showToast = useEmployerStore((s) => s.showToast);
  const actionInFlight = useEmployerStore((s) => s.actionInFlight);
  const setActionInFlight = useEmployerStore((s) => s.setActionInFlight);

  const [displayName, setDisplayName] = useState(profile?.displayName ?? '');
  const [editing, setEditing] = useState(false);

  const handleSaveProfile = async () => {
    if (!userId || actionInFlight) return;
    setActionInFlight(true);
    try {
      await updateProfile(userId, { display_name: displayName.trim() || undefined });
      useEmployerStore.setState({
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
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      <Text style={[typography.title, { color: colors.textPrimary, marginBottom: spacing.md }]}>
        Profil
      </Text>

      <Card variant="elevated" style={styles.cardSpacing}>
        <View style={styles.statusRow}>
          {editing ? (
            <Input
              label="Anzeigename"
              value={displayName}
              onChangeText={setDisplayName}
              placeholder="Dein Name"
            />
          ) : (
            <Text style={[typography.subheader, { color: colors.textPrimary }]}>
              {profile?.displayName ?? 'Employer'}
            </Text>
          )}
          <Badge label="Employer" variant="accent" />
        </View>
        <Text style={[typography.caption, { color: colors.textMuted, fontFamily: 'monospace', marginTop: spacing.sm }]}>
          {userId}
        </Text>
        <Text style={[typography.caption, { color: colors.textMuted, marginTop: spacing.xs }]}>
          Phase: {phase}
        </Text>

        <View style={{ marginTop: spacing.md }}>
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
              label="Bearbeiten"
              onPress={() => setEditing(true)}
              variant="ghost"
              size="sm"
            />
          )}
        </View>
      </Card>

      <Card variant="flat" style={styles.cardSpacing}>
        <ListRow
          title="Datenschutz"
          subtitle="Datenerfassung · Weitergabe · Löschung"
          onPress={() => router.push('/privacy')}
        />
        <ListRow
          title="Account & Daten"
          subtitle="Daten einsehen · Account löschen"
          onPress={() => router.push('/account')}
        />
        <ListRow
          title="KI-Hinweis"
          subtitle="Transparenz über KI-Nutzung"
          onPress={() => router.push('/ai-disclosure')}
        />
        <ListRow
          title="Diagnostics"
          subtitle="Runtime · State · Realtime"
          onPress={() => router.push('/diagnostics')}
        />
      </Card>

      <View style={styles.logoutArea}>
        <Button
          label="Abmelden"
          onPress={handleLogout}
          variant="secondary"
          size="lg"
          loading={actionInFlight}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing['3xl'] },
  cardSpacing: { marginBottom: spacing.md },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  editActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoutArea: { marginTop: spacing.xl },
});
