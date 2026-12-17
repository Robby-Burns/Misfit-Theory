"use client";

import React, { useState } from 'react';

export interface DinnerPrompt {
  id: string;
  prompt: string;
  conceptId?: string;
  conceptName?: string;
  createdAt: string;
  acknowledged: boolean;
}

interface DinnerTableCardProps {
  prompts: DinnerPrompt[];
  onAcknowledge: (promptId: string) => Promise<void>;
  onShowAnother: () => Promise<void>;
}

const FALLBACK_PROMPTS = [
  "Ask what question they wish they could investigate this week!",
  "Ask them to show you the coolest thing they figured out recently!",
  "Ask what math idea felt like a puzzle they enjoyed solving!",
];

export function DinnerTableCard({ prompts, onAcknowledge, onShowAnother }: DinnerTableCardProps) {
  const [activePrompts, setActivePrompts] = useState<DinnerPrompt[]>(prompts.slice(0, 3));
  const [loading, setLoading] = useState(false);

  const handleAcknowledge = async (promptId: string) => {
    setLoading(true);
    try {
      await onAcknowledge(promptId);
      setActivePrompts(prev => prev.filter(p => p.id !== promptId));
    } finally {
      setLoading(false);
    }
  };

  const handleShowAnother = async () => {
    setLoading(true);
    try {
      await onShowAnother();
      // In a real implementation, this would fetch new prompts
      // For now, we'll add a fallback prompt
      const fallbackIndex = activePrompts.length % FALLBACK_PROMPTS.length;
      const newPrompt: DinnerPrompt = {
        id: `fallback-${Date.now()}`,
        prompt: FALLBACK_PROMPTS[fallbackIndex],
        createdAt: new Date().toISOString(),
        acknowledged: false,
      };
      setActivePrompts(prev => [...prev.slice(1), newPrompt]);
    } finally {
      setLoading(false);
    }
  };

  const displayPrompts = activePrompts.length > 0 ? activePrompts : [
    { id: 'fallback-1', prompt: FALLBACK_PROMPTS[0], createdAt: new Date().toISOString(), acknowledged: false },
    { id: 'fallback-2', prompt: FALLBACK_PROMPTS[1], createdAt: new Date().toISOString(), acknowledged: false },
  ];

  return (
    <section aria-labelledby="dinner-title" style={{ width: '100%' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-3)', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
        <h2 id="dinner-title" style={{ margin: 0, fontSize: 'var(--text-xl)', fontWeight: 700, color: 'var(--text-primary)' }}>
          Daily "Dinner Table" Conversation Starters
        </h2>
        <button
          type="button"
          onClick={handleShowAnother}
          disabled={loading}
          style={{
            padding: 'var(--space-2) var(--space-3)',
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-md)',
            color: 'var(--text-primary)',
            fontSize: 'var(--text-sm)',
            fontWeight: 500,
            cursor: loading ? 'not-allowed' : 'pointer',
            opacity: loading ? 0.6 : 1,
            minHeight: 'var(--touch-target-min)',
          }}
        >
          Show Another
        </button>
      </div>

      <p style={{ margin: '0 0 var(--space-4)', fontSize: 'var(--text-sm)', color: 'var(--text-tertiary)' }}>
        Warm, curiosity-driven prompts grounded in recent learning. No scoring, no surveillance — just conversation.
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
        {displayPrompts.map(prompt => (
          <article
            key={prompt.id}
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-default)',
              borderRadius: 'var(--radius-card)',
              padding: 'var(--space-4)',
              display: 'flex',
              alignItems: 'flex-start',
              gap: 'var(--space-3)',
            }}
          >
            <div style={{
              flex: 1,
              minWidth: 0,
            }}>
              <p style={{ margin: 0, fontSize: 'var(--text-base)', lineHeight: 1.6, color: 'var(--text-primary)' }}>
                {prompt.prompt}
              </p>
              {prompt.conceptName && (
                <p style={{ margin: 'var(--space-2) 0 0', fontSize: 'var(--text-xs)', color: 'var(--text-tertiary)' }}>
                  Related to: <strong>{prompt.conceptName}</strong>
                </p>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', flexShrink: 0 }}>
              {!prompt.acknowledged && (
                <button
                  type="button"
                  onClick={() => handleAcknowledge(prompt.id)}
                  disabled={loading}
                  style={{
                    padding: 'var(--space-2) var(--space-3)',
                    backgroundColor: 'var(--status-low-bg)',
                    border: '1px solid var(--status-low-border)',
                    borderRadius: 'var(--radius-md)',
                    color: 'var(--status-low-fg)',
                    fontSize: 'var(--text-sm)',
                    fontWeight: 500,
                    cursor: loading ? 'not-allowed' : 'pointer',
                    minHeight: 'var(--touch-target-min)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  Mark Discussed
                </button>
              )}

              {prompt.acknowledged && (
                <span style={{
                  padding: 'var(--space-2) var(--space-3)',
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-md)',
                  color: 'var(--text-tertiary)',
                  fontSize: 'var(--text-sm)',
                  fontWeight: 500,
                  textAlign: 'center',
                }}>
                  ✓ Discussed
                </span>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
