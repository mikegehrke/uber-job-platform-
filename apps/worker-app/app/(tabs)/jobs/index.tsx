import { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList } from 'react-native';
import { useRouter } from 'expo-router';
import { getSupabaseClient } from '../../../src/services';
import { spacing, typography, useColors } from '../../../src/design';
import { Card } from '../../../src/ui/primitives';
import { ListRow } from '../../../src/ui/primitives';
import { EmptyState } from '../../../src/ui/states';

/**
 * W03: JobFeedScreen — Blueprint Screen Catalog
 *
 * Responsibility: Zeigt alle published Jobs als scrollbare Liste
 * Reads: jobs WHERE status='published' (paginated)
 * Realtime: Channel jobs:public → INSERT/UPDATE
 */

interface JobItem {
  id: string;
  title: string;
  location: string;
  hourly_rate: number;
}

export default function JobsScreen() {
  const colors = useColors();
  const router = useRouter();

  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const fetchJobs = useCallback(async () => {
    try {
      const supabase = getSupabaseClient();
      const { data, error } = await supabase
        .from('jobs')
        .select('id, title, location, hourly_rate')
        .eq('status', 'published')
        .order('created_at', { ascending: false });
      if (error) throw error;
      setJobs(data ?? []);
    } catch {
      // Silent fail — empty list shown
    }
  }, []);

  useEffect(() => { fetchJobs(); }, [fetchJobs]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchJobs();
    setRefreshing(false);
  }, [fetchJobs]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={jobs}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <Card variant="flat" style={styles.cardSpacing}>
            <ListRow
              title={item.title}
              subtitle={`${item.location} · ${item.hourly_rate} EUR/h`}
              onPress={() => router.push(`/(tabs)/jobs/${item.id}`)}
            />
          </Card>
        )}
        ListEmptyComponent={
          <EmptyState
            title="Keine Jobs verfügbar"
            message="Pull-to-Refresh zum Aktualisieren"
          />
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
  list: { padding: spacing.lg, flexGrow: 1 },
  cardSpacing: { marginBottom: spacing.md },
});
