"use client";

import React from 'react';

interface ParallelProblem {
  problem: string;
  solution: string;
  distinctFromOriginal: boolean;
}

interface ParallelWorkedExampleCardProps {
  parallelProblem: ParallelProblem | null;
  onReturnToOriginal: () => void;
  isActive: boolean;
  className?: string;
}

export function ParallelWorkedExampleCard({
  parallelProblem,
  onReturnToOriginal,
  isActive,
  className = '',
}: ParallelWorkedExampleCardProps) {
  if (!parallelProblem || !isActive) {
    return null;
  }

  return (
    <div
      className={`p-4 rounded-lg border ${className}`}
      role="region"
      aria-label="Parallel worked example"
      style={{
        backgroundColor: 'var(--bg-elevated)',
        borderColor: 'var(--color-stage-parallel)40',
        borderWidth: '2px',
      }}
    >
      {/* "Different Numbers" Badge */}
      <div className="flex items-center gap-2 mb-3">
        <span
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold uppercase tracking-wide"
          style={{
            backgroundColor: 'var(--color-stage-parallel)15',
            color: 'var(--color-stage-parallel)',
            border: '1px solid var(--color-stage-parallel)40',
          }}
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
          Different Numbers
        </span>
      </div>

      {/* Problem */}
      <div className="mb-4">
        <h4 className="text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
          Practice Problem
        </h4>
        <div className="p-3 rounded-lg font-mono text-base" style={{ backgroundColor: 'var(--bg-surface)' }}>
          {parallelProblem.problem}
        </div>
      </div>

      {/* Solution (collapsible) */}
      <details className="group">
        <summary className="flex items-center justify-between cursor-pointer p-2 rounded-lg transition-colors" style={{ color: 'var(--text-primary)' }}>
          <span className="text-sm font-medium">Show Step-by-Step Solution</span>
          <svg
            className="w-5 h-5 transition-transform group-open:rotate-180"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </summary>
        <div className="mt-3 p-3 rounded-lg border font-mono text-sm leading-relaxed" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-default)' }}>
          {parallelProblem.solution}
        </div>
      </details>

      {/* Return to Original Gate */}
      <div className="mt-4 pt-4 border-t" style={{ borderColor: 'var(--border-default)' }}>
        <button
          onClick={onReturnToOriginal}
          className="w-full px-4 py-2.5 rounded-lg font-medium text-sm transition-colors flex items-center justify-center gap-2"
          style={{
            backgroundColor: 'var(--color-stage-return)',
            color: 'white',
          }}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          Return to Original Problem
        </button>
        <p className="text-xs text-center mt-2" style={{ color: 'var(--text-tertiary)' }}>
          Apply what you learned to solve the original problem
        </p>
      </div>
    </div>
  );
}
