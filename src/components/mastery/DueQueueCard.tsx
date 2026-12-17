"use client";

import React from 'react';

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

interface DueQueueCardProps {
  concepts: Record<string, DueConcept[]>;
  onStartMasteryMode: (conceptId: string) => void;
  onQuickPractice: () => void;
}

const STATUS_ICONS: Record<string, string> = {
  developing: '●',
  proficient: '◐',
  mastered: '◆',
  maintenance: '◇',
  needs_review: '▲',
};

const STATUS_LABELS: Record<string, string> = {
  developing: 'Developing',
  proficient: 'Proficient',
  mastered: 'Mastered',
  maintenance: 'Maintenance',
  needs_review: 'Needs Review',
};

const STATUS_COLORS: Record<string, string> = {
  developing: 'var(--color-stage-hint)',
  proficient: 'var(--color-stage-transfer)',
  mastered: 'var(--color-success)',
  maintenance: 'var(--color-primary)',
  needs_review: 'var(--color-warning)',
};

function formatNextReview(dateString: string | null): string {
  if (!dateString) return 'Not scheduled';
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = date.getTime() - now.getTime();
  
  if (diffMs <= 0) return 'Overdue';
  
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);
  
  if (diffHours < 1) return 'Due now';
  if (diffHours < 24) return `In ${diffHours}h`;
  if (diffDays < 7) return `In ${diffDays}d`;
  return date.toLocaleDateString();
}

function getSubjectIcon(subject: string): string {
  const icons: Record<string, string> = {
    'math': '🔢',
    'reading': '📖',
    'writing': '✏️',
    'science': '🔬',
    'history': '🏛️',
    'geography': '🌍',
    'language': '🗣️',
    'art': '🎨',
    'music': '🎵',
  };
  return icons[subject.toLowerCase()] || '📚';
}

