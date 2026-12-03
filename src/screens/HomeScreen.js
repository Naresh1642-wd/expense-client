import React, { useCallback } from 'react';
import { Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../api/client';
import {
  BUDGET_THRESHOLDS,
  DEFAULT_CURRENCY,
  TAB_KEYS,
  UPCOMING_BILL_WINDOW_DAYS,
} from '../constants';
import { useAppActions } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import useLoad from '../hooks/useLoad';
import { radius, useTheme } from '../theme/theme';
import {
  currentMonthKey,
  daysUntil,
  formatMoney,
  getInitial,
  greeting,
  monthLabel,
} from '../utils/format';
import AiInsightCard from '../components/AiInsightCard';
import TransactionRow from '../components/TransactionRow';
import { AnimatedNumber, PressScale, Reveal, Skeleton } from '../components/motion';
import {
  AppText,
  Card,
  CategoryBadge,
  EmptyState,
  ErrorBanner,
  ProgressBar,
  Screen,
  SectionHeader,
} from '../components/ui';

function Stat({ icon, label, amount, currency, tint }) {
  return (
    <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <View
        style={{
          width: 34,
          height: 34,
          borderRadius: 17,
          backgroundColor: 'rgba(255,255,255,0.16)',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Ionicons name={icon} size={17} color={tint} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 12, fontWeight: '600' }}>{label}</Text>
        <AnimatedNumber
          value={amount}
          format={(n) => formatMoney(n, currency)}
          style={{ color: '#fff', fontSize: 16, fontWeight: '800' }}
        />
      </View>
    </View>
  );
}

function HomeSkeleton() {
  return (
    <View style={{ gap: 14 }}>
      <Skeleton height={190} borderRadius={radius.xl} />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Skeleton height={76} borderRadius={radius.lg} style={{ flex: 1 }} width="auto" />
        <Skeleton height={76} borderRadius={radius.lg} style={{ flex: 1 }} width="auto" />
        <Skeleton height={76} borderRadius={radius.lg} style={{ flex: 1 }} width="auto" />
      </View>
      <Skeleton height={110} borderRadius={radius.lg} />
      <Skeleton height={220} borderRadius={radius.lg} />
    </View>
  );
}

export default function HomeScreen({ active }) {
  const { colors } = useTheme();
  const { token, user } = useAuth();
  const { openAdd, openEdit, setTab, setProfileOpen } = useAppActions();

  const load = useCallback(() => api.getHome(token), [token]);
  const { data, error, refreshing, refresh } = useLoad(load, active, user ? `home:${user.id}` : null);

  const overview = data?.overview;
  const currency = overview?.currency || user?.currency || DEFAULT_CURRENCY;

  const monthlyBudget = overview?.monthlyBudget || 0;
  const spent = overview?.current.expense || 0;
  const income = overview?.current.income || 0;
  const budgetPct = monthlyBudget ? Math.round((spent / monthlyBudget) * 100) : 0;

  const alerts = (data?.budgets || [])
    .filter((b) => b.percent >= BUDGET_THRESHOLDS.WARNING_PERCENT)
    .sort((a, b) => b.percent - a.percent);
  const upcoming = (data?.recurring || [])
    .filter(
      (r) =>
        r.active &&
        daysUntil(r.nextDate) <= UPCOMING_BILL_WINDOW_DAYS &&
        daysUntil(r.nextDate) >= 0
    )
    .slice(0, 3);

  const initial = getInitial(user?.name);

  return (
    <Screen
      onRefresh={refresh}
      refreshing={refreshing}
      header={
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <View>
            <AppText variant="small">{greeting()}</AppText>
            <AppText variant="title">{(user?.name || '').split(' ')[0] || 'there'} 👋</AppText>
          </View>
          <PressScale onPress={() => setProfileOpen(true)} hitSlop={8} scaleTo={0.9}>
            <LinearGradient
              colors={colors.gradient}
              style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' }}
            >
              <Text style={{ color: '#fff', fontSize: 18, fontWeight: '800' }}>{initial}</Text>
            </LinearGradient>
          </PressScale>
        </View>
      }
    >
      <ErrorBanner message={error} onRetry={refresh} />

      {!data ? (
        error ? null : <HomeSkeleton />
      ) : (
        <>
          <Reveal delay={40}>
            <LinearGradient
              colors={colors.heroGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{ borderRadius: radius.xl, padding: 20 }}
            >
              <Text style={{ color: 'rgba(255,255,255,0.75)', fontSize: 13, fontWeight: '600' }}>
                {monthLabel(currentMonthKey(), true)} balance
              </Text>
              <AnimatedNumber
                value={income - spent}
                format={(n) => formatMoney(n, currency)}
                style={{ color: '#fff', fontSize: 38, fontWeight: '800', marginTop: 4, letterSpacing: -0.5 }}
              />

              <View style={{ flexDirection: 'row', marginTop: 18, gap: 12 }}>
                <Stat icon="arrow-down" label="Income" amount={income} currency={currency} tint="#6EE7B7" />
                <Stat icon="arrow-up" label="Spent" amount={spent} currency={currency} tint="#FCA5A5" />
              </View>

              {monthlyBudget > 0 ? (
                <View style={{ marginTop: 18 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                    <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 12, fontWeight: '700' }}>
                      Monthly budget · {budgetPct}%
                    </Text>
                    <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 12, fontWeight: '700' }}>
                      {formatMoney(Math.max(0, monthlyBudget - spent), currency, { compact: true })} left
                    </Text>
                  </View>
                  <ProgressBar
                    percent={budgetPct}
                    trackColor="rgba(255,255,255,0.2)"
                    color={
                      budgetPct >= BUDGET_THRESHOLDS.EXCEEDED_PERCENT
                        ? '#FCA5A5'
                        : budgetPct >= BUDGET_THRESHOLDS.WARNING_PERCENT
                          ? '#FDE68A'
                          : '#fff'
                    }
                  />
                </View>
              ) : null}

              {overview?.forecast && spent > 0 ? (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 8,
                    marginTop: 16,
                    backgroundColor: 'rgba(255,255,255,0.12)',
                    padding: 10,
                    borderRadius: radius.md,
                  }}
                >
                  <Ionicons name="trending-up" size={16} color="#fff" />
                  <Text style={{ flex: 1, color: '#fff', fontSize: 12, fontWeight: '600' }}>
                    On pace to spend {formatMoney(overview.forecast.projected, currency, { compact: true })} by month end
                    {overview.forecast.willExceedBudget ? ' — over your budget' : ''}
                  </Text>
                </View>
              ) : null}
            </LinearGradient>
          </Reveal>

          <Reveal delay={100} style={{ marginTop: 14 }}>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {[
                { icon: 'sparkles', label: 'Smart add', mode: 'smart' },
                { icon: 'scan', label: 'Scan receipt', mode: 'scan' },
                { icon: 'create', label: 'Manual', mode: 'manual' },
              ].map((a) => (
                <PressScale
                  key={a.mode}
                  onPress={() => openAdd(a.mode)}
                  style={{ flex: 1 }}
                  innerStyle={{
                    alignItems: 'center',
                    gap: 8,
                    paddingVertical: 14,
                    borderRadius: radius.lg,
                    backgroundColor: colors.surface,
                    borderWidth: 1,
                    borderColor: colors.border,
                  }}
                >
                  <Ionicons name={a.icon} size={22} color={colors.primary} />
                  <Text style={{ color: colors.text, fontSize: 12, fontWeight: '700' }}>{a.label}</Text>
                </PressScale>
              ))}
            </View>
          </Reveal>

          <Reveal delay={160} style={{ marginTop: 18 }}>
            <AiInsightCard />
          </Reveal>

          {alerts.length ? (
            <Reveal delay={220} style={{ marginTop: 18 }}>
              <SectionHeader title="Budget alerts" action="Manage" onAction={() => setTab(TAB_KEYS.PLAN)} />
              <View style={{ gap: 10 }}>
                {alerts.slice(0, 3).map((b) => {
                  const over = b.percent >= BUDGET_THRESHOLDS.EXCEEDED_PERCENT;
                  const tint = over ? colors.danger : colors.warning;
                  return (
                    <Card key={b.id} style={{ padding: 14 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                        <CategoryBadge category={b.category} size={40} />
                        <View style={{ flex: 1 }}>
                          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                            <Text style={{ color: colors.text, fontWeight: '700', fontSize: 14 }}>{b.category}</Text>
                            <Text style={{ color: tint, fontWeight: '800', fontSize: 13 }}>
                              {over ? 'Over budget' : `${b.percent}% used`}
                            </Text>
                          </View>
                          <View style={{ marginTop: 8 }}>
                            <ProgressBar percent={b.percent} color={tint} />
                          </View>
                          <Text style={{ color: colors.textDim, fontSize: 12, marginTop: 6 }}>
                            {formatMoney(b.spent, currency)} of {formatMoney(b.limit, currency)}
                          </Text>
                        </View>
                      </View>
                    </Card>
                  );
                })}
              </View>
            </Reveal>
          ) : null}

          {upcoming.length ? (
            <Reveal delay={280} style={{ marginTop: 18 }}>
              <SectionHeader title="Coming up" action="All bills" onAction={() => setTab(TAB_KEYS.PLAN)} />
              <Card style={{ paddingVertical: 4 }}>
                {upcoming.map((r, i) => {
                  const d = daysUntil(r.nextDate);
                  return (
                    <View
                      key={r._id}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 12,
                        paddingVertical: 12,
                        borderTopWidth: i ? 1 : 0,
                        borderTopColor: colors.border,
                      }}
                    >
                      <CategoryBadge category={r.category} size={40} />
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: colors.text, fontWeight: '700', fontSize: 14 }}>{r.title}</Text>
                        <Text style={{ color: d <= 1 ? colors.warning : colors.textDim, fontSize: 12, marginTop: 2, fontWeight: '600' }}>
                          {d === 0 ? 'Due today' : d === 1 ? 'Due tomorrow' : `In ${d} days`}
                        </Text>
                      </View>
                      <Text style={{ color: colors.text, fontWeight: '800' }}>{formatMoney(r.amount, currency)}</Text>
                    </View>
                  );
                })}
              </Card>
            </Reveal>
          ) : null}

          <Reveal delay={340} style={{ marginTop: 18 }}>
            <SectionHeader title="Recent activity" action="See all" onAction={() => setTab(TAB_KEYS.ACTIVITY)} />
            <Card style={{ paddingVertical: 4 }}>
              {data.expenses?.length ? (
                data.expenses.slice(0, 5).map((e, i) => (
                  <View key={e._id} style={{ borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}>
                    <TransactionRow item={e} currency={currency} showDate onPress={openEdit} />
                  </View>
                ))
              ) : (
                <EmptyState
                  icon="wallet-outline"
                  title="No transactions yet"
                  message="Type something like “Coffee 120” and let the AI log it for you."
                  actionLabel="Add your first"
                  onAction={() => openAdd('smart')}
                />
              )}
            </Card>
          </Reveal>
        </>
      )}
    </Screen>
  );
}
