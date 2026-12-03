export const DEFAULT_CURRENCY = 'INR';

export const CURRENCY_SYMBOLS = {
  INR: '₹',
  USD: '$',
  EUR: '€',
  GBP: '£',
  JPY: '¥',
  AUD: 'A$',
  CAD: 'C$',
};

export const CATEGORIES = [
  'Food',
  'Groceries',
  'Transport',
  'Shopping',
  'Bills',
  'Subscriptions',
  'Entertainment',
  'Health',
  'Travel',
  'Education',
  'Salary',
  'Other',
];

export const INCOME_CATEGORIES = ['Salary', 'Other'];
export const EXPENSE_CATEGORIES = CATEGORIES.filter((category) => category !== 'Salary');

export const CATEGORY_META = {
  Food: { icon: 'restaurant', color: '#F59E0B' },
  Groceries: { icon: 'cart', color: '#84CC16' },
  Transport: { icon: 'car', color: '#38BDF8' },
  Shopping: { icon: 'bag-handle', color: '#F472B6' },
  Bills: { icon: 'receipt', color: '#A78BFA' },
  Subscriptions: { icon: 'repeat', color: '#C084FC' },
  Entertainment: { icon: 'film', color: '#FB7185' },
  Health: { icon: 'medkit', color: '#34D399' },
  Travel: { icon: 'airplane', color: '#22D3EE' },
  Education: { icon: 'school', color: '#818CF8' },
  Salary: { icon: 'cash', color: '#10B981' },
  Other: { icon: 'ellipsis-horizontal', color: '#94A3B8' },
};

export const TRANSACTION_TYPES = {
  EXPENSE: 'expense',
  INCOME: 'income',
};

export const TRANSACTION_SOURCES = {
  MANUAL: 'manual',
  AI_TEXT: 'ai_text',
  AI_RECEIPT: 'ai_receipt',
  RECURRING: 'recurring',
};

export const GOAL_EMOJIS = ['🎯', '🏖️', '🚗', '🏠', '📱', '💻', '🎓', '💍', '✈️', '🛡️'];

export const GOAL_DEADLINE_OPTIONS = [
  { months: 0, label: 'No date' },
  { months: 3, label: '3 months' },
  { months: 6, label: '6 months' },
  { months: 12, label: '1 year' },
];

export const RECURRING_FREQUENCIES = [
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'yearly', label: 'Yearly' },
];

export const BUDGET_THRESHOLDS = {
  WARNING_PERCENT: 80,
  EXCEEDED_PERCENT: 100,
};

export const UPCOMING_BILL_WINDOW_DAYS = 7;

export const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const MS_PER_DAY = 86400000;
