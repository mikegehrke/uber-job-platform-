import { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAppStore } from '../../../src/state';
import { getSupabaseClient, callEdgeFunction } from '../../../src/services';
import { toErrorToast } from '../../../src/services/errorMapping';
import { spacing, typography, useColors } from '../../../src/design';
import { Button } from '../../../src/ui/primitives';
import { Card } from '../../../src/ui/primitives';
import { ErrorBoundary } from '../../../src/ui/states/ErrorBoundary';

/**
 * W04: JobDetailScreen — Blueprint Screen Catalog
 *
 * Responsibility: Zeigt vollständige Job-Details, ermöglicht Bewerbung
 * Reads: jobs WHERE id={jobId}
 * Realtime: Channel jobs:public für diesen Job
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
  const actionInFlight = useAppStore((s) => s.actionInFlight);
  const setActionInFlight = useAppStore((s) => s.setActionInFlight);
  const showToast = useAppStore((s) => s.showToast);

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
        // Silent fail
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchJob();
    return () => { cancelled = true; };
  }, [id]);

  const handleApply = useCallback(async () => {
    if (actionInFlight) return;
    setActionInFlight(true);
    try {
      await callEdgeFunction({
        functionName: 'applications/apply',
        body: { jobId: id },
      });
      showToast('Bewerbung gesendet', 'success');
      router.back();
    } catch (err) {
      const toast = toErrorToast(err);
      showToast(toast.message, toast.variant === 'warning' ? 'info' : toast.variant);
    } finally {
      setActionInFlight(false);
    }
  }, [actionInFlight, setActionInFlight, showToast, id, router]);

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      <Text style={[typography.title, { color: colors.textPrimary, marginBottom: spacing.sm }]}>
        Job Detail
      </Text>
      <Text style={[typography.caption, { color: colors.textMuted, marginBottom: spacing.xl, fontFamily: 'monospace' }]}>
        ID: {id}
      </Text>

      {loading ? (
        <Card variant="flat" style={styles.detailCard}>
          <Text style={[typography.body, { color: colors.textSecondary }]}>Laden…</Text>
        </Card>
      ) : job ? (
        <Card variant="flat" style={styles.detailCard}>
          <Text style={[typography.subheader, { color: colors.textPrimary, marginBottom: spacing.sm }]}>{job.title}</Text>
          <Text style={[typography.body, { color: colors.textSecondary, marginBottom: spacing.sm }]}>{job.description}</Text>
          <Text style={[typography.caption, { color: colors.textMuted }]}>📍 {job.location}</Text>
          <Text style={[typography.caption, { color: colors.textMuted }]}>💰 {job.hourly_rate} EUR/h</Text>
        </Card>
      ) : (
        <Card variant="flat" style={styles.detailCard}>
          <Text style={[typography.body, { color: colors.textSecondary }]}>Job nicht gefunden.</Text>
        </Card>
      )}

      <View style={styles.actionArea}>
        <Button
          label="Bewerben"
          onPress={handleApply}
          variant="primary"
          size="lg"
          loading={actionInFlight}
          disabled={!job || job.status !== 'published'}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing['3xl'] },
  detailCard: { marginBottom: spacing.xl },
  actionArea: { marginTop: spacing.lg },
});
