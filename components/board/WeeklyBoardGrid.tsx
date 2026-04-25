import React from 'react';
import { ScrollView, View, StyleSheet } from 'react-native';
import { Text, Surface, Badge } from 'react-native-paper';
import { t } from '../../i18n/he';
import { getDayLabelShort, formatShortDateHe, isToday, isTaskActiveOnDate, parseISO } from '../../lib/utils/dateHe';
import type { Task, TaskType, Assignment } from '../../lib/types';

interface WeekEntry {
  date: Date;
  tasks: Array<{
    task: Task;
    taskType: TaskType;
    assignments: Assignment[];
    shortage: number;
  }>;
}

interface Props {
  weekEntries: WeekEntry[];
}

export function WeeklyBoardGrid({ weekEntries }: Props) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      <ScrollView>
        <View style={styles.grid}>
          {/* Day headers */}
          <View style={styles.row}>
            <View style={styles.labelCell} />
            {weekEntries.map((entry) => {
              const today = isToday(entry.date);
              return (
                <View
                  key={entry.date.toISOString()}
                  style={[styles.dayHeader, today && styles.todayHeader]}
                >
                  <Text variant="labelSmall" style={[styles.dayLabel, today && styles.todayLabel]}>
                    {getDayLabelShort(entry.date)}
                  </Text>
                  <Text variant="bodySmall" style={[styles.dateLabel, today && styles.todayLabel]}>
                    {formatShortDateHe(entry.date)}
                  </Text>
                </View>
              );
            })}
          </View>

          {/* Rows per task */}
          {weekEntries[0]?.tasks.map((taskEntry) => (
            <View key={taskEntry.task.id} style={styles.row}>
              <View style={styles.labelCell}>
                <Text variant="bodySmall" style={styles.taskLabel} numberOfLines={2}>
                  {taskEntry.taskType.name}
                </Text>
              </View>
              {weekEntries.map((dayEntry) => {
                const dayTaskEntry = dayEntry.tasks.find((te) => te.task.id === taskEntry.task.id);
                const isActive = isTaskActiveOnDate(taskEntry.task.active_days, dayEntry.date);
                const shortage = dayTaskEntry?.shortage ?? 0;
                const assigned = dayTaskEntry?.assignments.length ?? 0;

                if (!isActive) {
                  return (
                    <View key={dayEntry.date.toISOString()} style={[styles.cell, styles.inactiveCell]} />
                  );
                }

                return (
                  <View
                    key={dayEntry.date.toISOString()}
                    style={[styles.cell, shortage > 0 && styles.cellShortage]}
                  >
                    <Text variant="bodySmall" style={styles.cellText}>
                      {assigned}/{taskEntry.task.soldiers_required}
                    </Text>
                    {shortage > 0 && (
                      <Badge style={styles.badge} size={16}>
                        -{shortage}
                      </Badge>
                    )}
                  </View>
                );
              })}
            </View>
          ))}
        </View>
      </ScrollView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  grid: {
    padding: 8,
  },
  row: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  labelCell: {
    width: 100,
    padding: 8,
    justifyContent: 'center',
    backgroundColor: '#f5f5f5',
    borderRightWidth: 1,
    borderRightColor: '#e0e0e0',
  },
  taskLabel: {
    textAlign: 'right',
    color: '#333',
    fontSize: 11,
  },
  dayHeader: {
    width: 56,
    padding: 6,
    alignItems: 'center',
    backgroundColor: '#e8eaf6',
  },
  todayHeader: {
    backgroundColor: '#1a237e',
  },
  dayLabel: {
    fontWeight: '700',
    color: '#1a237e',
  },
  dateLabel: {
    color: '#555',
    fontSize: 10,
  },
  todayLabel: {
    color: '#fff',
  },
  cell: {
    width: 56,
    padding: 6,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  cellShortage: {
    backgroundColor: '#ffebee',
  },
  inactiveCell: {
    backgroundColor: '#f5f5f5',
  },
  cellText: {
    fontSize: 12,
    color: '#333',
  },
  badge: {
    backgroundColor: '#d32f2f',
    fontSize: 9,
  },
});
