import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text, Badge } from 'react-native-paper';
import type { ShortageAlert as ShortageAlertType } from '../../lib/types';
import { t } from '../../i18n/he';
import { formatTime } from '../../lib/utils/dateHe';

interface Props {
  alert: ShortageAlertType;
  compact?: boolean;
}

export function ShortageAlertBadge({ alert, compact }: Props) {
  if (compact) {
    return (
      <Badge style={styles.badge} size={20}>
        -{alert.missing}
      </Badge>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <Text variant="labelMedium" style={styles.label}>
          {t.shortageOf} {alert.missing} {t.soldierCount}
        </Text>
      </View>
      <Text variant="bodySmall" style={styles.sub}>
        {t.assigned}: {alert.assigned} / {t.required}: {alert.required}
      </Text>
      <Text variant="bodySmall" style={styles.sub}>
        {formatTime(alert.task.shift_start_time)} – {formatTime(alert.task.shift_end_time)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    backgroundColor: '#d32f2f',
    color: '#fff',
  },
  container: {
    backgroundColor: '#ffebee',
    borderRadius: 8,
    padding: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#d32f2f',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  label: {
    color: '#d32f2f',
    fontWeight: '700',
  },
  sub: {
    color: '#555',
    textAlign: 'right',
  },
});
