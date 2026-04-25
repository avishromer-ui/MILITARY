import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { View, FlatList, StyleSheet, TouchableOpacity } from 'react-native';
import { Text, Surface, Chip } from 'react-native-paper';
import { router } from 'expo-router';
import { RoleGuard } from '../../../components/shared/RoleGuard';
import { LoadingScreen } from '../../../components/shared/LoadingScreen';
import { EmptyState } from '../../../components/shared/EmptyState';
import { useTaskStore } from '../../../lib/store/useTaskStore';
import { useAssignmentStore } from '../../../lib/store/useAssignmentStore';
import {
  toISODateStr,
  getCurrentWeekDays,
  formatDateHe,
  formatTime,
  isTaskActiveOnDate,
  parseISO,
} from '../../../lib/utils/dateHe';
import { t } from '../../../i18n/he';
import type { Task } from '../../../lib/types';

export default function AssignmentsScreen() {
  const today = useMemo(() => new Date(), []);
  const todayStr = useMemo(() => toISODateStr(today), [today]);
  const weekDays = useMemo(() => getCurrentWeekDays(today), [today]);
  const weekStart = useMemo(() => toISODateStr(weekDays[0]), [weekDays]);
  const weekEnd = useMemo(() => toISODateStr(weekDays[6]), [weekDays]);

  const { tasks, taskTypes, fetchTasks, fetchTaskTypes, isLoading } = useTaskStore();
  const { assignments, fetchAssignments } = useAssignmentStore();

  const loadData = useCallback(async () => {
    await Promise.all([
      fetchTasks(),
      fetchTaskTypes(),
      fetchAssignments(weekStart, weekEnd),
    ]);
  }, [fetchTasks, fetchTaskTypes, fetchAssignments, weekStart, weekEnd]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const activeTasks = useMemo(() =>
    tasks.filter((task) => {
      if (!isTaskActiveOnDate(task.active_days, today)) return false;
      const validFrom = parseISO(task.valid_from);
      if (today < validFrom) return false;
      if (task.valid_until && today > parseISO(task.valid_until)) return false;
      return true;
    }),
    [tasks, today]
  );

  if (isLoading) return <LoadingScreen />;

  return (
    <RoleGuard allowedRoles={['ADMIN', 'COMMANDER']}>
      <View style={styles.container}>
        <Text variant="titleSmall" style={styles.header}>
          {formatDateHe(today)}
        </Text>
        <FlatList
          data={activeTasks}
          keyExtractor={(t) => t.id}
          renderItem={({ item }) => (
            <TaskAssignCard
              task={item}
              date={todayStr}
              assignedCount={
                assignments.filter(
                  (a) => a.task_id === item.id && a.assignment_date === todayStr && a.status === 'ACTIVE'
                ).length
              }
            />
          )}
          ListEmptyComponent={<EmptyState message={t.taskBoardEmpty} icon="calendar-blank" />}
          contentContainerStyle={styles.list}
        />
      </View>
    </RoleGuard>
  );
}

function TaskAssignCard({
  task,
  date,
  assignedCount,
}: {
  task: Task;
  date: string;
  assignedCount: number;
}) {
  const shortage = task.soldiers_required - assignedCount;
  const hasShortage = shortage > 0;

  return (
    <TouchableOpacity
      onPress={() => router.push(`/(tabs)/assignments/${task.id}/${date}` as never)}
    >
      <Surface style={[styles.card, hasShortage && styles.cardShortage]} elevation={1}>
        <View style={styles.cardContent}>
          <View style={styles.cardMain}>
            <Text variant="titleMedium" style={styles.taskTitle}>
              {task.title}
            </Text>
            <Text variant="bodySmall" style={styles.timeText}>
              {formatTime(task.shift_start_time)} – {formatTime(task.shift_end_time)}
            </Text>
          </View>
          <View style={styles.countCol}>
            <Chip
              style={[styles.countChip, hasShortage ? styles.chipShortage : styles.chipOk]}
              textStyle={styles.countChipText}
              compact
            >
              {assignedCount}/{task.soldiers_required}
            </Chip>
            {hasShortage && (
              <Text variant="labelSmall" style={styles.shortageLabel}>
                -{shortage}
              </Text>
            )}
          </View>
        </View>
      </Surface>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  header: {
    textAlign: 'right',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 4,
    color: '#555',
  },
  list: { paddingBottom: 24 },
  card: {
    marginHorizontal: 16,
    marginVertical: 6,
    borderRadius: 12,
    padding: 14,
    backgroundColor: '#fff',
  },
  cardShortage: {
    borderLeftWidth: 4,
    borderLeftColor: '#d32f2f',
  },
  cardContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardMain: { flex: 1 },
  taskTitle: { fontWeight: '600', textAlign: 'right' },
  timeText: { color: '#666', textAlign: 'right' },
  countCol: { alignItems: 'center', minWidth: 56 },
  countChip: { marginBottom: 2 },
  chipShortage: { backgroundColor: '#ffebee' },
  chipOk: { backgroundColor: '#e8f5e9' },
  countChipText: { fontSize: 13, fontWeight: '700' },
  shortageLabel: { color: '#d32f2f', fontWeight: '700' },
});
