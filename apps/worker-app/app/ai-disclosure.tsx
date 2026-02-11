import React from 'react';
import { ScrollView, Text, StyleSheet } from 'react-native';
import { spacing, typography, useColors } from '../src/design';
import { Card } from '../src/ui/primitives';

/**
 * AI Disclosure Screen — Store Compliance
 *
 * Pflichtseite: Erklärt KI-Nutzung, Datenschutz, keine PII.
 * Apple + Google verlangen Transparenz über AI-Nutzung.
 */
export default function AiDisclosureScreen() {
  const colors = useColors();

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      <Text style={[typography.title, { color: colors.textPrimary, marginBottom: spacing.lg }]}>
        KI-Hinweis
      </Text>

      <Card variant="flat" style={styles.section}>
        <Text style={[typography.micro, { color: colors.textSecondary, marginBottom: spacing.sm }]}>
          Was macht die KI?
        </Text>
        <Text style={[typography.body, { color: colors.textPrimary }]}>
          UberJob nutzt künstliche Intelligenz ausschließlich zur Erstellung von
          Vertragstext-Vorlagen. Auf Basis der Job-Daten (Titel, Beschreibung,
          Stundenlohn, Dauer) wird ein Vertragstext-Vorschlag generiert.
        </Text>
      </Card>

      <Card variant="flat" style={styles.section}>
        <Text style={[typography.micro, { color: colors.textSecondary, marginBottom: spacing.sm }]}>
          Was macht die KI nicht?
        </Text>
        <Text style={[typography.body, { color: colors.textPrimary }]}>
          Die KI trifft keine Entscheidungen über Bewerbungen, Anstellungen oder
          Vertragskonditionen. Es gibt kein Scoring, Ranking oder automatische
          Auswahl von Bewerbern. Alle Entscheidungen werden von Menschen getroffen.
        </Text>
      </Card>

      <Card variant="flat" style={styles.section}>
        <Text style={[typography.micro, { color: colors.textSecondary, marginBottom: spacing.sm }]}>
          Welche Daten werden verwendet?
        </Text>
        <Text style={[typography.body, { color: colors.textPrimary }]}>
          Nur strukturierte Job-Daten: Titel, Beschreibung, Stundenlohn, Währung,
          Dauer und Standort. Persönliche Daten wie E-Mail, Name, Telefonnummer
          oder andere identifizierende Informationen werden niemals an KI-Dienste
          übermittelt.
        </Text>
      </Card>

      <Card variant="flat" style={styles.section}>
        <Text style={[typography.micro, { color: colors.textSecondary, marginBottom: spacing.sm }]}>
          Datenweitergabe
        </Text>
        <Text style={[typography.body, { color: colors.textPrimary }]}>
          Die KI-Verarbeitung findet serverseitig statt. Die anonymisierten Job-Daten
          werden an einen KI-Anbieter zur Textgenerierung übermittelt. Der generierte
          Text wird anschließend als Vertragsvorlage gespeichert.
        </Text>
      </Card>

      <Card variant="flat" style={styles.section}>
        <Text style={[typography.micro, { color: colors.textSecondary, marginBottom: spacing.sm }]}>
          Deine Kontrolle
        </Text>
        <Text style={[typography.body, { color: colors.textPrimary }]}>
          Jeder Vertrag muss vor der Unterschrift vollständig geprüft werden.
          Es gibt keine automatische Zustimmung — du entscheidest aktiv, ob du
          den Vertrag akzeptierst. Ohne deine explizite Bestätigung wird kein
          Vertrag wirksam.
        </Text>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing['3xl'] },
  section: { marginBottom: spacing.md },
});
