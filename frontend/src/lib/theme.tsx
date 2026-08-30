'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';

export type ThemeMode = 'light' | 'dark' | 'custom';
export type CustomBase = 'light' | 'dark';

export interface CustomThemeConfig {
  accent: string;
  base: CustomBase;
}

const STORAGE_KEY = 'ledgerpilot_theme';
const CUSTOM_STORAGE_KEY = 'ledgerpilot_custom_theme';

const DEFAULT_CUSTOM: CustomThemeConfig = { accent: '#7c3aed', base: 'light' };

// Preset accent swatches offered in the custom-theme picker.
export const ACCENT_PRESETS = [
  { name: 'Violet', value: '#7c3aed' },
  { name: 'Emerald', value: '#059669' },
  { name: 'Amber', value: '#d97706' },
  { name: 'Rose', value: '#e11d48' },
  { name: 'Teal', value: '#0d9488' },
  { name: 'Indigo', value: '#4f46e5' },
];

interface ThemeContextValue {
  theme: ThemeMode;
  setTheme: (t: ThemeMode) => void;
  customConfig: CustomThemeConfig;
  setCustomConfig: (c: Partial<CustomThemeConfig>) => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

function applyCustomVars(root: HTMLElement, config: CustomThemeConfig) {
  const isDark = config.base === 'dark';
  root.style.setProperty('--custom-accent', config.accent);
  root.style.setProperty('--custom-bg', isDark ? '#030712' : '#eaf6ff');
  root.style.setProperty('--custom-fg', isDark ? '#e2e8f0' : '#1e293b');
  root.style.setProperty('--custom-surface', isDark ? '#0f172a' : '#ffffff');
  root.style.setProperty('--custom-surface-secondary', isDark ? '#111827' : '#f0f4f8');
  root.style.setProperty('--custom-border', isDark ? '#1e293b' : '#e2e8f0');
  root.style.setProperty('--custom-text-secondary', isDark ? '#94a3b8' : '#64748b');
  root.style.setProperty('--custom-text-muted', isDark ? '#64748b' : '#94a3b8');
  root.style.setProperty('--custom-accent-foreground', isDark ? '#030712' : '#ffffff');
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>('light');
  const [customConfig, setCustomConfigState] = useState<CustomThemeConfig>(DEFAULT_CUSTOM);
  const [mounted, setMounted] = useState(false);

  // Load persisted preferences on mount.
  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem(STORAGE_KEY) as ThemeMode | null;
      const savedCustom = localStorage.getItem(CUSTOM_STORAGE_KEY);
      if (savedTheme === 'light' || savedTheme === 'dark' || savedTheme === 'custom') {
        setThemeState(savedTheme);
      }
      if (savedCustom) {
        setCustomConfigState({ ...DEFAULT_CUSTOM, ...JSON.parse(savedCustom) });
      }
    } catch {
      // localStorage unavailable — fall back to defaults silently.
    }
    setMounted(true);
  }, []);

  // Apply data-theme + custom CSS vars to <html> whenever they change.
  useEffect(() => {
    if (!mounted) return;
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    if (theme === 'custom') {
      applyCustomVars(root, customConfig);
    }
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme, customConfig, mounted]);

  const setTheme = useCallback((t: ThemeMode) => setThemeState(t), []);

  const setCustomConfig = useCallback((patch: Partial<CustomThemeConfig>) => {
    setCustomConfigState((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(CUSTOM_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, customConfig, setCustomConfig }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within a ThemeProvider');
  return ctx;
}

/**
 * Inline script string injected into <head> (via layout.tsx) so the
 * correct theme + custom accent vars are applied before first paint,
 * avoiding a light/dark flash on reload.
 */
export const THEME_INIT_SCRIPT = `
(function () {
  try {
    var theme = localStorage.getItem('${STORAGE_KEY}') || 'light';
    var root = document.documentElement;
    root.setAttribute('data-theme', theme);
    if (theme === 'custom') {
      var raw = localStorage.getItem('${CUSTOM_STORAGE_KEY}');
      var cfg = raw ? JSON.parse(raw) : { accent: '${DEFAULT_CUSTOM.accent}', base: '${DEFAULT_CUSTOM.base}' };
      var isDark = cfg.base === 'dark';
      root.style.setProperty('--custom-accent', cfg.accent || '${DEFAULT_CUSTOM.accent}');
      root.style.setProperty('--custom-bg', isDark ? '#030712' : '#eaf6ff');
      root.style.setProperty('--custom-fg', isDark ? '#e2e8f0' : '#1e293b');
      root.style.setProperty('--custom-surface', isDark ? '#0f172a' : '#ffffff');
      root.style.setProperty('--custom-surface-secondary', isDark ? '#111827' : '#f0f4f8');
      root.style.setProperty('--custom-border', isDark ? '#1e293b' : '#e2e8f0');
      root.style.setProperty('--custom-text-secondary', isDark ? '#94a3b8' : '#64748b');
      root.style.setProperty('--custom-text-muted', isDark ? '#64748b' : '#94a3b8');
      root.style.setProperty('--custom-accent-foreground', isDark ? '#030712' : '#ffffff');
    }
  } catch (e) {}
})();
`;
