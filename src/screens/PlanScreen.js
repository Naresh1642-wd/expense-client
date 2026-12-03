import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../api/client';
import {
  BUDGET_THRESHOLDS,
  DEFAULT_CURRENCY,
  EXPENSE_CATEGORIES,
  GOAL_DEADLINE_OPTIONS,
  GOAL_EMOJIS,
  RECURRING_FREQUENCIES,
  TRANSACTION_TYPES,
  VALIDATION,
} from '../constants';
import { useAppActions } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import useLoad from '../hooks/useLoad';
import { categoryMeta, radius, useTheme } from '../theme/theme';
import {
  currencySymbol,
  daysUntil,
  formatMoney,
  getCategoriesForType,
  sanitizeDecimalInput,
  shortDate,
  toDateKey,
  toLocalNoonIso,
} from '../utils/format';
import DateStepper from '../components/DateStepper';
import { Reveal, Skeleton } from '../components/motion';
import {
  AppText,
  Button,
  Card,
  CategoryBadge,
  Chip,
  EmptyState,
  ErrorBanner,
  Field,
  PageHeader,
  ProgressBar,
  Screen,
  Segmented,
  Sheet,
} from '../components/ui';

function AmountInput({ value, onChange, currency, autoFocus }) {
  const { colors } = useTheme();
  return (
    <Field
      label="AMOUNT"
      value={value}
      onChangeText={(v) => onChange(sanitizeDecimalInput(v))}
      placeholder="0"
      keyboardType="decimal-pad"
      autoFocus={autoFocus}
      right={<Text style={{ color: colors.textDim, fontWeight: '700' }}>{currencySymbol(currency).trim()}</Text>}
    />
  );
}

/* ----------------------------- Budgets ----------------------------- */

function BudgetsTab({ budgets, overview, currency, token, bump }) {
  const { colors } = useTheme();
  const toast = useToast();
  const [editing, setEditing] = useState(null); // { category, limit, isNew }
  const [limit, setLimit] = useState('');
  const [busy, setBusy] = useState(false);

  const used = new Set(budgets.map((b) => b.category));
  const available = EXPENSE_CATEGORIES.filter((c) => !used.has(c));

  function open(category, current = '') {
    setEditing({ category, isNew: !current });
    setLimit(current ? String(current) : '');
  }

  async function save() {
    const value = Number(limit);
    if (!editing.category) {
      toast.error('Please pick a category.');
      return;
    }
    if (!Number.isFinite(value) || value <= 0) {
      toast.error('Enter a limit above 0.', 'Invalid limit');
      return;
    }
    setBusy(true);
    try {
      await api.setBudget(token, editing.category, value);
      bump();
      setEditing(null);
      toast.success(`${editing.category} budget saved.`);
    } catch (err) {
      toast.error(err.message, 'Could not save');
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await api.deleteBudget(token, editing.category);
      bump();
      setEditing(null);
      toast.success('Budget removed.');
    } catch (err) {
      toast.error(err.message, 'Could not delete');
    } finally {
      setBusy(false);
    }
  }

  const monthly = overview?.monthlyBudget || 0;
  const spent = overview?.current.expense || 0;

  return (
    <View style={{ gap: 14 }}>
      {monthly > 0 ? (
        <Card>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <AppText variant="heading">Overall monthly budget</AppText>
            <Text style={{ color: colors.textDim, fontWeight: '700' }}>{Math.round((spent / monthly) * 100)}%</Text>
          </View>
          <View style={{ marginVertical: 12 }}>
            <ProgressBar percent={(spent / monthly) * 100} color={spent > monthly ? colors.danger : colors.primary} height={10} />
          </View>
          <AppText variant="small">
            {formatMoney(spent, currency)} of {formatMoney(monthly, currency)} ·{' '}
            {spent > monthly
              ? `${formatMoney(spent - monthly, currency)} over`
              : `${formatMoney(monthly - spent, currency)} left`}
          </AppText>
        </Card>
      ) : null}

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <AppText variant="heading">Category budgets</AppText>
        {available.length ? (
          <Button title="Add" icon="add" small onPress={() => open(available[0])} />
        ) : null}
      </View>

      {budgets.length ? (
        budgets.map((b) => {
          const tint =
            b.percent >= BUDGET_THRESHOLDS.EXCEEDED_PERCENT
              ? colors.danger
              : b.percent >= BUDGET_THRESHOLDS.WARNING_PERCENT
                ? colors.warning
                : categoryMeta(b.category).color;
          return (
            <Card key={b.id} onPress={() => open(b.category, b.limit)}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <CategoryBadge category={b.category} size={42} />
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={{ color: colors.text, fontWeight: '800', fontSize: 15 }}>{b.category}</Text>
                    <Text style={{ color: tint, fontWeight: '800', fontSize: 14 }}>{b.percent}%</Text>
                  </View>
                  <View style={{ marginVertical: 8 }}>
                    <ProgressBar percent={b.percent} color={tint} />
                  </View>
                  <Text style={{ color: colors.textDim, fontSize: 12, fontWeight: '600' }}>
                    {formatMoney(b.spent, currency)} of {formatMoney(b.limit, currency)} ·{' '}
                    {b.remaining >= 0 ? `${formatMoney(b.remaining, currency)} left` : `${formatMoney(-b.remaining, currency)} over`}
                  </Text>
                </View>
              </View>
            </Card>
          );
        })
      ) : (
        <Card>
          <EmptyState
            icon="speedometer-outline"
            title="No category budgets yet"
            message="Set a monthly limit for food, shopping and more. You'll get alerts on Home as you near it."
            actionLabel="Create a budget"
            onAction={() => open(available[0])}
          />
        </Card>
      )}

      <Sheet visible={Boolean(editing)} onClose={() => setEditing(null)} title={editing?.isNew ? 'New budget' : 'Edit budget'}>
        {editing ? (
          <View>
            {editing.isNew ? (
              <View style={{ marginBottom: 16 }}>
                <Text style={{ color: colors.textDim, fontSize: 12, fontWeight: '700', marginBottom: 8 }}>CATEGORY</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {available.map((c) => (
                    <Chip
                      key={c}
                      label={c}
                      icon={categoryMeta(c).icon}
                      color={categoryMeta(c).color}
                      selected={editing.category === c}
                      onPress={() => setEditing({ ...editing, category: c })}
                    />
                  ))}
                </View>
              </View>
            ) : (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                <CategoryBadge category={editing.category} size={40} />
                <AppText variant="heading">{editing.category}</AppText>
              </View>
            )}
            <AmountInput value={limit} onChange={setLimit} currency={currency} autoFocus={!editing.isNew} />
            <AppText variant="small" style={{ marginBottom: 16 }}>Monthly spending limit for this category.</AppText>
            <Button title="Save budget" icon="checkmark" onPress={save} loading={busy} />
            {!editing.isNew ? (
              <Button title="Remove budget" icon="trash" variant="danger" onPress={remove} style={{ marginTop: 10 }} />
            ) : null}
          </View>
        ) : null}
      </Sheet>
    </View>
  );
}

