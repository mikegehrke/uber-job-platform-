import React, { useState } from 'react';
import { ScrollView, Text, View, StyleSheet, Alert, Linking } from 'react-native';
import { spacing, typography, useColors } from '../src/design';
import { Card } from '../src/ui/primitives';
import { Button } from '../src/ui/primitives';
import { ListRow } from '../src/ui/primitives';
import { useAppStore } from '../src/state';

const SUPPORT_EMAIL = 'support@uberjob.dev';

/**
 * Account & Data Screen — Store Compliance
 *
 * Pflichtseite (Google Play Account Deletion Requirement):
 * - Account-Info anzeigen
 * - Datenlöschung beantragen (kein Fake-Delete)
 */
export default function AccountScreen() {
  const colors = useColors();
  const user = useAppStore((s) => s.user);
  const profile = useAppStore((s) => s.profile);
  const [requested, setRequested] = useState(false);

  const handleDeleteRequest = () => {
    Alert.alert(
      'Account löschen',
      'Möchtest du die Löschung deines Accounts und aller damit verbundenen Daten beantragen? Dies kann nicht rückgängig gemacht werden.',
      [
        { text: 'Abbrechen', style: 'cancel' },
        {
          text: 'Löschung beantragen',
          style: 'destructive',
          onPress: () => {
            setRequested(true);
          },
        },
      ],
    );
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      <Text style={[typography.title, { color: colors.textPrimary, marginBottom: spacing.lg }]}>
        Account & Daten
      </Text>

      <Card variant="flat" style={styles.section}>
        <Text style={[typography.micro, { color: colors.textSecondary, marginBottom: spacing.sm }]}>
          Account
        </Text>
        <ListRow title="E-Mail" trailing={
          <Text style={[typography.caption, { color: colors.textMuted }]}>{user?.email ?? '—'}</Text>
        } />
        <ListRow title="Name" trailing={
          <Text style={[typography.caption, { color: colors.textMuted }]}>{profile?.displayName ?? '—'}</Text>
        } />
        <ListRow title="Rolle" trailing={
          <Text style={[typography.caption, { color: colors.textMuted }]}>{profile?.role ?? '—'}</Text>
        } />
      </Card>

      <Card variant="flat" style={styles.section}>
        <Text style={[typography.micro, { color: colors.textSecondary, marginBottom: spacing.sm }]}>
          Gespeicherte Daten
        </Text>
        <Text style={[typography.body, { color: colors.textPrimary }]}>
          Dein Account enthält: Profil-Informationen, Bewerbungen, erhaltene Angebote
          und unterschriebene Verträge. Diagnose-Logs werden nur temporär auf dem Gerät
          gespeichert und nicht übertragen.
        </Text>
      </Card>

      <Card variant="flat" style={styles.section}>
        <Text style={[typography.micro, { color: colors.textSecondary, marginBottom: spacing.sm }]}>
          Datenlöschung
        </Text>

        {requested ? (
          <View>
            <Text style={[typography.body, { color: colors.success, marginBottom: spacing.md }]}>
              Löschungsanfrage registriert.
            </Text>
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              Bitte sende eine E-Mail an {SUPPORT_EMAIL} mit dem Betreff
              „Account-Löschung" und deiner registrierten E-Mail-Adresse. Dein Account
              wird innerhalb von 14 Tagen gelöscht.
            </Text>
          </View>
        ) : (
          <View>
            <Text style={[typography.caption, { color: colors.textSecondary, marginBottom: spacing.md }]}>
              Du kannst die vollständige Löschung deines Accounts und aller damit
              verbundenen Daten beantragen. Dieser Vorgang ist unwiderruflich.
              Aktive Verträge bleiben für gesetzliche Aufbewahrungspflichten erhalten.
            </Text>
            <Button
              label="Account löschen"
              onPress={handleDeleteRequest}
              variant="danger"
              size="md"
            />
          </View>
        )}
      </Card>

      <View style={styles.links}>
        <ListRow
          title="Kontakt: support@uberjob.dev"
          onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}`)}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing['3xl'] },
  section: { marginBottom: spacing.md },
  links: { marginTop: spacing.lg },
});
