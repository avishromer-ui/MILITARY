import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text, Surface, Badge } from 'react-native-paper';
import { SoldierChip } from '../shared/SoldierChip';
import { t } from '../../i18n/he';
import { formatTime } from '../../lib/utils/dateHe';
import type { TaskBoardEntry } from '../../lib/types';

interface Props {
  entry: TaskBoardEntry;
}

export function TaskRow({ entry }: Props) {
  const { task, taskType, assignments, shortage } = entry;
  const hasShortage = shortage > 0;

  return (
    <Surface style={[styles.card, hasShortage && styles.cardShortage]} elevation={1}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Text variant="titleMedium" style={styles.title}>
            {task.title}
          </Text>
          {hasShortage && (
            <Badge style={styles.badge} size={22}>
              -{shortage}
            </Badge>
          )}
        </View>
        <Text variant="bodySmall" style={styles.time}>
          {formatTime(task.shift_start_time)} – {formatTime(task.shift_end_time)}
        </Text>
      </View>

      <View style={styles.countRow}>
        <Text variant="bodySmall" style={[styles.countText, hasShortage && styles.countShortage]}>
          {t.assigned}: {assignments.length} / {t.required}: {task.soldiers_required}
        </Text>
      </View>

      {assignments.length > 0 && (
        <View style={styles.chips}>
          {assignments.map((a) => (
            <SoldierChip key={a.id} name={a.soldier?.full_name ?? a.soldier_id} />
          ))}
        </View>
      )}

      {hasShortage && (
        <Text variant="bodySmall" style={styles.shortageText}>
          {t.shortageOf} {shortage} {t.soldierCount}
        </Text>
      )}
    </Surface>
  );
}

const styles = StyleSheet.create({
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
  header: {
    marginBottom: 6,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  title: {
    fontWeight: '600',
    textAlign: 'right',
    flex: 1,
  },
  time: {
    color: '#666',
    textAlign: 'right',
  },
  countRow: {
    marginBottom: 8,
  },
  countText: {
    color: '#555',
    textAlign: 'right',
  },
  countShortage: {
    color: '#d32f2f',
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: 4,
  },
  badge: {
    backgroundColor: '#d32f2f',
  },
  shortageText: {
    color: '#d32f2f',
    fontWeight: '700',
    textAlign: 'right',
    marginTop: 4,
  },
});