/* ------------------------------ Goals ------------------------------ */

function GoalsTab({ goals, currency, token, bump }) {
  const { colors } = useTheme();
  const toast = useToast();
  const [creating, setCreating] = useState(false);
  const [contributing, setContributing] = useState(null);
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState(GOAL_EMOJIS[0]);
  const [target, setTarget] = useState('');
  const [saved, setSaved] = useState('');
  const [months, setMonths] = useState(0);
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);

  function openCreate() {
    setName('');
    setEmoji(GOAL_EMOJIS[0]);
    setTarget('');
    setSaved('');
    setMonths(0);
    setCreating(true);
  }

  async function createGoal() {
    const t = Number(target);
    if (!name.trim()) {
      toast.error('Please enter a goal name.');
      return;
    }
    if (!Number.isFinite(t) || t <= 0) {
      toast.error('Enter a target above 0.', 'Invalid target');
      return;
    }
    let deadline = null;
    if (months) {
      const d = new Date();
      d.setMonth(d.getMonth() + months);
      deadline = d.toISOString();
    }
    setBusy(true);
    try {
      await api.createGoal(token, { name: name.trim(), emoji, targetAmount: t, savedAmount: Number(saved) || 0, deadline });
      bump();
      setCreating(false);
      toast.success('Savings goal created.');
    } catch (err) {
      toast.error(err.message, 'Could not create goal');
    } finally {
      setBusy(false);
    }
  }

  async function contribute(sign) {
    const v = Number(amount);
    if (!Number.isFinite(v) || v <= 0) {
      toast.error('Enter an amount above 0.');
      return;
    }
    setBusy(true);
    try {
      await api.contributeGoal(token, contributing._id, sign * v);
      bump();
      setContributing(null);
      setAmount('');
      toast.success(sign > 0 ? 'Added to goal.' : 'Withdrawn from goal.');
    } catch (err) {
      toast.error(err.message, 'Could not update');
    } finally {
      setBusy(false);
    }
  }

  function confirmDelete(goal) {
    toast.confirm({
      title: 'Delete goal?',
      message: `"${goal.name}" and its progress will be removed.`,
      confirmText: 'Delete',
      destructive: true,
      onConfirm: async () => {
        try {
          await api.deleteGoal(token, goal._id);
          bump();
          toast.success('Goal deleted.');
        } catch (err) {
          toast.error(err.message, 'Could not delete');
        }
      },
    });
  }

  return (
    <View style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <AppText variant="heading">Savings goals</AppText>
        <Button title="New goal" icon="add" small onPress={openCreate} />
      </View>

      {goals.length ? (
        goals.map((g) => {
          const pct = Math.min(100, Math.round((g.savedAmount / g.targetAmount) * 100));
          const done = g.savedAmount >= g.targetAmount;
          const left = Math.max(0, g.targetAmount - g.savedAmount);
          let hint = '';
          if (done) hint = 'Goal reached! 🎉';
          else if (g.deadline) {
            const days = daysUntil(g.deadline);
            const monthsLeft = Math.max(1, Math.ceil(days / 30));
            hint =
              days < 0
                ? 'Deadline passed'
                : `${formatMoney(left / monthsLeft, currency, { compact: true })}/month to finish by ${shortDate(g.deadline)}`;
          }
          return (
            <Card key={g._id} onLongPress={() => confirmDelete(g)}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View
                  style={{
                    width: 50,
                    height: 50,
                    borderRadius: 16,
                    backgroundColor: colors.primarySoft,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text style={{ fontSize: 26 }}>{g.emoji}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.text, fontWeight: '800', fontSize: 16 }} numberOfLines={1}>
                    {g.name}
                  </Text>
                  <Text style={{ color: colors.textDim, fontSize: 12, marginTop: 2, fontWeight: '600' }}>
                    {formatMoney(g.savedAmount, currency)} of {formatMoney(g.targetAmount, currency)}
                  </Text>
                </View>
                <Text style={{ color: done ? colors.success : colors.primary, fontWeight: '800', fontSize: 17 }}>{pct}%</Text>
              </View>
              <View style={{ marginVertical: 12 }}>
                <ProgressBar percent={pct} color={done ? colors.success : colors.primary} height={10} />
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={{ flex: 1, color: colors.textDim, fontSize: 12, fontWeight: '600', paddingRight: 8 }}>{hint}</Text>
                <Button title="Add money" icon="add-circle" small variant="secondary" onPress={() => { setAmount(''); setContributing(g); }} />
              </View>
            </Card>
          );
        })
      ) : (
        <Card>
          <EmptyState
            icon="flag-outline"
            title="No goals yet"
            message="Saving for a trip, phone or emergency fund? Create a goal and track it here. Long-press a goal to delete it."
            actionLabel="Create a goal"
            onAction={openCreate}
          />
        </Card>
      )}

      <Sheet visible={creating} onClose={() => setCreating(false)} title="New savings goal" tall>
        <Text style={{ color: colors.textDim, fontSize: 12, fontWeight: '700', marginBottom: 8 }}>ICON</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, marginBottom: 16 }}>
          {GOAL_EMOJIS.map((e) => (
            <Pressable
              key={e}
              onPress={() => setEmoji(e)}
              style={{
                width: 48,
                height: 48,
                borderRadius: 14,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: emoji === e ? colors.primarySoft : colors.surface2,
                borderWidth: 1,
                borderColor: emoji === e ? colors.primary : colors.border,
              }}
            >
              <Text style={{ fontSize: 24 }}>{e}</Text>
            </Pressable>
          ))}
        </ScrollView>
        <Field label="GOAL NAME" value={name} onChangeText={setName} placeholder="e.g. Goa trip" maxLength={VALIDATION.MAX_GOAL_NAME_LENGTH} />
        <AmountInput value={target} onChange={setTarget} currency={currency} />
        <Field
          label="ALREADY SAVED (OPTIONAL)"
          value={saved}
          onChangeText={(v) => setSaved(sanitizeDecimalInput(v))}
          placeholder="0"
          keyboardType="decimal-pad"
        />
        <Text style={{ color: colors.textDim, fontSize: 12, fontWeight: '700', marginBottom: 8 }}>TARGET DATE</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
          {GOAL_DEADLINE_OPTIONS.map((o) => (
            <Chip key={o.months} label={o.label} selected={months === o.months} onPress={() => setMonths(o.months)} />
          ))}
        </View>
        <Button title="Create goal" icon="checkmark" onPress={createGoal} loading={busy} />
      </Sheet>

      <Sheet visible={Boolean(contributing)} onClose={() => setContributing(null)} title={contributing ? `${contributing.emoji} ${contributing.name}` : ''}>
        <AmountInput value={amount} onChange={setAmount} currency={currency} autoFocus />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button title="Withdraw" variant="secondary" onPress={() => contribute(-1)} loading={busy} style={{ flex: 1 }} />
          <Button title="Add" icon="add" onPress={() => contribute(1)} loading={busy} style={{ flex: 1.4 }} />
        </View>
      </Sheet>
    </View>
  );
}

