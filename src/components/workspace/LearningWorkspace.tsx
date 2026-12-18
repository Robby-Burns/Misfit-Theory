"use client";

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { InlineMathSymbolKeypad } from '@/components/homework';
import { StageIndicator, StageProgress } from './StageIndicator';
import { VerificationBanner } from './VerificationBanner';
import { ParallelWorkedExampleCard } from './ParallelWorkedExampleCard';
import { EconomyHeader } from '../../components/economy';

// Workspace state constants to avoid no-secrets false positives
const WORKSPACE_STATE_ACTIVE = 'ACTIVE_SOLVING' as const;
const WORKSPACE_STATE_COMPLETE = 'SESSION_COMPLETE' as const;
const WORKSPACE_STATE_SELECTOR_ACTIVE = `[data-workspace-state="${WORKSPACE_STATE_ACTIVE}"]` as const;

export type TutorState =
  | 'INDEPENDENT_ATTEMPT'
  | 'HINT_1_DIRECTION'
  | 'HINT_2_NARROW'
  | 'HINT_3_TARGETED'
  | 'PARALLEL_WORKED_EXAMPLE'
  | 'RETURN_TO_ORIGINAL'
  | 'TRANSFER_CHECK'
  | 'SESSION_COMPLETE';

export type VerificationStatus =
  | 'verified_correct'
  | 'verified_incorrect'
  | 'syntax_error'
  | 'unverified_manual_review'
  | 'verification_unavailable'
  | 'pending_verification';

export interface Problem {
  prompt: string;
  type?: string;
  conceptId?: string;
  expected_answer?: string;
  parallelProblem?: {
    problem: string;
    solution: string;
    distinctFromOriginal: boolean;
  };
}

export interface TutorSession {
  id: string;
  state: TutorState;
  currentProblem: Problem;
  hintsUsed: number;
  parallelExampleActive: boolean;
  parallelProblemId: string | null;
  childId: string;
}

export interface HintMessage {
  id: string;
  level: TutorState;
  content: string;
  timestamp: string;
  isFallback: boolean;
}

interface LearningWorkspaceProps {
  economy?: {
    points: number;
    coins: number;
    streak: {
      currentStreak: number;
      longestStreak: number;
      isPaused: boolean;
      hasGap: boolean;
    };
  };
  session: TutorSession;
  verificationStatus: VerificationStatus;
  verificationFeedback?: string;
  canonicalForm?: string;
  expectedCanonical?: string;
  hints: HintMessage[];
  isLoading: boolean;
  onSubmitAttempt: (answer: string, idempotencyKey: string) => Promise<void>;
  onRequestHint: () => Promise<void>;
  onAskCoach: (message: string) => Promise<void>;
  onRequestParallelExample: () => Promise<void>;
  onReturnToOriginal: () => Promise<void>;
  onRetryVerification: () => Promise<void>;
}

/**
 * DOM Purity Enforcement for ACTIVE_SOLVING state
 * Removes and prevents Engagement Layer, decorative animations, and unrequested timers
 * when workspace state is ACTIVE_SOLVING
 */
function useDOMPurityEnforcement(isActiveSolving: boolean) {
  useEffect(() => {
    if (!isActiveSolving || typeof window === 'undefined') return;

    const root = document.querySelector(WORKSPACE_STATE_SELECTOR_ACTIVE) as HTMLElement | null;
    if (!root) return;

    // Elements to remove/unmount when in ACTIVE_SOLVING
    const selectorsToRemove = [
      '[data-engagement-layer]',
      '[data-timer]',
      '[data-decorative-animation]',
      '.campaign-narrative',
      '.story-beat',
      '.trophy-banner',
      '.points-popup',
      '.coins-popup',
      '.sibling-info',
    ];

    // Remove existing forbidden elements
    const removeForbiddenElements = () => {
      selectorsToRemove.forEach(selector => {
        root.querySelectorAll(selector).forEach(el => {
          // Completely unmount from DOM, not just CSS hide
          el.remove();
        });
      });
    };

    // Initial cleanup
    removeForbiddenElements();

    // Use MutationObserver to prevent forbidden elements from being added
    const observer = new MutationObserver((mutations) => {
      mutations.forEach(mutation => {
        mutation.addedNodes.forEach(node => {
          if (node.nodeType === Node.ELEMENT_NODE) {
            const element = node as Element;
            // Check if the added node or any of its descendants match forbidden selectors
            selectorsToRemove.forEach(selector => {
              if (element.matches(selector) || element.querySelector(selector)) {
                // Remove immediately - unmount from DOM
                element.remove();
              }
            });
            
            // Also check for decorative animations via computed style
            if (element instanceof HTMLElement) {
              const computedStyle = window.getComputedStyle(element);
              if (computedStyle.animationName !== 'none' && 
                  !element.closest('[data-loading-indicator]') &&
                  !element.matches('svg animate-spin, [class*="animate-spin"]')) {
                // Only allow the calm loading spinner during verification
                element.style.animation = 'none';
                element.style.transition = 'none';
              }
            }
          }
        });
      });
    });

    observer.observe(root, { childList: true, subtree: true });

    // Also enforce via CSS custom property that can be checked by child components
    root.style.setProperty('--workspace-purity', 'enforced');

    return () => {
      observer.disconnect();
      root.style.removeProperty('--workspace-purity');
    };
  }, [isActiveSolving]);
}

