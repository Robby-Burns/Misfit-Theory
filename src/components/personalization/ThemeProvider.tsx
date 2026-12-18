"use client";

import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { validateCustomColor, getCuratedSwatches, type CuratedSwatch } from './contrast';

// ============================================================================
// Types — 6-Layer Preference Schema
// ============================================================================

export type Preset = 'explorer' | 'adventurer' | 'challenger' | 'studio';
export type Mode = 'light' | 'dark';
export type Density = 'spacious' | 'balanced' | 'compact';
export type FontScale = 100 | 112 | 125 | 140;
export type Spacing = 'standard' | 'relaxed' | 'extra';
export type Emblem = 'crown' | 'bolt' | 'x' | 'forward' | 'ring';
export type Texture = 'clean' | 'paper-grain';
export type InputModality = 'keyboard' | 'touch' | 'voice';

export type { CuratedSwatch };

export interface Preferences {
  preset: Preset;
  mode: Mode;
  accent: string;
  accentSwatch?: string;
  density: Density;
  emblem: Emblem;
  texture: Texture;
  fontScale: FontScale;
  spacing: Spacing;
  reducedMotion: boolean;
  soundEffects: boolean;
  inputModality: InputModality;
  updatedAt: string;
  version: number;
}

export const DEFAULT_PREFERENCES: Preferences = {
  preset: 'explorer',
  mode: 'light',
  accent: '#0D6E6E',
  density: 'spacious',
  emblem: 'crown',
  texture: 'clean',
  fontScale: 100,
  spacing: 'standard',
  reducedMotion: false,
  soundEffects: false,
  inputModality: 'keyboard',
  updatedAt: new Date().toISOString(),
  version: 1,
};

export const GRADE_PRESET_MAP: Record<string, Preset> = {
  K: 'explorer',
  1: 'explorer',
  2: 'explorer',
  3: 'explorer',
  4: 'adventurer',
  5: 'adventurer',
  6: 'challenger',
  7: 'challenger',
  8: 'challenger',
  9: 'studio',
  10: 'studio',
  11: 'studio',
  12: 'studio',
};

export function getPresetForGrade(grade: string): Preset {
  return GRADE_PRESET_MAP[grade] ?? 'explorer';
}

// ============================================================================
// Context
// ============================================================================

interface ThemeContextValue {
  preferences: Preferences;
  isLoading: boolean;
  error: string | null;
  revertedFromCorrupt: boolean;
  updatePreferences: (patch: Partial<Preferences>) => Promise<void>;
  resetToGradeDefault: (grade: string) => Promise<void>;
  validateColor: (hex: string) => ReturnType<typeof validateCustomColor>;
  getCuratedSwatches: () => CuratedSwatch[];
  preservedDataSummary: {
    masteryRecords: number;
    points: number;
    coins: number;
    trophies: number;
  };
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}

// ============================================================================
// Helpers
// ============================================================================

function applyPreferencesToRoot(prefs: Preferences): void {
  if (typeof document === 'undefined') return;

  const root = document.documentElement;

  root.dataset.preset = prefs.preset;
  root.dataset.mode = prefs.mode;
  root.dataset.density = prefs.density;
  root.dataset.emblem = prefs.emblem;
  root.dataset.texture = prefs.texture;
  root.dataset.fontScale = String(prefs.fontScale);
  root.dataset.spacing = prefs.spacing;
  root.dataset.motion = prefs.reducedMotion ? 'reduced' : 'standard';
  root.dataset.inputModality = prefs.inputModality;
}

function loadPresetStylesheet(preset: Preset): Promise<void> {
  return new Promise((resolve) => {
    const existing = document.querySelector(`link[data-preset-stylesheet="${preset}"]`);
    if (existing) existing.remove();

    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = `/styles/themes/${preset}.css`;
    link.dataset.presetStylesheet = preset;
    link.onload = () => resolve();
    link.onerror = () => resolve();
    document.head.appendChild(link);
  });
}

