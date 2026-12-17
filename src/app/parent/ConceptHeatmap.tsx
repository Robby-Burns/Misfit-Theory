"use client";

import React, { useState } from 'react';

export interface MasteryConcept {
  id: string;
  canonicalKey: string;
  canonicalName: string;
  subject: string;
  gradeLevel: string;
  status: 'unseen' | 'developing' | 'proficient' | 'mastered' | 'maintenance' | 'needs_review';
  independentAccuracy: number | null;
  hintReliance: number | null;
  confidence: number | null;
  lastEvidenceAt: string | null;
  transferCheckPassed: boolean | null;
  activeMisconceptions: string[];
}

const STATUS_CONFIG = {
  unseen: { label: 'Unseen', icon: '○', bg: 'var(--status-info-bg)', fg: 'var(--status-info-fg)', border: 'var(--status-info-border)' },
  developing: { label: 'Developing', icon: '◐', bg: 'var(--status-med-bg)', fg: 'var(--status-med-fg)', border: 'var(--status-med-border)' },
  proficient: { label: 'Proficient', icon: '◑', bg: 'var(--status-low-bg)', fg: 'var(--status-low-fg)', border: 'var(--status-low-border)' },
  mastered: { label: 'Mastered', icon: '★', bg: 'var(--status-low-bg)', fg: 'var(--status-low-fg)', border: 'var(--status-low-border)' },
  maintenance: { label: 'Maintenance', icon: '✓', bg: 'var(--status-low-bg)', fg: 'var(--status-low-fg)', border: 'var(--status-low-border)' },
  needs_review: { label: 'Needs Review', icon: '▲', bg: 'var(--status-high-bg)', fg: 'var(--status-high-fg)', border: 'var(--status-high-border)' },
} as const;

interface ConceptHeatmapProps {
  concepts: MasteryConcept[];
  onConceptClick?: (concept: MasteryConcept) => void;
  selectedConceptId?: string;
}

