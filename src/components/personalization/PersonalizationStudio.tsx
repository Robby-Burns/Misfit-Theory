"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { useTheme, type Preferences, type Preset, type CuratedSwatch } from './ThemeProvider';
import { type ColorValidationResult } from './contrast';
import { PersonalizationGrid } from './PersonalizationGrid';

// ============================================================================
// Constants
// ============================================================================

const PRESETS: Array<{ id: Preset; name: string; grade: string; description: string; emoji: string }> = [
  { id: 'explorer', name: 'Explorer', grade: 'K', description: 'Welcome, Explorer! Ask big questions, try things out, and discover how things work.', emoji: '👑' },
  { id: 'adventurer', name: 'Adventurer', grade: '4th', description: 'Question how it works. Make mistakes safely. Figure it out your way.', emoji: '⚡' },
  { id: 'challenger', name: 'Challenger', grade: '6th', description: "Don't just accept it. Figure it out. Your workspace, your pace.", emoji: '✕' },
  { id: 'studio', name: 'Studio', grade: '10th', description: 'Misfit Theory Studio — Question. Explore. Build. Learn.', emoji: '▶' },
];

// ============================================================================
// Main PersonalizationStudio Component
// ============================================================================

export function PersonalizationStudio() {
  const {
    preferences,
    isLoading,
    error,
    revertedFromCorrupt,
    updatePreferences,
    resetToGradeDefault,
    validateColor,
    getCuratedSwatches,
    preservedDataSummary,
  } = useTheme();

  const [activePreview, setActivePreview] = useState<'engagement' | 'solving'>('engagement');
  const [customAccent, setCustomAccent] = useState('');
  const [colorValidation, setColorValidation] = useState<ColorValidationResult | null>(null);
  const [curatedSwatches, setCuratedSwatches] = useState<CuratedSwatch[]>([]);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');

  useEffect(() => {
    setCuratedSwatches(getCuratedSwatches());
  }, [getCuratedSwatches]);

  useEffect(() => {
    if (customAccent && /^#[0-9A-Fa-f]{6}$/.test(customAccent)) {
      const validation = validateColor(customAccent);
      setColorValidation(validation);
    } else {
      setColorValidation(null);
    }
  }, [customAccent, validateColor]);

  useEffect(() => {
    if (isLoading) return;
    const timer = setTimeout(() => {
      setSaveStatus('idle');
    }, 2000);
    return () => clearTimeout(timer);
  }, [preferences, isLoading]);

  const handleUpdate = useCallback(async (patch: Partial<Preferences>) => {
    setSaveStatus('saving');
    await updatePreferences(patch);
    setSaveStatus('saved');
  }, [updatePreferences]);

  const handlePresetChange = useCallback((preset: Preset) => {
    const defaults: Partial<Preferences> = {
      preset,
      density: preset === 'explorer' ? 'spacious' : 'balanced',
      accent: preset === 'explorer' ? '#0D6E6E' :
              preset === 'adventurer' ? '#3730A3' :
              preset === 'challenger' ? '#FF5A5A' : '#FF5A5A',
      emblem: preset === 'explorer' ? 'crown' :
              preset === 'adventurer' ? 'bolt' :
              preset === 'challenger' ? 'x' : 'forward',
      texture: preset === 'studio' ? 'clean' : 'clean',
    };
    handleUpdate(defaults);
    setCustomAccent('');
  }, [handleUpdate]);

  const handleAccentSelect = useCallback((swatch: CuratedSwatch) => {
    handleUpdate({ accent: swatch.hex, accentSwatch: swatch.name });
    setCustomAccent(swatch.hex);
  }, [handleUpdate]);

  const handleCustomAccentChange = useCallback((hex: string) => {
    setCustomAccent(hex);
    if (/^#[0-9A-Fa-f]{6}$/.test(hex)) {
      handleUpdate({ accent: hex, accentSwatch: undefined });
    }
  }, [handleUpdate]);

  const handleReset = useCallback(async () => {
    await resetToGradeDefault('K');
    setShowResetConfirm(false);
    setCustomAccent('');
  }, [resetToGradeDefault]);

  if (isLoading) {
    return (
      <main style={{ padding: 'var(--space-6)', minHeight: '400px' }} aria-busy="true">
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 'var(--space-4)' }}>
          <div style={{ width: 40, height: 40, border: '3px solid var(--border-default)', borderTopColor: 'var(--accent-primary)', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
          <p style={{ color: 'var(--text-secondary)' }}>Loading your personalization…</p>
        </div>
        <style jsx>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </main>
    );
  }

  return (
    <main style={{
      padding: 'var(--space-6)',
      maxWidth: '1200px',
      margin: '0 auto',
    }}>
      <header style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 'var(--space-6)',
        paddingBottom: 'var(--space-4)',
        borderBottom: '1px solid var(--border-default)',
        flexWrap: 'wrap',
        gap: 'var(--space-4)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
          <span style={{ fontSize: '2rem' }}>{PRESETS.find(p => p.id === preferences.preset)?.emoji ?? '👑'}</span>
          <div>
            <h1 style={{ margin: 0, fontSize: 'var(--text-2xl)', fontWeight: 700, color: 'var(--text-primary)' }}>
              Personalize Workspace
            </h1>
            <p style={{ margin: 0, fontSize: 'var(--text-sm)', color: 'var(--text-tertiary)' }}>
              Your space, your way — switching styles keeps 100% of your mastery, Points, Coins, and trophies safe.
            </p>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
          <span style={{
            padding: 'var(--space-1) var(--space-3)',
            backgroundColor: saveStatus === 'saved' ? 'var(--status-low-bg)' : 'var(--bg-surface)',
            border: `1px solid ${saveStatus === 'saved' ? 'var(--status-low-border)' : 'var(--border-default)'}`,
            borderRadius: 'var(--radius-full)',
            fontSize: 'var(--text-xs)',
            fontWeight: 500,
            color: saveStatus === 'saved' ? 'var(--status-low-fg)' : 'var(--text-secondary)',
            transition: 'all var(--motion-fast)',
          }}>
            {saveStatus === 'saving' ? 'Saving…' : saveStatus === 'saved' ? '✓ Saved' : 'Ready'}
          </span>
          <a
            href="/"
            style={{
              padding: 'var(--space-2) var(--space-4)',
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-default)',
              borderRadius: 'var(--radius-md)',
              fontSize: 'var(--text-sm)',
              fontWeight: 500,
              color: 'var(--text-primary)',
              textDecoration: 'none',
              minHeight: 'var(--touch-target-min)',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            Back to Home
          </a>
        </div>
      </header>

      {revertedFromCorrupt && (
        <div
          role="status"
          style={{
            marginBottom: 'var(--space-4)',
            padding: 'var(--space-3) var(--space-4)',
            backgroundColor: 'var(--status-info-bg)',
            border: '1px solid var(--status-info-border)',
            borderRadius: 'var(--radius-md)',
            color: 'var(--status-info-fg)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 'var(--space-4)',
          }}
        >
          <span>Your theme settings were reset to your starting style — your mastery, Points, and Coins are 100% safe.</span>
          <button
            onClick={() => handleUpdate({})}
            style={{
              padding: 'var(--space-1) var(--space-3)',
              backgroundColor: 'transparent',
              border: '1px solid var(--status-info-border)',
              borderRadius: 'var(--radius-md)',
              color: 'var(--status-info-fg)',
              fontSize: 'var(--text-sm)',
              cursor: 'pointer',
            }}
          >
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          style={{
            marginBottom: 'var(--space-4)',
            padding: 'var(--space-3) var(--space-4)',
            backgroundColor: 'var(--status-high-bg)',
            border: '1px solid var(--status-high-border)',
            borderRadius: 'var(--radius-md)',
            color: 'var(--status-high-fg)',
          }}
        >
          {error}
        </div>
      )}

      <PersonalizationGrid
        preferences={preferences}
        curatedSwatches={curatedSwatches}
        colorValidation={colorValidation}
        customAccent={customAccent}
        activePreview={activePreview}
        setActivePreview={setActivePreview}
        handleUpdate={handleUpdate}
        handlePresetChange={handlePresetChange}
        handleAccentSelect={handleAccentSelect}
        handleCustomAccentChange={handleCustomAccentChange}
        setShowResetConfirm={setShowResetConfirm}
        preservedDataSummary={preservedDataSummary}
      />

      {showResetConfirm && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 'var(--space-4)',
            zIndex: 1000,
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-dialog-title"
        >
          <div style={{
            backgroundColor: 'var(--bg-elevated)',
            border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-xl)',
            padding: 'var(--space-6)',
            maxWidth: 400,
            width: '100%',
            boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
          }}>
            <h2 id="reset-dialog-title" style={{ margin: '0 0 var(--space-3)', fontSize: 'var(--text-lg)', fontWeight: 700, color: 'var(--text-primary)' }}>
              Reset to Grade Default?
            </h2>
            <p style={{ margin: '0 0 var(--space-4)', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              This will restore your preset, colors, density, and accessibility settings to the defaults for your grade level.
              Your mastery records, Points, Coins, and trophies are <strong>never affected</strong> by theme changes.
            </p>
            <div style={{ display: 'flex', gap: 'var(--space-3)', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                style={{
                  padding: 'var(--space-2) var(--space-4)',
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-md)',
                  color: 'var(--text-primary)',
                  fontSize: 'var(--text-sm)',
                  fontWeight: 500,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleReset}
                style={{
                  padding: 'var(--space-2) var(--space-4)',
                  backgroundColor: 'var(--status-high-fg)',
                  border: 'none',
                  borderRadius: 'var(--radius-md)',
                  color: 'white',
                  fontSize: 'var(--text-sm)',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Reset to Default
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
