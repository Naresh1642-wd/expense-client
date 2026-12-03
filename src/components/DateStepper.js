import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { radius, useTheme } from '../theme/theme';
import { dayLabel, toDateKey } from '../utils/format';

export function shiftDateKey(key, days) {
  const d = new Date(`${key}T12:00:00`);
  d.setDate(d.getDate() + days);
  return toDateKey(d);
}

export default function DateStepper({ label = 'DATE', value, onChange, allowFuture = false, allowPast = true }) {
  const { colors } = useTheme();
  const today = toDateKey();
  const canForward = allowFuture || value < today;
  const canBack = allowPast || value > today;
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={{ color: colors.textDim, fontSize: 12, fontWeight: '700', marginBottom: 6, letterSpacing: 0.3 }}>
        {label}
      </Text>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: colors.surface2,
          borderRadius: radius.md,
          borderWidth: 1,
          borderColor: colors.border,
          height: 50,
          paddingHorizontal: 6,
        }}
      >
        <Pressable
          onPress={() => canBack && onChange(shiftDateKey(value, -1))}
          hitSlop={8}
          style={{ padding: 8, opacity: canBack ? 1 : 0.3 }}
        >
          <Ionicons name="chevron-back" size={20} color={colors.text} />
        </Pressable>
        <Text style={{ color: colors.text, fontSize: 15, fontWeight: '700' }}>
          {dayLabel(`${value}T12:00:00`)}
          {value > today ? `  ·  ${value}` : ''}
        </Text>
        <Pressable
          onPress={() => canForward && onChange(shiftDateKey(value, 1))}
          hitSlop={8}
          style={{ padding: 8, opacity: canForward ? 1 : 0.3 }}
        >
          <Ionicons name="chevron-forward" size={20} color={colors.text} />
        </Pressable>
      </View>
    </View>
  );
}