export function ConceptHeatmap({ concepts, onConceptClick, selectedConceptId }: ConceptHeatmapProps) {
  const [expandedSubject, setExpandedSubject] = useState<string | null>(null);

  // Group concepts by subject
  const subjects = useMemo(() => {
    const grouped: Record<string, MasteryConcept[]> = {};
    concepts.forEach(c => {
      if (!grouped[c.subject]) grouped[c.subject] = [];
      grouped[c.subject].push(c);
    });
    return Object.entries(grouped)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([subject, items]) => ({ subject, items }));
  }, [concepts]);

  const totalConcepts = concepts.length;
  const statusCounts = concepts.reduce((acc, c) => {
    acc[c.status] = (acc[c.status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  return (
    <section aria-labelledby="heatmap-title" style={{ width: '100%' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-4)', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
        <h2 id="heatmap-title" style={{ margin: 0, fontSize: 'var(--text-xl)', fontWeight: 700, color: 'var(--text-primary)' }}>
          Concept Mastery Heatmap
        </h2>
        <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap', fontSize: 'var(--text-xs)' }}>
          {Object.entries(STATUS_CONFIG).map(([status, config]) => (
            <span
              key={status}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '4px 8px',
                backgroundColor: config.bg,
                color: config.fg,
                border: `1px solid ${config.border}`,
                borderRadius: 'var(--radius-full)',
                fontWeight: 500,
              }}
            >
              <span aria-hidden="true">{config.icon}</span>
              <span>{config.label}</span>
              <span style={{
                backgroundColor: 'rgba(0,0,0,0.1)',
                borderRadius: 'var(--radius-full)',
                padding: '0 6px',
                minWidth: '24px',
                textAlign: 'center',
              }}>
                {statusCounts[status] || 0}
              </span>
            </span>
          ))}
        </div>
      </div>

      {totalConcepts === 0 && (
        <div style={{
          padding: 'var(--space-8)',
          textAlign: 'center',
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-default)',
          borderRadius: 'var(--radius-card)',
          color: 'var(--text-secondary)',
        }}>
          <p style={{ margin: '0 0 var(--space-2)', fontSize: 'var(--text-lg)' }}>
            No practice sessions recorded yet
          </p>
          <p style={{ margin: 0, fontSize: 'var(--text-sm)' }}>
            Once this learner completes their first problem, concept progress will appear here.
          </p>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
        {subjects.map(({ subject, items }) => (
          <div
            key={subject}
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-default)',
              borderRadius: 'var(--radius-card)',
              overflow: 'hidden',
            }}
          >
            {/* Subject Header */}
            <button
              type="button"
              onClick={() => setExpandedSubject(expandedSubject === subject ? null : subject)}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: 'var(--space-3) var(--space-4)',
                backgroundColor: 'var(--bg-elevated)',
                border: 'none',
                borderBottom: '1px solid var(--border-default)',
                color: 'var(--text-primary)',
                fontSize: 'var(--text-base)',
                fontWeight: 600,
                textAlign: 'left',
                cursor: 'pointer',
              }}
              aria-expanded={expandedSubject === subject}
            >
              <span style={{ textTransform: 'capitalize' }}>{subject}</span>
              <span style={{
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-2)',
                fontSize: 'var(--text-sm)',
                color: 'var(--text-tertiary)',
              }}>
                <span>{items.length} concepts</span>
                <span style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  backgroundColor: 'var(--bg-canvas)',
                  padding: '2px 8px',
                  borderRadius: 'var(--radius-full)',
                  border: '1px solid var(--border-default)',
                }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ transform: expandedSubject === subject ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform var(--motion-fast)' }}>
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                </span>
              </span>
            </button>

            {/* Concept Grid */}
            {expandedSubject === subject && (
              <div style={{ padding: 'var(--space-4)', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 'var(--space-3)' }}>
                {items.map(concept => {
                  const config = STATUS_CONFIG[concept.status];
                  const isSelected = selectedConceptId === concept.id;

                  return (
                    <button
                      key={concept.id}
                      type="button"
                      onClick={() => onConceptClick?.(concept)}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 'var(--space-2)',
                        padding: 'var(--space-3)',
                        backgroundColor: isSelected ? `${config.bg}CC` : config.bg,
                        border: `2px solid ${isSelected ? 'var(--accent-primary)' : config.border}`,
                        borderRadius: 'var(--radius-md)',
                        color: config.fg,
                        cursor: onConceptClick ? 'pointer' : 'default',
                        transition: 'all var(--motion-fast)',
                        textAlign: 'center',
                        minHeight: 'var(--touch-target-min)',
                      }}
                      aria-pressed={isSelected}
                      aria-label={`${concept.canonicalName}: ${config.label}`}
                      disabled={!onConceptClick}
                    >
                      <span style={{ fontSize: '2rem', lineHeight: 1, fontWeight: 300 }} aria-hidden="true">{config.icon}</span>
                      <span style={{ fontSize: 'var(--text-sm)', fontWeight: 600 }}>{config.label}</span>
                      <span style={{ fontSize: 'var(--text-xs)', opacity: 0.8, maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {concept.canonicalName}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Concept Detail Drawer */}
      {selectedConceptId && onConceptClick && (
        <ConceptDetailDrawer
          concept={concepts.find(c => c.id === selectedConceptId)!}
          onClose={() => onConceptClick!(concepts.find(c => c.id === selectedConceptId)!)} // Toggle
        />
      )}
    </section>
  );
}

function ConceptDetailDrawer({ concept, onClose }: { concept: MasteryConcept; onClose: () => void }) {
  const config = STATUS_CONFIG[concept.status];

  return (
    <div
      style={{
        position: 'fixed',
        right: 0,
        top: 0,
        bottom: 0,
        width: 'min(400px, 100vw)',
        backgroundColor: 'var(--bg-elevated)',
        borderLeft: '1px solid var(--border-default)',
        boxShadow: '-4px 0 24px rgba(0,0,0,0.1)',
        zIndex: 100,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'auto',
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-title"
    >
      <div style={{
        padding: 'var(--space-4)',
        borderBottom: '1px solid var(--border-default)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 'var(--space-2)',
      }}>
        <h3 id="drawer-title" style={{ margin: 0, fontSize: 'var(--text-lg)', fontWeight: 700, color: 'var(--text-primary)' }}>
          {concept.canonicalName}
        </h3>
        <button
          type="button"
          onClick={onClose}
          style={{
            padding: 'var(--space-1) var(--space-2)',
            backgroundColor: 'transparent',
            border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-md)',
            color: 'var(--text-secondary)',
            cursor: 'pointer',
          }}
          aria-label="Close detail"
        >
          ✕
        </button>
      </div>

      <div style={{ padding: 'var(--space-4)', flex: 1, overflow: 'auto' }}>
        {/* Status Badge */}
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 'var(--space-2)',
          padding: 'var(--space-2) var(--space-3)',
          backgroundColor: config.bg,
          border: `1px solid ${config.border}`,
          borderRadius: 'var(--radius-full)',
          color: config.fg,
          fontWeight: 600,
          fontSize: 'var(--text-sm)',
          marginBottom: 'var(--space-4)',
        }}>
          <span aria-hidden="true" style={{ fontSize: '1.25em' }}>{config.icon}</span>
          {config.label}
        </div>

        {/* Subject & Grade */}
        <div style={{ marginBottom: 'var(--space-4)', fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
          <p style={{ margin: '0 0 var(--space-1)' }}><strong>Subject:</strong> {concept.subject}</p>
          <p style={{ margin: 0 }}><strong>Grade Level:</strong> {concept.gradeLevel}</p>
        </div>

        {/* Metrics */}
        <div style={{ marginBottom: 'var(--space-4)', display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 'var(--space-3)' }}>
          {concept.independentAccuracy !== null && (
            <div style={{ padding: 'var(--space-3)', backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', textAlign: 'center' }}>
              <p style={{ margin: '0 0 4px', fontSize: 'var(--text-xs)', color: 'var(--text-tertiary)', textTransform: 'uppercase' }}>Independent Accuracy</p>
              <p style={{ margin: 0, fontSize: 'var(--text-xl)', fontWeight: 700, color: 'var(--text-primary)' }}>{Math.round(concept.independentAccuracy * 100)}%</p>
            </div>
          )}
          {concept.hintReliance !== null && (
            <div style={{ padding: 'var(--space-3)', backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', textAlign: 'center' }}>
              <p style={{ margin: '0 0 4px', fontSize: 'var(--text-xs)', color: 'var(--text-tertiary)', textTransform: 'uppercase' }}>Hint Reliance</p>
              <p style={{ margin: 0, fontSize: 'var(--text-xl)', fontWeight: 700, color: 'var(--text-primary)' }}>{Math.round(concept.hintReliance * 100)}%</p>
            </div>
          )}
          {concept.confidence !== null && (
            <div style={{ padding: 'var(--space-3)', backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', textAlign: 'center', gridColumn: 'span 2' }}>
              <p style={{ margin: '0 0 4px', fontSize: 'var(--text-xs)', color: 'var(--text-tertiary)', textTransform: 'uppercase' }}>Confidence</p>
              <p style={{ margin: 0, fontSize: 'var(--text-xl)', fontWeight: 700, color: 'var(--text-primary)' }}>{Math.round(concept.confidence * 100)}%</p>
            </div>
          )}
        </div>

        {/* Transfer Check */}
        {concept.transferCheckPassed !== null && (
          <div style={{
            marginBottom: 'var(--space-4)',
            padding: 'var(--space-3)',
            backgroundColor: concept.transferCheckPassed ? 'var(--status-low-bg)' : 'var(--status-high-bg)',
            border: `1px solid ${concept.transferCheckPassed ? 'var(--status-low-border)' : 'var(--status-high-border)'}`,
            borderRadius: 'var(--radius-md)',
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--space-2)',
            color: concept.transferCheckPassed ? 'var(--status-low-fg)' : 'var(--status-high-fg)',
          }}>
            <span aria-hidden="true" style={{ fontSize: '1.25em' }}>{concept.transferCheckPassed ? '✓' : '⚠'}</span>
            <span>
              <strong>Transfer Check:</strong> {concept.transferCheckPassed ? 'Passed' : 'Not Yet Passed'}
            </span>
          </div>
        )}

        {/* Active Misconceptions */}
        {concept.activeMisconceptions.length > 0 && (
          <div style={{ marginBottom: 'var(--space-4)' }}>
            <h4 style={{ margin: '0 0 var(--space-2)', fontSize: 'var(--text-sm)', fontWeight: 600, color: 'var(--text-secondary)' }}>
              Active Misconceptions
            </h4>
            <ul style={{ margin: 0, paddingLeft: 'var(--space-4)', fontSize: 'var(--text-sm)', color: 'var(--text-primary)' }}>
              {concept.activeMisconceptions.map((m, i) => (
                <li key={i} style={{ marginBottom: 'var(--space-1)' }}>{m}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Last Evidence */}
        {concept.lastEvidenceAt && (
          <p style={{ margin: 0, fontSize: 'var(--text-xs)', color: 'var(--text-tertiary)' }}>
            Last practice: {new Date(concept.lastEvidenceAt).toLocaleDateString()}
          </p>
        )}
      </div>
    </div>
  );
}

// Need to import useMemo
import { useMemo } from 'react';
