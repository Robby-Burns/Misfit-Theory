"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { StepBuilder } from '@/components/games/StepBuilder';
import { SpotTheBug } from '@/components/games/SpotTheBug';
import { ConceptMatcher } from '@/components/games/ConceptMatcher';
import { GameRoundWrapper } from '@/components/games/GameRoundWrapper';
import type { TutorSession, VerificationStatus } from '@/components/workspace/LearningWorkspace';
import type { GameRound } from '@/lib/content/schemas';

type GameType = 'step_builder' | 'spot_the_bug' | 'concept_matcher';

interface GamePageProps {
  params: Promise<{ conceptId: string }>;
}

export default function GamePage({ params }: GamePageProps) {
  const [conceptId, setConceptId] = useState<string>('');
  const [gameType, setGameType] = useState<GameType>('step_builder');
  const [round, setRound] = useState<GameRound | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [verificationStatus, setVerificationStatus] = useState<VerificationStatus>('pending_verification');
  const [verificationFeedback, setVerificationFeedback] = useState<string | undefined>(undefined);
  const [canonicalForm, setCanonicalForm] = useState<string | undefined>(undefined);
  const [expectedCanonical, setExpectedCanonical] = useState<string | undefined>(undefined);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [workspaceSession, setWorkspaceSession] = useState<TutorSession | null>(null);

  // Fetch game round
  const fetchGameRound = useCallback(async () => {
    if (!conceptId) return;
    
    try {
      setIsLoading(true);
      setError(null);
      
      const response = await fetch(`/api/games/round?concept_id=${conceptId}&type=${gameType}`);
      
      if (!response.ok) {
        if (response.status === 404) {
          throw new Error('No validated game round found for this concept');
        }
        throw new Error('Failed to fetch game round');
      }
      
      const data = await response.json();
      
      if (data.success && data.round) {
        setRound(data.round);
        
        // Create a mock workspace session for the game
        const mockSession: TutorSession = {
          id: `game_${conceptId}_${Date.now()}`,
          state: 'INDEPENDENT_ATTEMPT',
          currentProblem: {
            prompt: data.round.payload.problem,
            type: 'game_round',
            conceptId: data.round.conceptId,
          },
          hintsUsed: 0,
          parallelExampleActive: false,
          parallelProblemId: null,
          childId: '', // Will be filled from auth context
        };
        
        setWorkspaceSession(mockSession);
        setVerificationStatus('pending_verification');
        setVerificationFeedback(undefined);
        setCanonicalForm(undefined);
        setExpectedCanonical(undefined);
      } else {
        throw new Error(data.error || 'Invalid response from server');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load game');
    } finally {
      setIsLoading(false);
    }
  }, [conceptId, gameType]);

  // Load concept ID from params
  useEffect(() => {
    params.then(p => {
      setConceptId(p.conceptId);
    });
  }, []);

  // Fetch round when conceptId or gameType changes
  useEffect(() => {
    if (conceptId) {
      fetchGameRound();
    }
  }, [conceptId, gameType, fetchGameRound]);

  // Handle game submission - generic handler that works for all game types
  const handleGameSubmit = async (
    answer: string | string[] | number,
    idempotencyKey: string
  ) => {
    if (!round || isSubmitting) return;
    
    setIsSubmitting(true);
    setVerificationStatus('pending_verification');
    
    try {
      // Call the verification API
      const response = await fetch('/api/games/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conceptId: round.conceptId,
          type: round.type,
          answer,
          idempotencyKey,
        }),
      });
      
      if (!response.ok) {
        throw new Error('Verification failed');
      }
      
      const data = await response.json();
      
      setVerificationStatus(data.verification.status);
      setVerificationFeedback(data.verification.feedback);
      setCanonicalForm(data.verification.canonical_form);
      setExpectedCanonical(data.verification.expected_canonical);
      
      // Record mastery evidence
      if (data.verification.status === 'verified_correct' || data.verification.status === 'verified_incorrect') {
        await recordMasteryEvidence(
          round.conceptId,
          data.verification.status === 'verified_correct',
          round.type,
          answer,
          idempotencyKey
        );
      }
      
      // If correct, fetch a new round after a delay
      if (data.verification.status === 'verified_correct') {
        setTimeout(() => {
          fetchGameRound();
        }, 2000);
      }
    } catch (err) {
      console.error('Game submission failed:', err);
      setVerificationStatus('verification_unavailable');
      setVerificationFeedback('Unable to verify answer. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Record evidence to Mastery Engine
  const recordMasteryEvidence = async (
    conceptId: string,
    isCorrect: boolean,
    gameType: GameType,
    answer: string | string[] | number,
    idempotencyKey: string
  ) => {
    try {
      await fetch('/api/mastery/evidence', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conceptId,
          evidenceType: 'activity_performance',
          isCorrect,
          hintsUsed: 0,
          sourceType: 'game',
          sourceId: gameType,
          metadata: {
            answer,
            gameType,
            idempotencyKey,
          },
        }),
      });
    } catch (err) {
      console.error('Failed to record mastery evidence:', err);
    }
  };

  // Render the appropriate game component
  const renderGame = () => {
    if (!round || !workspaceSession) return null;
    
    const isActiveSolving = workspaceSession.state !== 'SESSION_COMPLETE';
    
    switch (round.type) {
      case 'step_builder':
        return (
          <StepBuilder
            round={round as GameRound & { type: 'step_builder' }}
            isActiveSolving={isActiveSolving}
            onSubmit={handleGameSubmit as unknown as (steps: string[], idempotencyKey: string) => Promise<void>}
            onRequestHint={async () => {}}
            isLoading={isSubmitting}
            verificationStatus={verificationStatus}
            verificationFeedback={verificationFeedback}
            canonicalForm={canonicalForm}
            expectedCanonical={expectedCanonical}
            onRetryVerification={fetchGameRound}
          />
        );
      
      case 'spot_the_bug':
        return (
          <SpotTheBug
            round={round as GameRound & { type: 'spot_the_bug' }}
            isActiveSolving={isActiveSolving}
            onSubmit={handleGameSubmit as unknown as (buggyStepIndex: number, idempotencyKey: string) => Promise<void>}
            onRequestHint={async () => {}}
            isLoading={isSubmitting}
            verificationStatus={verificationStatus}
            verificationFeedback={verificationFeedback}
            _canonicalForm={canonicalForm}
            _expectedCanonical={expectedCanonical}
            onRetryVerification={fetchGameRound}
          />
        );
      
      case 'concept_matcher':
        return (
          <ConceptMatcher
            round={round as GameRound & { type: 'concept_matcher' }}
            isActiveSolving={isActiveSolving}
            onSubmit={handleGameSubmit as unknown as (matches: { left: string; right: string }[], idempotencyKey: string) => Promise<void>}
            onRequestHint={async () => {}}
            isLoading={isSubmitting}
            verificationStatus={verificationStatus}
            verificationFeedback={verificationFeedback}
            _canonicalForm={canonicalForm}
            _expectedCanonical={expectedCanonical}
            onRetryVerification={fetchGameRound}
          />
        );
      
      default:
        return null;
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: 'var(--bg-primary)' }}>
        <div className="text-center">
          <svg className="w-8 h-8 animate-spin mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" style={{ color: 'var(--color-primary)' }}>
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          <p style={{ color: 'var(--text-secondary)' }}>Loading game...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4" style={{ backgroundColor: 'var(--bg-primary)' }}>
        <div className="max-w-md text-center p-6 rounded-xl" style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-default)', borderWidth: '1px' }}>
          <svg className="w-12 h-12 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" style={{ color: 'var(--color-error)' }}>
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <h2 className="text-xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>
            Unable to Load Game
          </h2>
          <p className="mb-4" style={{ color: 'var(--text-secondary)' }}>
            {error}
          </p>
          <button
            onClick={fetchGameRound}
            className="px-4 py-2 rounded-lg font-medium"
            style={{ backgroundColor: 'var(--color-primary)', color: 'white' }}
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: 'var(--bg-primary)' }}>
      {/* Game Type Selector */}
      <header className="px-4 py-3 border-b sticky top-0 z-10" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-default)' }}>
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <h1 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
              Practice: {conceptId.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex gap-1 bg-[var(--bg-primary)] rounded-lg p-1" role="tablist" aria-label="Game type">
              {(['step_builder', 'spot_the_bug', 'concept_matcher'] as GameType[]).map(type => (
                <button
                  key={type}
                  role="tab"
                  aria-selected={gameType === type}
                  onClick={() => setGameType(type)}
                  className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${
                    gameType === type
                      ? 'bg-[var(--color-primary)] text-white'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {type === 'step_builder' ? 'Step Builder' : type === 'spot_the_bug' ? 'Spot the Bug' : 'Concept Matcher'}
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>

      {/* Game Content inside GameRoundWrapper for DOM purity */}
      <main className="flex-1">
        <GameRoundWrapper isActiveSolving={workspaceSession?.state !== 'SESSION_COMPLETE'} className="flex-1">
          {renderGame()}
        </GameRoundWrapper>
      </main>
    </div>
  );
}
