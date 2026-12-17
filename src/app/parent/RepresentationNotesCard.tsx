"use client";

import React from 'react';

export interface RepresentationNote {
  conceptId: string;
  conceptName: string;
  subject: string;
  notes: string;
  helpfulRepresentations: Array<{
    type: string;
    description: string;
    evidenceCount: number;
  }>;
}

interface RepresentationNotesCardProps {
  notes: RepresentationNote[];
}

export function RepresentationNotesCard({ notes }: RepresentationNotesCardProps) {
  if (notes.length === 0) {
    return (
      <section aria-labelledby="rep-notes-title" style={{ width: '100%' }}>
        <h2 id="rep-notes-title" style={{ margin: '0 0 var(--space-3)', fontSize: 'var(--text-xl)', fontWeight: 700, color: 'var(--text-primary)' }}>
          What Helps This Learner Click
        </h2>
        <div style={{
          padding: 'var(--space-6)',
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-default)',
          borderRadius: 'var(--radius-card)',
          textAlign: 'center',
          color: 'var(--text-secondary)',
        }}>
          <p style={{ margin: '0 0 var(--space-2)', fontSize: 'var(--text-base)' }}>
            No representation notes yet
          </p>
          <p style={{ margin: 0, fontSize: 'var(--text-sm)' }}>
            Once this learner practices concepts, helpful instructional approaches will appear here.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section aria-labelledby="rep-notes-title" style={{ width: '100%' }}>
      <h2 id="rep-notes-title" style={{ margin: '0 0 var(--space-3)', fontSize: 'var(--text-xl)', fontWeight: 700, color: 'var(--text-primary)' }}>
        What Helps This Learner Click
      </h2>
      <p style={{ margin: '0 0 var(--space-4)', fontSize: 'var(--text-sm)', color: 'var(--text-tertiary)' }}>
        Based on how this learner has responded to different instructional approaches. No learning style labels — just what worked.
      </p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
        {notes.map(note => (
          <article
            key={note.conceptId}
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-default)',
              borderRadius: 'var(--radius-card)',
              padding: 'var(--space-4)',
            }}
          >
            <header style={{ marginBottom: 'var(--space-3)', paddingBottom: 'var(--space-2)', borderBottom: '1px solid var(--border-default)' }}>
              <h3 style={{ margin: '0 0 var(--space-1)', fontSize: 'var(--text-base)', fontWeight: 600, color: 'var(--text-primary)' }}>
                {note.conceptName}
              </h3>
              <span style={{
                fontSize: 'var(--text-xs)',
                padding: '2px 8px',
                backgroundColor: 'var(--accent-primary)15',
                color: 'var(--accent-primary)',
                borderRadius: 'var(--radius-full)',
                fontWeight: 500,
                textTransform: 'capitalize',
              }}>
                {note.subject}
              </span>
            </header>

            <div style={{ fontSize: 'var(--text-sm)', lineHeight: 1.6, color: 'var(--text-secondary)' }}>
              <p style={{ margin: '0 0 var(--space-3)' }}>{note.notes}</p>

              {note.helpfulRepresentations.length > 0 && (
                <details style={{ border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
                  <summary style={{
                    padding: 'var(--space-2) var(--space-3)',
                    cursor: 'pointer',
                    fontWeight: 500,
                    backgroundColor: 'var(--bg-elevated)',
                    color: 'var(--text-primary)',
                    listStyle: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-2)',
                  }}>
                    ▸ Helpful Representations ({note.helpfulRepresentations.length})
                  </summary>
                  <ul style={{ margin: 0, padding: 'var(--space-3)', listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                    {note.helpfulRepresentations.map((rep, i) => (
                      <li key={i} style={{
                        padding: 'var(--space-2) var(--space-3)',
                        backgroundColor: 'var(--bg-canvas)',
                        border: '1px solid var(--border-default)',
                        borderRadius: 'var(--radius-md)',
                        fontSize: 'var(--text-sm)',
                        color: 'var(--text-primary)',
                      }}>
                        <strong>{rep.type}:</strong> {rep.description}
                        {rep.evidenceCount > 1 && (
                          <span style={{
                            marginLeft: 'var(--space-2)',
                            fontSize: 'var(--text-xs)',
                            padding: '1px 6px',
                            backgroundColor: 'var(--status-low-bg)',
                            color: 'var(--status-low-fg)',
                            borderRadius: 'var(--radius-full)',
                          }}>
                            {rep.evidenceCount} sessions
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
