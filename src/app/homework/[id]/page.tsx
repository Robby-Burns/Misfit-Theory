"use client"

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { OcrConfirmationGate, type HomeworkItemForGate } from '@/components/homework';

interface HomeworkSession {
  id: string;
  title: string | null;
  status: string;
  dueAt: string | null;
  createdAt: string;
  updatedAt: string;
  imageUrl: string | null;
  imageExpiresAt: string | null;
}

interface HomeworkItem {
  id: string;
  problemNumber: string | null;
  rawText: string;
  confidence: 'high' | 'medium' | 'low';
  boundingBox: { x: number; y: number; width: number; height: number };
  perElementConfidence: HomeworkItemForGate['perElementConfidence'];
  hasSemanticConflict: boolean;
  conflictReason: string | null;
  imageUrl: string | null;
  rawOcrJson: Record<string, unknown>;
  confirmedByUser: boolean;
}

interface Summary {
  total: number;
  highConfidence: number;
  needsConfirmation: number;
  confirmed: number;
}

export default function HomeworkDetailPage() {
  const params = useParams();
  const router = useRouter();
  const sessionId = params.id as string;

  const [session, setSession] = useState<HomeworkSession | null>(null);
  const [items, setItems] = useState<HomeworkItem[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeGateItemId, setActiveGateItemId] = useState<string | null>(null);
  const [confirmingItemId, setConfirmingItemId] = useState<string | null>(null);

  const fetchSession = useCallback(async () => {
    try {
      const response = await fetch(`/api/homework/${sessionId}`);
      if (!response.ok) {
        if (response.status === 403 || response.status === 404) {
          router.push('/homework');
          return;
        }
        throw new Error('Failed to fetch worksheet');
      }
      const data = await response.json();
      setSession(data.homeworkSession);
      setItems(data.items);
      setSummary(data.summary);
    } catch {
      setError('Failed to load worksheet. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [sessionId, router]);

  const pollStatus = useCallback(async () => {
    if (!session || session.status === 'OCR_READY' || session.status === 'OCR_NEEDS_CONFIRMATION' || session.status === 'OCR_MANUAL_FALLBACK') {
      return;
    }

    try {
      const response = await fetch(`/api/homework/${sessionId}/status`);
      if (!response.ok) return;

      const data = await response.json();
      if (data.status !== session.status || data.staleRecovered) {
        // Refetch full session data
        await fetchSession();
      }
    } catch {
      // Ignore polling errors
    }
  }, [session, sessionId, fetchSession]);

  useEffect(() => {
    fetchSession();
  }, [fetchSession]);

  // Poll for OCR status
  useEffect(() => {
    if (!session || session.status === 'OCR_PENDING') {
      const interval = setInterval(pollStatus, 2000);
      return () => clearInterval(interval);
    }
  }, [session, pollStatus]);

  const handleConfirm = async (itemId: string, confirmedText: string, corrections: Record<string, unknown>, confirmedElements: Record<string, unknown>) => {
    setConfirmingItemId(itemId);
    try {
      const response = await fetch(`/api/homework/${sessionId}/items/${itemId}/confirm`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirmedText, corrections, confirmedElements }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (data.warning) {
          // Non-blocking syntax guidance - allow retry
          throw new Error(data.error);
        }
        throw new Error(data.error || 'Confirmation failed');
      }

      // Update local state
      setItems(prev => prev.map(item =>
        item.id === itemId ? { ...item, ...data.homeworkItem, confirmedByUser: true } : item
      ));
      setActiveGateItemId(null);

      // Refetch to get updated summary
      await fetchSession();
    } finally {
      setConfirmingItemId(null);
    }
  };

  // Wrapper for OcrConfirmationGate which expects (confirmedText, corrections, confirmedElements) => Promise<void>
  const handleConfirmForGate = useCallback(async (confirmedText: string, corrections: Record<string, unknown>, confirmedElements: Record<string, unknown>) => {
    if (!activeGateItemId) return;
    await handleConfirm(activeGateItemId, confirmedText, corrections, confirmedElements);
  }, [activeGateItemId, handleConfirm]);

  const handleManualFallback = async (itemId: string, equation: string) => {
    setConfirmingItemId(itemId);
    try {
      const response = await fetch(`/api/homework/${sessionId}/items/manual`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ equation }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to add problem');
      }

      // Redirect to workspace (S-1.4)
      router.push(`/workspace/${data.homeworkItemId}`);
    } finally {
      setConfirmingItemId(null);
    }
  };

  const handleStartSolving = (itemId: string) => {
    const item = items.find(i => i.id === itemId);
    if (item) {
      router.push(`/workspace/${itemId}`);
    }
  };

  const handleEdit = (itemId: string) => {
    setActiveGateItemId(itemId);
  };

  const handleCancel = () => {
    setActiveGateItemId(null);
  };

  if (loading) {
    return (
      <main style={{ padding: '1.5rem', maxWidth: '720px', margin: '0 auto', minHeight: '100vh' }}>
        <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>
          Loading worksheet…
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main style={{ padding: '1.5rem', maxWidth: '720px', margin: '0 auto', minHeight: '100vh' }}>
        <div
          role="alert"
          style={{
            padding: '1.5rem',
            borderRadius: 'var(--radius-card, 0.75rem)',
            backgroundColor: 'var(--status-low-bg, #FEE2E2)',
            color: 'var(--status-low-fg, #991B1B)',
            border: '1px solid var(--status-low-fg, #991B1B)',
            textAlign: 'center',
          }}
        >
          {error}
          <button
            type="button"
            onClick={() => { setError(null); setLoading(true); fetchSession(); }}
            className="mt-2 px-4 py-2 rounded-lg border text-sm font-medium"
            style={{ minWidth: '44px', minHeight: '44px' }}
          >
            Try Again
          </button>
        </div>
      </main>
    );
  }

  if (!session) {
    return null;
  }

  const getStatusConfig = (status: string) => {
    switch (status) {
      case 'OCR_READY':
        return { label: 'Ready to Solve', icon: '✓', bg: 'var(--status-high-bg, #DCFCE7)', fg: 'var(--status-high-fg, #166534)' };
      case 'OCR_NEEDS_CONFIRMATION':
        return { label: 'Needs Your Check', icon: '▲', bg: 'var(--status-med-bg, #FEF3C7)', fg: 'var(--status-med-fg, #92400E)' };
      case 'OCR_PENDING':
        return { label: 'Processing…', icon: '◐', bg: 'var(--bg-surface)', fg: 'var(--text-secondary)' };
      case 'OCR_MANUAL_FALLBACK':
        return { label: 'Manual Entry', icon: '✎', bg: 'var(--bg-elevated)', fg: 'var(--text-primary)' };
      default:
        return { label: status, icon: '•', bg: 'var(--bg-surface)', fg: 'var(--text-secondary)' };
    }
  };

  const statusConfig = getStatusConfig(session.status);

  return (
    <main style={{ padding: '1.5rem', maxWidth: '960px', margin: '0 auto', minHeight: '100vh' }}>
      {/* Header */}
      <header style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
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
            Homework Worksheet
          </h1>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.375rem',
              padding: '0.375rem 0.75rem',
              borderRadius: '9999px',
              fontSize: '0.75rem',
              fontWeight: '600',
              backgroundColor: statusConfig.bg,
              color: statusConfig.fg,
            }}
          >
            <span aria-hidden="true">{statusConfig.icon}</span>
            {statusConfig.label}
          </span>
        </div>
      </header>

      {/* OCR Pending State */}
      {session.status === 'OCR_PENDING' && (
        <section
          aria-labelledby="pending-title"
          style={{
            textAlign: 'center',
            padding: '3rem',
            borderRadius: 'var(--radius-card, 0.75rem)',
            backgroundColor: 'var(--bg-surface)',
            border: '2px solid var(--border-default)',
          }}
        >
          <h2 id="pending-title" style={{ margin: '0 0 1rem', fontSize: '1.125rem', fontWeight: '600' }}>
            Reading your worksheet and checking math symbols…
          </h2>
          <div
            role="status"
            aria-live="polite"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.75rem',
              padding: '1rem 1.5rem',
              borderRadius: '9999px',
              backgroundColor: 'var(--bg-elevated)',
              border: '1px solid var(--border-default)',
              fontSize: '0.875rem',
              color: 'var(--text-secondary)',
            }}
          >
            <svg
              className="animate-spin"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              style={{ color: 'var(--accent-primary)' }}
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="10" strokeOpacity="0.25" />
              <path d="M12 2a10 10 0 0 1 10 10" strokeOpacity="1" />
            </svg>
            <span>Checking each problem and math symbol…</span>
          </div>
          <button
            type="button"
            onClick={() => router.push(`/homework/${sessionId}/manual`)}
            className="mt-4 px-4 py-2 rounded-lg border text-sm font-medium"
            style={{ minWidth: '44px', minHeight: '44px' }}
          >
            Type Problem Manually Instead
          </button>
        </section>
      )}

      {/* OCR Failed / Manual Fallback State */}
      {session.status === 'OCR_FAILED' && (
        <section
          aria-labelledby="failed-title"
          style={{
            padding: '2rem',
            borderRadius: 'var(--radius-card, 0.75rem)',
            backgroundColor: 'var(--bg-surface)',
            border: '2px solid var(--border-default)',
          }}
        >
          <h2 id="failed-title" style={{ margin: '0 0 1rem', fontSize: '1.125rem', fontWeight: '600' }}>
            We couldn't read this photo clearly
          </h2>
          <p style={{ margin: '0 0 1.5rem', color: 'var(--text-secondary)' }}>
            Your photo is still right here — type the problem below to start solving.
          </p>

          {session.imageUrl && (
            <div style={{ marginBottom: '1.5rem', borderRadius: 'var(--radius-card, 0.75rem)', overflow: 'hidden' }}>
              <img
                src={session.imageUrl}
                alt="Uploaded worksheet"
                style={{ width: '100%', height: 'auto', maxHeight: '300px', objectFit: 'cover' }}
              />
            </div>
          )}

          <ManualEntryForm
            onSubmit={handleManualFallback}
            sessionId={sessionId}
            itemId={items[0]?.id || 'new'}
          />
        </section>
      )}

      {/* Manual Fallback State (existing session) */}
      {session.status === 'OCR_MANUAL_FALLBACK' && items.length > 0 && (
        <section
          aria-labelledby="manual-title"
          style={{
            padding: '2rem',
            borderRadius: 'var(--radius-card, 0.75rem)',
            backgroundColor: 'var(--bg-surface)',
            border: '2px solid var(--border-default)',
          }}
        >
          <h2 id="manual-title" style={{ margin: '0 0 1rem', fontSize: '1.125rem', fontWeight: '600' }}>
            Manual Entry
          </h2>
          <p style={{ margin: '0 0 1.5rem', color: 'var(--text-secondary)' }}>
            Enter the problem directly to start solving.
          </p>

          {session.imageUrl && (
            <div style={{ marginBottom: '1.5rem', borderRadius: 'var(--radius-card, 0.75rem)', overflow: 'hidden' }}>
              <img
                src={session.imageUrl}
                alt="Uploaded worksheet"
                style={{ width: '100%', height: 'auto', maxHeight: '300px', objectFit: 'cover' }}
              />
            </div>
          )}

          <ManualEntryForm
            onSubmit={handleManualFallback}
            sessionId={sessionId}
            itemId="new"
          />
        </section>
      )}

      {/* Ready / Needs Confirmation - Mixed Confidence List */}
      {(session.status === 'OCR_READY' || session.status === 'OCR_NEEDS_CONFIRMATION') && (
        <>
          {/* Summary Bar */}
          <section
            aria-labelledby="summary-title"
            style={{
              marginBottom: '1.5rem',
              padding: '1rem',
              borderRadius: 'var(--radius-card, 0.75rem)',
              backgroundColor: 'var(--bg-surface)',
              border: '2px solid var(--border-default)',
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
              {summary?.highConfidence && summary.highConfidence > 0 && (
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.375rem',
                    padding: '0.375rem 0.75rem',
                    borderRadius: '9999px',
                    fontSize: '0.875rem',
                    fontWeight: '600',
                    backgroundColor: 'var(--status-high-bg, #DCFCE7)',
                    color: 'var(--status-high-fg, #166534)',
                  }}
                >
                  <span aria-hidden="true">✓</span>
                  {summary.highConfidence} Ready to Solve
                </span>
              )}
              {(summary?.needsConfirmation && summary.needsConfirmation > 0) && (
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.375rem',
                    padding: '0.375rem 0.75rem',
                    borderRadius: '9999px',
                    fontSize: '0.875rem',
                    fontWeight: '600',
                    backgroundColor: 'var(--status-med-bg, #FEF3C7)',
                    color: 'var(--status-med-fg, #92400E)',
                  }}
                >
                  <span aria-hidden="true">▲</span>
                  {summary.needsConfirmation} Needs Your Check
                </span>
              )}
              {summary?.confirmed && summary.confirmed > 0 && (
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.375rem',
                    padding: '0.375rem 0.75rem',
                    borderRadius: '9999px',
                    fontSize: '0.875rem',
                    fontWeight: '600',
                    backgroundColor: 'var(--bg-elevated)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-default)',
                  }}
                >
                  {summary.confirmed} Confirmed
                </span>
              )}
            </div>
            {(summary?.needsConfirmation && summary.needsConfirmation > 0) && (
              <p style={{ margin: '0.75rem 0 0', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                You can start Ready problems right now, or confirm the flagged problems below.
              </p>
            )}
          </section>

          {/* Problem Cards */}
          <section aria-labelledby="problems-title">
            <h2 id="problems-title" style={{ position: 'absolute', width: '1px', height: '1px', padding: '0', margin: '-1px', overflow: 'hidden', clip: 'rect(0, 0, 0, 0)', whiteSpace: 'nowrap', border: 0 }}>
              Worksheet Problems
            </h2>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {items.map(item => (
                <ProblemCard
                  key={item.id}
                  item={item}
                  isActiveGate={activeGateItemId === item.id}
                  onConfirm={handleConfirm}
                  onConfirmForGate={handleConfirmForGate}
                  onCancel={handleCancel}
                  onEdit={handleEdit}
                  onStartSolving={handleStartSolving}
                  confirming={confirmingItemId === item.id}
                />
              ))}
            </div>
          </section>
        </>
      )}
    </main>
  );
}

