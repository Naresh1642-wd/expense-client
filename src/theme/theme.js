import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  ACCENTS,
  CATEGORY_META,
  DEFAULT_ACCENT,
  RADIUS,
  SPACE,
  STORAGE_KEYS,
  THEME_DEFAULTS,
  THEME_MODES,
} from '../constants';

export { ACCENTS, CATEGORY_META, DEFAULT_ACCENT };
export const radius = RADIUS;
export const space = SPACE;

/* ----------------------------- Base palettes ----------------------------- */

const darkBase = {
  mode: 'dark',
  bg: '#0A0F1F',
  surface: '#131A2E',
  surface2: '#1B2440',
  border: '#27324F',
  text: '#F1F5F9',
  textDim: '#9AA7C0',
  textFaint: '#66738F',
  success: '#34D399',
  successSoft: 'rgba(52,211,153,0.15)',
  danger: '#F87171',
  dangerSoft: 'rgba(248,113,113,0.15)',
  warning: '#FBBF24',
  warningSoft: 'rgba(251,191,36,0.15)',
  overlay: 'rgba(3,6,18,0.7)',
  statusBar: 'light',
};

// Pure-black variant of dark mode (saves battery on OLED screens).
const amoledOverrides = {
  bg: '#000000',
  surface: '#0C0C11',
  surface2: '#16161D',
  border: '#24242E',
  overlay: 'rgba(0,0,0,0.8)',
};

const lightBase = {
  mode: 'light',
  bg: '#F3F5FB',
  surface: '#FFFFFF',
  surface2: '#EDF0F8',
  border: '#E1E6F2',
  text: '#0F172A',
  textDim: '#475569',
  textFaint: '#94A3B8',
  success: '#059669',
  successSoft: 'rgba(5,150,105,0.12)',
  danger: '#DC2626',
  dangerSoft: 'rgba(220,38,38,0.10)',
  warning: '#D97706',
  warningSoft: 'rgba(217,119,6,0.12)',
  overlay: 'rgba(15,23,42,0.45)',
  statusBar: 'dark',
};

/* ------------------------------ Accent helpers ---------------------------- */

function withAlpha(hex, alpha) {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

export function buildColors(effectiveMode, accentKey, amoled) {
  const accent = ACCENTS[accentKey] || ACCENTS[DEFAULT_ACCENT];
  if (effectiveMode === 'light') {
    return {
      ...lightBase,
      primary: accent.pl,
      primarySoft: withAlpha(accent.pl, 0.1),
      accent: accent.g[2],
      gradient: accent.g,
      heroGradient: accent.hl,
    };
  }
  return {
    ...darkBase,
    ...(amoled ? amoledOverrides : null),
    primary: accent.p,
    primarySoft: withAlpha(accent.p, 0.16),
    accent: accent.g[2],
    gradient: accent.g,
    heroGradient: accent.hd,
  };
}

export function categoryMeta(category) {
  return CATEGORY_META[category] || CATEGORY_META.Other;
}

/* --------------------------------- Context -------------------------------- */

const ThemeContext = createContext({
  colors: buildColors('dark', DEFAULT_ACCENT, false),
  mode: 'dark',
  preference: THEME_DEFAULTS.preference,
  accent: THEME_DEFAULTS.accent,
  amoled: false,
  setPreference: () => {},
  setAccent: () => {},
  setAmoled: () => {},
  resetTheme: () => {},
  toggle: () => {},
});

export function ThemeProvider({ children }) {
  const system = useColorScheme();
  const [settings, setSettings] = useState(THEME_DEFAULTS);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEYS.THEME_V2);
        if (raw) {
          const saved = JSON.parse(raw);
          setSettings({
            preference: THEME_MODES.includes(saved.preference)
              ? saved.preference
              : THEME_DEFAULTS.preference,
            accent: ACCENTS[saved.accent] ? saved.accent : THEME_DEFAULTS.accent,
            amoled: Boolean(saved.amoled),
          });
          return;
        }
        // Carry over the choice made before accent colours existed.
        const legacy = await AsyncStorage.getItem(STORAGE_KEYS.THEME_LEGACY);
        if (legacy === 'light' || legacy === 'dark') {
          setSettings((s) => ({ ...s, preference: legacy }));
        }
      } catch {}
    })();
  }, []);

  const value = useMemo(() => {
    const update = (patch) =>
      setSettings((prev) => {
        const next = { ...prev, ...patch };
        AsyncStorage.setItem(STORAGE_KEYS.THEME_V2, JSON.stringify(next)).catch(() => {});
        return next;
      });

    const mode = settings.preference === 'system' ? (system === 'light' ? 'light' : 'dark') : settings.preference;

    return {
      colors: buildColors(mode, settings.accent, settings.amoled),
      mode,
      preference: settings.preference,
      accent: settings.accent,
      amoled: settings.amoled,
      setPreference: (preference) => update({ preference }),
      setAccent: (accent) => update({ accent }),
      setAmoled: (amoled) => update({ amoled }),
      resetTheme: () => update(THEME_DEFAULTS),
      toggle: () => update({ preference: mode === 'dark' ? 'light' : 'dark' }),
    };
  }, [settings, system]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
