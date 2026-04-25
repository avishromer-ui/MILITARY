import React from 'react';
import { StyleSheet } from 'react-native';
import { Chip } from 'react-native-paper';

interface Props {
  name: string;
  onRemove?: () => void;
  disabled?: boolean;
  style?: object;
}

export function SoldierChip({ name, onRemove, disabled, style }: Props) {
  return (
    <Chip
      style={[styles.chip, style]}
      textStyle={styles.text}
      closeIcon={onRemove ? 'close' : undefined}
      onClose={onRemove}
      disabled={disabled}
    >
      {name}
    </Chip>
  );
}

const styles = StyleSheet.create({
  chip: {
    margin: 2,
    backgroundColor: '#e3f2fd',
  },
  text: {
    fontSize: 13,
    fontFamily: undefined,
  },
});
