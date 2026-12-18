"use client";

import React from 'react';
import { StreakIndicator } from './StreakIndicator';

export interface EconomyHeaderProps {
  points: number;
  coins: number;
  streak: {
    currentStreak: number;
    longestStreak: number;
    isPaused: boolean;
    hasGap: boolean;
  };
  className?: string;
}

/**
 * EconomyHeader - Points/Coins display in LearningWorkspace header
 * Shows permanent Points (large) + Coins (small) + Streak indicator
 */
export function EconomyHeader({ points, coins, streak, className = '' }: EconomyHeaderProps) {
  return (
    <header
      className={`economy-header ${className}`}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '16px',
        padding: '8px 12px',
        backgroundColor: 'var(--bg-surface)',
        border: '1px solid var(--border-default)',
        borderRadius: '12px',
        flexWrap: 'wrap',
      }}
      aria-label="Economy status"
    >
      {/* Points - Permanent, large display */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '2px',
          padding: '8px 16px',
          backgroundColor: 'var(--bg-elevated)',
          border: '1px solid var(--border-default)',
          borderRadius: '10px',
          minWidth: '80px',
        }}
      >
        <span
          style={{
            fontSize: '1.75rem',
            fontWeight: 800,
            color: 'var(--text-primary)',
            lineHeight: 1,
            fontVariantNumeric: 'tabular-nums',
          }}
          aria-label={`Points: ${points.toLocaleString()}`}
        >
          {points.toLocaleString()}
        </span>
        <span
          style={{
            fontSize: '0.625rem',
            fontWeight: 600,
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
            color: 'var(--text-tertiary)',
          }}
        >
          Points
        </span>
      </div>

      {/* Divider */}
      <div
        style={{
          width: '1px',
          height: '40px',
          backgroundColor: 'var(--border-default)',
        }}
        aria-hidden="true"
      />

      {/* Coins - Spendable, smaller display */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          padding: '8px 16px',
          backgroundColor: 'var(--bg-elevated)',
          border: '1px solid var(--border-default)',
          borderRadius: '10px',
          minWidth: '90px',
        }}
      >
        <span
          style={{
            fontSize: '1.25rem',
            fontWeight: 700,
            color: 'var(--color-primary)',
            lineHeight: 1,
            fontVariantNumeric: 'tabular-nums',
          }}
          aria-label={`Coins: ${coins}`}
        >
          {coins}
        </span>
        <span
          style={{
            fontSize: '1.25rem',
            lineHeight: 1,
          }}
          aria-hidden="true"
        >
          🪙
        </span>
      </div>

      {/* Streak indicator */}
      <StreakIndicator
        currentStreak={streak.currentStreak}
        longestStreak={streak.longestStreak}
        isPaused={streak.isPaused}
        hasGap={streak.hasGap}
      />
    </header>
  );
}

export default EconomyHeader;
