import React, { useEffect } from 'react';
import { FlatList, View, StyleSheet, TouchableOpacity } from 'react-native';
import { Text, Surface, FAB, Chip, Snackbar } from 'react-native-paper';
import { router } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { RoleGuard } from '../../../../components/shared/RoleGuard';
import { LoadingScreen } from '../../../../components/shared/LoadingScreen';
import { EmptyState } from '../../../../components/shared/EmptyState';
import { useTaskStore } from '../../../../lib/store/useTaskStore';
import { t } from '../../../../i18n/he';
import type { TaskType } from '../../../../lib/types';

export default function TaskTypesScreen() {
  const { taskTypes, fetchTaskTypes, isLoading, error, clearError } = useTaskStore();

  useEffect(() => {
    fetchTaskTypes();
  }, [fetchTaskTypes]);

  if (isLoading && taskTypes.length === 0) return <LoadingScreen />;

  return (
    <RoleGuard allowedRoles={['ADMIN']}>
      <View style={styles.container}>
        <FlatList
          data={taskTypes}
          keyExtractor={(tt) => tt.id}
          renderItem={({ item }) => (
            <TaskTypeRow
              taskType={item}
              onPress={() => router.push(`/(tabs)/management/task-types/${item.id}` as never)}
            />
          )}
          ListEmptyComponent={<EmptyState message={t.noData} icon="clipboard-off" />}
          contentContainerStyle={styles.list}
          onRefresh={fetchTaskTypes}
          refreshing={isLoading}
        />

        <FAB
          icon="plus"
          style={styles.fab}
          onPress={() => router.push('/(tabs)/management/task-types/new' as never)}
          label={t.newTaskType}
        />
      </View>

      <Snackbar visible={!!error} onDismiss={clearError} duration={4000} style={styles.errorSnack}>
        {error}
      </Snackbar>
    </RoleGuard>
  );
}

function TaskTypeRow({ taskType, onPress }: { taskType: TaskType; onPress: () => void }) {
  return (
    <TouchableOpacity onPress={onPress}>
      <Surface style={[styles.card, !taskType.active && styles.cardInactive]} elevation={1}>
        <View style={styles.cardContent}>
          <View style={styles.info}>
            <Text variant="titleSmall" style={styles.name}>{taskType.name}</Text>
            {taskType.description && (
              <Text variant="bodySmall" style={styles.desc} numberOfLines={1}>
                {taskType.description}
              </Text>
            )}
            <Text variant="labelSmall" style={styles.req}>
              {t.defaultSoldiersRequired}: {taskType.default_soldiers_required}
            </Text>
          </View>
          <View style={styles.right}>
            <Chip
              compact
              style={{ backgroundColor: taskType.active ? '#e8f5e9' : '#ffebee' }}
              textStyle={{ color: taskType.active ? '#2e7d32' : '#d32f2f', fontSize: 11 }}
            >
              {taskType.active ? 'פעיל' : 'לא פעיל'}
            </Chip>
          </View>
          <MaterialCommunityIcons name="chevron-left" size={20} color="#bbb" />
        </View>
      </Surface>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  list: { padding: 12, paddingBottom: 100 },
  card: { borderRadius: 10, padding: 12, marginBottom: 8, backgroundColor: '#fff' },
  cardInactive: { opacity: 0.6 },
  cardContent: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  info: { flex: 1 },
  name: { textAlign: 'right', fontWeight: '600' },
  desc: { textAlign: 'right', color: '#666' },
  req: { textAlign: 'right', color: '#888', marginTop: 2 },
  right: { alignItems: 'flex-end' },
  fab: { position: 'absolute', bottom: 16, left: 16, backgroundColor: '#1a237e' },
  errorSnack: { backgroundColor: '#d32f2f' },
});