/* ------------------------------ Bills ------------------------------ */

function BillsTab({ items, currency, token, bump }) {
  const { colors } = useTheme();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState(TRANSACTION_TYPES.EXPENSE);
  const [category, setCategory] = useState('Subscriptions');
  const [frequency, setFrequency] = useState('monthly');
  const [dateKey, setDateKey] = useState(toDateKey());
  const [busy, setBusy] = useState(false);

  function openCreate() {
    setTitle('');
    setAmount('');
    setType(TRANSACTION_TYPES.EXPENSE);
    setCategory('Subscriptions');
    setFrequency('monthly');
    setDateKey(toDateKey());
    setOpen(true);
  }

  async function create() {
    const v = Number(amount);
    if (!title.trim()) {
      toast.error('Enter a name such as Netflix, Rent, or Salary.', 'Name required');
      return;
    }
    if (!Number.isFinite(v) || v <= 0) {
      toast.error('Enter an amount above 0.', 'Invalid amount');
      return;
    }
    setBusy(true);
    try {
      await api.createRecurring(token, {
        title: title.trim(),
        amount: v,
        type,
        category,
        frequency,
        nextDate: toLocalNoonIso(dateKey),
      });
      bump();
      setOpen(false);
      toast.success('Recurring item saved.');
    } catch (err) {
      toast.error(err.message, 'Could not save');
    } finally {
      setBusy(false);
    }
  }

  async function toggle(item, active) {
    try {
      await api.updateRecurring(token, item._id, { active });
      bump();
      toast.info(active ? `${item.title} resumed.` : `${item.title} paused.`);
    } catch (err) {
      toast.error(err.message, 'Could not update');
    }
  }

  function confirmDelete(item) {
    toast.confirm({
      title: 'Delete recurring item?',
      message: `"${item.title}" will stop being added automatically.`,
      confirmText: 'Delete',
      destructive: true,
      onConfirm: async () => {
        try {
          await api.deleteRecurring(token, item._id);
          bump();
          toast.success('Recurring item deleted.');
        } catch (err) {
          toast.error(err.message, 'Could not delete');
        }
      },
    });
  }

  const monthlyTotal = items
    .filter((i) => i.active && i.type === TRANSACTION_TYPES.EXPENSE)
    .reduce((s, i) => s + (i.frequency === 'weekly' ? i.amount * 4.33 : i.frequency === 'yearly' ? i.amount / 12 : i.amount), 0);

  const categories = getCategoriesForType(type);

  return (
    <View style={{ gap: 14 }}>
      {monthlyTotal > 0 ? (
        <Card>
          <AppText variant="small">Fixed costs per month</AppText>
          <Text style={{ color: colors.text, fontSize: 28, fontWeight: '800', marginTop: 4 }}>
            {formatMoney(monthlyTotal, currency)}
          </Text>
        </Card>
      ) : null}

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <AppText variant="heading">Recurring & bills</AppText>
        <Button title="Add" icon="add" small onPress={openCreate} />
      </View>

      {items.length ? (
        <Card style={{ paddingVertical: 4 }}>
          {items.map((r, i) => {
            const d = daysUntil(r.nextDate);
            const when = !r.active ? 'Paused' : d <= 0 ? 'Due today' : d === 1 ? 'Tomorrow' : d <= 7 ? `In ${d} days` : shortDate(r.nextDate);
            return (
              <Pressable
                key={r._id}
                onLongPress={() => confirmDelete(r)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  paddingVertical: 12,
                  borderTopWidth: i ? 1 : 0,
                  borderTopColor: colors.border,
                  opacity: r.active ? 1 : 0.55,
                }}
              >
                <CategoryBadge category={r.category} size={42} />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.text, fontWeight: '700', fontSize: 15 }} numberOfLines={1}>
                    {r.title}
                  </Text>
                  <Text style={{ color: d <= 2 && r.active ? colors.warning : colors.textDim, fontSize: 12, marginTop: 2, fontWeight: '600' }}>
                    {r.frequency[0].toUpperCase() + r.frequency.slice(1)} · {when}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 4 }}>
                  <Text style={{ color: r.type === 'income' ? colors.success : colors.text, fontWeight: '800', fontSize: 15 }}>
                    {r.type === 'income' ? '+' : ''}
                    {formatMoney(r.amount, currency)}
                  </Text>
                  <Switch
                    value={r.active}
                    onValueChange={(v) => toggle(r, v)}
                    trackColor={{ true: colors.primary, false: colors.border }}
                    thumbColor="#fff"
                    style={{ transform: [{ scale: 0.8 }], marginVertical: -4 }}
                  />
                </View>
              </Pressable>
            );
          })}
        </Card>
      ) : (
        <Card>
          <EmptyState
            icon="repeat-outline"
            title="No recurring items"
            message="Add rent, subscriptions or salary. They're logged automatically on their due date. Long-press an item to delete it."
            actionLabel="Add one"
            onAction={openCreate}
          />
        </Card>
      )}

      <Sheet visible={open} onClose={() => setOpen(false)} title="New recurring item" tall>
        <View style={{ marginBottom: 16 }}>
          <Segmented
            value={type}
            onChange={(t) => {
              setType(t);
              setCategory(t === 'income' ? 'Salary' : 'Subscriptions');
            }}
            options={[
              { value: 'expense', label: 'Expense' },
              { value: 'income', label: 'Income' },
            ]}
          />
        </View>
        <Field label="NAME" value={title} onChangeText={setTitle} placeholder="e.g. Netflix" maxLength={VALIDATION.MAX_TITLE_LENGTH} />
        <AmountInput value={amount} onChange={setAmount} currency={currency} />
        <Text style={{ color: colors.textDim, fontSize: 12, fontWeight: '700', marginBottom: 8 }}>REPEATS</Text>
        <View style={{ marginBottom: 16 }}>
          <Segmented value={frequency} onChange={setFrequency} options={RECURRING_FREQUENCIES} />
        </View>
        <Text style={{ color: colors.textDim, fontSize: 12, fontWeight: '700', marginBottom: 8 }}>CATEGORY</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
          {categories.map((c) => (
            <Chip
              key={c}
              label={c}
              icon={categoryMeta(c).icon}
              color={categoryMeta(c).color}
              selected={category === c}
              onPress={() => setCategory(c)}
            />
          ))}
        </View>
        <DateStepper label="FIRST / NEXT DATE" value={dateKey} onChange={setDateKey} allowFuture />
        <Button title="Save" icon="checkmark" onPress={create} loading={busy} />
      </Sheet>
    </View>
  );
}

