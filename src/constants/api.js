export const API_DEFAULTS = {
  ANDROID_EMULATOR_HOST: '10.0.2.2',
  LOCALHOST: 'localhost',
  LOOPBACK_IP: '127.0.0.1',
  DEFAULT_PORT: 5000,
  ACTIVITY_LIMIT: 500,
  OVERVIEW_MONTHS: 6,
};

export const API_TIMEOUTS = {
  DEFAULT_MS: 15000,
  HEALTH_MS: 6000,
  AI_STATUS_MS: 8000,
  AI_MS: 180000,
};

export const API_ENDPOINTS = {
  HEALTH: '/health',
  AUTH: {
    REGISTER: '/api/auth/register',
    LOGIN: '/api/auth/login',
    ME: '/api/auth/me',
  },
  EXPENSES: {
    BASE: '/api/expenses',
    SUMMARY: '/api/expenses/summary',
    BY_ID: (id) => `/api/expenses/${id}`,
  },
  ANALYTICS: {
    HOME: '/api/home',
    PLAN: '/api/plan',
    OVERVIEW: '/api/analytics/overview',
  },
  BUDGETS: {
    BASE: '/api/budgets',
    BY_CATEGORY: (category) => `/api/budgets/${encodeURIComponent(category)}`,
  },
  GOALS: {
    BASE: '/api/goals',
    CONTRIBUTE: (id) => `/api/goals/${id}/contribute`,
    BY_ID: (id) => `/api/goals/${id}`,
  },
  RECURRING: {
    BASE: '/api/recurring',
    BY_ID: (id) => `/api/recurring/${id}`,
  },
  AI: {
    STATUS: '/api/ai/status',
    PARSE_TEXT: '/api/ai/parse-text',
    SCAN_RECEIPT: '/api/ai/scan-receipt',
    INSIGHTS: '/api/ai/insights',
    CHAT: '/api/ai/chat',
  },
};