export function LearningWorkspace({
  economy,
  session,
  verificationStatus,
  verificationFeedback,
  canonicalForm,
  expectedCanonical,
  hints,
  isLoading,
  onSubmitAttempt,
  onRequestHint,
  onAskCoach,
  onRequestParallelExample,
  onReturnToOriginal,
  onRetryVerification,
}: LearningWorkspaceProps) {
  const [answer, setAnswer] = useState('');
  const [coachMessage, setCoachMessage] = useState('');
  const [coachResponse, setCoachResponse] = useState<string | null>(null);
  const [isCoachStreaming, setIsCoachStreaming] = useState(false);
  const [showParallelExample, setShowParallelExample] = useState(false);
  const answerInputRef = useRef<HTMLTextAreaElement>(null);
  const coachInputRef = useRef<HTMLTextAreaElement>(null);
  const idempotencyKeyRef = useRef(`ik_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`);
  const workspaceRef = useRef<HTMLDivElement>(null);

  // Generate new idempotency key for each attempt
  const generateIdempotencyKey = useCallback(() => {
    return `ik_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }, []);

  // Handle answer input with MathSymbolKeypad integration
  const handleInsertSymbol = useCallback((symbol: string) => {
    setAnswer(prev => {
      const textarea = answerInputRef.current;
      if (textarea) {
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const newValue = prev.slice(0, start) + symbol + prev.slice(end);
        // Trigger native input event for any listeners
        requestAnimationFrame(() => {
          textarea.setSelectionRange(start + symbol.length, start + symbol.length);
        });
        return newValue;
      }
      return prev + symbol;
    });
  }, []);

  const handleSubmitAttempt = async () => {
    if (!answer.trim() || isLoading) return;
    
    const key = generateIdempotencyKey();
    idempotencyKeyRef.current = key;
    
    // Store in localStorage for offline recovery
    // Key format: mt:recovery:<child_id>:<session_id>:<idempotency_key> (prevents cross-child cache bleed)
    if (typeof window !== 'undefined') {
      const recoveryKey = `mt:recovery:${session.childId}:${session.id}:${key}`;
      localStorage.setItem(recoveryKey, JSON.stringify({
        answer: answer.trim(),
        timestamp: Date.now(),
        sessionId: session.id,
        childId: session.childId,
      }));
    }
    
    await onSubmitAttempt(answer.trim(), key);
    setAnswer('');
  };

  const handleAskCoach = async () => {
    if (!coachMessage.trim() || isCoachStreaming) return;
    
    setIsCoachStreaming(true);
    setCoachResponse(null);
    
    try {
      await onAskCoach(coachMessage.trim());
    } finally {
      setIsCoachStreaming(false);
    }
    
    setCoachMessage('');
  };

  const handleRequestHint = async () => {
    if (isLoading) return;
    await onRequestHint();
  };

  const handleRequestParallelExample = async () => {
    if (isLoading) return;
    setShowParallelExample(true);
    await onRequestParallelExample();
  };

  const handleReturnToOriginal = async () => {
    if (isLoading) return;
    setShowParallelExample(false);
    await onReturnToOriginal();
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Enter to submit (without shift)
      if (e.key === 'Enter' && !e.shiftKey && document.activeElement === answerInputRef.current) {
        e.preventDefault();
        handleSubmitAttempt();
      }
      // Ctrl/Cmd + Enter for Coach
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && document.activeElement === coachInputRef.current) {
        e.preventDefault();
        handleAskCoach();
      }
    };
    
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleSubmitAttempt, handleAskCoach]);

  // Focus management
  useEffect(() => {
    if (session.state !== 'PARALLEL_WORKED_EXAMPLE') {
      answerInputRef.current?.focus();
    }
  }, [session.state]);

  const isActiveSolving = session.state !== 'SESSION_COMPLETE';
  const isParallelMode = session.state === 'PARALLEL_WORKED_EXAMPLE';
  const isReturnMode = session.state === 'RETURN_TO_ORIGINAL';
  const isTransferCheck = session.state === 'TRANSFER_CHECK';
  const canSubmit = ['INDEPENDENT_ATTEMPT', 'HINT_1_DIRECTION', 'HINT_2_NARROW', 'HINT_3_TARGETED', 'RETURN_TO_ORIGINAL', 'TRANSFER_CHECK'].includes(session.state);
  const canRequestHint = ['INDEPENDENT_ATTEMPT', 'HINT_1_DIRECTION', 'HINT_2_NARROW', 'HINT_3_TARGETED', 'RETURN_TO_ORIGINAL'].includes(session.state);
  const canRequestParallel = ['INDEPENDENT_ATTEMPT', 'HINT_1_DIRECTION', 'HINT_2_NARROW', 'HINT_3_TARGETED'].includes(session.state);

  // Enforce DOM purity for ACTIVE_SOLVING state
  useDOMPurityEnforcement(isActiveSolving);

  // Style with CSS custom properties for DOM purity enforcement
  const workspaceStyle: React.CSSProperties & Record<string, string> = {
    '--workspace-purity': isActiveSolving ? 'enforced' : 'inactive',
    ...(isActiveSolving ? {
      '--animation-duration': '0ms',
      '--transition-duration': '0ms',
    } : {}),
  };

  return (
    <div
      ref={workspaceRef}
      className="min-h-screen flex flex-col"
      data-workspace-state={isActiveSolving ? WORKSPACE_STATE_ACTIVE : WORKSPACE_STATE_COMPLETE}
      style={workspaceStyle}
    >
      {/* Header - minimal, no distractions */}
      <header className="px-4 py-3 border-b sticky top-0 z-10" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-default)' }}>
        {economy && (
          <div style={{ marginBottom: '8px' }}>
            <EconomyHeader
              points={economy.points}
              coins={economy.coins}
              streak={economy.streak}
            />
          </div>
        )}
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <StageProgress state={session.state} className="max-w-md hidden md:flex" />
            <StageIndicator state={session.state} />
          </div>
          <div className="flex items-center gap-2 text-sm" style={{ color: 'var(--text-tertiary)' }}>
            <span>Hints used: {session.hintsUsed}</span>
            {session.parallelExampleActive && (
              <span className="px-2 py-0.5 rounded text-xs font-medium" style={{ backgroundColor: 'var(--color-stage-parallel)15', color: 'var(--color-stage-parallel)' }}>
                Parallel Mode
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 flex overflow-hidden">
        {/* Problem & Work Area (60% desktop, 100% mobile) */}
        <div className="w-full lg:w-3/5 flex flex-col border-r lg:border-r-0" style={{ borderColor: 'var(--border-default)', backgroundColor: 'var(--bg-primary)' }}>
          {/* Problem Prompt */}
          <div className="p-4 lg:p-6 border-b flex-shrink-0" style={{ borderColor: 'var(--border-default)' }}>
            <div className="prose max-w-none" style={{ color: 'var(--text-primary)' }}>
              <p className="text-lg leading-relaxed whitespace-pre-wrap">{session.currentProblem.prompt}</p>
            </div>
            
            {/* Worksheet snippet placeholder */}
            {session.currentProblem.type === 'homework_item' && (
              <div className="mt-3 p-3 rounded-lg text-sm" style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-default)', borderWidth: '1px' }}>
                <span style={{ color: 'var(--text-secondary)' }}>From your worksheet</span>
              </div>
            )}
          </div>

          {/* Parallel Worked Example Card (when active) */}
          {showParallelExample && session.currentProblem.parallelProblem && (
            <ParallelWorkedExampleCard
              parallelProblem={session.currentProblem.parallelProblem}
              onReturnToOriginal={handleReturnToOriginal}
              isActive={isParallelMode}
            />
          )}

          {/* Answer Input Area */}
          <div className="p-4 lg:p-6 flex-1 flex flex-col justify-between">
            {/* Thinking Scratchpad */}
            <div className="mb-4">
              <label htmlFor="scratchpad" className="block text-xs font-medium mb-1" style={{ color: 'var(--text-tertiary)' }}>
                Thinking Space (optional)
              </label>
              <textarea
                id="scratchpad"
                className="w-full min-h-[80px] p-3 rounded-lg border font-mono text-sm resize-y"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-default)',
                  color: 'var(--text-primary)',
                }}
                placeholder="Jot down your thoughts, calculations, or sketches here..."
                aria-describedby="scratchpad-hint"
              />
              <p id="scratchpad-hint" className="text-xs mt-1" style={{ color: 'var(--text-tertiary)' }}>
                This space is private — only you can see it.
              </p>
            </div>

            {/* Answer Input */}
            <div className="mb-4">
              <label htmlFor="answer-input" className="block text-xs font-medium mb-1" style={{ color: 'var(--text-tertiary)' }}>
                Your Answer
              </label>
              <div className="flex flex-col gap-2">
                <textarea
                  ref={answerInputRef}
                  id="answer-input"
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSubmitAttempt();
                    }
                  }}
                  className="min-h-[60px] p-3 rounded-lg border font-mono text-lg resize-y"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: verificationStatus === 'verified_correct' ? 'var(--color-success)' : 
                                 verificationStatus === 'verified_incorrect' ? 'var(--color-error)' :
                                 'var(--border-default)',
                    color: 'var(--text-primary)',
                  }}
                  placeholder={isTransferCheck ? "Enter your answer for the transfer check..." : "Type your answer here..."}
                  disabled={isLoading || !canSubmit || session.state === 'SESSION_COMPLETE'}
                  aria-describedby="answer-hint"
                  spellCheck={false}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                />
                <div className="flex items-center gap-2 flex-wrap" id="answer-hint">
                  <InlineMathSymbolKeypad
                    onInsertSymbol={handleInsertSymbol}
                    disabled={isLoading || !canSubmit}
                    symbols={['+', '−', '×', '÷', '^', '/', '(', ')', '=', '√']}
                    ariaLabel="Math symbols for answer input"
                  />
                  {verificationStatus === 'pending_verification' && (
                    <span className="text-xs flex items-center gap-1" style={{ color: 'var(--text-tertiary)' }} data-loading-indicator="true">
                      <svg className="w-3.5 h-3.5 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Verifying...
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Verification Banner */}
            <VerificationBanner
              status={verificationStatus}
              feedback={verificationFeedback}
              canonicalForm={canonicalForm}
              expectedCanonical={expectedCanonical}
              onRetry={onRetryVerification}
            />

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 mt-4 pt-4 border-t" style={{ borderColor: 'var(--border-default)' }}>
              <button
                onClick={handleSubmitAttempt}
                disabled={!answer.trim() || isLoading || !canSubmit || session.state === 'SESSION_COMPLETE'}
                className="flex-1 px-4 py-3 rounded-lg font-medium text-base transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2"
                style={{
                  backgroundColor: 'var(--color-primary)',
                  color: 'white',
                  opacity: (!answer.trim() || isLoading || !canSubmit || session.state === 'SESSION_COMPLETE') ? 0.5 : 1,
                }}
              >
                {session.state === 'TRANSFER_CHECK' ? 'Submit Transfer Check' : 'Check My Answer'}
              </button>
              
              {canRequestHint && (
                <button
                  onClick={handleRequestHint}
                  disabled={isLoading}
                  className="flex-1 px-4 py-3 rounded-lg font-medium text-base transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 border"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-primary)',
                    borderColor: 'var(--border-default)',
                    opacity: isLoading ? 0.5 : 1,
                  }}
                >
                  Next Hint
                </button>
              )}
              
              {canRequestParallel && !isParallelMode && !isReturnMode && (
                <button
                  onClick={handleRequestParallelExample}
                  disabled={isLoading}
                  className="flex-1 px-4 py-3 rounded-lg font-medium text-base transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 border"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-primary)',
                    borderColor: 'var(--color-stage-parallel)40',
                    opacity: isLoading ? 0.5 : 1,
                  }}
                >
                  <svg className="w-4 h-4 inline mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                  Practice Similar
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Socratic Coach Pane (40% desktop, hidden mobile by default) */}
        <aside className="hidden lg:flex lg:w-2/5 flex flex-col border-l" style={{ borderColor: 'var(--border-default)', backgroundColor: 'var(--bg-elevated)' }}>
          {/* Hint History */}
          <div className="p-4 border-b flex-shrink-0" style={{ borderColor: 'var(--border-default)' }}>
            <h3 className="font-medium text-sm mb-3" style={{ color: 'var(--text-secondary)' }}>
              Hint History
            </h3>
            {hints.length === 0 ? (
              <p className="text-sm" style={{ color: 'var(--text-tertiary)' }}>
                No hints yet. Click "Next Hint" when you need guidance.
              </p>
            ) : (
              <div className="space-y-2 max-h-[200px] overflow-y-auto">
                {hints.slice().reverse().map((hint) => (
                  <div
                    key={hint.id}
                    className="p-3 rounded-lg text-sm border"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: hint.isFallback ? 'var(--color-warning)40' : 'var(--border-default)',
                      borderWidth: hint.isFallback ? '2px' : '1px',
                    }}
                  >
                    <div className="flex items-start gap-2">
                      <span className="font-medium text-xs uppercase tracking-wide flex-shrink-0" style={{ color: 'var(--text-tertiary)' }}>
                        {hint.level.replace('HINT_', 'Hint ').replace('_', ' ')}
                      </span>
                      <span className="flex-1" style={{ color: 'var(--text-primary)' }}>
                        {hint.content}
                      </span>
                      {hint.isFallback && (
                        <span className="text-xs px-1.5 py-0.5 rounded" style={{ backgroundColor: 'var(--color-warning)15', color: 'var(--color-warning)' }}>
                          Fallback
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Ask Coach */}
          <div className="p-4 border-b flex-shrink-0" style={{ borderColor: 'var(--border-default)' }}>
            <h3 className="font-medium text-sm mb-3" style={{ color: 'var(--text-secondary)' }}>
              Ask Coach
            </h3>
            <div className="flex flex-col gap-2">
              <textarea
                ref={coachInputRef}
                value={coachMessage}
                onChange={(e) => setCoachMessage(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                    e.preventDefault();
                    handleAskCoach();
                  }
                }}
                className="min-h-[80px] p-3 rounded-lg border text-sm resize-y"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-default)',
                  color: 'var(--text-primary)',
                }}
                placeholder="Ask a clarifying question about the problem..."
                disabled={isCoachStreaming || isLoading}
                aria-describedby="coach-hint"
              />
              <div className="flex items-center justify-between">
                <p id="coach-hint" className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
                  Press Ctrl+Enter (Cmd+Enter on Mac) to send
                </p>
                <button
                  onClick={handleAskCoach}
                  disabled={!coachMessage.trim() || isCoachStreaming || isLoading}
                  className="px-3 py-1.5 rounded-lg text-sm font-medium transition-colors"
                  style={{
                    backgroundColor: 'var(--color-primary)',
                    color: 'white',
                    opacity: (!coachMessage.trim() || isCoachStreaming || isLoading) ? 0.5 : 1,
                  }}
                >
                  {isCoachStreaming ? 'Thinking...' : 'Ask'}
                </button>
              </div>
            </div>
          </div>

          {/* Coach Response */}
          {coachResponse && (
            <div className="p-4 flex-1 overflow-y-auto">
              <h3 className="font-medium text-sm mb-3" style={{ color: 'var(--text-secondary)' }}>
                Coach Response
              </h3>
              <div className="prose prose-sm max-w-none" style={{ color: 'var(--text-primary)' }}>
                <p className="whitespace-pre-wrap">{coachResponse}</p>
              </div>
            </div>
          )}

          {/* Streaming indicator */}
          {isCoachStreaming && !coachResponse && (
            <div className="p-4 border-t" style={{ borderColor: 'var(--border-default)' }}>
              <div className="flex items-center gap-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
                <svg className="w-4 h-4 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Coach is thinking...
              </div>
            </div>
          )}
        </aside>
      </main>

      {/* Session Complete Overlay */}
      {session.state === 'SESSION_COMPLETE' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="max-w-md w-full p-8 rounded-xl text-center" style={{ backgroundColor: 'var(--bg-elevated)' }}>
            <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4" style={{ backgroundColor: 'var(--color-success)15', color: 'var(--color-success)' }}>
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h2 className="text-2xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>
              Session Complete!
            </h2>
            <p className="mb-6" style={{ color: 'var(--text-secondary)' }}>
              You've mastered this concept. Great work!
            </p>
            <button
              className="px-6 py-3 rounded-lg font-medium transition-colors"
              style={{ backgroundColor: 'var(--color-primary)', color: 'white' }}
            >
              Continue Learning
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
