import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { FlatList, View, StyleSheet, RefreshControl, TouchableOpacity } from 'react-native';
import { Text, Surface, Button } from 'react-native-paper';
import { router } from 'expo-router';
import { RoleGuard } from '../../../components/shared/RoleGuard';
import { DayWeekToggle } from '../../../components/shared/DayWeekToggle';
import { LoadingScreen } from '../../../components/shared/LoadingScreen';
import { EmptyState } from '../../../components/shared/EmptyState';
import { useTaskStore } from '../../../lib/store/useTaskStore';
import { useAssignmentStore } from '../../../lib/store/useAssignmentStore';
import { useShortages } from '../../../lib/hooks/useShortages';
import {
  toISODateStr,
  getCurrentWeekDays,
  formatDateHe,
  formatShortDateHe,
  formatTime,
  parseISO,
} from '../../../lib/utils/dateHe';
import { t } from '../../../i18n/he';
import type { DayWeekMode, ShortageAlert } from '../../../lib/types';

export default function ShortagesScreen() {
  const [mode, setMode] = useState<DayWeekMode>('daily');
  const [refreshing, setRefreshing] = useState(false);

  const { fetchTasks, fetchTaskTypes, isLoading } = useTaskStore();
  const { fetchAssignments } = useAssignmentStore();

  const today = useMemo(() => new Date(), []);
  const weekDays = useMemo(() => getCurrentWeekDays(today), [today]);
  const weekStart = useMemo(() => toISODateStr(weekDays[0]), [weekDays]);
  const weekEnd = useMemo(() => toISODateStr(weekDays[6]), [weekDays]);

  const dates = useMemo(
    () => (mode === 'daily' ? [toISODateStr(today)] : weekDays.map(toISODateStr)),
    [mode, today, weekDays]
  );

  const shortages = useShortages(dates);

  const loadData = useCallback(async () => {
    await Promise.all([fetchTasks(), fetchTaskTypes(), fetchAssignments(weekStart, weekEnd)]);
  }, [fetchTasks, fetchTaskTypes, fetchAssignments, weekStart, weekEnd]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  if (isLoading && !refreshing) return <LoadingScreen />;

  return (
    <RoleGuard allowedRoles={['ADMIN', 'COMMANDER']}>
      <View style={styles.container}>
        <DayWeekToggle value={mode} onChange={setMode} />

        <FlatList
          data={shortages}
          keyExtractor={(s) => `${s.task.id}-${s.date}`}
          renderItem={({ item }) => <ShortageCard alert={item} />}
          ListHeaderComponent={
            <Text variant="titleSmall" style={styles.header}>
              {shortages.length > 0
                ? `${shortages.length} ${t.shortagesTitle}`
                : t.shortagesTitle}
            </Text>
          }
          ListEmptyComponent={
            <EmptyState
              message={t.shortagesEmpty}
              icon="check-circle-outline"
            />
          }
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        />
      </View>
    </RoleGuard>
  );
}

function ShortageCard({ alert }: { alert: ShortageAlert }) {
  const handlePress = () => {
    router.push(`/(tabs)/assignments/${alert.task.id}/${alert.date}` as never);
  };

  return (
    <TouchableOpacity onPress={handlePress}>
      <Surface style={styles.card} elevation={2}>
        <View style={styles.cardHeader}>
          <View style={styles.missingBadge}>
            <Text variant="titleLarge" style={styles.missingNumber}>
              -{alert.missing}
            </Text>
          </View>
          <View style={styles.cardInfo}>
            <Text variant="titleMedium" style={styles.taskName}>
              {alert.task.title}
            </Text>
            <Text variant="bodySmall" style={styles.taskType}>
              {alert.taskType.name}
            </Text>
            <Text variant="bodySmall" style={styles.time}>
              {formatTime(alert.task.shift_start_time)} – {formatTime(alert.task.shift_end_time)}
            </Text>
            <Text variant="bodySmall" style={styles.dateText}>
              {formatShortDateHe(parseISO(alert.date))}
            </Text>
          </View>
        </View>

        <View style={styles.countRow}>
          <Text variant="bodySmall" style={styles.countText}>
            {t.assigned}: {alert.assigned} | {t.required}: {alert.required} | {t.missing}: {alert.missing}
          </Text>
        </View>

        <Button
          mode="contained-tonal"
          compact
          onPress={handlePress}
          style={styles.assignButton}
        >
          {t.goToAssign}
        </Button>
      </Surface>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  list: { paddingBottom: 24 },
  header: {
    textAlign: 'right',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 4,
    color: '#555',
  },
  card: {
    marginHorizontal: 16,
    marginVertical: 6,
    borderRadius: 12,
    padding: 14,
    backgroundColor: '#fff',
    borderLeftWidth: 4,
    borderLeftColor: '#d32f2f',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 8,
  },
  missingBadge: {
    backgroundColor: '#ffebee',
    borderRadius: 8,
    padding: 8,
    minWidth: 48,
    alignItems: 'center',
  },
  missingNumber: {
    color: '#d32f2f',
    fontWeight: '700',
  },
  cardInfo: { flex: 1 },
  taskName: { fontWeight: '600', textAlign: 'right' },
  taskType: { color: '#666', textAlign: 'right' },
  time: { color: '#555', textAlign: 'right' },
  dateText: { color: '#888', textAlign: 'right' },
  countRow: { marginBottom: 10 },
  countText: { color: '#555', textAlign: 'right' },
  assignButton: { alignSelf: 'flex-start' },
});
