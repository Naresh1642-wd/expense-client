import { NativeModules, Platform } from 'react-native';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  API_DEFAULTS,
  API_ENDPOINTS,
  API_TIMEOUTS,
  CATEGORIES,
  STORAGE_KEYS,
} from '../constants';

export { CATEGORIES };

function hostFromUri(uri) {
  if (!uri) return null;
  const match = String(uri).match(/^(?:[a-z]+:\/\/)?([^/:]+)/i);
  return match ? match[1] : null;
}

function getDevHost() {
  // In Expo Go the machine serving the JS bundle is the dev PC.
  const fromConstants = hostFromUri(
    Constants.expoConfig?.hostUri || Constants.expoGoConfig?.debuggerHost
  );
  const fromScript = hostFromUri(NativeModules.SourceCode?.scriptURL);
  const host = fromConstants || fromScript;
  return host &&
    host !== API_DEFAULTS.LOCALHOST &&
    host !== API_DEFAULTS.LOOPBACK_IP
    ? host
    : null;
}

function defaultApiUrl() {
  if (process.env.EXPO_PUBLIC_API_URL) return process.env.EXPO_PUBLIC_API_URL;
  const devHost = getDevHost();
  if (devHost) return `http://${devHost}:${API_DEFAULTS.DEFAULT_PORT}`;
  const host =
    Platform.OS === 'android'
      ? API_DEFAULTS.ANDROID_EMULATOR_HOST
      : API_DEFAULTS.LOCALHOST;
  return `http://${host}:${API_DEFAULTS.DEFAULT_PORT}`;
}

let apiUrl = defaultApiUrl();
let overridden = false;

export const getApiUrl = () => apiUrl;
export const isApiUrlOverridden = () => overridden;

export async function loadSavedApiUrl() {
  try {
    const saved = await AsyncStorage.getItem(STORAGE_KEYS.SERVER_URL);
    if (saved) {
      apiUrl = saved;
      overridden = true;
    }
  } catch {}
  return apiUrl;
}

/** Pass an empty value to go back to the automatic address. */
export async function setApiUrl(value) {
  const clean = String(value || '').trim().replace(/\/+$/, '');
  if (!clean) {
    apiUrl = defaultApiUrl();
    overridden = false;
    await AsyncStorage.removeItem(STORAGE_KEYS.SERVER_URL).catch(() => {});
    return apiUrl;
  }
  apiUrl = /^https?:\/\//i.test(clean) ? clean : `http://${clean}`;
  overridden = true;
  await AsyncStorage.setItem(STORAGE_KEYS.SERVER_URL, apiUrl).catch(() => {});
  return apiUrl;
}

let onUnauthorized = null;
export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn;
}

