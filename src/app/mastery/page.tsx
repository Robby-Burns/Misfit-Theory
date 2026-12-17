"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { DueQueueCard } from '@/components/mastery/DueQueueCard';
import { EntryModeSelector } from '@/components/mastery/EntryModeSelector';
import { LearningWorkspace } from '@/components/workspace/LearningWorkspace';
import type { TutorSession, VerificationStatus, HintMessage } from '@/components/workspace/LearningWorkspace';

type MasteryMode = 'quick' | 'mastery' | 'campaign';
type PageView = 'queue' | 'workspace';

interface DueConcept {
  id: string;
  conceptId: string;
  canonicalKey: string;
  canonicalName: string;
  subject: string;
  gradeLevel: string;
  status: 'developing' | 'proficient' | 'mastered' | 'maintenance' | 'needs_review';
  independentAccuracy: number | null;
  hintReliance: number | null;
  confidence: number | null;
  nextReviewAt: string | null;
  lastEvidenceAt: string | null;
  isOverdue: boolean;
}

export default function MasteryPage() {
  const [view, setView] = useState<PageView>('queue');
  const [selectedMode, setSelectedMode] = useState<MasteryMode>('mastery');
  const [concepts, setConcepts] = useState<Record<string, DueConcept[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [workspaceSession, setWorkspaceSession] = useState<TutorSession | null>(null);
  const [verificationStatus, setVerificationStatus] = useState<VerificationStatus>('pending_verification');
  const [verificationFeedback, setVerificationFeedback] = useState<string | undefined>(undefined);
  const [canonicalForm, setCanonicalForm] = useState<string | undefined>(undefined);
  const [expectedCanonical, setExpectedCanonical] = useState<string | undefined>(undefined);
  const [hints, setHints] = useState<HintMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Fetch due concepts
  const fetchDueConcepts = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch('/api/mastery/due');
      if (!response.ok) {
        if (response.status === 401) {
          throw new Error('Please log in to view your mastery queue');
        }
        throw new Error('Failed to load due concepts');
      }
      const data = await response.json();
      setConcepts(data.concepts || {});
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDueConcepts();
  }, [fetchDueConcepts]);

  // Start Mastery Mode with a specific concept
  const handleStartMasteryMode = async (conceptId: string) => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/tutor/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ concept_id: conceptId }),
      });
      
      if (!response.ok) throw new Error('Failed to start session');
      
      const data = await response.json();
      const session = data.tutorSession;
      
      setWorkspaceSession({
        id: session.id,
        state: session.state,
        currentProblem: session.currentProblem,
        hintsUsed: session.hintsUsed,
        parallelExampleActive: false,
        parallelProblemId: null,
        childId: '',
      });
      setVerificationStatus('pending_verification');
      setVerificationFeedback(undefined);
      setCanonicalForm(undefined);
      setExpectedCanonical(undefined);
      setHints([]);
      setView('workspace');
    } catch (err) {
      console.error('Failed to start Mastery Mode:', err);
      alert('Failed to start session. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Quick Practice - random concept
  const handleQuickPractice = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/tutor/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      
      if (!response.ok) throw new Error('Failed to start session');
      
      const data = await response.json();
      const session = data.tutorSession;
      
      setWorkspaceSession({
        id: session.id,
        state: session.state,
        currentProblem: session.currentProblem,
        hintsUsed: session.hintsUsed,
        parallelExampleActive: false,
        parallelProblemId: null,
        childId: '',
      });
      setVerificationStatus('pending_verification');
      setVerificationFeedback(undefined);
      setCanonicalForm(undefined);
      setExpectedCanonical(undefined);
      setHints([]);
      setView('workspace');
    } catch (err) {
      console.error('Failed to start Quick Practice:', err);
      alert('Failed to start session. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Workspace callbacks
  const handleSubmitAttempt = async (answer: string, idempotencyKey: string) => {
    if (!workspaceSession) return;
    
    setIsLoading(true);
    try {
      const response = await fetch(`/api/tutor/sessions/${workspaceSession.id}/attempt`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answer, idempotency_key: idempotencyKey }),
      });
      
      if (!response.ok) throw new Error('Failed to submit attempt');
      
      const data = await response.json();
      
      // Update workspace state
      setWorkspaceSession(prev => prev ? {
        ...prev,
        state: data.session.state,
        currentProblem: data.session.currentProblem,
        hintsUsed: data.session.hintsUsed,
        parallelExampleActive: data.session.parallelExampleActive,
        parallelProblemId: data.session.parallelProblemId,
      } : null);
      
      setVerificationStatus(data.verification.status);
      setVerificationFeedback(data.verification.feedback);
      setCanonicalForm(data.verification.canonical_form);
      setExpectedCanonical(data.verification.expected_canonical);
      
      if (data.hint) {
        setHints(prev => [...prev, data.hint]);
      }
      
      // If session complete, record mastery and return to queue
      if (data.session.state === 'SESSION_COMPLETE') {
        await recordMasteryCompletion(data.session);
        setView('queue');
        fetchDueConcepts(); // Refresh due queue
      }
    } catch (err) {
      console.error('Failed to submit attempt:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRequestHint = async () => {
    if (!workspaceSession) return;
    
    setIsLoading(true);
    try {
      const response = await fetch(`/api/tutor/sessions/${workspaceSession.id}/hint`, {
        method: 'POST',
      });
      
      if (!response.ok) throw new Error('Failed to get hint');
      
      const data = await response.json();
      
      setWorkspaceSession(prev => prev ? {
        ...prev,
        state: data.session.state,
        hintsUsed: data.session.hintsUsed,
      } : null);
      
      if (data.hint) {
        setHints(prev => [...prev, data.hint]);
      }
    } catch (err) {
      console.error('Failed to get hint:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAskCoach = async (message: string) => {
    if (!workspaceSession) return;
    
    try {
      const response = await fetch(`/api/tutor/sessions/${workspaceSession.id}/message`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message }),
      });
      
      if (!response.ok) throw new Error('Failed to ask coach');
      
      await response.json();
    } catch (err) {
      console.error('Failed to ask coach:', err);
    }
  };

  const handleRequestParallelExample = async () => {
    if (!workspaceSession) return;
    
    setIsLoading(true);
    try {
      const response = await fetch(`/api/tutor/sessions/${workspaceSession.id}/advance`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'REQUEST_PARALLEL_EXAMPLE' }),
      });
      
      if (!response.ok) throw new Error('Failed to request parallel example');
      
      const data = await response.json();
      
      setWorkspaceSession(prev => prev ? {
        ...prev,
        state: data.session.state,
        currentProblem: data.session.currentProblem,
        parallelExampleActive: data.session.parallelExampleActive,
        parallelProblemId: data.session.parallelProblemId,
      } : null);
    } catch (err) {
      console.error('Failed to request parallel example:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleReturnToOriginal = async () => {
    if (!workspaceSession) return;
    
    setIsLoading(true);
    try {
      const response = await fetch(`/api/tutor/sessions/${workspaceSession.id}/advance`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'RETURN_TO_ORIGINAL' }),
      });
      
      if (!response.ok) throw new Error('Failed to return to original');
      
      const data = await response.json();
      
      setWorkspaceSession(prev => prev ? {
        ...prev,
        state: data.session.state,
        currentProblem: data.session.currentProblem,
        parallelExampleActive: data.session.parallelExampleActive,
        parallelProblemId: data.session.parallelProblemId,
      } : null);
    } catch (err) {
      console.error('Failed to return to original:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRetryVerification = async () => {
    if (!workspaceSession) return;
    
    setIsLoading(true);
    try {
      const response = await fetch(`/api/tutor/sessions/${workspaceSession.id}/advance`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'RETRY_VERIFICATION' }),
      });
      
      if (!response.ok) throw new Error('Failed to retry verification');
      
      const data = await response.json();
      setVerificationStatus(data.verification.status);
      setVerificationFeedback(data.verification.feedback);
      setCanonicalForm(data.verification.canonical_form);
      setExpectedCanonical(data.verification.expected_canonical);
    } catch (err) {
      console.error('Failed to retry verification:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Record mastery completion
  const recordMasteryCompletion = async (session: Record<string, unknown>) => {
    try {
      await fetch('/api/mastery/record', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conceptId: session.conceptId,
          isCorrect: Boolean(session.transferCheckPassed),
          hintsUsed: Number(session.hintsUsed ?? 0),
          wasDelayedRetrieval: true,
          evidenceType: 'transfer_check',
          transferCheckPassed: Boolean(session.transferCheckPassed),
        }),
      });
    } catch (err) {
      console.error('Failed to record mastery:', err);
    }
  };

  const hasDueConcepts = Object.values(concepts).some(arr => arr.length > 0);

  return (
    <div className="min-h-screen" style={{ backgroundColor: 'var(--bg-primary)' }}>
      {view === 'queue' ? (
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header */}
          <header className="mb-8">
            <h1 className="text-3xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>
              Mastery Mode
            </h1>
            <p style={{ color: 'var(--text-secondary)' }}>
              Practice concepts due for review with adaptive spaced repetition
            </p>
          </header>

          {/* Entry Mode Selector */}
          <EntryModeSelector
            selectedMode={selectedMode}
            onSelectMode={setSelectedMode}
            hasDueConcepts={hasDueConcepts}
            disabled={loading}
          />

          {/* Due Queue */}
          <div className="mt-6" role="main" aria-label="Due concepts">
            {loading ? (
              <div className="flex items-center justify-center py-12" style={{ color: 'var(--text-tertiary)' }}>
                <svg className="w-8 h-8 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                <span className="ml-3">Loading due concepts...</span>
              </div>
            ) : error ? (
              <div className="rounded-xl border p-6 text-center" style={{ borderColor: 'var(--color-error)', backgroundColor: 'var(--color-error)05' }}>
                <p className="font-medium mb-2" style={{ color: 'var(--color-error)' }}>Unable to load due concepts</p>
                <p className="mb-4" style={{ color: 'var(--text-secondary)' }}>{error}</p>
                <button
                  onClick={fetchDueConcepts}
                  className="px-4 py-2 rounded-lg font-medium"
                  style={{ backgroundColor: 'var(--color-primary)', color: 'white' }}
                >
                  Try Again
                </button>
              </div>
            ) : (
              <DueQueueCard
                concepts={concepts}
                onStartMasteryMode={handleStartMasteryMode}
                onQuickPractice={handleQuickPractice}
              />
            )}
          </div>
        </main>
      ) : (
        // Learning Workspace
        <div className="min-h-screen" style={{ backgroundColor: 'var(--bg-primary)' }}>
          {workspaceSession && (
            <LearningWorkspace
              session={workspaceSession}
              verificationStatus={verificationStatus}
              verificationFeedback={verificationFeedback}
              canonicalForm={canonicalForm}
              expectedCanonical={expectedCanonical}
              hints={hints}
              isLoading={isLoading}
              onSubmitAttempt={handleSubmitAttempt}
              onRequestHint={handleRequestHint}
              onAskCoach={handleAskCoach}
              onRequestParallelExample={handleRequestParallelExample}
              onReturnToOriginal={handleReturnToOriginal}
              onRetryVerification={handleRetryVerification}
            />
          )}
          {!workspaceSession && (
            <div className="flex items-center justify-center min-h-screen" style={{ color: 'var(--text-tertiary)' }}>
              <svg className="w-8 h-8 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
