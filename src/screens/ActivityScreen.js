import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, RefreshControl, ScrollView, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PressScale, Skeleton } from '../components/motion';
import { api } from '../api/client';
import {
  API_DEFAULTS,
  CATEGORIES,
  DEFAULT_CURRENCY,
  LAYOUT,
  TRANSACTION_TYPES,
} from '../constants';
import { useAppActions } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import useInsets from '../hooks/useInsets';
import useLoad from '../hooks/useLoad';
import { categoryMeta, radius, useTheme } from '../theme/theme';
import {
  currentMonthKey,
  dayLabel,
  formatMoney,
  monthLabel,
  shiftMonth,
  toDateKey,
} from '../utils/format';
import TransactionRow from '../components/TransactionRow';
import { AppText, Card, Chip, EmptyState, ErrorBanner, PAGE_X, PageHeader, TAB_BAR_HEIGHT } from '../components/ui';

// One day of transactions. Memoised so list scrolling and filter typing don't re-render every day.
const DayGroup = React.memo(function DayGroup({ group, currency, onPressItem, colors }) {
  return (
    <View style={{ marginBottom: 16 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6, paddingHorizontal: 4 }}>
        <AppText variant="small">{dayLabel(`${group.key}T12:00:00`)}</AppText>
        <AppText variant="small" color={group.net >= 0 ? colors.success : colors.textDim}>
          {group.net >= 0 ? '+' : ''}
          {formatMoney(group.net, currency)}
        </AppText>
      </View>
      <Card style={{ paddingVertical: 2 }}>
        {group.items.map((e, i) => (
          <View key={e._id} style={{ borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}>
            <TransactionRow item={e} currency={currency} onPress={onPressItem} />
          </View>
        ))}
      </Card>
    </View>
  );
});

export default function ActivityScreen({ active }) {
  const { colors } = useTheme();
  const insets = useInsets();
  const { token, user } = useAuth();
  const { openAdd, openEdit } = useAppActions();
  const currency = user?.currency || DEFAULT_CURRENCY;

  const [month, setMonth] = useState(currentMonthKey());
  const [type, setType] = useState('');
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');

  useEffect(() => {
    const t = setTimeout(() => setQuery(search.trim()), LAYOUT.SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    const params = [`month=${month}`, `limit=${API_DEFAULTS.ACTIVITY_LIMIT}`];
    if (type) params.push(`type=${type}`);
    if (category) params.push(`category=${encodeURIComponent(category)}`);
    if (query) params.push(`q=${encodeURIComponent(query)}`);
    const [list, summary] = await Promise.all([
      api.getExpenses(token, `?${params.join('&')}`),
      api.getSummary(token, month),
    ]);
    return { expenses: list.expenses, summary };
  }, [token, month, type, category, query]);

  const { data, error, refreshing, refresh, reload } = useLoad(load, active);

  // Re-run when a filter changes. The first run is skipped: useLoad already fetches on mount.
  const firstRun = useRef(true);
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    if (active) reload();
  }, [month, type, category, query]); // eslint-disable-line react-hooks/exhaustive-deps

  const groups = useMemo(() => {
    const map = new Map();
    (data?.expenses || []).forEach((e) => {
      const key = toDateKey(new Date(e.date));
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(e);
    });
    return [...map.entries()].map(([key, items]) => ({
      key,
      items,
      net: items.reduce(
        (s, e) => s + (e.type === TRANSACTION_TYPES.INCOME ? e.amount : -e.amount),
        0
      ),
    }));
  }, [data]);

  const isCurrent = month >= currentMonthKey();
  const filtered = Boolean(type || category || query);

  const renderItem = useCallback(
    ({ item }) => <DayGroup group={item} currency={currency} onPressItem={openEdit} colors={colors} />,
    [currency, openEdit, colors]
  );

  const header = (
    <View>
      <PageHeader
        title="Activity"
        subtitle={`${data?.expenses?.length ?? 0} transactions`}
        right={
          <PressScale
            onPress={() => openAdd('manual')}
            scaleTo={0.9}
            innerStyle={{
              width: 42,
              height: 42,
              borderRadius: 21,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: colors.primary,
            }}
          >
            <Ionicons name="add" size={26} color="#fff" />
          </PressScale>
        }
      />

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: colors.surface,
          borderRadius: radius.md,
          borderWidth: 1,
          borderColor: colors.border,
          paddingHorizontal: 14,
          marginBottom: 14,
        }}
      >
        <Ionicons name="search" size={18} color={colors.textFaint} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search title, merchant, notes"
          placeholderTextColor={colors.textFaint}
          style={{ flex: 1, height: 46, color: colors.text, fontSize: 15, marginLeft: 10 }}
          returnKeyType="search"
        />
        {search ? (
          <PressScale onPress={() => setSearch('')} hitSlop={10} scaleTo={0.85}>
            <Ionicons name="close-circle" size={18} color={colors.textFaint} />
          </PressScale>
        ) : null}
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
        <PressScale onPress={() => setMonth(shiftMonth(month, -1))} hitSlop={10} scaleTo={0.85} style={{ padding: 6 }}>
          <Ionicons name="chevron-back" size={22} color={colors.text} />
        </PressScale>
        <AppText variant="heading">{monthLabel(month, true)}</AppText>
        <PressScale
          onPress={() => !isCurrent && setMonth(shiftMonth(month, 1))}
          hitSlop={10}
          scaleTo={0.85}
          style={{ padding: 6, opacity: isCurrent ? 0.25 : 1 }}
        >
          <Ionicons name="chevron-forward" size={22} color={colors.text} />
        </PressScale>
      </View>

      {data?.summary ? (
        <View style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}>
          <Card style={{ flex: 1, padding: 12 }}>
            <AppText variant="tiny">INCOME</AppText>
            <Text style={{ color: colors.success, fontSize: 17, fontWeight: '800', marginTop: 4 }} numberOfLines={1}>
              {formatMoney(data.summary.totalIncome, currency)}
            </Text>
          </Card>
          <Card style={{ flex: 1, padding: 12 }}>
            <AppText variant="tiny">SPENT</AppText>
            <Text style={{ color: colors.text, fontSize: 17, fontWeight: '800', marginTop: 4 }} numberOfLines={1}>
              {formatMoney(data.summary.totalExpense, currency)}
            </Text>
          </Card>
        </View>
      ) : null}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 6 }}>
        <Chip label="All" selected={!type} onPress={() => setType('')} />
        <Chip
          label="Expenses"
          selected={type === TRANSACTION_TYPES.EXPENSE}
          onPress={() => setType(type === TRANSACTION_TYPES.EXPENSE ? '' : TRANSACTION_TYPES.EXPENSE)}
        />
        <Chip
          label="Income"
          selected={type === TRANSACTION_TYPES.INCOME}
          onPress={() => setType(type === TRANSACTION_TYPES.INCOME ? '' : TRANSACTION_TYPES.INCOME)}
        />
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 8 }}>
        {CATEGORIES.map((c) => (
          <Chip
            key={c}
            label={c}
            icon={categoryMeta(c).icon}
            color={categoryMeta(c).color}
            selected={category === c}
            onPress={() => setCategory(category === c ? '' : c)}
          />
        ))}
      </ScrollView>

      <View style={{ height: 8 }} />
      <ErrorBanner message={error} onRetry={refresh} />
    </View>
  );

  const empty = !data ? (
    error ? null : (
      <View style={{ gap: 12 }}>
        <Skeleton height={150} borderRadius={radius.lg} />
        <Skeleton height={150} borderRadius={radius.lg} />
      </View>
    )
  ) : (
    <Card>
      <EmptyState
        icon={filtered ? 'search-outline' : 'receipt-outline'}
        title={filtered ? 'No matches' : 'Nothing here yet'}
        message={
          filtered
            ? 'Try a different search or clear the filters.'
            : 'Transactions you add this month will show up here.'
        }
        actionLabel={filtered ? undefined : 'Add transaction'}
        onAction={() => openAdd('smart')}
      />
    </Card>
  );

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{
        paddingTop: insets.top + 8,
        paddingHorizontal: PAGE_X,
        paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 36,
      }}
      data={groups}
      keyExtractor={(g) => g.key}
      renderItem={renderItem}
      ListHeaderComponent={header}
      ListEmptyComponent={empty}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      initialNumToRender={6}
      maxToRenderPerBatch={6}
      windowSize={7}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={refresh}
          tintColor={colors.primary}
          colors={[colors.primary]}
          progressBackgroundColor={colors.surface}
          progressViewOffset={insets.top}
        />
      }
    />
  );
}
