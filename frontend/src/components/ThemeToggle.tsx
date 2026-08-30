'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Sun, Moon, Palette, Check } from 'lucide-react';
import { useTheme, ACCENT_PRESETS, ThemeMode } from '@/lib/theme';

const MODE_OPTIONS: { mode: ThemeMode; label: string; icon: React.ReactNode }[] = [
  { mode: 'light', label: 'Light', icon: <Sun className="w-3.5 h-3.5" /> },
  { mode: 'dark', label: 'Dark', icon: <Moon className="w-3.5 h-3.5" /> },
  { mode: 'custom', label: 'Custom', icon: <Palette className="w-3.5 h-3.5" /> },
];

export default function ThemeToggle() {
  const { theme, setTheme, customConfig, setCustomConfig } = useTheme();
  const [open, setOpen] = useState(false);
  const popRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (popRef.current && !popRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  return (
    <div className="relative" ref={popRef}>
      <div
        className="flex items-center gap-0.5 rounded-lg p-0.5 border"
        style={{ background: 'var(--surface-secondary)', borderColor: 'var(--border-color)' }}
      >
        {MODE_OPTIONS.map(({ mode, label, icon }) => (
          <button
            key={mode}
            aria-label={`${label} theme`}
            onClick={() => {
              setTheme(mode);
              if (mode === 'custom') setOpen(true);
            }}
            className="flex items-center justify-center rounded-md w-7 h-7 transition-colors"
            style={{
              background: theme === mode ? 'var(--accent)' : 'transparent',
              color: theme === mode ? 'var(--accent-foreground)' : 'var(--text-secondary)',
            }}
          >
            {icon}
          </button>
        ))}
      </div>

      {open && theme === 'custom' && (
        <div
          className="absolute right-0 top-full mt-2 w-56 rounded-xl border shadow-lg p-3 z-50"
          style={{ background: 'var(--surface)', borderColor: 'var(--border-color)' }}
        >
          <p className="text-[10px] font-bold uppercase tracking-wider mb-2" style={{ color: 'var(--text-muted)' }}>
            Accent color
          </p>
          <div className="flex flex-wrap gap-2 mb-3">
            {ACCENT_PRESETS.map((preset) => (
              <button
                key={preset.value}
                aria-label={preset.name}
                title={preset.name}
                onClick={() => setCustomConfig({ accent: preset.value })}
                className="w-6 h-6 rounded-full flex items-center justify-center"
                style={{
                  background: preset.value,
                  boxShadow: customConfig.accent === preset.value ? `0 0 0 2px var(--surface), 0 0 0 4px ${preset.value}` : 'none',
                }}
              >
                {customConfig.accent === preset.value && <Check className="w-3.5 h-3.5 text-white" />}
              </button>
            ))}
            <label
              className="w-6 h-6 rounded-full border-2 border-dashed flex items-center justify-center cursor-pointer text-[10px]"
              style={{ borderColor: 'var(--border-color)', color: 'var(--text-muted)' }}
              title="Pick a custom color"
            >
              +
              <input
                type="color"
                value={customConfig.accent}
                onChange={(e) => setCustomConfig({ accent: e.target.value })}
                className="sr-only"
              />
            </label>
          </div>

          <p className="text-[10px] font-bold uppercase tracking-wider mb-2" style={{ color: 'var(--text-muted)' }}>
            Base
          </p>
          <div className="flex gap-2">
            {(['light', 'dark'] as const).map((base) => (
              <button
                key={base}
                onClick={() => setCustomConfig({ base })}
                className="flex-1 text-xs font-semibold rounded-md py-1.5 border transition-colors"
                style={{
                  borderColor: customConfig.base === base ? 'var(--accent)' : 'var(--border-color)',
                  color: customConfig.base === base ? 'var(--accent)' : 'var(--text-secondary)',
                }}
              >
                {base === 'light' ? 'Light' : 'Dark'}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
