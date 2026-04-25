import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { FlatList, View, StyleSheet, RefreshControl } from 'react-native';
import { Text, Surface } from 'react-native-paper';
import { DayWeekToggle } from '../../../components/shared/DayWeekToggle';
import { LoadingScreen } from '../../../components/shared/LoadingScreen';
import { EmptyState } from '../../../components/shared/EmptyState';
import { useAuthStore } from '../../../lib/store/useAuthStore';
import { useAssignmentStore } from '../../../lib/store/useAssignmentStore';
import {
  toISODateStr,
  getCurrentWeekDays,
  formatDateHe,
  getDayLabelFull,
  formatTime,
  isToday,
} from '../../../lib/utils/dateHe';
import { t } from '../../../i18n/he';
import type { DayWeekMode, Assignment } from '../../../lib/types';

interface DayGroup {
  date: Date;
  dateStr: string;
  assignments: Assignment[];
}

export default function MyScheduleScreen() {
  const [mode, setMode] = useState<DayWeekMode>('daily');
  const [refreshing, setRefreshing] = useState(false);

  const { user } = useAuthStore();
  const { assignments, fetchAssignments, isLoading } = useAssignmentStore();

  const today = useMemo(() => new Date(), []);
  const weekDays = useMemo(() => getCurrentWeekDays(today), [today]);
  const weekStart = useMemo(() => toISODateStr(weekDays[0]), [weekDays]);
  const weekEnd = useMemo(() => toISODateStr(weekDays[6]), [weekDays]);

  const loadData = useCallback(async () => {
    await fetchAssignments(weekStart, weekEnd);
  }, [fetchAssignments, weekStart, weekEnd]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const myAssignments = useMemo(
    () => assignments.filter((a) => a.soldier_id === user?.id && a.status === 'ACTIVE'),
    [assignments, user?.id]
  );

  const todayStr = toISODateStr(today);

  const dailyAssignments = useMemo(
    () => myAssignments.filter((a) => a.assignment_date === todayStr),
    [myAssignments, todayStr]
  );

  const weeklyGroups = useMemo((): DayGroup[] => {
    return weekDays.map((date) => {
      const dateStr = toISODateStr(date);
      return {
        date,
        dateStr,
        assignments: myAssignments.filter((a) => a.assignment_date === dateStr),
      };
    });
  }, [weekDays, myAssignments]);

  if (isLoading && !refreshing) return <LoadingScreen />;

  return (
    <View style={styles.container}>
      <DayWeekToggle value={mode} onChange={setMode} />

      {mode === 'daily' ? (
        <FlatList
          data={dailyAssignments}
          keyExtractor={(a) => a.id}
          renderItem={({ item }) => <AssignmentCard assignment={item} />}
          ListHeaderComponent={
            <Text variant="titleSmall" style={styles.dateHeader}>
              {formatDateHe(today)}
            </Text>
          }
          ListEmptyComponent={<EmptyState message={t.noAssignmentsToday} icon="calendar-blank" />}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        />
      ) : (
        <FlatList
          data={weeklyGroups}
          keyExtractor={(g) => g.dateStr}
          renderItem={({ item }) => <DayGroupCard group={item} />}
          ListEmptyComponent={<EmptyState message={t.myScheduleEmptyWeek} icon="calendar-blank" />}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        />
      )}
    </View>
  );
}

function AssignmentCard({ assignment }: { assignment: Assignment }) {
  const task = assignment.task;
  return (
    <Surface style={styles.card} elevation={1}>
      <Text variant="titleMedium" style={styles.taskTitle}>
        {task?.title ?? assignment.task_id}
      </Text>
      <Text variant="bodySmall" style={styles.timeText}>
        {task ? `${formatTime(task.shift_start_time)} – ${formatTime(task.shift_end_time)}` : ''}
      </Text>
      {assignment.notes && (
        <Text variant="bodySmall" style={styles.notes}>
          {assignment.notes}
        </Text>
      )}
    </Surface>
  );
}

function DayGroupCard({ group }: { group: DayGroup }) {
  const today = isToday(group.date);
  return (
    <View style={styles.dayGroup}>
      <View style={[styles.dayHeader, today && styles.dayHeaderToday]}>
        <Text variant="titleSmall" style={[styles.dayLabel, today && styles.dayLabelToday]}>
          {getDayLabelFull(group.date)} {group.dateStr.slice(5).replace('-', '/')}
        </Text>
      </View>
      {group.assignments.length === 0 ? (
        <Text variant="bodySmall" style={styles.noAssign}>
          {t.noAssignmentsToday}
        </Text>
      ) : (
        group.assignments.map((a) => <AssignmentCard key={a.id} assignment={a} />)
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  list: { paddingBottom: 24 },
  dateHeader: {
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
  },
  taskTitle: { fontWeight: '600', textAlign: 'right' },
  timeText: { color: '#666', textAlign: 'right', marginTop: 2 },
  notes: { color: '#888', textAlign: 'right', marginTop: 4 },
  dayGroup: { marginBottom: 8 },
  dayHeader: {
    backgroundColor: '#e8eaf6',
    paddingHorizontal: 16,
    paddingVertical: 6,
    marginBottom: 4,
  },
  dayHeaderToday: { backgroundColor: '#1a237e' },
  dayLabel: { textAlign: 'right', color: '#1a237e', fontWeight: '600' },
  dayLabelToday: { color: '#fff' },
  noAssign: {
    textAlign: 'right',
    paddingHorizontal: 16,
    color: '#9e9e9e',
    marginBottom: 4,
  },
});
