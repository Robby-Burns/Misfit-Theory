"use client"

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ElementConfidenceChip, type ConfidenceLevel } from './ConfidenceBadge';
import { InlineMathSymbolKeypad } from './MathSymbolKeypad';

export interface PerElementConfidence {
  problem_number: ConfidenceLevel;
  printed_equation: ConfidenceLevel;
  handwritten_work: ConfidenceLevel;
  critical_symbols: ConfidenceLevel;
  diagram_labels: ConfidenceLevel;
}

export interface HomeworkItemForGate {
  id: string;
  problemNumber: string | null;
  rawText: string;
  confidence: ConfidenceLevel;
  boundingBox: { x: number; y: number; width: number; height: number };
  perElementConfidence: PerElementConfidence;
  hasSemanticConflict: boolean;
  conflictReason: string | null;
  imageUrl: string | null;
  rawOcrJson: Record<string, unknown>;
  confirmedByUser: boolean;
}

export interface OcrConfirmationGateProps {
  item: HomeworkItemForGate;
  onConfirm: (confirmedText: string, corrections: Record<string, unknown>, confirmedElements: Record<string, unknown>) => Promise<void>;
  onCancel?: () => void;
  onEdit?: (itemId: string) => void;
  disabled?: boolean;
}

const ELEMENT_ORDER: Array<keyof PerElementConfidence> = [
  'problem_number',
  'printed_equation',
  'handwritten_work',
  'critical_symbols',
  'diagram_labels',
];


