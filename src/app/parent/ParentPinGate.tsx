"use client";

import React, { useState, useRef, useEffect } from 'react';

interface ParentPinGateProps {
  onSuccess: () => void;
  onBackToWorkspace: () => void;
}

export function ParentPinGate({ onSuccess, onBackToWorkspace }: ParentPinGateProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [pinDigits, setPinDigits] = useState<string[]>(['', '', '', '']);
  const inputsRef = useRef<(HTMLInputElement | null)[]>([]);
  const firstInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    firstInputRef.current?.focus();
  }, []);

  const handleDigitChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value) || value.length > 1) return;
    const newDigits = [...pinDigits];
    newDigits[index] = value;
    setPinDigits(newDigits);
    setPin(newDigits.join(''));

    if (value && index < 3) {
      inputsRef.current[index + 1]?.focus();
    } else if (!value && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !pinDigits[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
    if (e.key === 'ArrowLeft' && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
    if (e.key === 'ArrowRight' && index < 3) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    e.preventDefault();
    const clipboardData = e.clipboardData;
    const pasted = clipboardData.getData('text').replace(/\D/g, '').slice(0, 4);
    const digits = pasted.split('');
    digits.forEach((d, i) => {
      if (i < 4) {
        setPinDigits(prev => {
          const next = [...prev];
          next[i] = d;
          return next;
        });
      }
    });
    setPin(pasted);
    inputsRef.current[Math.min(digits.length, 3)]?.focus();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pin.length !== 4) {
      setError('Enter your 4-digit Parent PIN');
      return;
    }

    setError('');
    setSubmitting(true);

    try {
      const res = await fetch('/api/auth/parent-elevate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ parentPin: pin }),
        credentials: 'include',
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'PIN didn\'t match — try again');
        setPin('');
        setPinDigits(['', '', '', '']);
        setTimeout(() => firstInputRef.current?.focus(), 100);
        return;
      }

      onSuccess();
    } catch {
      setError('Connection error — please try again');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 'var(--space-6)',
      backgroundColor: 'var(--bg-canvas)',
    }}>
      <div style={{
        width: '100%',
        maxWidth: 400,
        padding: 'var(--space-8)',
        backgroundColor: 'var(--bg-surface)',
        border: '1px solid var(--border-default)',
        borderRadius: 'var(--radius-xl)',
        boxShadow: '0 4px 24px rgba(0,0,0,0.08)',
      }}>
        <header style={{ textAlign: 'center', marginBottom: 'var(--space-8)' }}>
          <div style={{
            width: 64,
            height: 64,
            margin: '0 auto var(--space-4)',
            borderRadius: 'var(--radius-full)',
            backgroundColor: 'var(--accent-primary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--text-on-accent)',
            fontSize: '1.5rem',
          }}>
            🔐
          </div>
          <h1 style={{ margin: '0 0 var(--space-2)', fontSize: 'var(--text-2xl)', fontWeight: 700, color: 'var(--text-primary)' }}>
            Parent Area
          </h1>
          <p style={{ margin: 0, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            Enter your Parent PIN to access the supportive dashboard.
            Your child\'s learning space stays private and calm.
          </p>
        </header>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          <label htmlFor="pin-input" className="sr-only">Parent PIN</label>
          <div
            onPaste={handlePaste}
            style={{
              display: 'flex',
              justifyContent: 'center',
              gap: 'var(--space-3)',
              marginBottom: 'var(--space-2)',
            }}
          >
            {pinDigits.map((digit, index) => (
              <input
                key={index}
                ref={el => { inputsRef.current[index] = el; if (index === 0) firstInputRef.current = el; }}
                id={`pin-${index}`}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={1}
                value={digit}
                onChange={e => handleDigitChange(index, e.target.value)}
                onKeyDown={e => handleKeyDown(index, e)}
                autoComplete="one-time-code"
                style={{
                  width: 56,
                  height: 56,
                  textAlign: 'center',
                  fontSize: '1.5rem',
                  fontWeight: 600,
                  letterSpacing: '0.1em',
                  border: `2px solid ${error ? 'var(--status-high-fg)' : 'var(--border-default)'}`,
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: 'var(--bg-canvas)',
                  color: 'var(--text-primary)',
                  outline: 'none',
                  transition: 'border-color var(--motion-fast)',
                }}
                aria-label={`PIN digit ${index + 1}`}
                disabled={submitting}
              />
            ))}
          </div>

          {error && (
            <p role="alert" style={{
              margin: 0,
              padding: 'var(--space-2) var(--space-3)',
              backgroundColor: 'var(--status-high-bg)',
              border: '1px solid var(--status-high-border)',
              borderRadius: 'var(--radius-md)',
              color: 'var(--status-high-fg)',
              fontSize: 'var(--text-sm)',
              textAlign: 'center',
            }}>
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || pin.length !== 4}
            style={{
              padding: 'var(--space-3) var(--space-6)',
              backgroundColor: pin.length === 4 ? 'var(--accent-primary)' : 'var(--border-default)',
              color: pin.length === 4 ? 'var(--text-on-accent)' : 'var(--text-tertiary)',
              border: 'none',
              borderRadius: 'var(--radius-md)',
              fontSize: 'var(--text-base)',
              fontWeight: 600,
              cursor: pin.length === 4 ? 'pointer' : 'not-allowed',
              minHeight: 'var(--touch-target-min)',
              transition: 'background-color var(--motion-fast)',
            }}
          >
            {submitting ? 'Verifying…' : 'Enter Parent Area'}
          </button>
        </form>

        <button
          type="button"
          onClick={onBackToWorkspace}
          style={{
            marginTop: 'var(--space-6)',
            padding: 'var(--space-2) var(--space-4)',
            backgroundColor: 'transparent',
            border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-md)',
            color: 'var(--text-secondary)',
            fontSize: 'var(--text-sm)',
            cursor: 'pointer',
            width: '100%',
            transition: 'all var(--motion-fast)',
          }}
        >
          ← Back to My Workspace
        </button>
      </div>
    </main>
  );
}
