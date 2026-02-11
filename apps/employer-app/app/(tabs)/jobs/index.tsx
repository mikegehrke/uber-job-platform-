import { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList } from 'react-native';
import { useRouter } from 'expo-router';
import { useEmployerStore } from '../../../src/state';
import { getSupabaseClient } from '../../../src/services';
import { spacing, typography, useColors } from '../../../src/design';
import { Card } from '../../../src/ui/primitives';
import { ListRow } from '../../../src/ui/primitives';
import { Badge } from '../../../src/ui/primitives';
import { Button } from '../../../src/ui/primitives';
import { EmptyState } from '../../../src/ui/states';

/**
 * E02: Jobs Overview — Draft/Create/Edit + Published + Applicant List
 *
 * Responsibility: Alle Jobs des Employers, Create-Button, Statusanzeige
 * Reads: jobs WHERE employer_id=me
 * Realtime: Channel jobs:employer:{id}
 */
interface JobItem {
  id: string;
  title: string;
  status: string;
  location: string;
  hourly_rate: number;
}

export default function JobsScreen() {
  const colors = useColors();
  const router = useRouter();
  const phase = useEmployerStore((s) => s.phase);
  const activeJobId = useEmployerStore((s) => s.activeJobId);
  const user = useEmployerStore((s) => s.user);
  const showToast = useEmployerStore((s) => s.showToast);

  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const fetchJobs = useCallback(async () => {
    if (!user) return;
    try {
      const supabase = getSupabaseClient();
      const { data, error } = await supabase
        .from('jobs')
        .select('id, title, status, location, hourly_rate')
        .eq('employer_id', user.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      setJobs(data ?? []);
    } catch {
      showToast('Jobs konnten nicht geladen werden', 'error');
    }
  }, [user, showToast]);

  useEffect(() => { fetchJobs(); }, [fetchJobs]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchJobs();
    setRefreshing(false);
  }, [fetchJobs]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[typography.title, { color: colors.textPrimary }]}>
          Meine Jobs
        </Text>
        <Button
          label="Neuer Job"
          onPress={() => router.push('/(tabs)/jobs/create')}
          variant="primary"
          size="md"
        />
      </View>

      {phase === 'draft' && activeJobId && (
        <Card variant="elevated" style={styles.cardSpacing}>
          <View style={styles.statusRow}>
            <Text style={[typography.subheader, { color: colors.textPrimary }]}>Entwurf</Text>
            <Badge label="Draft" variant="neutral" />
          </View>
          <Text style={[typography.caption, { color: colors.textMuted, fontFamily: 'monospace', marginTop: spacing.sm }]}>
            ID: {activeJobId}
          </Text>
          <View style={{ marginTop: spacing.md }}>
            <Button
              label="Bearbeiten"
              onPress={() => router.push(`/(tabs)/jobs/${activeJobId}`)}
              variant="secondary"
              size="sm"
            />
          </View>
        </Card>
      )}

      {phase === 'published' && activeJobId && (
        <Card variant="elevated" style={styles.cardSpacing}>
          <View style={styles.statusRow}>
            <Text style={[typography.subheader, { color: colors.textPrimary }]}>Veröffentlicht</Text>
            <Badge label="Live" variant="success" />
          </View>
          <Text style={[typography.caption, { color: colors.textMuted, fontFamily: 'monospace', marginTop: spacing.sm }]}>
            ID: {activeJobId}
          </Text>
        </Card>
      )}

      {phase === 'applicants_review' && activeJobId && (
        <Card variant="elevated" style={styles.cardSpacing}>
          <View style={styles.statusRow}>
            <Text style={[typography.subheader, { color: colors.textPrimary }]}>Bewerber vorhanden</Text>
            <Badge label="Review" variant="accent" />
          </View>
          <View style={{ marginTop: spacing.md }}>
            <Button
              label="Bewerber ansehen"
              onPress={() => router.push(`/(tabs)/jobs/${activeJobId}/applicants`)}
              variant="primary"
              size="md"
            />
          </View>
        </Card>
      )}

      <FlatList
        data={jobs}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <Card variant="flat" style={styles.cardSpacing}>
            <ListRow
              title={item.title}
              subtitle={`${item.status} · ${item.location ?? ''}`}
              onPress={() => router.push(`/(tabs)/jobs/${item.id}`)}
            />
          </Card>
        )}
        ListEmptyComponent={
          phase === 'idle' ? (
            <EmptyState
              title="Keine Jobs"
              message="Erstelle deinen ersten Job"
            />
          ) : null
        }
        refreshing={refreshing}
        onRefresh={handleRefresh}
        contentContainerStyle={styles.list}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.lg,
    paddingBottom: spacing.sm,
  },
  list: { padding: spacing.lg, paddingTop: spacing.sm, flexGrow: 1 },
  cardSpacing: { marginBottom: spacing.md },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
