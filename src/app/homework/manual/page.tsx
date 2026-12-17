"use client"

import React, { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { InlineMathSymbolKeypad } from '@/components/homework';

export default function ManualEntryPage() {
  const router = useRouter();
  const [equation, setEquation] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleInsertSymbol = (symbol: string) => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const newText = equation.slice(0, start) + symbol + equation.slice(end);
    setEquation(newText);
    setTimeout(() => {
      textarea.selectionStart = textarea.selectionEnd = start + symbol.length;
      textarea.focus();
    }, 0);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!equation.trim()) {
      setError('Enter the problem text before confirming.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch('/api/homework/manual', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ equation: equation.trim() }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to create problem');
      }

      // Redirect to workspace (S-1.4)
      if (data.redirectTo) {
        router.push(data.redirectTo);
      } else if (data.homeworkSessionId) {
        router.push(`/homework/${data.homeworkSessionId}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create problem. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main style={{ padding: '1.5rem', maxWidth: '720px', margin: '0 auto', minHeight: '100vh' }}>
      <header style={{ marginBottom: '2rem' }}>
        <nav style={{ marginBottom: '0.5rem' }}>
          <a
            href="/homework"
            style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', textDecoration: 'none' }}
            onClick={(e) => { e.preventDefault(); router.push('/homework'); }}
          >
            ← Back to Homework
          </a>
        </nav>
        <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: '700' }}>
          Type a Problem
        </h1>
        <p style={{ margin: '0.5rem 0 0', color: 'var(--text-secondary)' }}>
          Enter the problem directly to start solving right away
        </p>
      </header>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div>
          <label htmlFor="manual-equation" style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
            Problem
          </label>
          <textarea
            ref={textareaRef}
            id="manual-equation"
            value={equation}
            onChange={(e) => { setEquation(e.target.value); setError(null); }}
            disabled={submitting}
            rows={4}
            placeholder="e.g., 3x + 5 = 20 or x^2 - 4 = 0"
            className="w-full px-4 py-3 rounded-lg border font-mono text-base resize-y focus:outline-none focus:ring-2 focus:ring-offset-2"
            style={{
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              borderColor: error ? 'var(--status-low-fg, #991B1B)' : 'var(--border-default)',
              minHeight: '120px',
            }}
            aria-invalid={!!error}
            aria-describedby={error ? 'manual-error' : 'manual-hint'}
          />
          <p id="manual-hint" style={{ margin: '0.5rem 0 0', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
            Use the math symbols below for special characters
          </p>
          {error && (
            <div id="manual-error" role="alert" style={{ marginTop: '0.5rem', color: 'var(--status-low-fg, #991B1B)', fontSize: '0.875rem' }}>
              {error}
            </div>
          )}
        </div>

        {/* Inline Math Symbol Keypad */}
        <InlineMathSymbolKeypad
          onInsertSymbol={handleInsertSymbol}
          disabled={submitting}
        />

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => router.push('/homework')}
            disabled={submitting}
            className="flex-1 px-4 py-2 rounded-lg border text-sm font-medium"
            style={{ minWidth: '44px', minHeight: '44px' }}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || !equation.trim()}
            className="flex-1 px-4 py-2 rounded-lg text-sm font-medium"
            style={{
              minWidth: '44px',
              minHeight: '44px',
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-on-primary)',
              border: 'none',
            }}
          >
            {submitting ? 'Creating Problem…' : 'Add Problem & Start Solving'}
          </button>
        </div>
      </form>
    </main>
  );
}
