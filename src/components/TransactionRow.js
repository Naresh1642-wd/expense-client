import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TRANSACTION_SOURCES, TRANSACTION_TYPES } from '../constants';
import { useTheme } from '../theme/theme';
import { formatMoney, shortDate } from '../utils/format';
import { CategoryBadge } from './ui';

function TransactionRow({ item, currency, onPress, onLongPress, showDate = false }) {
  const { colors } = useTheme();
  const isIncome = item.type === TRANSACTION_TYPES.INCOME;
  const aiSource =
    item.source === TRANSACTION_SOURCES.AI_TEXT ||
    item.source === TRANSACTION_SOURCES.AI_RECEIPT;
  const sub = [item.category, item.merchant || null, showDate ? shortDate(item.date) : null]
    .filter(Boolean)
    .join(' · ');

  return (
    <Pressable
      onPress={onPress ? () => onPress(item) : undefined}
      onLongPress={onLongPress ? () => onLongPress(item) : undefined}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 11,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <CategoryBadge category={item.category} />
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Text numberOfLines={1} style={{ color: colors.text, fontSize: 15, fontWeight: '700', flexShrink: 1 }}>
            {item.title}
          </Text>
          {aiSource ? <Ionicons name="sparkles" size={12} color={colors.primary} /> : null}
          {item.source === TRANSACTION_SOURCES.RECURRING ? (
            <Ionicons name="repeat" size={12} color={colors.textDim} />
          ) : null}
        </View>
        <Text numberOfLines={1} style={{ color: colors.textDim, fontSize: 12, marginTop: 2, fontWeight: '500' }}>
          {sub}
        </Text>
      </View>
      <Text style={{ color: isIncome ? colors.success : colors.text, fontSize: 15, fontWeight: '800' }}>
        {isIncome ? '+' : '-'}
        {formatMoney(item.amount, currency)}
      </Text>
    </Pressable>
  );
}

// Rows are rendered in long lists; skip re-rendering unless the item itself or the callbacks change.
export default React.memo(TransactionRow);