export function OcrConfirmationGate({
  item,
  onConfirm,
  onEdit,
  disabled = false,
}: OcrConfirmationGateProps) {
  const [zoom, setZoom] = useState(150);
  const [editText, setEditText] = useState(item.rawText);
  const [previewText, setPreviewText] = useState(item.rawText);
  const [errors, setErrors] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [imageError, setImageError] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);

  // Update preview when edit text changes
  useEffect(() => {
    setPreviewText(editText);
    validateMathSyntax(editText);
  }, [editText]);

  const validateMathSyntax = useCallback((text: string) => {
    const errs: string[] = [];
    let parenCount = 0;
    for (const char of text) {
      if (char === '(') parenCount++;
      if (char === ')') parenCount--;
      if (parenCount < 0) {
        errs.push('Unmatched closing parenthesis');
        break;
      }
    }
    if (parenCount > 0) {
      errs.push('Unmatched opening parenthesis');
    }
    if (/[+\-*/^]\s*[+\-*/^]/.test(text)) {
      errs.push('Consecutive operators detected');
    }
    setErrors(errs);
  }, []);

  const handleInsertSymbol = useCallback((symbol: string) => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const newText = editText.slice(0, start) + symbol + editText.slice(end);

    setEditText(newText);

    // Move cursor after inserted symbol
    setTimeout(() => {
      textarea.selectionStart = textarea.selectionEnd = start + symbol.length;
      textarea.focus();
    }, 0);
  }, [editText]);

  const handleReset = useCallback(() => {
    setEditText(item.rawText);
    setErrors([]);
  }, [item.rawText]);

  const handleSubmit = async () => {
    if (!editText.trim()) {
      setErrors(['Enter the problem text before confirming.']);
      return;
    }

    if (errors.length > 0) {
      // Allow submission with warning - non-blocking
      // The API will return guidance but allow confirmation
    }

    setSubmitting(true);
    try {
      const corrections = { userText: editText.trim(), originalText: item.rawText };
      const confirmedElements: Record<string, boolean> = {};

      ELEMENT_ORDER.forEach(element => {
        const level = item.perElementConfidence[element];
        if (level === 'low' || level === 'medium' || item.hasSemanticConflict) {
          confirmedElements[element] = true;
        }
      });

      await onConfirm(editText.trim(), corrections, confirmedElements);
    } catch (error) {
      console.error('Confirmation failed:', error);
      setErrors(['Failed to confirm. Please try again.']);
    } finally {
      setSubmitting(false);
    }
  };

  const handleImageError = () => {
    setImageError(true);
  };

  const handleRefreshImage = async () => {
    setImageError(false);
    // In a real implementation, this would fetch a new signed URL
    // For now, just retry the same URL
    if (imageRef.current) {
      imageRef.current.src = item.imageUrl || '';
    }
  };


  return (
    <div
      className="ocr-confirmation-gate"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '1.5rem',
        width: '100%',
      }}
      role="form"
      aria-labelledby="gate-title"
    >
      {/* Snippet Viewer */}
      <section aria-labelledby="snippet-title" style={{ width: '100%' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <h3 id="snippet-title" style={{ margin: 0, fontSize: '1rem', fontWeight: '600' }}>
            Cropped Problem Snippet
          </h3>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <button
              type="button"
              onClick={() => setZoom(Math.max(100, zoom - 50))}
              disabled={zoom <= 100 || disabled}
              className="px-2 py-1 rounded border text-sm"
              style={{ minWidth: '44px', minHeight: '44px' }}
              aria-label="Zoom out"
            >
              −
            </button>
            <span style={{ fontSize: '0.875rem', fontWeight: '500', minWidth: '3.5rem', textAlign: 'center' }}>
              {zoom}%
            </span>
            <button
              type="button"
              onClick={() => setZoom(Math.min(200, zoom + 50))}
              disabled={zoom >= 200 || disabled}
              className="px-2 py-1 rounded border text-sm"
              style={{ minWidth: '44px', minHeight: '44px' }}
              aria-label="Zoom in"
            >
              +
            </button>
            <button
              type="button"
              onClick={() => item.imageUrl && window.open(item.imageUrl, '_blank')}
              disabled={!item.imageUrl || disabled}
              className="px-3 py-1 rounded border text-sm"
              style={{ minWidth: '44px', minHeight: '44px' }}
            >
              View Full Sheet
            </button>
          </div>
        </div>

        <div
          style={{
            position: 'relative',
            width: '100%',
            aspectRatio: '4/3',
            borderRadius: 'var(--radius-card, 0.75rem)',
            overflow: 'hidden',
            backgroundColor: 'var(--bg-surface)',
            border: '2px solid var(--border-default)',
          }}
        >
          {imageError ? (
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              height: '100%',
              padding: '2rem',
              textAlign: 'center',
              color: 'var(--text-secondary)',
            }}>
              <p style={{ margin: '0 0 1rem' }}>Unable to load worksheet preview</p>
              <button
                type="button"
                onClick={handleRefreshImage}
                disabled={disabled}
                className="px-4 py-2 rounded border"
                style={{ minWidth: '44px', minHeight: '44px' }}
              >
                Refresh Photo Preview
              </button>
            </div>
          ) : item.imageUrl ? (
            <img
              ref={imageRef}
              src={item.imageUrl}
              alt={`Cropped photo of Problem ${item.problemNumber || '?'} from uploaded worksheet`}
              onError={handleImageError}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                transform: `scale(${zoom / 100})`,
                transformOrigin: 'center center',
                transition: 'transform 0.15s ease',
              }}
            />
          ) : (
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              height: '100%',
              padding: '2rem',
              textAlign: 'center',
              color: 'var(--text-secondary)',
            }}>
              <p style={{ margin: 0 }}>Worksheet photo not available</p>
            </div>
          )}
        </div>
      </section>

      {/* Element Confidence Breakdown */}
      <section aria-labelledby="elements-title" style={{ width: '100%' }}>
        <h3 id="elements-title" style={{ margin: '0 0 1rem', fontSize: '1rem', fontWeight: '600' }}>
          Flagged Elements
        </h3>
        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label="Element confidence levels"
          style={{ width: '100%' }}
        >
          {ELEMENT_ORDER.map(element => {
            const level = item.perElementConfidence[element];

            return (
              <ElementConfidenceChip
                key={element}
                element={element}
                level={item.hasSemanticConflict && element === 'critical_symbols' ? 'conflict' : level}
              />
            );
          })}
        </div>

        {item.hasSemanticConflict && (
          <div
            className="mt-3 p-3 rounded-lg border"
            role="alert"
            style={{
              backgroundColor: 'var(--status-low-bg, #FEE2E2)',
              borderColor: 'var(--status-low-fg, #991B1B)',
              color: 'var(--status-low-fg, #991B1B)',
            }}
          >
            <strong>⚠ Math Check Conflict:</strong> {item.conflictReason || 'OCR-SymPy parser conflict detected'}
          </div>
        )}
      </section>

      {/* Inline Editor */}
      <section aria-labelledby="editor-title" style={{ width: '100%' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
          <h3 id="editor-title" style={{ margin: 0, fontSize: '1rem', fontWeight: '600' }}>
            Check & Edit Problem
          </h3>
          {onEdit && (
            <button
              type="button"
              onClick={() => onEdit(item.id)}
              disabled={disabled}
              className="px-3 py-1.5 rounded border text-sm"
              style={{ minWidth: '44px', minHeight: '44px' }}
            >
              Edit text
            </button>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <label htmlFor={`edit-${item.id}`} className="sr-only">
            Problem text
          </label>
          <textarea
            ref={textareaRef}
            id={`edit-${item.id}`}
            value={editText}
            onChange={(e) => setEditText(e.target.value)}
            disabled={disabled || submitting}
            rows={3}
            className="w-full px-4 py-3 rounded-lg border font-mono text-base resize-y focus:outline-none focus:ring-2 focus:ring-offset-2"
            style={{
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              borderColor: errors.length > 0 ? 'var(--status-low-fg, #991B1B)' : 'var(--border-default)',
              minHeight: '100px',
              fontSize: '1rem',
              lineHeight: '1.5',
            }}
            aria-describedby={`edit-${item.id}-desc ${errors.length > 0 ? `edit-${item.id}-error` : ''}`}
            aria-invalid={errors.length > 0}
          />
          <div id={`edit-${item.id}-desc`} style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
            Edit the problem text above. Use the math symbol buttons below for special characters.
          </div>

          {errors.length > 0 && (
            <div
              id={`edit-${item.id}-error`}
              role="alert"
              className="text-sm"
              style={{ color: 'var(--status-low-fg, #991B1B)' }}
            >
              {errors.map((err, i) => <p key={i}>{err}</p>)}
            </div>
          )}

          {/* Math Symbol Keypad */}
          <InlineMathSymbolKeypad
            onInsertSymbol={handleInsertSymbol}
            disabled={disabled || submitting}
          />

          {/* Live Preview */}
          <div style={{ padding: '1rem', borderRadius: 'var(--radius-card, 0.75rem)', border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)' }}>
            <div style={{ fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>
              Preview:
            </div>
            <div
              className="font-mono text-base"
              style={{
                color: 'var(--text-primary)',
                fontFamily: 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, monospace',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
              }}
            >
              {previewText || '(empty)'}
            </div>
          </div>

          {/* Original Machine Read Disclosure */}
          <details style={{ border: '1px solid var(--border-default)', borderRadius: 'var(--radius-card, 0.75rem)', overflow: 'hidden' }}>
            <summary
              style={{
                padding: '0.75rem 1rem',
                cursor: 'pointer',
                fontWeight: '500',
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                listStyle: 'none',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
              }}
            >
              ▸ View original machine read
            </summary>
            <div style={{ padding: '1rem', fontSize: '0.875rem', fontFamily: 'monospace', backgroundColor: 'var(--bg-canvas)', color: 'var(--text-secondary)', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
              {JSON.stringify(item.rawOcrJson, null, 2)}
            </div>
          </details>

          {/* Actions */}
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={handleReset}
              disabled={disabled || submitting || editText === item.rawText}
              className="px-4 py-2 rounded-lg border text-sm font-medium"
              style={{
                minWidth: '44px',
                minHeight: '44px',
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                borderColor: 'var(--border-default)',
              }}
            >
              Reset
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={disabled || submitting || !editText.trim()}
              className="px-4 py-2 rounded-lg text-sm font-medium"
              style={{
                minWidth: '44px',
                minHeight: '44px',
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-on-primary)',
                border: 'none',
              }}
            >
              {submitting ? 'Confirming…' : 'Confirm & Unlock Problem'}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