interface ProblemCardProps {
  item: HomeworkItem;
  isActiveGate: boolean;
  onConfirm: (itemId: string, confirmedText: string, corrections: Record<string, unknown>, confirmedElements: Record<string, unknown>) => Promise<void>;
  onConfirmForGate: (confirmedText: string, corrections: Record<string, unknown>, confirmedElements: Record<string, unknown>) => Promise<void>;
  onCancel: () => void;
  onEdit: (itemId: string) => void;
  onStartSolving: (itemId: string) => void;
  confirming: boolean;
}

function ProblemCard({ item, isActiveGate, onConfirmForGate, onCancel, onEdit, onStartSolving, confirming }: ProblemCardProps) {
  const needsConfirmation = item.confidence !== 'high' || item.hasSemanticConflict;
  const isConfirmed = item.confirmedByUser;
  const canStartSolving = item.confidence === 'high' && !item.hasSemanticConflict && !isConfirmed;
  const isReady = canStartSolving || isConfirmed;

  return (
    <article
      style={{
        borderRadius: 'var(--radius-card, 0.75rem)',
        border: '2px solid var(--border-default)',
        backgroundColor: 'var(--bg-surface)',
        overflow: 'hidden',
      }}
    >
      {/* Problem Header */}
      <header style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '1rem 1.25rem',
        borderBottom: '1px solid var(--border-default)',
        flexWrap: 'wrap',
        gap: '0.75rem',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <span style={{ fontWeight: '600', fontSize: '1rem' }}>
            Problem {item.problemNumber || '?'}
          </span>
          {needsConfirmation && !isConfirmed && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.25rem',
                padding: '0.25rem 0.5rem',
                borderRadius: '9999px',
                fontSize: '0.75rem',
                fontWeight: '600',
                backgroundColor: 'var(--status-low-bg, #FEE2E2)',
                color: 'var(--status-low-fg, #991B1B)',
              }}
            >
              <span aria-hidden="true">▲</span>
              Check Needed
            </span>
          )}
          {isConfirmed && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.25rem',
                padding: '0.25rem 0.5rem',
                borderRadius: '9999px',
                fontSize: '0.75rem',
                fontWeight: '600',
                backgroundColor: 'var(--status-high-bg, #DCFCE7)',
                color: 'var(--status-high-fg, #166534)',
              }}
            >
              <span aria-hidden="true">✓</span>
              Confirmed by you
            </span>
          )}
          {!needsConfirmation && !isConfirmed && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.25rem',
                padding: '0.25rem 0.5rem',
                borderRadius: '9999px',
                fontSize: '0.75rem',
                fontWeight: '600',
                backgroundColor: 'var(--status-high-bg, #DCFCE7)',
                color: 'var(--status-high-fg, #166534)',
              }}
            >
              <span aria-hidden="true">✓</span>
              High Confidence
            </span>
          )}
        </div>

        {isReady && !isConfirmed && (
          <button
            type="button"
            onClick={() => onEdit(item.id)}
            className="px-3 py-1.5 rounded-lg border text-sm font-medium"
            style={{ minWidth: '44px', minHeight: '44px' }}
          >
            Edit text
          </button>
        )}
      </header>

      {/* Problem Content */}
      <div style={{ padding: '1.25rem' }}>
        {/* Rendered Equation */}
        <div
          className="font-mono text-lg"
          style={{
            marginBottom: '1rem',
            padding: '1rem',
            borderRadius: 'var(--radius-card, 0.75rem)',
            backgroundColor: 'var(--bg-elevated)',
            border: '1px solid var(--border-default)',
            color: 'var(--text-primary)',
            fontFamily: 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, monospace',
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
          }}
        >
          {item.rawText}
        </div>

        {/* Actions for ready items */}
        {(isReady || isConfirmed) && !needsConfirmation && (
          <button
            type="button"
            onClick={() => onStartSolving(item.id)}
            disabled={confirming}
            className="w-full px-4 py-2 rounded-lg text-sm font-medium"
            style={{
              minHeight: '48px',
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-on-primary)',
              border: 'none',
            }}
          >
            {isConfirmed ? 'Start Solving' : 'Start Solving'}
          </button>
        )}

        {/* OcrConfirmationGate for items needing confirmation */}
        {needsConfirmation && !isConfirmed && isActiveGate && (
          <OcrConfirmationGate
            item={{
              id: item.id,
              problemNumber: item.problemNumber,
              rawText: item.rawText,
              confidence: item.confidence,
              boundingBox: item.boundingBox,
              perElementConfidence: item.perElementConfidence,
              hasSemanticConflict: item.hasSemanticConflict,
              conflictReason: item.conflictReason,
              imageUrl: item.imageUrl,
              rawOcrJson: item.rawOcrJson,
              confirmedByUser: item.confirmedByUser,
            }}
            onConfirm={onConfirmForGate}
            onCancel={onCancel}
            onEdit={onEdit}
            disabled={confirming}
          />
        )}

        {/* Disabled Start Solving for items needing confirmation */}
        {needsConfirmation && !isConfirmed && !isActiveGate && (
          <button
            type="button"
            disabled
            aria-disabled="true"
            className="w-full px-4 py-2 rounded-lg text-sm font-medium"
            style={{
              minHeight: '48px',
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--text-secondary)',
              border: '1px solid var(--border-default)',
              cursor: 'not-allowed',
            }}
          >
            Start Solving (confirm first)
          </button>
        )}
      </div>
    </article>
  );
}

