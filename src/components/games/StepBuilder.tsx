"use client";

import React, { useState, useCallback, useRef } from 'react';
import { GameRoundWrapper } from './GameRoundWrapper';
import { InlineMathSymbolKeypad } from '@/components/homework';

export interface StepBuilderProps {
  round: {
    conceptId: string;
    gradeLevel: string;
    difficulty: string;
    payload: {
      problem: string;
      expectedSteps: string[];
      stepHints?: string[];
    };
  };
  isActiveSolving: boolean;
  onSubmit: (steps: string[], idempotencyKey: string) => Promise<void>;
  onRequestHint: () => Promise<void>;
  isLoading: boolean;
  verificationStatus: 'pending_verification' | 'verified_correct' | 'verified_incorrect' | 'syntax_error' | 'unverified_manual_review' | 'verification_unavailable';
  verificationFeedback?: string;
  canonicalForm?: string;
  expectedCanonical?: string;
  onRetryVerification: () => Promise<void>;
}

export function StepBuilder({
  round,
  isActiveSolving,
  onSubmit,
  onRequestHint,
  isLoading,
  verificationStatus,
  verificationFeedback,
  canonicalForm,
  expectedCanonical,
  onRetryVerification,
}: StepBuilderProps) {
  const [steps, setSteps] = useState<string[]>(() => 
    round.payload.expectedSteps.map(() => '')
  );
  const [hintsUsed, setHintsUsed] = useState(0);
  const [showHints, setShowHints] = useState(false);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const idempotencyKeyRef = useRef(`ik_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`);

  const generateIdempotencyKey = useCallback(() => {
    return `ik_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }, []);

  const handleInsertSymbol = useCallback((symbol: string) => {
    setSteps(prev => {
      const newSteps = [...prev];
      const step = newSteps[currentStepIndex];
      const textarea = document.activeElement as HTMLTextAreaElement | null;
      if (textarea) {
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        newSteps[currentStepIndex] = step.slice(0, start) + symbol + step.slice(end);
        requestAnimationFrame(() => {
          textarea.setSelectionRange(start + symbol.length, start + symbol.length);
        });
      } else {
        newSteps[currentStepIndex] = step + symbol;
      }
      return newSteps;
    });
  }, [currentStepIndex]);

  const handleStepChange = useCallback((index: number, value: string) => {
    setSteps(prev => {
      const newSteps = [...prev];
      newSteps[index] = value;
      return newSteps;
    });
  }, []);

  const handleAddStep = useCallback(() => {
    if (steps.length < 10) {
      setSteps(prev => [...prev, '']);
      setCurrentStepIndex(prev => prev + 1);
    }
  }, [steps.length]);

  const handleRemoveStep = useCallback((index: number) => {
    if (steps.length > 2) {
      setSteps(prev => prev.filter((_, i) => i !== index));
      setCurrentStepIndex(prev => Math.min(prev, steps.length - 2));
    }
  }, [steps.length]);

  const handleReorderStep = useCallback((fromIndex: number, toIndex: number) => {
    setSteps(prev => {
      const newSteps = [...prev];
      const [removed] = newSteps.splice(fromIndex, 1);
      newSteps.splice(toIndex, 0, removed);
      return newSteps;
    });
  }, []);

  const handleSubmit = async () => {
    if (steps.every(s => !s.trim()) || isLoading) return;
    
    const key = generateIdempotencyKey();
    idempotencyKeyRef.current = key;
    
    if (typeof window !== 'undefined') {
      const recoveryKey = `mt:recovery:${round.conceptId}:${Date.now()}:${key}`;
      localStorage.setItem(recoveryKey, JSON.stringify({
        steps: steps.map(s => s.trim()),
        timestamp: Date.now(),
        conceptId: round.conceptId,
      }));
    }
    
    await onSubmit(steps.map(s => s.trim()), key);
  };

  const handleRequestHint = async () => {
    if (isLoading) return;
    setHintsUsed(prev => prev + 1);
    setShowHints(true);
    await onRequestHint();
  };

  const allStepsFilled = steps.every(s => s.trim().length > 0);
  const canSubmit = allStepsFilled && !isLoading;

  return (
    <GameRoundWrapper isActiveSolving={isActiveSolving} className="flex-1 flex flex-col">
      {/* Problem Prompt */}
      <div className="p-4 lg:p-6 border-b flex-shrink-0" style={{ borderColor: 'var(--border-default)', backgroundColor: 'var(--bg-elevated)' }}>
        <div className="prose max-w-none" style={{ color: 'var(--text-primary)' }}>
          <p className="text-lg leading-relaxed whitespace-pre-wrap">{round.payload.problem}</p>
        </div>
      </div>

      {/* Step Construction Area */}
      <div className="flex-1 flex flex-col p-4 lg:p-6 overflow-y-auto">
        <div className="mb-4">
          <label className="block text-xs font-medium mb-2" style={{ color: 'var(--text-tertiary)' }}>
            Build Your Solution Step by Step
          </label>
          <div className="space-y-2" style={{ maxHeight: '400px', overflowY: 'auto' }}>
            {steps.map((step, index) => (
              <div
                key={index}
                className="flex items-start gap-3 p-3 rounded-lg border transition-colors"
                style={{
                  backgroundColor: index === currentStepIndex ? 'var(--bg-surface)' : 'var(--bg-primary)',
                  borderColor: index === currentStepIndex ? 'var(--color-primary)' : 'var(--border-default)',
                  borderWidth: index === currentStepIndex ? '2px' : '1px',
                }}
              >
                <div className="flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-full text-sm font-medium flex-shrink-0"
                     style={{ backgroundColor: 'var(--color-primary)', color: 'white' }}>
                  {index + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <textarea
                    value={step}
                    onChange={(e) => handleStepChange(index, e.target.value)}
                    onFocus={() => setCurrentStepIndex(index)}
                    className="w-full min-h-[50px] p-2 rounded border font-mono text-sm resize-y"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-default)',
                      color: 'var(--text-primary)',
                    }}
                    placeholder={`Step ${index + 1}`}
                    disabled={isLoading}
                    spellCheck={false}
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="off"
                  />
                  {round.payload.stepHints?.[index] && showHints && (
                    <p className="text-xs mt-1" style={{ color: 'var(--color-stage-hint)' }}>
                      💡 {round.payload.stepHints[index]}
                    </p>
                  )}
                </div>
                <div className="flex flex-col gap-1">
                  {index > 0 && (
                    <button
                      onClick={() => handleReorderStep(index, index - 1)}
                      className="p-1 rounded hover:bg-opacity-10 transition-colors"
                      style={{ color: 'var(--text-secondary)' }}
                      disabled={isLoading}
                      aria-label="Move step up"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
                      </svg>
                    </button>
                  )}
                  {index < steps.length - 1 && (
                    <button
                      onClick={() => handleReorderStep(index, index + 1)}
                      className="p-1 rounded hover:bg-opacity-10 transition-colors"
                      style={{ color: 'var(--text-secondary)' }}
                      disabled={isLoading}
                      aria-label="Move step down"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V5" />
                      </svg>
                    </button>
                  )}
                  {steps.length > 2 && (
                    <button
                      onClick={() => handleRemoveStep(index)}
                      className="p-1 rounded hover:bg-opacity-10 transition-colors"
                      style={{ color: 'var(--text-tertiary)' }}
                      disabled={isLoading}
                      aria-label="Remove step"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
          <div className="flex gap-2 mt-3">
            <button
              onClick={handleAddStep}
              disabled={isLoading || steps.length >= 10}
              className="px-3 py-1.5 rounded-lg text-sm font-medium transition-colors border"
              style={{
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                borderColor: 'var(--border-default)',
                opacity: isLoading || steps.length >= 10 ? 0.5 : 1,
              }}
            >
              + Add Step
            </button>
          </div>
        </div>

        {/* Math Symbol Keypad */}
        <div className="mb-4">
          <InlineMathSymbolKeypad
            onInsertSymbol={handleInsertSymbol}
            disabled={isLoading}
            symbols={['+', '−', '×', '÷', '^', '/', '(', ')', '=', '√']}
            ariaLabel="Math symbols for step input"
          />
        </div>

        {/* Verification Feedback with aria-live */}
        {verificationStatus !== 'pending_verification' && verificationStatus !== 'unverified_manual_review' && (
          <div 
            className="mb-4 p-3 rounded-lg border text-sm"
            role="status"
            aria-live="polite"
            aria-atomic="true"
            style={{
              backgroundColor: verificationStatus === 'verified_correct' 
                ? 'var(--color-success)10' 
                : verificationStatus === 'verified_incorrect' 
                  ? 'var(--color-error)10' 
                  : 'var(--color-warning)10',
              borderColor: verificationStatus === 'verified_correct' 
                ? 'var(--color-success)' 
                : verificationStatus === 'verified_incorrect' 
                  ? 'var(--color-error)' 
                  : 'var(--color-warning)',
              color: 'var(--text-primary)',
            }}
          >
            {verificationFeedback || (
              verificationStatus === 'verified_correct' ? 'Correct! Well done.' :
              verificationStatus === 'verified_incorrect' ? 'Not quite right. Try again.' :
              'Verification complete.'
            )}
            {canonicalForm && expectedCanonical && (
              <div className="mt-2 text-xs font-mono" style={{ color: 'var(--text-secondary)' }}>
                <span>Your answer: {canonicalForm}</span>
                <span className="ml-2">Expected: {expectedCanonical}</span>
              </div>
            )}
          </div>
        )}

        {verificationStatus === 'pending_verification' && (
          <div className="mb-4 flex items-center gap-2 text-sm" style={{ color: 'var(--text-tertiary)' }} data-loading-indicator="true">
            <svg className="w-4 h-4 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            Verifying your steps...
          </div>
        )}

        {verificationStatus === 'verification_unavailable' && (
          <button
            onClick={onRetryVerification}
            className="mb-4 px-4 py-2 rounded-lg text-sm font-medium transition-colors"
            style={{ backgroundColor: 'var(--color-primary)', color: 'white' }}
          >
            Retry Verification
          </button>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 mt-auto pt-4 border-t" style={{ borderColor: 'var(--border-default)' }}>
          <button
            onClick={handleSubmit}
            disabled={!canSubmit}
            className="flex-1 px-4 py-3 rounded-lg font-medium text-base transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2"
            style={{
              backgroundColor: 'var(--color-primary)',
              color: 'white',
              opacity: !canSubmit ? 0.5 : 1,
            }}
          >
            Check My Steps
          </button>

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
            Next Hint ({hintsUsed})
          </button>
        </div>
      </div>
    </GameRoundWrapper>
  );
}