function safeParsePreferences(json: string): { prefs: Preferences | null; corrupted: boolean } {
  try {
    const parsed = JSON.parse(json);
    if (
      typeof parsed.preset === 'string' &&
      ['explorer', 'adventurer', 'challenger', 'studio'].includes(parsed.preset) &&
      typeof parsed.mode === 'string' &&
      ['light', 'dark'].includes(parsed.mode) &&
      typeof parsed.density === 'string' &&
      ['spacious', 'balanced', 'compact'].includes(parsed.density) &&
      typeof parsed.emblem === 'string' &&
      ['crown', 'bolt', 'x', 'forward', 'ring'].includes(parsed.emblem) &&
      typeof parsed.texture === 'string' &&
      ['clean', 'paper-grain'].includes(parsed.texture) &&
      typeof parsed.fontScale === 'number' &&
      [100, 112, 125, 140].includes(parsed.fontScale) &&
      typeof parsed.spacing === 'string' &&
      ['standard', 'relaxed', 'extra'].includes(parsed.spacing) &&
      typeof parsed.reducedMotion === 'boolean' &&
      typeof parsed.soundEffects === 'boolean' &&
      typeof parsed.inputModality === 'string' &&
      ['keyboard', 'touch', 'voice'].includes(parsed.inputModality)
    ) {
      const accent = typeof parsed.accent === 'string' && /^#[0-9A-Fa-f]{6}$/.test(parsed.accent)
        ? parsed.accent
        : DEFAULT_PREFERENCES.accent;

      return {
        prefs: {
          ...DEFAULT_PREFERENCES,
          ...parsed,
          accent,
          updatedAt: parsed.updatedAt ?? new Date().toISOString(),
          version: parsed.version ?? 1,
        },
        corrupted: false,
      };
    }
    return { prefs: null, corrupted: true };
  } catch {
    return { prefs: null, corrupted: true };
  }
}

// ============================================================================
// ThemeProvider Component
// ============================================================================

interface ThemeProviderProps {
  children: React.ReactNode;
  initialPreferences?: Preferences | null;
  childId?: string;
  childGrade?: string;
}

