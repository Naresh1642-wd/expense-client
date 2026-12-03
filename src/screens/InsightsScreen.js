import React, { useCallback } from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../api/client';
import { API_DEFAULTS, DEFAULT_CURRENCY } from '../constants';
import { useAuth } from '../context/AuthContext';
import useLoad from '../hooks/useLoad';
import { categoryMeta, radius, useTheme } from '../theme/theme';
import { formatMoney, monthLabel, currentMonthKey } from '../utils/format';
import AiInsightCard from '../components/AiInsightCard';
import { AnimatedNumber, Skeleton, Stagger } from '../components/motion';
import { DailyBars, DonutChart, TrendBars } from '../components/charts';
import {
  AppText,
  Card,
  CategoryBadge,
  EmptyState,
  ErrorBanner,
  PageHeader,
  Screen,
  SectionHeader,
} from '../components/ui';

function InsightsSkeleton() {
  return (
    <View style={{ gap: 14 }}>
      <Skeleton height={110} borderRadius={radius.lg} />
      <Skeleton height={330} borderRadius={radius.lg} />
      <Skeleton height={190} borderRadius={radius.lg} />
    </View>
  );
}

export default function InsightsScreen({ active }) {
  const { colors } = useTheme();
  const { token, user } = useAuth();

  const load = useCallback(() => api.getOverview(token, API_DEFAULTS.OVERVIEW_MONTHS), [token]);
  const { data: o, error, refreshing, refresh } = useLoad(load, active, user ? `insights:${user.id}` : null);

  const currency = o?.currency || user?.currency || DEFAULT_CURRENCY;
  const cats = o?.categories || [];
  const totalSpent = o?.current.expense || 0;
  const hasData = totalSpent > 0 || (o?.monthly || []).some((m) => m.expense > 0 || m.income > 0);

  const change = o?.changePct;
  const up = change !== null && change !== undefined && change > 0;

  return (
    <Screen onRefresh={refresh} refreshing={refreshing}>
      <PageHeader title="Insights" subtitle={`${monthLabel(currentMonthKey(), true)} overview`} />
      <ErrorBanner message={error} onRetry={refresh} />

      {!o ? (
        error ? null : <InsightsSkeleton />
      ) : !hasData ? (
        <Card>
          <EmptyState
            icon="stats-chart-outline"
            title="No data to analyse yet"
            message="Add a few transactions and your charts, trends and forecast will appear here."
          />
        </Card>
      ) : (
        <Stagger style={{ gap: 14 }}>
          <Card>
            <AppText variant="small">Spent this month</AppText>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 4 }}>
              <AnimatedNumber
                value={totalSpent}
                format={(n) => formatMoney(n, currency)}
                style={{ color: colors.text, fontSize: 30, fontWeight: '800' }}
              />
              {change !== null && change !== undefined ? (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    backgroundColor: up ? colors.dangerSoft : colors.successSoft,
                    paddingHorizontal: 10,
                    paddingVertical: 5,
                    borderRadius: radius.pill,
                  }}
                >
                  <Ionicons name={up ? 'trending-up' : 'trending-down'} size={14} color={up ? colors.danger : colors.success} />
                  <Text style={{ color: up ? colors.danger : colors.success, fontWeight: '800', fontSize: 13 }}>
                    {Math.abs(change)}%
                  </Text>
                </View>
              ) : null}
            </View>
            <AppText variant="small" style={{ marginTop: 6 }}>
              {o.previous.expense > 0
                ? `vs ${formatMoney(o.previous.expense, currency)} last month`
                : 'No spending recorded last month to compare with'}
            </AppText>
          </Card>

          {o.forecast && totalSpent > 0 ? (
            <Card>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <Ionicons name="telescope-outline" size={18} color={colors.accent} />
                <AppText variant="heading">Month-end forecast</AppText>
              </View>
              <View style={{ flexDirection: 'row' }}>
                <View style={{ flex: 1 }}>
                  <AppText variant="tiny">PROJECTED</AppText>
                  <Text style={{ color: o.forecast.willExceedBudget ? colors.danger : colors.text, fontSize: 20, fontWeight: '800', marginTop: 4 }}>
                    {formatMoney(o.forecast.projected, currency, { compact: true })}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <AppText variant="tiny">DAILY AVERAGE</AppText>
                  <Text style={{ color: colors.text, fontSize: 20, fontWeight: '800', marginTop: 4 }}>
                    {formatMoney(o.forecast.dailyAverage, currency, { compact: true })}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <AppText variant="tiny">DAYS LEFT</AppText>
                  <Text style={{ color: colors.text, fontSize: 20, fontWeight: '800', marginTop: 4 }}>
                    {o.forecast.daysLeft}
                  </Text>
                </View>
              </View>
              {o.monthlyBudget > 0 ? (
                <AppText
                  variant="small"
                  color={o.forecast.willExceedBudget ? colors.danger : colors.success}
                  style={{ marginTop: 12, fontWeight: '700' }}
                >
                  {o.forecast.willExceedBudget
                    ? `At this pace you'll exceed your ${formatMoney(o.monthlyBudget, currency)} budget by ${formatMoney(o.forecast.projected - o.monthlyBudget, currency, { compact: true })}.`
                    : `You're on track to stay within your ${formatMoney(o.monthlyBudget, currency)} budget.`}
                </AppText>
              ) : null}
            </Card>
          ) : null}

          {cats.length ? (
            <Card>
              <SectionHeader title="Where it went" />
              <View style={{ alignItems: 'center', marginBottom: 18 }}>
                <DonutChart
                  data={cats}
                  centerTop="Total spent"
                  centerBottom={formatMoney(totalSpent, currency, { compact: true })}
                />
              </View>
              {cats.map((c) => {
                const meta = categoryMeta(c.category);
                const prev = o.prevCategories.find((p) => p.category === c.category)?.total || 0;
                const delta = prev > 0 ? Math.round(((c.total - prev) / prev) * 100) : null;
                return (
                  <View key={c.category} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 }}>
                    <CategoryBadge category={c.category} size={38} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: colors.text, fontWeight: '700', fontSize: 14 }}>{c.category}</Text>
                      <Text style={{ color: colors.textDim, fontSize: 12, marginTop: 1 }}>
                        {Math.round((c.total / totalSpent) * 100)}% · {c.count} txn{c.count > 1 ? 's' : ''}
                        {delta !== null ? ` · ${delta > 0 ? '▲' : delta < 0 ? '▼' : ''}${Math.abs(delta)}% vs last mo` : ''}
                      </Text>
                    </View>
                    <Text style={{ color: meta.color, fontWeight: '800', fontSize: 15 }}>
                      {formatMoney(c.total, currency)}
                    </Text>
                  </View>
                );
              })}
            </Card>
          ) : null}

          <Card>
            <SectionHeader title="Last 7 days" />
            <DailyBars data={o.daily} currency={currency} />
          </Card>

          <Card>
            <SectionHeader title="6-month trend" />
            <TrendBars data={o.monthly} currency={currency} />
          </Card>

          {o.topMerchants.length ? (
            <Card>
              <SectionHeader title="Top merchants" />
              {o.topMerchants.map((m, i) => (
                <View
                  key={m.merchant}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                    paddingVertical: 10,
                    borderTopWidth: i ? 1 : 0,
                    borderTopColor: colors.border,
                  }}
                >
                  <View
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: 15,
                      backgroundColor: colors.primarySoft,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Text style={{ color: colors.primary, fontWeight: '800' }}>{i + 1}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.text, fontWeight: '700', fontSize: 14 }}>{m.merchant}</Text>
                    <Text style={{ color: colors.textDim, fontSize: 12 }}>{m.count} visit{m.count > 1 ? 's' : ''}</Text>
                  </View>
                  <Text style={{ color: colors.text, fontWeight: '800' }}>{formatMoney(m.total, currency)}</Text>
                </View>
              ))}
            </Card>
          ) : null}

          <AiInsightCard />
        </Stagger>
      )}
    </Screen>
  );
}
