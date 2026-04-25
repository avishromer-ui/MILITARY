import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { FlatList, View, StyleSheet, RefreshControl } from 'react-native';
import { Text } from 'react-native-paper';
import { RoleGuard } from '../../../components/shared/RoleGuard';
import { DayWeekToggle } from '../../../components/shared/DayWeekToggle';
import { TaskRow } from '../../../components/board/TaskRow';
import { WeeklyBoardGrid } from '../../../components/board/WeeklyBoardGrid';
import { LoadingScreen } from '../../../components/shared/LoadingScreen';
import { EmptyState } from '../../../components/shared/EmptyState';
import { useTaskStore } from '../../../lib/store/useTaskStore';
import { useAssignmentStore } from '../../../lib/store/useAssignmentStore';
import {
  toISODateStr,
  getCurrentWeekDays,
  isTaskActiveOnDate,
  parseISO,
  formatDateHe,
} from '../../../lib/utils/dateHe';
import { t } from '../../../i18n/he';
import type { DayWeekMode, TaskBoardEntry } from '../../../lib/types';

export default function BoardScreen() {
  const [mode, setMode] = useState<DayWeekMode>('daily');
  const [refreshing, setRefreshing] = useState(false);

  const { tasks, taskTypes, fetchTasks, fetchTaskTypes, isLoading } = useTaskStore();
  const { assignments, fetchAssignments } = useAssignmentStore();

  const today = useMemo(() => new Date(), []);
  const todayStr = useMemo(() => toISODateStr(today), [today]);
  const weekDays = useMemo(() => getCurrentWeekDays(today), [today]);
  const weekStart = useMemo(() => toISODateStr(weekDays[0]), [weekDays]);
  const weekEnd = useMemo(() => toISODateStr(weekDays[6]), [weekDays]);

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

  // Build board entries for today (daily mode)
  const dailyEntries = useMemo((): TaskBoardEntry[] => {
    return tasks
      .filter((task) => {
        if (!isTaskActiveOnDate(task.active_days, today)) return false;
        const validFrom = parseISO(task.valid_from);
        if (today < validFrom) return false;
        if (task.valid_until && today > parseISO(task.valid_until)) return false;
        return true;
      })
      .map((task) => {
        const taskType = taskTypes.find((tt) => tt.id === task.task_type_id);
        const taskAssignments = assignments.filter(
          (a) => a.task_id === task.id && a.assignment_date === todayStr && a.status === 'ACTIVE'
        );
        return {
          task,
          taskType: taskType!,
          assignments: taskAssignments,
          shortage: Math.max(0, task.soldiers_required - taskAssignments.length),
        };
      })
      .filter((e) => e.taskType);
  }, [tasks, taskTypes, assignments, today, todayStr]);

  // Build weekly grid entries
  const weeklyEntries = useMemo(() => {
    return weekDays.map((date) => {
      const dateStr = toISODateStr(date);
      const dayTasks = tasks
        .filter((task) => {
          if (!isTaskActiveOnDate(task.active_days, date)) return false;
          const validFrom = parseISO(task.valid_from);
          if (date < validFrom) return false;
          if (task.valid_until && date > parseISO(task.valid_until)) return false;
          return true;
        })
        .map((task) => {
          const taskType = taskTypes.find((tt) => tt.id === task.task_type_id);
          const taskAssignments = assignments.filter(
            (a) => a.task_id === task.id && a.assignment_date === dateStr && a.status === 'ACTIVE'
          );
          return {
            task,
            taskType: taskType!,
            assignments: taskAssignments,
            shortage: Math.max(0, task.soldiers_required - taskAssignments.length),
          };
        })
        .filter((e) => e.taskType);
      return { date, tasks: dayTasks };
    });
  }, [weekDays, tasks, taskTypes, assignments]);

  if (isLoading && !refreshing) return <LoadingScreen />;

  return (
    <RoleGuard allowedRoles={['ADMIN', 'COMMANDER']}>
      <View style={styles.container}>
        <DayWeekToggle value={mode} onChange={setMode} />

        {mode === 'daily' ? (
          <FlatList
            data={dailyEntries}
            keyExtractor={(e) => e.task.id}
            renderItem={({ item }) => <TaskRow entry={item} />}
            ListHeaderComponent={
              <Text variant="titleSmall" style={styles.dateHeader}>
                {formatDateHe(today)}
              </Text>
            }
            ListEmptyComponent={<EmptyState message={t.taskBoardEmpty} icon="clipboard-outline" />}
            contentContainerStyle={styles.list}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          />
        ) : (
          <WeeklyBoardGrid weekEntries={weeklyEntries} />
        )}
      </View>
    </RoleGuard>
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
});
