import React from 'react';
import { ScrollView, Text, View, StyleSheet, Linking } from 'react-native';
import { spacing, typography, useColors } from '../src/design';
import { Card } from '../src/ui/primitives';
import { ListRow } from '../src/ui/primitives';

const PRIVACY_URL = 'https://uberjob.dev/privacy';
const TERMS_URL = 'https://uberjob.dev/terms';
const SUPPORT_EMAIL = 'support@uberjob.dev';

/**
 * Privacy Screen — Store Compliance (iOS + Google Play)
 *
 * Pflichtseite: Datenschutz-Zusammenfassung, Links, Data Deletion Hinweis.
 * Keine Hex-Werte, nur Tokens.
 */
export default function PrivacyScreen() {
  const colors = useColors();

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      <Text style={[typography.title, { color: colors.textPrimary, marginBottom: spacing.lg }]}>
        Datenschutz
      </Text>

      <Card variant="flat" style={styles.section}>
        <Text style={[typography.micro, { color: colors.textSecondary, marginBottom: spacing.sm }]}>
          Datenerfassung
        </Text>
        <Text style={[typography.body, { color: colors.textPrimary }]}>
          Wir erfassen nur die Daten, die für den Betrieb der App notwendig sind:
          E-Mail-Adresse, Anzeigename und Vertragsdaten. Standortdaten werden nicht
          automatisch erfasst — Job-Standorte werden manuell als Text eingegeben.
        </Text>
      </Card>

      <Card variant="flat" style={styles.section}>
        <Text style={[typography.micro, { color: colors.textSecondary, marginBottom: spacing.sm }]}>
          Datenweitergabe
        </Text>
        <Text style={[typography.body, { color: colors.textPrimary }]}>
          Dein Name wird im Rahmen von Bewerbungen und Verträgen an Arbeitgeber
          weitergegeben. Darüber hinaus werden keine Daten an Dritte verkauft oder
          für Werbung genutzt. Kein Tracking, keine Werbe-SDKs.
        </Text>
      </Card>

      <Card variant="flat" style={styles.section}>
        <Text style={[typography.micro, { color: colors.textSecondary, marginBottom: spacing.sm }]}>
          KI-Nutzung
        </Text>
        <Text style={[typography.body, { color: colors.textPrimary }]}>
          Vertragsvorlagen werden KI-gestützt erstellt. Dabei werden ausschließlich
          Job-Daten (Titel, Beschreibung, Stundenlohn) verwendet — keine personen-
          bezogenen Daten. Weitere Informationen findest du unter „KI-Hinweis".
        </Text>
      </Card>

      <Card variant="flat" style={styles.section}>
        <Text style={[typography.micro, { color: colors.textSecondary, marginBottom: spacing.sm }]}>
          Datenlöschung
        </Text>
        <Text style={[typography.body, { color: colors.textPrimary }]}>
          Du kannst jederzeit die Löschung deines Accounts und deiner Daten
          beantragen. Gehe dazu auf „Account & Daten" in deinem Profil oder
          kontaktiere uns direkt per E-Mail.
        </Text>
      </Card>

      <Card variant="flat" style={styles.section}>
        <Text style={[typography.micro, { color: colors.textSecondary, marginBottom: spacing.sm }]}>
          Sicherheit
        </Text>
        <Text style={[typography.body, { color: colors.textPrimary }]}>
          Alle Daten werden verschlüsselt übertragen (TLS 1.2+). Auth-Tokens
          werden im sicheren Geräte-Speicher abgelegt (Keychain/Keystore).
          Verträge werden mit SHA-256 Hash gegen Manipulation geschützt.
        </Text>
      </Card>

      <View style={styles.links}>
        <ListRow
          title="Datenschutzerklärung (vollständig)"
          onPress={() => Linking.openURL(PRIVACY_URL)}
        />
        <ListRow
          title="Nutzungsbedingungen"
          onPress={() => Linking.openURL(TERMS_URL)}
        />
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
