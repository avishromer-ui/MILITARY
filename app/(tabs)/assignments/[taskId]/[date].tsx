import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { View, FlatList, StyleSheet } from 'react-native';
import { Text, Button, Divider, Snackbar, Surface, Checkbox } from 'react-native-paper';
import { useLocalSearchParams } from 'expo-router';
import { RoleGuard } from '../../../../components/shared/RoleGuard';
import { SoldierChip } from '../../../../components/shared/SoldierChip';
import { LoadingScreen } from '../../../../components/shared/LoadingScreen';
import { EmptyState } from '../../../../components/shared/EmptyState';
import { useAuthStore } from '../../../../lib/store/useAuthStore';
import { useAssignmentStore } from '../../../../lib/store/useAssignmentStore';
import { useTaskStore } from '../../../../lib/store/useTaskStore';
import { useAvailableSoldiers } from '../../../../lib/hooks/useAvailableSoldiers';
import { formatDateHe, parseISO, formatTime } from '../../../../lib/utils/dateHe';
import { t } from '../../../../i18n/he';
import type { Assignment, User } from '../../../../lib/types';

export default function AssignTaskDateScreen() {
  const { taskId, date } = useLocalSearchParams<{ taskId: string; date: string }>();
  const { user } = useAuthStore();
  const { tasks } = useTaskStore();
  const {
    assignments,
    fetchAssignments,
    fetchSoldiers,
    fetchCompetencyMatrix,
    fetchAvailability,
    addAssignment,
    cancelAssignment,
    isLoading,
    error,
    clearError,
  } = useAssignmentStore();

  const [snackMsg, setSnackMsg] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkMode, setBulkMode] = useState(false);

  const task = useMemo(() => tasks.find((t) => t.id === taskId), [tasks, taskId]);

  const loadData = useCallback(async () => {
    await Promise.all([
      fetchAssignments(date, date),
      fetchSoldiers(),
      fetchCompetencyMatrix(),
      fetchAvailability(date, date),
    ]);
  }, [date, fetchAssignments, fetchSoldiers, fetchCompetencyMatrix, fetchAvailability]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const currentAssignments = useMemo(
    () => assignments.filter((a) => a.task_id === taskId && a.assignment_date === date && a.status === 'ACTIVE'),
    [assignments, taskId, date]
  );

  const availableSoldiers = useAvailableSoldiers(taskId ?? '', date ?? '');

  const handleAdd = async (soldier: User) => {
    if (!user || !taskId || !date) return;
    const result = await addAssignment({
      task_id: taskId,
      soldier_id: soldier.id,
      assignment_date: date,
      assigned_by: user.id,
    });
    if (result) {
      setSnackMsg(`${soldier.full_name} ${t.assignSuccess}`);
    }
  };

  const handleRemove = async (assignment: Assignment) => {
    await cancelAssignment(assignment.id);
    if (!error) setSnackMsg(t.removeSuccess);
  };

  const handleBulkAssign = async () => {
    if (!user || !taskId || !date) return;
    for (const soldierId of selectedIds) {
      await addAssignment({
        task_id: taskId,
        soldier_id: soldierId,
        assignment_date: date,
        assigned_by: user.id,
      });
    }
    setSelectedIds([]);
    setBulkMode(false);
    setSnackMsg(t.assignSuccess);
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  if (isLoading && currentAssignments.length === 0) return <LoadingScreen />;

  return (
    <RoleGuard allowedRoles={['ADMIN', 'COMMANDER']}>
      <View style={styles.container}>
        {/* Header info */}
        <Surface style={styles.infoCard} elevation={1}>
          <Text variant="titleMedium" style={styles.taskTitle}>
            {task?.title ?? taskId}
          </Text>
          {task && (
            <Text variant="bodySmall" style={styles.timeText}>
              {formatTime(task.shift_start_time)} – {formatTime(task.shift_end_time)}
            </Text>
          )}
          <Text variant="bodySmall" style={styles.dateText}>
            {formatDateHe(parseISO(date ?? ''))}
          </Text>
          <Text variant="bodySmall" style={styles.countText}>
            {t.assigned}: {currentAssignments.length} / {t.required}: {task?.soldiers_required ?? '?'}
          </Text>
        </Surface>

        {/* Current assignees */}
        <Text variant="titleSmall" style={styles.sectionTitle}>
          {t.currentAssignees}
        </Text>
        {currentAssignments.length === 0 ? (
          <Text variant="bodySmall" style={styles.emptyText}>{t.noData}</Text>
        ) : (
          <View style={styles.chipsRow}>
            {currentAssignments.map((a) => (
              <SoldierChip
                key={a.id}
                name={a.soldier?.full_name ?? a.soldier_id}
                onRemove={() => handleRemove(a)}
              />
            ))}
          </View>
        )}

        <Divider style={styles.divider} />

        {/* Available soldiers */}
        <View style={styles.sectionHeader}>
          <Text variant="titleSmall" style={styles.sectionTitle}>
            {t.availableSoldiers}
          </Text>
          {availableSoldiers.length > 1 && (
            <Button
              compact
              mode="text"
              onPress={() => setBulkMode((b) => !b)}
            >
              {bulkMode ? t.cancel : t.bulkAssign}
            </Button>
          )}
        </View>

        {bulkMode && selectedIds.length > 0 && (
          <Button
            mode="contained"
            onPress={handleBulkAssign}
            style={styles.bulkButton}
          >
            {t.assignSelected} ({selectedIds.length})
          </Button>
        )}

        <FlatList
          data={availableSoldiers}
          keyExtractor={(s) => s.id}
          renderItem={({ item }) => (
            <SoldierRow
              soldier={item}
              bulkMode={bulkMode}
              selected={selectedIds.includes(item.id)}
              onSelect={() => toggleSelect(item.id)}
              onAdd={() => handleAdd(item)}
            />
          )}
          ListEmptyComponent={
            <EmptyState message={t.noAvailableSoldiers} icon="account-off" />
          }
          contentContainerStyle={styles.list}
        />
      </View>

      <Snackbar
        visible={!!snackMsg}
        onDismiss={() => setSnackMsg('')}
        duration={3000}
      >
        {snackMsg}
      </Snackbar>

      <Snackbar
        visible={!!error}
        onDismiss={clearError}
        duration={4000}
        style={styles.errorSnack}
      >
        {error}
      </Snackbar>
    </RoleGuard>
  );
}

function SoldierRow({
  soldier,
  bulkMode,
  selected,
  onSelect,
  onAdd,
}: {
  soldier: User;
  bulkMode: boolean;
  selected: boolean;
  onSelect: () => void;
  onAdd: () => void;
}) {
  return (
    <View style={styles.soldierRow}>
      {bulkMode && (
        <Checkbox
          status={selected ? 'checked' : 'unchecked'}
          onPress={onSelect}
        />
      )}
      <Text variant="bodyMedium" style={styles.soldierName}>
        {soldier.full_name}
      </Text>
      {!bulkMode && (
        <Button compact mode="outlined" onPress={onAdd}>
          {t.addSoldier}
        </Button>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  infoCard: {
    margin: 16,
    borderRadius: 12,
    padding: 14,
    backgroundColor: '#fff',
  },
  taskTitle: { fontWeight: '700', textAlign: 'right', marginBottom: 4 },
  timeText: { color: '#666', textAlign: 'right' },
  dateText: { color: '#555', textAlign: 'right' },
  countText: { color: '#555', textAlign: 'right', marginTop: 4 },
  sectionTitle: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 4,
    color: '#333',
    fontWeight: '600',
    textAlign: 'right',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingRight: 8,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    paddingBottom: 8,
    justifyContent: 'flex-end',
  },
  divider: { marginVertical: 8 },
  bulkButton: { marginHorizontal: 16, marginBottom: 8 },
  soldierRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  soldierName: { flex: 1, textAlign: 'right' },
  list: { paddingBottom: 24 },
  emptyText: { paddingHorizontal: 16, color: '#9e9e9e', textAlign: 'right' },
  errorSnack: { backgroundColor: '#d32f2f' },
});
