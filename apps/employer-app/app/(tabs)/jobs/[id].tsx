import { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEmployerStore } from '../../../src/state';
import { callEdgeFunction, getSupabaseClient } from '../../../src/services';
import { toErrorToast } from '../../../src/services/errorMapping';
import { spacing, typography, useColors } from '../../../src/design';
import { Button } from '../../../src/ui/primitives';
import { Card } from '../../../src/ui/primitives';
import { Badge } from '../../../src/ui/primitives';
import { ErrorBoundary } from '../../../src/ui/states/ErrorBoundary';

/**
 * E02c: Job Detail — Edit + Publish Flow
 *
 * Responsibility: Job-Details anzeigen, bearbeiten, Publish-Button
 * Reads: jobs WHERE id={jobId}
 * Writes: Edge Function jobs/publish
 */
export default function JobDetailScreen() {
  return (
    <ErrorBoundary screen="JobDetail">
      <JobDetailContent />
    </ErrorBoundary>
  );
}

interface JobData {
  id: string;
  title: string;
  description: string;
  location: string;
  hourly_rate: number;
  status: string;
}

function JobDetailContent() {
  const colors = useColors();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const phase = useEmployerStore((s) => s.phase);
  const actionInFlight = useEmployerStore((s) => s.actionInFlight);
  const setActionInFlight = useEmployerStore((s) => s.setActionInFlight);
  const showToast = useEmployerStore((s) => s.showToast);
  const setPhase = useEmployerStore((s) => s.setPhase);

  const [job, setJob] = useState<JobData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const fetchJob = async () => {
      try {
        const supabase = getSupabaseClient();
        const { data, error } = await supabase
          .from('jobs')
          .select('id, title, description, location, hourly_rate, status')
          .eq('id', id)
          .single();
        if (error) throw error;
        if (!cancelled) setJob(data);
      } catch {
        if (!cancelled) showToast('Job konnte nicht geladen werden', 'error');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchJob();
    return () => { cancelled = true; };
  }, [id, showToast]);

  const handlePublish = useCallback(async () => {
    if (actionInFlight) return;
    setActionInFlight(true);
    try {
      await callEdgeFunction({
        functionName: 'jobs/publish',
        body: { jobId: id },
      });
      setPhase('published');
      setJob((prev) => prev ? { ...prev, status: 'published' } : prev);
      showToast('Job veröffentlicht', 'success');
    } catch (err) {
      const toast = toErrorToast(err);
      showToast(toast.message, toast.variant === 'warning' ? 'info' : toast.variant);
    } finally {
      setActionInFlight(false);
    }
  }, [actionInFlight, setActionInFlight, showToast, id, setPhase]);

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      <View style={styles.headerRow}>
        <Text style={[typography.title, { color: colors.textPrimary, flex: 1 }]}>
          Job Detail
        </Text>
        {phase === 'draft' && <Badge label="Draft" variant="neutral" />}
        {phase === 'published' && <Badge label="Live" variant="success" />}
        {phase === 'applicants_review' && <Badge label="Review" variant="accent" />}
      </View>

      <Text style={[typography.caption, { color: colors.textMuted, fontFamily: 'monospace', marginBottom: spacing.xl }]}>
        ID: {id}
      </Text>

      {loading ? (
        <Card variant="flat" style={styles.detailCard}>
          <Text style={[typography.body, { color: colors.textSecondary }]}>Laden…</Text>
        </Card>
      ) : job ? (
        <>
          <Card variant="flat" style={styles.detailCard}>
            <Text style={[typography.subheader, { color: colors.textPrimary, marginBottom: spacing.sm }]}>{job.title}</Text>
            <Text style={[typography.body, { color: colors.textSecondary, marginBottom: spacing.sm }]}>{job.description}</Text>
            <Text style={[typography.caption, { color: colors.textMuted }]}>📍 {job.location}</Text>
            <Text style={[typography.caption, { color: colors.textMuted }]}>💰 {job.hourly_rate} EUR/h</Text>
          </Card>
        </>
      ) : (
        <Card variant="flat" style={styles.detailCard}>
          <Text style={[typography.body, { color: colors.textSecondary }]}>Job nicht gefunden.</Text>
        </Card>
      )}

      {(phase === 'draft' || job?.status === 'draft') && (
        <View style={styles.actionArea}>
          <Button
            label="Job veröffentlichen"
            onPress={handlePublish}
            variant="primary"
            size="lg"
            loading={actionInFlight}
          />
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing['3xl'] },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
    gap: spacing.md,
  },
  detailCard: { marginBottom: spacing.xl },
  actionArea: { marginTop: spacing.lg },
});
