import { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useEmployerStore } from '../../../src/state';
import { callEdgeFunction } from '../../../src/services';
import { toErrorToast } from '../../../src/services/errorMapping';
import { spacing, typography, useColors } from '../../../src/design';
import { Button } from '../../../src/ui/primitives';
import { Input } from '../../../src/ui/primitives';
import { Card } from '../../../src/ui/primitives';

/**
 * E02b: Job Create/Edit Screen
 *
 * Responsibility: Neuen Job erstellen (Draft) oder existierenden bearbeiten
 * Writes: Edge Function jobs/create, jobs/update
 * Transitions: idle → draft (create), draft → published (publish)
 */
export default function JobCreateScreen() {
  const colors = useColors();
  const router = useRouter();
  const showToast = useEmployerStore((s) => s.showToast);
  const actionInFlight = useEmployerStore((s) => s.actionInFlight);
  const setActionInFlight = useEmployerStore((s) => s.setActionInFlight);
  const setActiveJob = useEmployerStore((s) => s.setActiveJob);
  const setPhase = useEmployerStore((s) => s.setPhase);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [hourlyRate, setHourlyRate] = useState('');

  const handleSaveDraft = useCallback(async () => {
    if (actionInFlight) return;
    setActionInFlight(true);
    try {
      const job = await callEdgeFunction<{ id: string }>({
        functionName: 'jobs/create',
        body: { title, description, location, hourlyRate: parseFloat(hourlyRate) || 0 },
      });
      setActiveJob(job.id);
      setPhase('draft');
      showToast('Job als Entwurf gespeichert', 'success');
      router.back();
    } catch (err) {
      const toast = toErrorToast(err);
      showToast(toast.message, toast.variant === 'warning' ? 'info' : toast.variant);
    } finally {
      setActionInFlight(false);
    }
  }, [actionInFlight, setActionInFlight, showToast, router, title, description, location, hourlyRate, setActiveJob, setPhase]);

  const handlePublish = useCallback(async () => {
    if (actionInFlight) return;
    setActionInFlight(true);
    try {
      // Create the job first, then immediately publish
      const job = await callEdgeFunction<{ id: string }>({
        functionName: 'jobs/create',
        body: { title, description, location, hourlyRate: parseFloat(hourlyRate) || 0 },
      });
      await callEdgeFunction({
        functionName: 'jobs/publish',
        body: { jobId: job.id },
      });
      setActiveJob(job.id);
      setPhase('published');
      showToast('Job veröffentlicht', 'success');
      router.back();
    } catch (err) {
      const toast = toErrorToast(err);
      showToast(toast.message, toast.variant === 'warning' ? 'info' : toast.variant);
    } finally {
      setActionInFlight(false);
    }
  }, [actionInFlight, setActionInFlight, showToast, router, title, description, location, hourlyRate, setActiveJob, setPhase]);

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      <Text style={[typography.title, { color: colors.textPrimary, marginBottom: spacing.xl }]}>
        Neuer Job
      </Text>

      <Input
        label="Titel"
        value={title}
        onChangeText={setTitle}
        placeholder="z.B. Lagerist Vollzeit"
      />
      <View style={{ height: spacing.md }} />

      <Input
        label="Beschreibung"
        value={description}
        onChangeText={setDescription}
        placeholder="Jobbeschreibung"
        multiline
        numberOfLines={4}
      />
      <View style={{ height: spacing.md }} />

      <Input
        label="Standort"
        value={location}
        onChangeText={setLocation}
        placeholder="z.B. Berlin"
      />
      <View style={{ height: spacing.md }} />

      <Input
        label="Stundensatz (EUR)"
        value={hourlyRate}
        onChangeText={setHourlyRate}
        placeholder="0.00"
        keyboardType="numeric"
      />

      <View style={{ height: spacing.xl }} />

      <Card variant="flat" style={styles.preflightCard}>
        <Text style={[typography.micro, { color: colors.textSecondary, marginBottom: spacing.sm }]}>
          Preflight Check
        </Text>
        <Text style={[typography.caption, { color: title ? colors.success : colors.textMuted }]}>
          ✓ Titel {title ? 'vorhanden' : 'fehlt'}
        </Text>
        <Text style={[typography.caption, { color: description ? colors.success : colors.textMuted }]}>
          ✓ Beschreibung {description ? 'vorhanden' : 'fehlt'}
        </Text>
        <Text style={[typography.caption, { color: location ? colors.success : colors.textMuted }]}>
          ✓ Standort {location ? 'vorhanden' : 'fehlt'}
        </Text>
        <Text style={[typography.caption, { color: hourlyRate ? colors.success : colors.textMuted }]}>
          ✓ Stundensatz {hourlyRate ? 'vorhanden' : 'fehlt'}
        </Text>
      </Card>

      <View style={{ height: spacing.xl }} />

      <Button
        label="Als Entwurf speichern"
        onPress={handleSaveDraft}
        variant="secondary"
        size="lg"
        loading={actionInFlight}
        disabled={!title || !description}
      />

      <View style={{ height: spacing.md }} />

      <Button
        label="Veröffentlichen"
        onPress={handlePublish}
        variant="primary"
        size="lg"
        loading={actionInFlight}
        disabled={!title || !description || !location || !hourlyRate}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing['3xl'] },
  preflightCard: { marginBottom: spacing.md },
});
