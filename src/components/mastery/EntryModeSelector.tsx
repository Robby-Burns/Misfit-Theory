"use client";

import React from 'react';

type EntryMode = 'quick' | 'mastery' | 'campaign';

interface EntryModeSelectorProps {
  selectedMode: EntryMode;
  onSelectMode: (mode: EntryMode) => void;
  hasDueConcepts: boolean;
  disabled?: boolean;
}

const MODES: { value: EntryMode; label: string; description: string; icon: React.ReactNode; disabled?: boolean }[] = [
  {
    value: 'quick',
    label: 'Quick Practice',
    description: 'Random concept at your grade level',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
      </svg>
    ),
  },
  {
    value: 'mastery',
    label: 'Mastery Mode',
    description: 'Practice due concepts with adaptive spacing',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
      </svg>
    ),
  },
  {
    value: 'campaign',
    label: 'Campaign Mode',
    description: 'Story-driven learning adventures (coming soon)',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
      </svg>
    ),
    disabled: true, // Disabled until S-3.2
  },
];

export function EntryModeSelector({ selectedMode, onSelectMode, hasDueConcepts, disabled = false }: EntryModeSelectorProps) {
  return (
    <div className="rounded-xl border p-4" style={{ borderColor: 'var(--border-default)', backgroundColor: 'var(--bg-elevated)' }} role="group" aria-label="Practice mode selection">
      <div className="grid grid-cols-3 gap-3">
        {MODES.map((mode) => {
          const isSelected = selectedMode === mode.value;
          const isDisabled = disabled || mode.disabled || (mode.value === 'mastery' && !hasDueConcepts);
          
          return (
            <button
              key={mode.value}
              onClick={() => !isDisabled && onSelectMode(mode.value)}
              disabled={isDisabled}
              className={`relative rounded-lg p-4 transition-all text-left focus:outline-none focus:ring-2 focus:ring-offset-2 ${
                isSelected 
                  ? 'ring-2' 
                  : 'hover:bg-opacity-50'
              }`}
              style={{
                backgroundColor: isSelected ? 'var(--color-primary)15' : 'var(--bg-surface)',
                borderColor: isSelected ? 'var(--color-primary)' : 'var(--border-default)',
                borderWidth: isSelected ? '2px' : '1px',
                color: isDisabled ? 'var(--text-tertiary)' : 'var(--text-primary)',
                opacity: isDisabled ? 0.6 : 1,
                cursor: isDisabled ? 'not-allowed' : 'pointer',
              }}
              aria-pressed={isSelected}
              aria-disabled={isDisabled}
              aria-label={`${mode.label}${isDisabled ? ' (unavailable)' : ''}`}
            >
              <div className="flex items-center gap-3 mb-2" style={{ color: isSelected ? 'var(--color-primary)' : (isDisabled ? 'var(--text-tertiary)' : 'var(--text-secondary)') }}>
                <span aria-hidden="true">{mode.icon}</span>
                <span className="font-medium">{mode.label}</span>
                {mode.disabled && (
                  <span className="ml-auto px-1.5 py-0.5 rounded text-xs" style={{ backgroundColor: 'var(--color-warning)15', color: 'var(--color-warning)' }}>
                    Soon
                  </span>
                )}
                {mode.value === 'mastery' && !hasDueConcepts && !mode.disabled && (
                  <span className="ml-auto px-1.5 py-0.5 rounded text-xs" style={{ backgroundColor: 'var(--color-info)15', color: 'var(--color-info)' }}>
                    No due concepts
                  </span>
                )}
              </div>
              <p className="text-sm line-clamp-2" style={{ color: isDisabled ? 'var(--text-tertiary)' : 'var(--text-secondary)' }}>
                {mode.description}
              </p>
              {isSelected && (
                <div className="absolute inset-0 rounded-lg pointer-events-none" style={{ boxShadow: 'inset 0 0 0 2px var(--color-primary)' }} aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>
      
      {/* Telemetry hint - in production this would emit mode_selected event */}
      <div className="mt-3 text-xs text-center" style={{ color: 'var(--text-tertiary)' }}>
        Selected: <strong>{MODES.find(m => m.value === selectedMode)?.label}</strong>
      </div>
    </div>
  );
}
