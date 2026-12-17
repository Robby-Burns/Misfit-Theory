"use client"

import React, { useState, useRef, useEffect } from 'react';

export interface MathSymbolKeypadProps {
  onInsertSymbol: (symbol: string) => void;
  disabled?: boolean;
  ariaLabel?: string;
}

const MATH_SYMBOLS = [
  { symbol: '+', label: 'Insert plus sign', char: '+' },
  { symbol: '−', label: 'Insert minus sign', char: '−' },
  { symbol: '×', label: 'Insert multiplication sign', char: '×' },
  { symbol: '÷', label: 'Insert division sign', char: '÷' },
  { symbol: '^', label: 'Insert exponent', char: '^' },
  { symbol: '/', label: 'Insert fraction slash', char: '/' },
  { symbol: '(', label: 'Insert left parenthesis', char: '(' },
  { symbol: ')', label: 'Insert right parenthesis', char: ')' },
  { symbol: '=', label: 'Insert equals sign', char: '=' },
  { symbol: '<', label: 'Insert less than', char: '<' },
  { symbol: '>', label: 'Insert greater than', char: '>' },
  { symbol: '√', label: 'Insert square root', char: '√' },
] as const;

export function MathSymbolKeypad({ 
  onInsertSymbol, 
  disabled = false,
  ariaLabel = 'Math symbol keypad'
}: MathSymbolKeypadProps) {
  const [expanded, setExpanded] = useState(false);
  const keypadRef = useRef<HTMLDivElement>(null);
  
  // Close on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (keypadRef.current && !keypadRef.current.contains(event.target as Node)) {
        setExpanded(false);
      }
    }
    
    if (expanded) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [expanded]);
  
  return (
    <div 
      ref={keypadRef}
      className="relative inline-flex"
      role="group"
      aria-label={ariaLabel}
    >
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        disabled={disabled}
        className="px-3 py-2 rounded-lg border bg-surface text-primary font-mono text-lg"
        style={{
          minWidth: '48px',
          minHeight: '48px',
          borderColor: 'var(--border-default)',
          backgroundColor: 'var(--bg-surface)',
          color: 'var(--text-primary)',
        }}
        aria-expanded={expanded}
        aria-controls="math-keypad-panel"
        aria-label={expanded ? 'Hide math symbols' : 'Show math symbols'}
      >
        ∑
      </button>
      
      {expanded && (
        <div
          id="math-keypad-panel"
          className="absolute bottom-full left-0 mb-2 p-3 rounded-lg border shadow-lg z-10"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-default)',
            boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
            minWidth: '280px',
          }}
          role="toolbar"
          aria-label="Math symbols"
        >
          <div className="flex flex-wrap gap-2 justify-center">
            {MATH_SYMBOLS.map(({ symbol, label, char }) => (
              <button
                key={symbol}
                type="button"
                onClick={() => onInsertSymbol(char)}
                disabled={disabled}
                className="w-12 h-12 rounded-lg border font-medium text-base transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                  borderColor: 'var(--border-default)',
                  minWidth: '44px',
                  minHeight: '44px',
                }}
                aria-label={label}
              >
                {symbol}
              </button>
            ))}
          </div>
          <p className="mt-2 text-center text-xs" style={{ color: 'var(--text-secondary)' }}>
            Tap symbols to insert at cursor position
          </p>
        </div>
      )}
    </div>
  );
}

// Alternative: Inline horizontal keypad for compact spaces
export function InlineMathSymbolKeypad({ 
  onInsertSymbol, 
  disabled = false,
  symbols = ['+', '−', '×', '÷', '^', '/', '(', ')', '=', '√'],
  ariaLabel = 'Math symbol keypad'
}: Omit<MathSymbolKeypadProps, 'onInsertSymbol'> & { onInsertSymbol: (symbol: string) => void; symbols?: string[] }) {
  const symbolLabels: Record<string, string> = {
    '+': 'Insert plus sign',
    '−': 'Insert minus sign',
    '×': 'Insert multiplication sign',
    '÷': 'Insert division sign',
    '^': 'Insert exponent',
    '/': 'Insert fraction slash',
    '(': 'Insert left parenthesis',
    ')': 'Insert right parenthesis',
    '=': 'Insert equals sign',
    '√': 'Insert square root',
  };
  
  return (
    <div 
      className="flex flex-wrap gap-1.5"
      role="toolbar"
      aria-label={ariaLabel}
    >
      {symbols.map(symbol => (
        <button
          key={symbol}
          type="button"
          onClick={() => onInsertSymbol(symbol)}
          disabled={disabled}
          className="w-11 h-11 rounded-lg border font-medium text-base transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2"
          style={{
            backgroundColor: 'var(--bg-surface)',
            color: 'var(--text-primary)',
            borderColor: 'var(--border-default)',
            minWidth: '44px',
            minHeight: '44px',
          }}
          aria-label={symbolLabels[symbol] || `Insert ${symbol}`}
        >
          {symbol}
        </button>
      ))}
    </div>
  );
}