/* ------------------------------ Screen ----------------------------- */

export default function PlanScreen({ active }) {
  const { token, user } = useAuth();
  const { bump } = useAppActions();
  const [section, setSection] = useState('budgets');

  const load = useCallback(() => api.getPlan(token), [token]);

  const { data, error, refreshing, refresh } = useLoad(load, active, user ? `plan:${user.id}` : null);
  const currency = data?.overview?.currency || user?.currency || DEFAULT_CURRENCY;

  return (
    <Screen onRefresh={refresh} refreshing={refreshing}>
      <PageHeader title="Plan" subtitle="Budgets, goals and recurring bills" />
      <View style={{ marginBottom: 18 }}>
        <Segmented
          value={section}
          onChange={setSection}
          options={[
            { value: 'budgets', label: 'Budgets', icon: 'speedometer' },
            { value: 'goals', label: 'Goals', icon: 'flag' },
            { value: 'bills', label: 'Bills', icon: 'repeat' },
          ]}
        />
      </View>
      <ErrorBanner message={error} onRetry={refresh} />
      {!data ? (
        error ? null : (
          <View style={{ gap: 14 }}>
            <Skeleton height={100} borderRadius={radius.lg} />
            <Skeleton height={110} borderRadius={radius.lg} />
            <Skeleton height={110} borderRadius={radius.lg} />
          </View>
        )
      ) : (
        <Reveal key={section} distance={10} duration={280}>
          {section === 'budgets' ? (
          <BudgetsTab budgets={data.budgets} overview={data.overview} currency={currency} token={token} bump={bump} />
        ) : section === 'goals' ? (
          <GoalsTab goals={data.goals} currency={currency} token={token} bump={bump} />
        ) : (
          <BillsTab items={data.items} currency={currency} token={token} bump={bump} />
          )}
        </Reveal>
      )}
    </Screen>
  );
}
