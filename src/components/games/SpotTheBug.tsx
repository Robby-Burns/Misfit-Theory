"use client";

import React, { useState, useCallback, useRef } from 'react';
import { GameRoundWrapper } from './GameRoundWrapper';

export interface SpotTheBugProps {
  round: {
    conceptId: string;
    gradeLevel: string;
    difficulty: string;
    payload: {
      problem: string;
      correctSteps: string[];
      buggyStepIndex: number;
      buggyStep: string;
      bugType: 'arithmetic' | 'sign' | 'operation' | 'logic' | 'unit';
    };
  };
  isActiveSolving: boolean;
  onSubmit: (buggyStepIndex: number, idempotencyKey: string) => Promise<void>;
  onRequestHint: () => Promise<void>;
  isLoading: boolean;
  verificationStatus: 'pending_verification' | 'verified_correct' | 'verified_incorrect' | 'syntax_error' | 'unverified_manual_review' | 'verification_unavailable';
  verificationFeedback?: string;
  _canonicalForm?: string;
  _expectedCanonical?: string;
  onRetryVerification: () => Promise<void>;
}

export function SpotTheBug({
  round,
  isActiveSolving,
  onSubmit,
  onRequestHint,
  isLoading,
  verificationStatus,
  verificationFeedback,
  _canonicalForm,
  _expectedCanonical,
  onRetryVerification,
}: SpotTheBugProps) {
  const [selectedStepIndex, setSelectedStepIndex] = useState<number | null>(null);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [revealedBug, setRevealedBug] = useState(false);
  const idempotencyKeyRef = useRef(`ik_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`);

  const generateIdempotencyKey = useCallback(() => {
    return `ik_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }, []);

  const handleSubmit = async () => {
    if (selectedStepIndex === null || isLoading) return;
    
    const key = generateIdempotencyKey();
    idempotencyKeyRef.current = key;
    
    if (typeof window !== 'undefined') {
      const recoveryKey = `mt:recovery:${round.conceptId}:${Date.now()}:${key}`;
      localStorage.setItem(recoveryKey, JSON.stringify({
        selectedStepIndex,
        timestamp: Date.now(),
        conceptId: round.conceptId,
      }));
    }
    
    await onSubmit(selectedStepIndex, key);
  };

  const handleRequestHint = async () => {
    if (isLoading) return;
    setHintsUsed(prev => prev + 1);
    setShowHint(true);
    await onRequestHint();
  };

  const handleRevealBug = () => {
    setRevealedBug(true);
  };

  const isCorrect = selectedStepIndex === round.payload.buggyStepIndex;
  const canSubmit = selectedStepIndex !== null && !isLoading;

  // Generate display steps (with bug injected)
  const displaySteps = round.payload.correctSteps.map((step, index) => 
    index === round.payload.buggyStepIndex ? round.payload.buggyStep : step
  );

  return (
    <GameRoundWrapper isActiveSolving={isActiveSolving} className="flex-1 flex flex-col">
      {/* Problem Prompt */}
      <div className="p-4 lg:p-6 border-b flex-shrink-0" style={{ borderColor: 'var(--border-default)', backgroundColor: 'var(--bg-elevated)' }}>
        <div className="prose max-w-none" style={{ color: 'var(--text-primary)' }}>
          <p className="text-lg leading-relaxed whitespace-pre-wrap">{round.payload.problem}</p>
        </div>
        <div className="mt-3 p-3 rounded-lg text-sm" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-default)', borderWidth: '1px' }}>
          <span className="font-medium" style={{ color: 'var(--text-secondary)' }}>Spot the Bug:</span>
          <span className="ml-2" style={{ color: 'var(--text-primary)' }}>
            One step in the solution below contains an error. Find it!
          </span>
        </div>
      </div>

      {/* Step Sequence with Bug */}
      <div className="flex-1 flex flex-col p-4 lg:p-6 overflow-y-auto">
        <div className="mb-4">
          <label className="block text-xs font-medium mb-2" style={{ color: 'var(--text-tertiary)' }}>
            Review Each Step Carefully
          </label>
          <div className="space-y-3" style={{ maxHeight: '400px', overflowY: 'auto' }}>
            {displaySteps.map((step, index) => (
              <button
                key={index}
                onClick={() => !isLoading && setSelectedStepIndex(index)}
                onKeyDown={(e) => {
                  if (isLoading || revealedBug) return;
                  if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    setSelectedStepIndex(i => Math.min((i ?? -1) + 1, displaySteps.length - 1));
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    setSelectedStepIndex(i => Math.max((i ?? displaySteps.length) - 1, 0));
                  } else if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    // Already handled by onClick via keyboard
                  }
                }}
                tabIndex={0}
                role="radio"
                aria-checked={selectedStepIndex === index}
                aria-label={`Step ${index + 1}: ${step}`}
                className={`w-full text-left p-4 rounded-lg border transition-all ${
                  selectedStepIndex === index 
                    ? 'ring-2' 
                    : ''
                }`}
                style={{
                  backgroundColor: selectedStepIndex === index ? 'var(--bg-surface)' : 'var(--bg-primary)',
                  borderColor: selectedStepIndex === index 
                    ? 'var(--color-primary)' 
                    : revealedBug && index === round.payload.buggyStepIndex
                      ? 'var(--color-error)'
                      : revealedBug && selectedStepIndex === index && !isCorrect
                        ? 'var(--color-error)'
                        : 'var(--border-default)',
                  borderWidth: selectedStepIndex === index ? '2px' : '1px',
                }}
                disabled={isLoading || revealedBug}
              >
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-full text-sm font-medium"
                       style={{ 
                         backgroundColor: revealedBug && index === round.payload.buggyStepIndex 
                           ? 'var(--color-error)' 
                           : 'var(--color-primary)', 
                         color: 'white' 
                       }}>
                    {index + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-mono text-sm whitespace-pre-wrap" style={{ color: 'var(--text-primary)' }}>
                      {step}
                    </div>
                    {revealedBug && index === round.payload.buggyStepIndex && (
                      <div className="mt-2 text-xs font-medium" style={{ color: 'var(--color-error)' }}>
                        ⚠ Bug found! This step has a {round.payload.bugType} error.
                      </div>
                    )}
                    {revealedBug && selectedStepIndex === index && index !== round.payload.buggyStepIndex && (
                      <div className="mt-2 text-xs font-medium" style={{ color: 'var(--color-warning)' }}>
                        This step is actually correct.
                      </div>
                    )}
                  </div>
                  {selectedStepIndex === index && (
                    <svg className="w-5 h-5 flex-shrink-0" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true" style={{ color: 'var(--color-primary)' }}>
                      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
                    </svg>
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Hint Area */}
        {showHint && round.payload.bugType && (
          <div className="mb-4 p-3 rounded-lg text-sm" style={{ backgroundColor: 'var(--color-stage-hint)15', borderColor: 'var(--color-stage-hint)', borderWidth: '1px' }}>
            <div className="flex items-center gap-2">
              <span style={{ color: 'var(--color-stage-hint)' }}>💡 Hint:</span>
              <span style={{ color: 'var(--text-primary)' }}>
                The bug is a <strong>{round.payload.bugType}</strong> error. Look for incorrect calculations, wrong signs, or wrong operations.
              </span>
            </div>
          </div>
        )}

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
              verificationStatus === 'verified_correct' 
                ? `Correct! You found the ${round.payload.bugType} bug in step ${round.payload.buggyStepIndex + 1}.` 
                : verificationStatus === 'verified_incorrect' 
                  ? 'That step is not the buggy one. Look more carefully!'
                  : 'Verification complete.'
            )}
            {revealedBug && (
              <div className="mt-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
                The bug was in step {round.payload.buggyStepIndex + 1}: {round.payload.buggyStep}
                <br />
                Correct step: {round.payload.correctSteps[round.payload.buggyStepIndex]}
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
            Verifying your selection...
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
            Submit Bug Location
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

          {!revealedBug && verificationStatus === 'verified_incorrect' && (
            <button
              onClick={handleRevealBug}
              className="flex-1 px-4 py-3 rounded-lg font-medium text-base transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 border"
              style={{
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--color-error)',
                borderColor: 'var(--color-error)',
              }}
            >
              Reveal Bug
            </button>
          )}
        </div>
      </div>
    </GameRoundWrapper>
  );
}
