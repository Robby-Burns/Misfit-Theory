"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { LearningWorkspace, type TutorSession, type VerificationStatus, type HintMessage } from '@/components/workspace';

interface SessionData {
  tutorSession: TutorSession;
  verificationStatus: VerificationStatus;
  verificationFeedback?: string;
  canonicalForm?: string;
  expectedCanonical?: string;
  hints: HintMessage[];
}

interface EconomyData {
  points: number;
  coins: number;
  streak: {
    currentStreak: number;
    longestStreak: number;
    isPaused: boolean;
    hasGap: boolean;
  };
}

export default function WorkspacePage({ params }: { params: Promise<{ sessionId: string }> }) {
  const [sessionId, setSessionId] = useState<string>('');
  const [sessionData, setSessionData] = useState<SessionData | null>(null);
  const [economyData, setEconomyData] = useState<EconomyData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [verificationStatus, setVerificationStatus] = useState<VerificationStatus>('unverified_manual_review');
  const [verificationFeedback, setVerificationFeedback] = useState<string | undefined>();
  const [canonicalForm, setCanonicalForm] = useState<string | undefined>();
  const [expectedCanonical, setExpectedCanonical] = useState<string | undefined>();
  const [hints, setHints] = useState<HintMessage[]>([]);

  // Fetch session data
  const fetchSession = useCallback(async () => {
    if (!sessionId) return;
    
    try {
      const response = await fetch(`/api/tutor/sessions/${sessionId}`);
      if (!response.ok) {
        if (response.status === 401) {
          window.location.href = '/login';
          return;
        }
        throw new Error('Failed to fetch session');
      }
      const data = await response.json();
      setSessionData({
        tutorSession: data.tutorSession,
        verificationStatus: 'unverified_manual_review',
        hints: [],
      });
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load session');
    } finally {
      setIsLoading(false);
    }
  }, [sessionId]);

  // Fetch economy data
  const fetchEconomy = useCallback(async () => {
    if (!sessionId) return;
    
    try {
      const [balanceRes, trophiesRes] = await Promise.all([
        fetch('/api/economy/balance'),
        fetch('/api/economy/trophies'),
      ]);
      
      if (balanceRes.ok) {
        const balanceData = await balanceRes.json();
        
        // Calculate streak from trophy dates (simplified)
        const trophiesData = trophiesRes.ok ? await trophiesRes.json() : { trophies: [] };
        const trophyDates = trophiesData.trophies?.map((t: { earnedAt: string }) => new Date(t.earnedAt)) || [];
        
        // Simple streak calculation based on trophy activity
        const { calculateStreak } = await import('@/lib/economy/streak');
        const streak = calculateStreak(trophyDates, new Date());
        
        setEconomyData({
          points: balanceData.points || 0,
          coins: balanceData.coins || 0,
          streak,
        });
      }
    } catch (err) {
      console.error('Failed to fetch economy data:', err);
    }
  }, [sessionId]);

  useEffect(() => {
    params.then(p => setSessionId(p.sessionId));
  }, []);

  useEffect(() => {
    fetchSession();
    fetchEconomy();
  }, [fetchSession, fetchEconomy]);

  // Poll for session updates (for real-time state sync)
  useEffect(() => {
    if (!sessionId) return;
    
    const interval = setInterval(() => {
      fetchSession();
      fetchEconomy();
    }, 5000); // Poll every 5 seconds
    
    return () => clearInterval(interval);
  }, [sessionId, fetchSession, fetchEconomy]);

  // API call helpers
  const apiCall = async (endpoint: string, body: unknown) => {
    const response = await fetch(`/api/tutor/sessions/${sessionId}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Request failed' }));
      throw new Error(error.error || 'Request failed');
    }
    
    return response.json();
  };

  const handleSubmitAttempt = async (answer: string, idempotencyKey: string) => {
    setIsLoading(true);
    try {
      const result = await apiCall('/attempt', {
        answer,
        idempotency_key: idempotencyKey,
        verification_type: 'numeric_equality',
        expected_answer: sessionData?.tutorSession.currentProblem.expected_answer,
      });
      
      setVerificationStatus(result.verification.status);
      setVerificationFeedback(result.verification.feedback);
      setCanonicalForm(result.verification.canonicalForm);
      setExpectedCanonical(result.verification.expectedCanonical);
      
      // Update session state from response
      if (result.tutorSession) {
        setSessionData(prev => prev ? {
          ...prev,
          tutorSession: result.tutorSession,
        } : null);
      }
      
      // Refresh economy after attempt (might have earned coins/points)
      fetchEconomy();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit attempt');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRequestHint = async () => {
    setIsLoading(true);
    try {
      const result = await apiCall('/hint', {});
      
      // Add hint to history
      const newHint: HintMessage = {
        id: `hint_${Date.now()}`,
        level: result.hint.level,
        content: result.hint.content,
        timestamp: new Date().toISOString(),
        isFallback: result.hint.isFallback,
      };
      
      setHints(prev => [...prev, newHint]);
      
      // Update session state
      if (result.tutorSession) {
        setSessionData(prev => prev ? {
          ...prev,
          tutorSession: result.tutorSession,
        } : null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to request hint');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAskCoach = async (message: string) => {
    try {
      await apiCall('/message', {
        message,
        expected_answer: sessionData?.tutorSession.currentProblem.expected_answer,
      });
    } catch (err) {
      console.error('Failed to ask coach:', err);
    }
  };

  const handleRequestParallelExample = async () => {
    setIsLoading(true);
    try {
      const result = await apiCall('/advance', { action: 'REQUEST_PARALLEL_EXAMPLE' });
      
      if (result.tutorSession) {
        setSessionData(prev => prev ? {
          ...prev,
          tutorSession: result.tutorSession,
        } : null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to request parallel example');
    } finally {
      setIsLoading(false);
    }
  };

  const handleReturnToOriginal = async () => {
    setIsLoading(true);
    try {
      const result = await apiCall('/advance', { action: 'RETURN_TO_ORIGINAL' });
      
      if (result.tutorSession) {
        setSessionData(prev => prev ? {
          ...prev,
          tutorSession: result.tutorSession,
        } : null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to return to original');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRetryVerification = async () => {
    fetchSession();
  };

  if (isLoading && !sessionData) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: 'var(--bg-primary)' }}>
        <div className="text-center">
          <svg className="w-8 h-8 animate-spin mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" style={{ color: 'var(--color-primary)' }}>
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          <p style={{ color: 'var(--text-secondary)' }}>Loading workspace...</p>
        </div>
      </div>
    );
  }

  if (error && !sessionData) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4" style={{ backgroundColor: 'var(--bg-primary)' }}>
        <div className="max-w-md text-center p-6 rounded-xl" style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-default)', borderWidth: '1px' }}>
          <svg className="w-12 h-12 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" style={{ color: 'var(--color-error)' }}>
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <h2 className="text-xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>
            Unable to Load Session
          </h2>
          <p className="mb-4" style={{ color: 'var(--text-secondary)' }}>
            {error}
          </p>
          <button
            onClick={fetchSession}
            className="px-4 py-2 rounded-lg font-medium"
            style={{ backgroundColor: 'var(--color-primary)', color: 'white' }}
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!sessionData) {
    return null;
  }

  return (
    <LearningWorkspace
      session={sessionData.tutorSession}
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
      economy={economyData || undefined}
    />
  );
}
