import React, { useEffect, useState, useMemo } from 'react';
import { ScrollView, View, StyleSheet, TouchableOpacity } from 'react-native';
import { Text, Checkbox, ActivityIndicator, Snackbar, Button } from 'react-native-paper';
import { RoleGuard } from '../../../../components/shared/RoleGuard';
import { useAuthStore } from '../../../../lib/store/useAuthStore';
import { useAssignmentStore } from '../../../../lib/store/useAssignmentStore';
import { useTaskStore } from '../../../../lib/store/useTaskStore';
import { t } from '../../../../i18n/he';
import type { User, TaskType } from '../../../../lib/types';

export default function MatrixScreen() {
  const { user } = useAuthStore();
  const { soldiers, competencyMatrix, fetchSoldiers, fetchCompetencyMatrix, updateCompetency, isLoading, error, clearError } =
    useAssignmentStore();
  const { taskTypes, fetchTaskTypes } = useTaskStore();
  const [snackMsg, setSnackMsg] = useState('');

  const loadData = async () => {
    await Promise.all([fetchSoldiers(), fetchCompetencyMatrix(), fetchTaskTypes()]);
  };

  useEffect(() => {
    loadData();
  }, []);

  const activeTaskTypes = useMemo(() => taskTypes.filter((tt) => tt.active), [taskTypes]);

  const getQualified = (soldierId: string, taskTypeId: string): boolean => {
    const entry = competencyMatrix.find(
      (cm) => cm.soldier_id === soldierId && cm.task_type_id === taskTypeId
    );
    return entry?.is_qualified ?? false;
  };

  const handleToggle = async (soldier: User, taskType: TaskType) => {
    if (!user) return;
    const current = getQualified(soldier.id, taskType.id);
    await updateCompetency(soldier.id, taskType.id, !current, user.id);
    if (!error) setSnackMsg(t.matrixSaved);
  };

  return (
    <RoleGuard allowedRoles={['ADMIN']}>
      <ScrollView style={styles.container}>
        {isLoading && soldiers.length === 0 ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color="#1a237e" />
          </View>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator>
            <View>
              {/* Header row */}
              <View style={styles.row}>
                <View style={styles.nameCell}>
                  <Text variant="labelSmall" style={styles.headerText}>שם חייל</Text>
                </View>
                {activeTaskTypes.map((tt) => (
                  <View key={tt.id} style={styles.cell}>
                    <Text variant="labelSmall" style={styles.headerText} numberOfLines={3}>
                      {tt.name}
                    </Text>
                  </View>
                ))}
              </View>

              {/* Data rows */}
              {soldiers.map((soldier, idx) => (
                <View key={soldier.id} style={[styles.row, idx % 2 === 0 ? styles.rowEven : styles.rowOdd]}>
                  <View style={styles.nameCell}>
                    <Text variant="bodySmall" style={styles.soldierName}>
                      {soldier.full_name}
                    </Text>
                  </View>
                  {activeTaskTypes.map((tt) => {
                    const qualified = getQualified(soldier.id, tt.id);
                    return (
                      <TouchableOpacity
                        key={tt.id}
                        style={styles.cell}
                        onPress={() => handleToggle(soldier, tt)}
                      >
                        <Checkbox
                          status={qualified ? 'checked' : 'unchecked'}
                          onPress={() => handleToggle(soldier, tt)}
                          color="#1a237e"
                        />
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ))}
            </View>
          </ScrollView>
        )}
      </ScrollView>

      <Snackbar visible={!!snackMsg} onDismiss={() => setSnackMsg('')} duration={2000}>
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

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  row: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#e0e0e0' },
  rowEven: { backgroundColor: '#fff' },
  rowOdd: { backgroundColor: '#f9f9f9' },
  nameCell: {
    width: 110,
    padding: 8,
    justifyContent: 'center',
    borderRightWidth: 1,
    borderRightColor: '#e0e0e0',
    backgroundColor: '#f5f5f5',
  },
  cell: {
    width: 64,
    padding: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderRightWidth: 1,
    borderRightColor: '#eeeeee',
  },
  headerText: {
    textAlign: 'center',
    fontSize: 10,
    color: '#333',
    fontWeight: '700',
  },
  soldierName: { textAlign: 'right', fontSize: 12 },
  errorSnack: { backgroundColor: '#d32f2f' },
});