async function request(
  path,
  { method = 'GET', token, body, timeoutMs = API_TIMEOUTS.DEFAULT_MS } = {}
) {
  const headers = {
    'Content-Type': 'application/json',
    // Harmless no-op on any other host; skips ngrok's browser-warning interstitial when tunnelled.
    'ngrok-skip-browser-warning': 'true',
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${apiUrl}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (res.status === 401 && token && onUnauthorized) onUnauthorized();
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data;
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error('The request timed out. Check your connection and try again.');
    }
    if (/network request failed/i.test(err.message || '')) {
      throw new Error("Can't connect right now. Check your internet connection and try again.");
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export const api = {
  register: (payload) =>
    request(API_ENDPOINTS.AUTH.REGISTER, { method: 'POST', body: payload }),
  login: (payload) =>
    request(API_ENDPOINTS.AUTH.LOGIN, { method: 'POST', body: payload }),
  getMe: (token) => request(API_ENDPOINTS.AUTH.ME, { token }),
  updateMe: (token, payload) =>
    request(API_ENDPOINTS.AUTH.ME, { method: 'PATCH', token, body: payload }),
  health: () =>
    request(API_ENDPOINTS.HEALTH, { timeoutMs: API_TIMEOUTS.HEALTH_MS }),

  getExpenses: (token, query = '') =>
    request(`${API_ENDPOINTS.EXPENSES.BASE}${query}`, { token }),
  getSummary: (token, month = '') =>
    request(
      `${API_ENDPOINTS.EXPENSES.SUMMARY}${month ? `?month=${month}` : ''}`,
      { token }
    ),
  createExpense: (token, payload) =>
    request(API_ENDPOINTS.EXPENSES.BASE, { method: 'POST', token, body: payload }),
  updateExpense: (token, id, payload) =>
    request(API_ENDPOINTS.EXPENSES.BY_ID(id), {
      method: 'PATCH',
      token,
      body: payload,
    }),
  deleteExpense: (token, id) =>
    request(API_ENDPOINTS.EXPENSES.BY_ID(id), { method: 'DELETE', token }),

  getHome: (token) => request(API_ENDPOINTS.ANALYTICS.HOME, { token }),
  getPlan: (token) => request(API_ENDPOINTS.ANALYTICS.PLAN, { token }),
  getOverview: (token, months = API_DEFAULTS.OVERVIEW_MONTHS) =>
    request(`${API_ENDPOINTS.ANALYTICS.OVERVIEW}?months=${months}`, { token }),

  getBudgets: (token) => request(API_ENDPOINTS.BUDGETS.BASE, { token }),
  setBudget: (token, category, limit) =>
    request(API_ENDPOINTS.BUDGETS.BY_CATEGORY(category), {
      method: 'PUT',
      token,
      body: { limit },
    }),
  deleteBudget: (token, category) =>
    request(API_ENDPOINTS.BUDGETS.BY_CATEGORY(category), {
      method: 'DELETE',
      token,
    }),

  getGoals: (token) => request(API_ENDPOINTS.GOALS.BASE, { token }),
  createGoal: (token, payload) =>
    request(API_ENDPOINTS.GOALS.BASE, { method: 'POST', token, body: payload }),
  contributeGoal: (token, id, amount) =>
    request(API_ENDPOINTS.GOALS.CONTRIBUTE(id), {
      method: 'POST',
      token,
      body: { amount },
    }),
  deleteGoal: (token, id) =>
    request(API_ENDPOINTS.GOALS.BY_ID(id), { method: 'DELETE', token }),

  getRecurring: (token) => request(API_ENDPOINTS.RECURRING.BASE, { token }),
  createRecurring: (token, payload) =>
    request(API_ENDPOINTS.RECURRING.BASE, { method: 'POST', token, body: payload }),
  updateRecurring: (token, id, payload) =>
    request(API_ENDPOINTS.RECURRING.BY_ID(id), {
      method: 'PATCH',
      token,
      body: payload,
    }),
  deleteRecurring: (token, id) =>
    request(API_ENDPOINTS.RECURRING.BY_ID(id), { method: 'DELETE', token }),

  aiStatus: (token) =>
    request(API_ENDPOINTS.AI.STATUS, { token, timeoutMs: API_TIMEOUTS.AI_STATUS_MS }),
  parseTextExpense: (token, text, autoSave = false) =>
    request(API_ENDPOINTS.AI.PARSE_TEXT, {
      method: 'POST',
      token,
      body: { text, autoSave },
      timeoutMs: API_TIMEOUTS.AI_MS,
    }),
  scanReceipt: (token, imageBase64, mimeType, autoSave = false) =>
    request(API_ENDPOINTS.AI.SCAN_RECEIPT, {
      method: 'POST',
      token,
      body: { imageBase64, mimeType, autoSave },
      timeoutMs: API_TIMEOUTS.AI_MS,
    }),
  getInsights: (token) =>
    request(API_ENDPOINTS.AI.INSIGHTS, { token, timeoutMs: API_TIMEOUTS.AI_MS }),
  chat: (token, messages) =>
    request(API_ENDPOINTS.AI.CHAT, {
      method: 'POST',
      token,
      body: { messages },
      timeoutMs: API_TIMEOUTS.AI_MS,
    }),
};
