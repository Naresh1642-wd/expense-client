export const LAYOUT = {
  TAB_BAR_HEIGHT: 62,
  PAGE_X: 16,
  SEARCH_DEBOUNCE_MS: 350,
  TOAST_DURATION_MS: 3200,
  SCROLL_DELAY_MS: 80,
};

export const VALIDATION = {
  MIN_PASSWORD_LENGTH: 6,
  MAX_TITLE_LENGTH: 120,
  MAX_NOTES_LENGTH: 500,
  MAX_GOAL_NAME_LENGTH: 80,
  CURRENCY_CODE_LENGTH: 3,
};

export const TAB_KEYS = {
  HOME: 'home',
  ACTIVITY: 'activity',
  PLAN: 'plan',
  INSIGHTS: 'insights',
  NEO: 'neo',
  PROFILE: 'profile',
};

export const THEME_MODES = ['system', 'light', 'dark'];
export const DEFAULT_ACCENT = 'violet';

export const THEME_DEFAULTS = {
  preference: 'dark',
  accent: DEFAULT_ACCENT,
  amoled: false,
};

export const RADIUS = { sm: 10, md: 16, lg: 22, xl: 28, pill: 999 };
export const SPACE = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 };

// p/pl: primary on dark/light · g: button gradient · hd/hl: hero card gradient on dark/light
export const ACCENTS = {
  violet: {
    label: 'Violet',
    p: '#7C5CFF',
    pl: '#6D4AFF',
    g: ['#7C5CFF', '#4F8DFF', '#22D3EE'],
    hd: ['#2A1F6B', '#1B3A8A', '#0E5A7A'],
    hl: ['#5B3FE0', '#3B6FE8', '#0891B2'],
  },
  ocean: {
    label: 'Ocean',
    p: '#38BDF8',
    pl: '#0284C7',
    g: ['#0EA5E9', '#3B82F6', '#22D3EE'],
    hd: ['#0C3B66', '#0B5C8A', '#0E7490'],
    hl: ['#0369A1', '#0284C7', '#06B6D4'],
  },
  emerald: {
    label: 'Emerald',
    p: '#34D399',
    pl: '#059669',
    g: ['#10B981', '#14B8A6', '#22D3EE'],
    hd: ['#064E3B', '#0F766E', '#115E59'],
    hl: ['#047857', '#0D9488', '#0891B2'],
  },
  sunset: {
    label: 'Sunset',
    p: '#FB923C',
    pl: '#EA580C',
    g: ['#F97316', '#F43F5E', '#EC4899'],
    hd: ['#7C2D12', '#9F1239', '#701A75'],
    hl: ['#EA580C', '#E11D48', '#C026D3'],
  },
  rose: {
    label: 'Rose',
    p: '#F472B6',
    pl: '#DB2777',
    g: ['#EC4899', '#F43F5E', '#FB7185'],
    hd: ['#831843', '#9D174D', '#9F1239'],
    hl: ['#DB2777', '#E11D48', '#F43F5E'],
  },
  gold: {
    label: 'Gold',
    p: '#FBBF24',
    pl: '#D97706',
    g: ['#F59E0B', '#F97316', '#EF4444'],
    hd: ['#78350F', '#92400E', '#9A3412'],
    hl: ['#D97706', '#EA580C', '#DC2626'],
  },
  graphite: {
    label: 'Graphite',
    p: '#A1A1AA',
    pl: '#52525B',
    g: ['#71717A', '#52525B', '#3F3F46'],
    hd: ['#27272A', '#3F3F46', '#52525B'],
    hl: ['#3F3F46', '#52525B', '#71717A'],
  },
};

export const SMART_ADD_EXAMPLES = [
  'Coffee 120 at Starbucks',
  'Uber to office 340 yesterday',
  'Got salary 45000',
];

export const ASSISTANT_SUGGESTIONS = [
  'How much did I spend this week?',
  'What is my biggest expense category?',
  'Am I on track with my budget?',
  'Give me 3 tips to save money',
];

export const RECEIPT_IMAGE_OPTIONS = {
  mediaTypes: ['images'],
  quality: 0.5,
  base64: true,
  allowsEditing: false,
};
