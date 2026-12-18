"use client";

import React from 'react';

export interface Trophy {
  id: string;
  artifactKey: string;
  title: string;
  earnedAt: string; // ISO date string
  metadata: Record<string, unknown>;
}

interface TrophyRoomProps {
  trophies: Trophy[];
  className?: string;
}

/**
 * TrophyRoom - Permanent trophy shelf (additions only)
 * Displays earned trophies in a shelf layout
 * Trophies are never removed, only added
 */
export function TrophyRoom({ trophies, className = '' }: TrophyRoomProps) {
  if (trophies.length === 0) {
    return (
      <section
        className={`trophy-room ${className}`}
        aria-label="Trophy Room"
        style={{
          minHeight: '200px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '16px',
          padding: '24px',
        }}
      >
        <div
          style={{
            fontSize: '48px',
            lineHeight: 1,
            opacity: 0.5,
          }}
          aria-hidden="true"
        >
          🏆
        </div>
        <h2 style={{ color: 'var(--text-secondary)', margin: 0, fontSize: '1.25rem' }}>
          Your Trophy Room
        </h2>
        <p style={{ color: 'var(--text-tertiary)', margin: 0, textAlign: 'center', maxWidth: '300px' }}>
          Complete challenges and master concepts to earn trophies. They'll appear here permanently!
        </p>
      </section>
    );
  }

  return (
    <section className={`trophy-room ${className}`} aria-label="Trophy Room" style={{ padding: '16px' }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))',
          gap: '16px',
        }}
        role="list"
        aria-label="Earned trophies"
      >
        {trophies.map((trophy) => (
          <article
            key={trophy.id}
            className="trophy-item"
            role="listitem"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              padding: '16px',
              backgroundColor: 'var(--bg-elevated)',
              border: '1px solid var(--border-default)',
              borderRadius: '12px',
              transition: 'transform 0.2s ease, box-shadow 0.2s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-4px)';
              e.currentTarget.style.boxShadow = 'var(--shadow-lg)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = 'none';
            }}
          >
            <div
              style={{
                fontSize: '40px',
                lineHeight: 1,
                marginBottom: '8px',
                filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.1))',
              }}
              aria-hidden="true"
            >
              {getTrophyEmoji(trophy.artifactKey)}
            </div>
            <h3
              style={{
                margin: '0 0 4px 0',
                fontSize: '0.875rem',
                fontWeight: 600,
                color: 'var(--text-primary)',
                textAlign: 'center',
                wordBreak: 'break-word',
              }}
            >
              {trophy.title}
            </h3>
            <time
              dateTime={trophy.earnedAt}
              style={{
                fontSize: '0.75rem',
                color: 'var(--text-tertiary)',
                whiteSpace: 'nowrap',
              }}
            >
              {formatDate(trophy.earnedAt)}
            </time>
          </article>
        ))}
      </div>
    </section>
  );
}

function getTrophyEmoji(artifactKey: string): string {
  // Map artifact keys to emojis
  const emojiMap: Record<string, string> = {
    'first_mastery': '🥇',
    'streak_7': '🔥',
    'streak_30': '⭐',
    'streak_100': '💎',
    'perfect_session': '💯',
    'night_owl': '🦉',
    'early_bird': '🌅',
    'weekend_warrior': '⚔️',
    'concept_explorer': '🗺️',
    'mastery_collector': '📚',
    'helpful_peer': '🤝',
    'creative_thinker': '💡',
    'persistent_learner': '🌱',
    'math_wizard': '🧙',
    'problem_solver': '🧩',
  };
  return emojiMap[artifactKey] || '🏅';
}

function formatDate(isoString: string): string {
  const date = new Date(isoString);
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export default TrophyRoom;
