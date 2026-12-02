import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ComputerStatus } from '../types';
import { COLORS } from '../utils/theme';

const STATUS_STYLE: Record<
  ComputerStatus,
  { bg: string; text: string; dot: string }
> = {
  DISPONIBLE: {
    bg: '#D8F7E5',
    text: COLORS.greenText,
    dot: COLORS.green,
  },
  OCUPADA: {
    bg: '#FCE1E7',
    text: COLORS.dangerText,
    dot: COLORS.red,
  },
  MANTENIMIENTO: {
    bg: '#FFF0D5',
    text: COLORS.amberText,
    dot: COLORS.amber,
  },
};

export function StatusBadge({ status }: { status: ComputerStatus }) {
  const palette = STATUS_STYLE[status] ?? STATUS_STYLE.MANTENIMIENTO;

  return (
    <View style={[styles.badge, { backgroundColor: palette.bg }]}>
      <View style={[styles.dot, { backgroundColor: palette.dot }]} />
      <Text style={[styles.label, { color: palette.text }]}>{status}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.8)',
    elevation: 2,
  },
  dot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  label: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
    includeFontPadding: false,
  },
});