interface ManualEntryFormProps {
  onSubmit: (itemId: string, equation: string) => Promise<void>;
  sessionId: string;
  itemId: string;
}

function ManualEntryForm({ onSubmit, sessionId: _sessionId, itemId }: ManualEntryFormProps) {
  const [equation, setEquation] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!equation.trim()) {
      setError('Enter the problem text before confirming.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      await onSubmit(itemId, equation.trim());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add problem. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <label htmlFor="manual-equation" className="sr-only">
        Problem equation
      </label>
      <textarea
        ref={textareaRef}
        id="manual-equation"
        value={equation}
        onChange={(e) => { setEquation(e.target.value); setError(null); }}
        disabled={submitting}
        rows={3}
        placeholder="Type the problem here…"
        className="w-full px-4 py-3 rounded-lg border font-mono text-base resize-y focus:outline-none focus:ring-2 focus:ring-offset-2"
        style={{
          backgroundColor: 'var(--bg-surface)',
          color: 'var(--text-primary)',
          borderColor: error ? 'var(--status-low-fg, #991B1B)' : 'var(--border-default)',
          minHeight: '100px',
        }}
        aria-invalid={!!error}
        aria-describedby={error ? 'manual-error' : undefined}
      />

      {error && (
        <div id="manual-error" role="alert" style={{ color: 'var(--status-low-fg, #991B1B)', fontSize: '0.875rem' }}>
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={submitting || !equation.trim()}
        className="w-full px-4 py-2 rounded-lg text-sm font-medium"
        style={{
          minHeight: '48px',
          backgroundColor: 'var(--accent-primary)',
          color: 'var(--accent-on-primary)',
          border: 'none',
        }}
      >
        {submitting ? 'Adding Problem…' : 'Add Problem & Start Solving'}
      </button>
    </form>
  );
}
