"use client";

import React from 'react';

export type VerificationStatus =
  | 'verified_correct'
  | 'verified_incorrect'
  | 'syntax_error'
  | 'unverified_manual_review'
  | 'verification_unavailable'
  | 'pending_verification';

interface VerificationBannerProps {
  status: VerificationStatus;
  feedback?: string;
  canonicalForm?: string;
  expectedCanonical?: string;
  onRetry?: () => void;
  className?: string;
}

const STATUS_CONFIG: Record<VerificationStatus, { 
  label: string; 
  description: string; 
  icon: React.ReactNode;
  color: string;
  bgColor: string;
  borderColor: string;
}> = {
  verified_correct: {
    label: 'Correct!',
    description: 'Great work, that\'s the right answer.',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
      </svg>
    ),
    color: 'var(--color-success)',
    bgColor: 'var(--color-success)10',
    borderColor: 'var(--color-success)40',
  },
  verified_incorrect: {
    label: 'Not Quite',
    description: 'Keep trying — you\'re learning!',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
      </svg>
    ),
    color: 'var(--color-error)',
    bgColor: 'var(--color-error)10',
    borderColor: 'var(--color-error)40',
  },
  syntax_error: {
    label: 'Syntax Error',
    description: 'Check your formatting and try again.',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
      </svg>
    ),
    color: 'var(--color-warning)',
    bgColor: 'var(--color-warning)10',
    borderColor: 'var(--color-warning)40',
  },
  unverified_manual_review: {
    label: 'Needs Review',
    description: 'We\'ll take a look at this answer.',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
      </svg>
    ),
    color: 'var(--color-info)',
    bgColor: 'var(--color-info)10',
    borderColor: 'var(--color-info)40',
  },
  verification_unavailable: {
    label: 'Verification Unavailable',
    description: 'The verification service is temporarily unavailable.',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
      </svg>
    ),
    color: 'var(--color-warning)',
    bgColor: 'var(--color-warning)10',
    borderColor: 'var(--color-warning)40',
  },
  pending_verification: {
    label: 'Checking...',
    description: 'Verifying your answer.',
    icon: (
      <svg className="w-5 h-5 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
      </svg>
    ),
    color: 'var(--color-primary)',
    bgColor: 'var(--color-primary)10',
    borderColor: 'var(--color-primary)40',
  },
};

export function VerificationBanner({
  status,
  feedback,
  canonicalForm,
  expectedCanonical,
  onRetry,
  className = '',
}: VerificationBannerProps) {
  const config = STATUS_CONFIG[status];
  const showDetails = status === 'verified_correct' || status === 'verified_incorrect';

  return (
    <div
      className={`p-4 rounded-lg border flex items-start gap-3 ${className}`}
      role="status"
      aria-live="polite"
      style={{
        backgroundColor: config.bgColor,
        borderColor: config.borderColor,
        color: config.color,
      }}
    >
      <div className="flex-shrink-0" aria-hidden="true">
        {config.icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className="font-medium text-base">{config.label}</div>
        <div className="text-sm mt-0.5">{config.description}</div>
        {feedback && (
          <div className="mt-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
            {feedback}
          </div>
        )}
        {showDetails && (canonicalForm || expectedCanonical) && (
          <div className="mt-2 text-xs font-mono" style={{ color: 'var(--text-tertiary)' }}>
            {canonicalForm && <div>Your answer: {canonicalForm}</div>}
            {expectedCanonical && status === 'verified_incorrect' && (
              <div>Expected: {expectedCanonical}</div>
            )}
          </div>
        )}
        {status === 'verification_unavailable' && onRetry && (
          <button
            onClick={onRetry}
            className="mt-3 px-3 py-1.5 text-sm font-medium rounded-lg border"
            style={{
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              borderColor: 'var(--border-default)',
            }}
          >
            Retry Check
          </button>
        )}
      </div>
    </div>
  );
}
