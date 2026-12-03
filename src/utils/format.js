import {
  CURRENCY_SYMBOLS,
  DAY_NAMES,
  DEFAULT_CURRENCY,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  MONTH_NAMES,
  MS_PER_DAY,
  TRANSACTION_TYPES,
} from '../constants';

export function currencySymbol(code) {
  const normalized = (code || '').toUpperCase();
  return CURRENCY_SYMBOLS[normalized] || `${normalized} `;
}

export function formatMoney(amount, currency = DEFAULT_CURRENCY, { compact = false, decimals } = {}) {
  const n = Number(amount) || 0;
  const sym = currencySymbol(currency);
  const abs = Math.abs(n);
  let body;
  if (compact && abs >= 100000) {
    body = `${(abs / 100000).toFixed(2).replace(/\.?0+$/, '')}L`;
  } else if (compact && abs >= 1000) {
    body = `${(abs / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  } else {
    const d = decimals ?? (Number.isInteger(abs) ? 0 : 2);
    body = abs.toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d });
  }
  return `${n < 0 ? '-' : ''}${sym}${body}`;
}

export function toDateKey(date = new Date()) {
  const d = new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function toLocalNoonIso(dateKey) {
  return new Date(`${dateKey}T12:00:00`).toISOString();
}

export function shiftMonth(key, delta) {
  const [y, m] = key.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function dayLabel(date) {
  const d = new Date(date);
  const key = toDateKey(d);
  if (key === toDateKey()) return 'Today';
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (key === toDateKey(yesterday)) return 'Yesterday';
  return `${DAY_NAMES[d.getDay()]}, ${d.getDate()} ${MONTH_NAMES[d.getMonth()]}`;
}

export function shortDate(date) {
  const d = new Date(date);
  return `${d.getDate()} ${MONTH_NAMES[d.getMonth()]}`;
}

export function monthLabel(key, long = false) {
  const [y, m] = key.split('-').map(Number);
  return long ? `${MONTH_NAMES[m - 1]} ${y}` : MONTH_NAMES[m - 1];
}

export function weekdayShort(dateKey) {
  const [y, m, d] = dateKey.split('-').map(Number);
  return DAY_NAMES[new Date(y, m - 1, d).getDay()];
}

export function currentMonthKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

export function daysUntil(date) {
  const ms = new Date(date).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0);
  return Math.round(ms / MS_PER_DAY);
}

export function sanitizeDecimalInput(value) {
  const cleaned = String(value || '').replace(/[^0-9.]/g, '');
  const parts = cleaned.split('.');
  return parts.length > 2 ? `${parts[0]}.${parts.slice(1).join('')}` : cleaned;
}

export function getInitial(name) {
  return (name || '?').trim().charAt(0).toUpperCase();
}

export function getCategoriesForType(type) {
  return type === TRANSACTION_TYPES.INCOME ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
}
