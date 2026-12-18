"use client";

import React from 'react';

export interface StreakIndicatorProps {
  currentStreak: number;
  longestStreak: number;
  isPaused: boolean;
  hasGap: boolean;
  className?: string;
}

/**
 * StreakIndicator - Non-punitive streak display (pauses, never erases Points)
 * Shows current streak, paused state, and longest streak
 */
export function StreakIndicator({
  currentStreak,
  longestStreak,
  isPaused,
  hasGap,
  className = '',
}: StreakIndicatorProps) {
  if (currentStreak === 0 && longestStreak === 0) {
    return (
      <div
        className={`streak-indicator ${className}`}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          padding: '6px 12px',
          backgroundColor: 'var(--bg-elevated)',
          border: '1px solid var(--border-default)',
          borderRadius: '10px',
          color: 'var(--text-tertiary)',
          fontSize: '0.75rem',
          fontWeight: 500,
        }}
        aria-label="No streak yet"
      >
        <span aria-hidden="true">🌱</span>
        <span>Start your streak!</span>
      </div>
    );
  }

  const getStreakColor = () => {
    if (isPaused) return 'var(--color-warning)';
    if (currentStreak >= 30) return 'var(--color-primary)';
    if (currentStreak >= 7) return 'var(--color-success)';
    return 'var(--text-primary)';
  };

  const getStreakIcon = () => {
    if (isPaused) return '⏸️';
    if (currentStreak >= 100) return '💎';
    if (currentStreak >= 30) return '⭐';
    if (currentStreak >= 7) return '🔥';
    return '🌱';
  };

  const getStreakLabel = () => {
    if (isPaused) return `Paused at ${currentStreak} days`;
    if (currentStreak === 1) return '1 day streak';
    return `${currentStreak} day streak`;
  };

  return (
    <div
      className={`streak-indicator ${className}`}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        padding: '6px 12px',
        backgroundColor: 'var(--bg-elevated)',
        border: `1px solid ${isPaused ? 'var(--color-warning)40' : 'var(--border-default)'}`,
        borderRadius: '10px',
        color: getStreakColor(),
        fontSize: '0.75rem',
        fontWeight: 600,
      }}
      aria-label={getStreakLabel()}
      role="status"
      aria-live="polite"
    >
      <span aria-hidden="true">{getStreakIcon()}</span>
      <span>{getStreakLabel()}</span>
      {hasGap && !isPaused && currentStreak > 0 && (
        <>
          <span
            style={{
              marginLeft: '4px',
              padding: '1px 6px',
              backgroundColor: 'var(--color-primary)15',
              border: '1px solid var(--color-primary)40',
              borderRadius: '999px',
              fontSize: '0.625rem',
              color: 'var(--color-primary)',
            }}
            aria-label={`Longest streak: ${longestStreak} days`}
          >
            Best: {longestStreak}
          </span>
        </>
      )}
      {isPaused && longestStreak > currentStreak && (
        <>
          <span
            style={{
              marginLeft: '4px',
              padding: '1px 6px',
              backgroundColor: 'var(--text-tertiary)15',
              border: '1px solid var(--border-default)',
              borderRadius: '999px',
              fontSize: '0.625rem',
              color: 'var(--text-tertiary)',
            }}
            aria-label={`Longest streak: ${longestStreak} days`}
          >
            Best: {longestStreak}
          </span>
        </>
      )}
    </div>
  );
}

export default StreakIndicator;
