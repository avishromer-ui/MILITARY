import React from 'react';
import { View, StyleSheet } from 'react-native';
import { SegmentedButtons } from 'react-native-paper';
import { t } from '../../i18n/he';
import type { DayWeekMode } from '../../lib/types';

interface Props {
  value: DayWeekMode;
  onChange: (v: DayWeekMode) => void;
}

export function DayWeekToggle({ value, onChange }: Props) {
  return (
    <View style={styles.container}>
      <SegmentedButtons
        value={value}
        onValueChange={(v) => onChange(v as DayWeekMode)}
        buttons={[
          { value: 'daily', label: t.daily },
          { value: 'weekly', label: t.weekly },
        ]}
        style={styles.buttons}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  buttons: {
    direction: 'rtl',
  },
});
