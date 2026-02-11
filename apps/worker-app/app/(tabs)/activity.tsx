import { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList } from 'react-native';
import { useAppStore } from '../../src/state';
import { getSupabaseClient } from '../../src/services';
import { spacing, typography, useColors } from '../../src/design';
import { Card } from '../../src/ui/primitives';
import { Badge } from '../../src/ui/primitives';
import { ListRow } from '../../src/ui/primitives';
import { EmptyState } from '../../src/ui/states';

/**
 * W06/W11/W12: Activity Screen — Blueprint Screen Catalog
 *
 * Responsibility: Applications, Active Assignment, Completion Summary
 * Reads: applications WHERE worker_id=me, assignments WHERE worker_id=me
 * Realtime: Channel assignments:worker:{id}
 *
 * Shows different content based on AppPhase:
 * - idle: My Applications list
 * - assigned/working: Active Assignment
 * - completed: Completion Summary
 */

interface ApplicationItem {
  id: string;
  job_title: string;
  status: string;
  created_at: string;
}

export default function ActivityScreen() {
  const colors = useColors();
  const phase = useAppStore((s) => s.phase);
  const activeAssignmentId = useAppStore((s) => s.activeAssignmentId);
  const user = useAppStore((s) => s.user);

  const [applications, setApplications] = useState<ApplicationItem[]>([]);

  const fetchApplications = useCallback(async () => {
    if (!user) return;
    try {
      const supabase = getSupabaseClient();
      const { data, error } = await supabase
        .from('applications')
        .select('id, status, created_at, jobs!applications_job_id_fkey(title)')
        .eq('worker_id', user.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      const mapped = (data ?? []).map((a: Record<string, unknown>) => ({
        id: a.id as string,
        status: a.status as string,
        created_at: a.created_at as string,
        job_title: ((a.jobs as Record<string, unknown>)?.title as string) ?? 'Job',
      }));
      setApplications(mapped);
    } catch {
      // Silent fail
    }
  }, [user]);

  useEffect(() => { fetchApplications(); }, [fetchApplications]);

  if (phase === 'working' || phase === 'assigned') {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Text style={[typography.title, { color: colors.textPrimary, marginBottom: spacing.lg }]}>
          Aktives Assignment
        </Text>
        <Card variant="elevated">
          <View style={styles.statusRow}>
            <Text style={[typography.caption, { color: colors.textSecondary }]}>Status</Text>
            <Badge
              label={phase === 'working' ? 'In Arbeit' : 'Zugewiesen'}
              variant={phase === 'working' ? 'success' : 'neutral'}
            />
          </View>
          <Text style={[typography.header, { color: colors.textPrimary, marginTop: spacing.md }]}>
            {phase === 'working' ? 'In Arbeit' : 'Zugewiesen'}
          </Text>
          <Text style={[typography.caption, { color: colors.textMuted, fontFamily: 'monospace', marginTop: spacing.sm }]}>
            ID: {activeAssignmentId}
          </Text>
        </Card>
      </View>
    );
  }

  if (phase === 'completed') {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Text style={[typography.title, { color: colors.textPrimary, marginBottom: spacing.lg }]}>
          Abgeschlossen
        </Text>
        <Card variant="flat">
          <Text style={[typography.body, { color: colors.textSecondary }]}>
            Arbeit erfolgreich beendet.
          </Text>
        </Card>
      </View>
    );
  }

  // Default: idle — show applications
  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[typography.title, { color: colors.textPrimary, marginBottom: spacing.lg }]}>
        Meine Bewerbungen
      </Text>
      <FlatList
        data={applications}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <Card variant="flat" style={{ marginBottom: spacing.md }}>
            <ListRow
              title={item.job_title}
              subtitle={`${item.status} · ${new Date(item.created_at).toLocaleDateString('de-DE')}`}
            />
          </Card>
        )}
        ListEmptyComponent={
          <EmptyState
            title="Noch keine Bewerbungen"
            message="Bewirb dich auf Jobs im Feed"
          />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: spacing.lg },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
