"use client";

import React from 'react';

export type TutorState =
  | 'INDEPENDENT_ATTEMPT'
  | 'HINT_1_DIRECTION'
  | 'HINT_2_NARROW'
  | 'HINT_3_TARGETED'
  | 'PARALLEL_WORKED_EXAMPLE'
  | 'RETURN_TO_ORIGINAL'
  | 'TRANSFER_CHECK'
  | 'SESSION_COMPLETE';

interface StageIndicatorProps {
  state: TutorState;
  className?: string;
}

const STATE_LABELS: Record<TutorState, { label: string; description: string; color: string }> = {
  INDEPENDENT_ATTEMPT: {
    label: 'Independent Attempt',
    description: 'Solve the problem on your own',
    color: 'var(--color-stage-independent)',
  },
  HINT_1_DIRECTION: {
    label: 'Hint 1: Direction',
    description: 'General guidance on approach',
    color: 'var(--color-stage-hint1)',
  },
  HINT_2_NARROW: {
    label: 'Hint 2: Narrow',
    description: 'More specific guidance',
    color: 'var(--color-stage-hint2)',
  },
  HINT_3_TARGETED: {
    label: 'Hint 3: Targeted',
    description: 'Step-by-step guidance',
    color: 'var(--color-stage-hint3)',
  },
  PARALLEL_WORKED_EXAMPLE: {
    label: 'Parallel Example',
    description: 'Practice with different numbers',
    color: 'var(--color-stage-parallel)',
  },
  RETURN_TO_ORIGINAL: {
    label: 'Return to Original',
    description: 'Apply what you learned',
    color: 'var(--color-stage-return)',
  },
  TRANSFER_CHECK: {
    label: 'Transfer Check',
    description: 'Prove you can solve a new one',
    color: 'var(--color-stage-transfer)',
  },
  SESSION_COMPLETE: {
    label: 'Complete',
    description: 'You mastered this concept!',
    color: 'var(--color-stage-complete)',
  },
};

export function StageIndicator({ state, className = '' }: StageIndicatorProps) {
  const info = STATE_LABELS[state];

  return (
    <div
      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium ${className}`}
      style={{
        backgroundColor: `${info.color}15`,
        color: info.color,
        border: `1px solid ${info.color}40`,
      }}
      role="status"
      aria-live="polite"
      aria-label={`Current stage: ${info.label}`}
      data-stage={state}
    >
      <span
        className="w-2 h-2 rounded-full flex-shrink-0"
        style={{ backgroundColor: info.color }}
        aria-hidden="true"
      />
      <span className="whitespace-nowrap">{info.label}</span>
    </div>
  );
}

// Stage progress indicator for the header
export function StageProgress({ state, className = '' }: StageIndicatorProps) {
  const stages: TutorState[] = [
    'INDEPENDENT_ATTEMPT',
    'HINT_1_DIRECTION',
    'HINT_2_NARROW',
    'HINT_3_TARGETED',
    'PARALLEL_WORKED_EXAMPLE',
    'RETURN_TO_ORIGINAL',
    'TRANSFER_CHECK',
    'SESSION_COMPLETE',
  ];

  const currentIndex = stages.indexOf(state);
  const isParallel = state === 'PARALLEL_WORKED_EXAMPLE';
  const isReturn = state === 'RETURN_TO_ORIGINAL';

  return (
    <div className={`flex items-center gap-1 ${className}`} role="progressbar" aria-label="Problem solving progress" aria-valuenow={Math.max(0, currentIndex)} aria-valuemin={0} aria-valuemax={stages.length - 1}>
      {stages.map((stage, index) => {
        const isCurrent = index === currentIndex;
        const isPast = index < currentIndex;
        
        // Special handling for parallel/return detour
        if (isParallel || isReturn) {
          const isActivePath = false; // These are detours
        }

        return (
          <React.Fragment key={stage}>
            <div
              className={`w-2 h-2 rounded-full transition-colors ${
                isCurrent ? 'w-3 ring-2 ring-offset-2' : ''
              }`}
              style={{
                backgroundColor: isPast 
                  ? 'var(--color-success)' 
                  : isCurrent 
                    ? 'var(--color-primary)' 
                    : 'var(--border-default)',
              }}
              aria-hidden="true"
            />
            {index < stages.length - 1 && (
              <div
                className="flex-1 h-0.5 rounded transition-colors max-w-xs"
                style={{
                  backgroundColor: isPast ? 'var(--color-success)' : 'var(--border-default)',
                }}
                aria-hidden="true"
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}