export function DueQueueCard({ concepts, onStartMasteryMode, onQuickPractice }: DueQueueCardProps) {
  const subjects = Object.keys(concepts);
  const totalDue = subjects.reduce((sum, subject) => sum + concepts[subject].length, 0);

  if (totalDue === 0) {
    return (
      <div className="rounded-xl border p-6 text-center" style={{ borderColor: 'var(--border-default)', backgroundColor: 'var(--bg-elevated)' }}>
        <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4" style={{ backgroundColor: 'var(--color-success)15', color: 'var(--color-success)' }}>
          <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <h3 className="text-lg font-medium mb-1" style={{ color: 'var(--text-primary)' }}>All caught up!</h3>
        <p className="mb-4" style={{ color: 'var(--text-secondary)' }}>No concepts due for review right now.</p>
        <button
          onClick={onQuickPractice}
          className="px-4 py-2 rounded-lg font-medium transition-colors"
          style={{ backgroundColor: 'var(--color-primary)', color: 'white' }}
        >
          Quick Practice Instead
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4" role="region" aria-label="Due concepts queue">
      {/* Summary header */}
      <div className="flex items-center justify-between px-4 py-3 rounded-lg" style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-default)', borderWidth: '1px' }}>
        <div className="flex items-center gap-3">
          <span className="text-2xl" aria-hidden="true">📋</span>
          <div>
            <p className="font-medium" style={{ color: 'var(--text-primary)' }}>
              {totalDue} concept{totalDue !== 1 ? 's' : ''} due for review
            </p>
            <p className="text-sm" style={{ color: 'var(--text-tertiary)' }}>
              {subjects.length} subject{subjects.length !== 1 ? 's' : ''}
            </p>
          </div>
        </div>
        <button
          onClick={onQuickPractice}
          className="px-3 py-1.5 rounded-lg text-sm font-medium transition-colors border"
          style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', borderColor: 'var(--border-default)' }}
        >
          Quick Practice
        </button>
      </div>

      {/* Subject groups */}
      {subjects.map((subject) => {
        const subjectConcepts = concepts[subject];
        const overdueCount = subjectConcepts.filter(c => c.isOverdue).length;
        
        return (
          <section key={subject} className="rounded-xl border overflow-hidden" style={{ borderColor: 'var(--border-default)', backgroundColor: 'var(--bg-elevated)' }} aria-labelledby={`subject-${subject}`}>
            <header className="px-4 py-3 flex items-center justify-between gap-3" style={{ backgroundColor: 'var(--bg-surface)', borderBottomColor: 'var(--border-default)', borderBottomWidth: '1px' }}>
              <h3 id={`subject-${subject}`} className="font-medium flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                <span className="text-lg" aria-hidden="true">{getSubjectIcon(subject)}</span>
                {subject}
                {overdueCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-xs font-medium" style={{ backgroundColor: 'var(--color-error)15', color: 'var(--color-error)' }}>
                    {overdueCount} overdue
                  </span>
                )}
              </h3>
              <span className="text-sm" style={{ color: 'var(--text-tertiary)' }}>
                {subjectConcepts.length} concept{subjectConcepts.length !== 1 ? 's' : ''}
              </span>
            </header>
            
            <div className="divide-y" style={{ borderColor: 'var(--border-default)' }}>
              {subjectConcepts.map((concept) => (
                <article
                  key={concept.id}
                  className="px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                  style={{ backgroundColor: concept.isOverdue ? 'var(--color-error)05' : 'transparent' }}
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    {/* Status indicator */}
                    <div className="flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center text-lg font-medium flex-col" 
                         style={{ backgroundColor: `${STATUS_COLORS[concept.status]}15`, color: STATUS_COLORS[concept.status] }}
                         aria-label={`Status: ${STATUS_LABELS[concept.status]}`}
                    >
                      <span aria-hidden="true">{STATUS_ICONS[concept.status]}</span>
                      <span className="text-xs font-normal" style={{ color: 'var(--text-tertiary)' }}>
                        {formatNextReview(concept.nextReviewAt)}
                      </span>
                    </div>
                    
                    {/* Concept info */}
                    <div className="min-w-0 flex-1">
                      <h4 className="font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                        {concept.canonicalName}
                      </h4>
                      <div className="flex items-center gap-2 mt-1 text-xs" style={{ color: 'var(--text-tertiary)' }}>
                        <span className="px-1.5 py-0.5 rounded" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-default)', borderWidth: '1px' }}>
                          Grade {concept.gradeLevel}
                        </span>
                        <span className="px-1.5 py-0.5 rounded" style={{ backgroundColor: `${STATUS_COLORS[concept.status]}15`, color: STATUS_COLORS[concept.status] }}>
                          {STATUS_LABELS[concept.status]}
                        </span>
                        {concept.confidence !== null && (
                          <span className="px-1.5 py-0.5 rounded" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-default)', borderWidth: '1px' }}>
                            Confidence: {Math.round(concept.confidence)}%
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  {/* Action button */}
                  <div className="flex items-center gap-2 sm:flex-shrink-0">
                    <button
                      onClick={() => onStartMasteryMode(concept.conceptId)}
                      className="px-4 py-2 rounded-lg font-medium text-sm transition-colors whitespace-nowrap"
                      style={{ backgroundColor: 'var(--color-primary)', color: 'white' }}
                      aria-label={`Start Mastery Mode for ${concept.canonicalName}`}
                    >
                      {concept.isOverdue ? 'Review Now' : 'Practice'}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        );
      })}

      {/* Mastery Mode entry button */}
      <div className="pt-4">
        <button
          onClick={() => {
            // Find first due concept to start with
            const firstSubject = subjects[0];
            const firstConcept = concepts[firstSubject]?.[0];
            if (firstConcept) {
              onStartMasteryMode(firstConcept.conceptId);
            }
          }}
          className="w-full px-6 py-4 rounded-xl font-medium text-lg transition-colors flex items-center justify-center gap-3"
          style={{ backgroundColor: 'var(--color-primary)', color: 'white' }}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          Start Mastery Mode
        </button>
      </div>
    </div>
  );
}
