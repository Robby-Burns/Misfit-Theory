"use client";

import React, { useState, useCallback, useRef, useEffect } from 'react';
import { GameRoundWrapper } from './GameRoundWrapper';
import { InlineMathSymbolKeypad } from '@/components/homework';

export interface ConceptMatcherProps {
  round: {
    conceptId: string;
    gradeLevel: string;
    difficulty: string;
    payload: {
      concept: string;
      pairs: Array<{ left: string; right: string }>;
      distractors?: string[];
    };
  };
  isActiveSolving: boolean;
  onSubmit: (matches: Array<{ left: string; right: string }>, idempotencyKey: string) => Promise<void>;
  onRequestHint: () => Promise<void>;
  isLoading: boolean;
  verificationStatus: 'pending_verification' | 'verified_correct' | 'verified_incorrect' | 'syntax_error' | 'unverified_manual_review' | 'verification_unavailable';
  verificationFeedback?: string;
  canonicalForm?: string;
  expectedCanonical?: string;
  onRetryVerification: () => Promise<void>;
}

export function ConceptMatcher({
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
}: ConceptMatcherProps) {
  const [matches, setMatches] = useState<Record<string, string>>({});
  const [hintsUsed, setHintsUsed] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [revealedAnswers, setRevealedAnswers] = useState(false);
  const [draggedItem, setDraggedItem] = useState<{ side: 'left' | 'right'; value: string } | null>(null);
  const idempotencyKeyRef = useRef(`ik_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`);

  const generateIdempotencyKey = useCallback(() => {
    return `ik_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }, []);

  // Prepare left and right items (shuffled)
  const leftItems = useRef(round.payload.pairs.map(p => p.left));
  const rightItems = useRef([...round.payload.pairs.map(p => p.right), ...(round.payload.distractors || [])].sort(() => Math.random() - 0.5));

  const handleDragStart = useCallback((side: 'left' | 'right', value: string) => {
    if (isLoading) return;
    setDraggedItem({ side, value });
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
  }, []);

  const handleDrop = useCallback((targetSide: 'left' | 'right', targetValue: string) => {
    if (!draggedItem || isLoading) return;
    
    // Don't allow dropping on same side
    if (draggedItem.side === targetSide) return;
    
    setMatches(prev => {
      const newMatches = { ...prev };
      
      // Remove any existing match for the dragged item
      if (draggedItem.side === 'left') {
        // Dragged from left to right
        Object.keys(newMatches).forEach(key => {
          if (newMatches[key] === draggedItem.value) {
            delete newMatches[key];
          }
        });
        newMatches[draggedItem.value] = targetValue;
      } else {
        // Dragged from right to left
        Object.keys(newMatches).forEach(key => {
          if (key === draggedItem.value) {
            delete newMatches[key];
          }
        });
        newMatches[targetValue] = draggedItem.value;
      }
      
      return newMatches;
    });
    
    setDraggedItem(null);
  }, [draggedItem, isLoading]);

  const handleClearMatch = useCallback((leftValue: string) => {
    setMatches(prev => {
      const newMatches = { ...prev };
      delete newMatches[leftValue];
      return newMatches;
    });
  }, []);

  const handleSubmit = async () => {
    const matchArray = Object.entries(matches).map(([left, right]) => ({ left, right }));
    if (matchArray.length === 0 || isLoading) return;

    const key = generateIdempotencyKey();
    idempotencyKeyRef.current = key;

    if (typeof window !== 'undefined') {
      const recoveryKey = `mt:recovery:${round.conceptId}:${Date.now()}:${key}`;
      localStorage.setItem(recoveryKey, JSON.stringify({
        matches: matchArray,
        timestamp: Date.now(),
        conceptId: round.conceptId,
      }));
    }

    await onSubmit(matchArray, key);
  };

  const handleRequestHint = async () => {
    if (isLoading) return;
    setHintsUsed(prev => prev + 1);
    setShowHint(true);
    await onRequestHint();
  };

  const handleRevealAnswers = () => {
    setRevealedAnswers(true);
  };

  const allMatched = round.payload.pairs.every(p => matches[p.left] !== undefined);
  const canSubmit = allMatched && !isLoading;

  // Calculate correct matches for verification display
  const correctMatches = new Map(round.payload.pairs.map(p => [p.left, p.right]));
  const userMatches = new Map(Object.entries(matches));

  return (
    <GameRoundWrapper isActiveSolving={isActiveSolving} className="flex-1 flex flex-col">
      {/* Problem Prompt */}
      <div className="p-4 lg:p-6 border-b flex-shrink-0" style={{ borderColor: 'var(--border-default)', backgroundColor: 'var(--bg-elevated)' }}>
        <div className="prose max-w-none" style={{ color: 'var(--text-primary)' }}>
          <p className="text-lg leading-relaxed whitespace-pre-wrap">
            Match each item on the left with its correct counterpart on the right.
          </p>
          <p className="mt-2 font-medium" style={{ color: 'var(--text-secondary)' }}>
            Concept: {round.payload.concept}
          </p>
        </div>
      </div>

      {/* Matching Area */}
      <div className="flex-1 flex flex-col p-4 lg:p-6 overflow-y-auto">
        <div className="mb-4 grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left Column */}
          <div>
            <label className="block text-xs font-medium mb-2" style={{ color: 'var(--text-tertiary)' }}>
              Concepts / Definitions
            </label>
            <div className="space-y-2" style={{ maxHeight: '400px', overflowY: 'auto' }}>
              {leftItems.current.map((item, index) => {
                const matchedRight = matches[item];
                const isCorrect = matchedRight && correctMatches.get(item) === matchedRight;
                const isIncorrect = matchedRight && correctMatches.get(item) !== matchedRight;
                
                return (
                  <div
                    key={index}
                    draggable={!isLoading && !revealedAnswers}
                    onDragStart={(e) => handleDragStart('left', item)}
                    onDragOver={handleDragOver}
                    onDrop={(e) => { e.preventDefault(); handleDrop('left', item); }}
                    className={`p-3 rounded-lg border transition-all cursor-grab ${
                      matchedRight ? 'ring-2' : ''
                    }`}
                    style={{
                      backgroundColor: 'var(--bg-primary)',
                      borderColor: isCorrect ? 'var(--color-success)' 
                        : isIncorrect ? 'var(--color-error)' 
                        : matchedRight ? 'var(--color-primary)' 
                        : 'var(--border-default)',
                      borderWidth: matchedRight ? '2px' : '1px',
                      opacity: revealedAnswers && !matchedRight ? 0.5 : 1,
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex-shrink-0 w-6 h-6 flex items-center justify-center rounded text-xs font-medium"
                            style={{ backgroundColor: 'var(--color-primary)15', color: 'var(--color-primary)' }}>
                        {index + 1}
                      </span>
                      <div className="flex-1 min-w-0 font-mono text-sm whitespace-pre-wrap" style={{ color: 'var(--text-primary)' }}>
                        {item}
                      </div>
                      {matchedRight && (
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono px-2 py-1 rounded" 
                                style={{ 
                                  backgroundColor: isCorrect ? 'var(--color-success)15' : 'var(--color-error)15',
                                  color: isCorrect ? 'var(--color-success)' : 'var(--color-error)',
                                }}>
                            ↔ {matchedRight}
                          </span>
                          <button
                            onClick={() => handleClearMatch(item)}
                            className="p-1 rounded hover:bg-opacity-10"
                            style={{ color: 'var(--text-tertiary)' }}
                            disabled={isLoading || revealedAnswers}
                            aria-label="Remove match"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column */}
          <div>
            <label className="block text-xs font-medium mb-2" style={{ color: 'var(--text-tertiary)' }}>
              Representations / Answers
            </label>
            <div className="space-y-2" style={{ maxHeight: '400px', overflowY: 'auto' }}>
              {rightItems.current.map((item, index) => {
                const matchedLeft = Object.entries(matches).find(([, right]) => right === item)?.[0];
                const isCorrect = matchedLeft && correctMatches.get(matchedLeft) === item;
                const isIncorrect = matchedLeft && correctMatches.get(matchedLeft) !== item;
                
                return (
                  <div
                    key={index}
                    draggable={!isLoading && !revealedAnswers}
                    onDragStart={(e) => handleDragStart('right', item)}
                    onDragOver={handleDragOver}
                    onDrop={(e) => { e.preventDefault(); handleDrop('right', item); }}
                    className={`p-3 rounded-lg border transition-all cursor-grab ${
                      matchedLeft ? 'ring-2' : ''
                    }`}
                    style={{
                      backgroundColor: 'var(--bg-primary)',
                      borderColor: isCorrect ? 'var(--color-success)' 
                        : isIncorrect ? 'var(--color-error)' 
                        : matchedLeft ? 'var(--color-primary)' 
                        : 'var(--border-default)',
                      borderWidth: matchedLeft ? '2px' : '1px',
                      opacity: revealedAnswers && !matchedLeft ? 0.5 : 1,
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex-shrink-0 w-6 h-6 flex items-center justify-center rounded text-xs font-medium"
                            style={{ backgroundColor: 'var(--color-stage-practice)15', color: 'var(--color-stage-practice)' }}>
                        {String.fromCharCode(65 + index)}
                      </span>
                      <div className="flex-1 min-w-0 font-mono text-sm whitespace-pre-wrap" style={{ color: 'var(--text-primary)' }}>
                        {item}
                      </div>
                      {matchedLeft && (
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono px-2 py-1 rounded"
                                style={{ 
                                  backgroundColor: isCorrect ? 'var(--color-success)15' : 'var(--color-error)15',
                                  color: isCorrect ? 'var(--color-success)' : 'var(--color-error)',
                                }}>
                            {matchedLeft} ↔
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Hint Area */}
        {showHint && (
          <div className="mb-4 p-3 rounded-lg text-sm" style={{ backgroundColor: 'var(--color-stage-hint)15', borderColor: 'var(--color-stage-hint)', borderWidth: '1px' }}>
            <div className="flex items-center gap-2">
              <span style={{ color: 'var(--color-stage-hint)' }}>💡 Hint:</span>
              <span style={{ color: 'var(--text-primary)' }}>
                Look for direct relationships: definitions match terms, equations match solutions, diagrams match descriptions.
              </span>
            </div>
          </div>
        )}

        {/* Verification Feedback */}
        {verificationStatus !== 'pending_verification' && verificationStatus !== 'unverified_manual_review' && (
          <div className="mb-4 p-3 rounded-lg border text-sm"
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
                ? 'Perfect! All matches are correct.' 
                : verificationStatus === 'verified_incorrect' 
                  ? 'Some matches are incorrect. Review and try again.' 
                  : 'Verification complete.'
            )}
            {revealedAnswers && (
              <div className="mt-2 space-y-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                <strong>Correct matches:</strong>
                {round.payload.pairs.map((p, i) => (
                  <div key={i} className="font-mono">
                    {p.left} ↔ {p.right}
                  </div>
                ))}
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
            Verifying your matches...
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
            Submit Matches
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

          {!revealedAnswers && verificationStatus === 'verified_incorrect' && (
            <button
              onClick={handleRevealAnswers}
              className="flex-1 px-4 py-3 rounded-lg font-medium text-base transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 border"
              style={{
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--color-error)',
                borderColor: 'var(--color-error)',
              }}
            >
              Reveal Answers
            </button>
          )}
        </div>
      </div>
    </GameRoundWrapper>
  );
}