export function ThemeProvider({
  children,
  initialPreferences,
  childId: _childId,
  childGrade = 'K',
}: ThemeProviderProps) {
  const [preferences, setPreferences] = useState<Preferences>(() => {
    if (initialPreferences) return initialPreferences;
    const gradePreset = getPresetForGrade(childGrade);
    return { ...DEFAULT_PREFERENCES, preset: gradePreset, density: (gradePreset === 'explorer' ? 'spacious' : 'balanced') as Density };
  });
  const [isLoading, setIsLoading] = useState(!initialPreferences);
  const [error, setError] = useState<string | null>(null);
  const [revertedFromCorrupt, setRevertedFromCorrupt] = useState(false);
  const [preservedDataSummary, setPreservedDataSummary] = useState({
    masteryRecords: 0,
    points: 0,
    coins: 0,
    trophies: 0,
  });

  useEffect(() => {
    if (initialPreferences) return;

    let mounted = true;

    async function load() {
      try {
        setIsLoading(true);
        const res = await fetch('/api/preferences');
        if (!res.ok) throw new Error('Failed to load preferences');

        const data = await res.json();
        const { prefs, corrupted } = safeParsePreferences(JSON.stringify(data.preferences ?? {}));

        if (mounted) {
          if (corrupted || !prefs) {
            const gradePreset = getPresetForGrade(childGrade);
            const fallback = { ...DEFAULT_PREFERENCES, preset: gradePreset, density: (gradePreset === 'explorer' ? 'spacious' : 'balanced') as Density };
            setPreferences(fallback);
            setRevertedFromCorrupt(true);
            setError('Your theme settings were reset to your starting style — your mastery, Points, and Coins are 100% safe.');
          } else {
            setPreferences(prefs);
          }
          setPreservedDataSummary({
            masteryRecords: data.masteryCount ?? 0,
            points: data.pointsTotal ?? 0,
            coins: data.coinsBalance ?? 0,
            trophies: data.trophyCount ?? 0,
          });
        }
      } catch {
        if (mounted) {
          const gradePreset = getPresetForGrade(childGrade);
          const fallback = { ...DEFAULT_PREFERENCES, preset: gradePreset, density: (gradePreset === 'explorer' ? 'spacious' : 'balanced') as Density };
          setPreferences(fallback);
          setRevertedFromCorrupt(true);
          setError('Your theme settings were reset to your starting style — your mastery, Points, and Coins are 100% safe.');
        }
      } finally {
        if (mounted) setIsLoading(false);
      }
    }

    load();
    return () => { mounted = false; };
  }, [initialPreferences, childGrade]);

  useEffect(() => {
    applyPreferencesToRoot(preferences);
    loadPresetStylesheet(preferences.preset);
  }, [preferences]);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (e: MediaQueryListEvent) => {
      if (e.matches && !preferences.reducedMotion) {
        setPreferences(prev => ({ ...prev, reducedMotion: true, updatedAt: new Date().toISOString() }));
      }
    };
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [preferences.reducedMotion]);

  const updatePreferences = useCallback(async (patch: Partial<Preferences>) => {
    const newPrefs: Preferences = { ...preferences, ...patch, updatedAt: new Date().toISOString(), version: preferences.version + 1 } as Preferences;

    if (patch.accent && patch.accent.startsWith('#')) {
      const bg = preferences.mode === 'dark'
        ? getComputedStyle(document.documentElement).getPropertyValue('--bg-canvas').trim()
        : getComputedStyle(document.documentElement).getPropertyValue('--bg-canvas').trim();
      const validation = validateCustomColor(patch.accent, bg || (preferences.mode === 'dark' ? '#111317' : '#FDF9F3'));
      if (!validation.valid && validation.adjustedColor) {
        newPrefs.accent = validation.adjustedColor;
      }
    }

    try {
      const res = await fetch('/api/preferences', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newPrefs),
      });
      if (!res.ok) throw new Error('Failed to save preferences');
      setPreferences(newPrefs);
      setError(null);
    } catch (err) {
      setError('Failed to save preferences. Please try again.');
      throw err;
    }
  }, [preferences]);

  const resetToGradeDefault = useCallback(async (grade: string) => {
    const gradePreset = getPresetForGrade(grade);
    const defaults = {
      ...DEFAULT_PREFERENCES,
      preset: gradePreset,
      density: (gradePreset === 'explorer' ? 'spacious' : 'balanced') as Density,
      accent: gradePreset === 'explorer' ? '#0D6E6E' :
              gradePreset === 'adventurer' ? '#3730A3' :
              gradePreset === 'challenger' ? '#FF5A5A' : '#FF5A5A',
    };

    try {
      const res = await fetch('/api/preferences/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ grade, preset: gradePreset }),
      });
      if (!res.ok) throw new Error('Failed to reset preferences');
      setPreferences(defaults);
      setError(null);
      setRevertedFromCorrupt(false);
    } catch (err) {
      setError('Failed to reset preferences. Please try again.');
      throw err;
    }
  }, []);

  const validateColor = useCallback((hex: string) => {
    const bg = preferences.mode === 'dark'
      ? getComputedStyle(document.documentElement).getPropertyValue('--bg-canvas').trim()
      : getComputedStyle(document.documentElement).getPropertyValue('--bg-canvas').trim();
    return validateCustomColor(hex, bg || (preferences.mode === 'dark' ? '#111317' : '#FDF9F3'));
  }, [preferences.mode]);

  const getCuratedSwatchesFn = useCallback(() => {
    return getCuratedSwatches(preferences.preset, preferences.mode);
  }, [preferences.preset, preferences.mode]);

  const value = useMemo(() => ({
    preferences,
    isLoading,
    error,
    revertedFromCorrupt,
    updatePreferences,
    resetToGradeDefault,
    validateColor,
    getCuratedSwatches: getCuratedSwatchesFn,
    preservedDataSummary,
  }), [
    preferences,
    isLoading,
    error,
    revertedFromCorrupt,
    updatePreferences,
    resetToGradeDefault,
    validateColor,
    getCuratedSwatchesFn,
    preservedDataSummary,
  ]);

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}
