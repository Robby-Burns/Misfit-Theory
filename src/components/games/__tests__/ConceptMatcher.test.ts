import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { JSDOM } from 'jsdom';
import { ConceptMatcher } from '../ConceptMatcher';
import React from 'react';
import { renderToString } from 'react-dom/server';

// eslint-disable-next-line no-secrets/no-secrets
// Mock InlineMathSymbolKeypad
vi.mock('@/components/homework', () => ({
  InlineMathSymbolKeypad: ({ onInsertSymbol, disabled, symbols, ariaLabel }: any) => 
    React.createElement('div', { 'data-testid': 'math-keypad', 'aria-label': ariaLabel }, 
      symbols?.map((s: string) => React.createElement('button', { key: s, onClick: () => onInsertSymbol(s), disabled }, s))
    ),
}));

describe('ConceptMatcher (S-2.2)', () => {
  let dom: JSDOM;
  let document: Document;
  let window: any;

  const mockRound = {
    conceptId: 'addition-within-20',
    gradeLevel: '1' as const,
    difficulty: 'Explorer' as const,
    payload: {
      concept: 'addition',
      pairs: [
        { left: '5 + 3', right: '8' },
        { left: '7 + 6', right: '13' },
        { left: '9 + 4', right: '13' },
        { left: '8 + 8', right: '16' },
      ],
      distractors: ['12', '14', '15'],
    },
  };

  const mockCallbacks = {
    onSubmit: vi.fn().mockResolvedValue(undefined),
    onRequestHint: vi.fn().mockResolvedValue(undefined),
    onRetryVerification: vi.fn().mockResolvedValue(undefined),
  };

  beforeEach(() => {
    dom = new JSDOM('<!DOCTYPE html><html><body></body></html>', {
      url: 'http://localhost',
      pretendToBeVisual: true,
      runScripts: 'dangerously',
    });
    document = dom.window.document;
    window = dom.window;
    global.window = window;
    global.document = document;
    global.HTMLElement = window.HTMLElement;
    global.Element = window.Element;
    global.Node = window.Node;
    
    window.getComputedStyle = vi.fn(( _el: Element) => ({
      animationName: 'none',
      getPropertyValue: () => '',
    }));
    
    vi.clearAllMocks();
  });

  afterEach(() => {
    dom.window.close();
  });

  function renderConceptMatcher(props: Partial<{
    isActiveSolving: boolean;
    isLoading: boolean;
    verificationStatus: 'pending_verification' | 'verified_correct' | 'verified_incorrect' | 'syntax_error' | 'unverified_manual_review' | 'verification_unavailable';
  }> = {}) {
    const html = renderToString(
      React.createElement(ConceptMatcher, {
        round: mockRound,
        isActiveSolving: props.isActiveSolving ?? true,
        onSubmit: mockCallbacks.onSubmit,
        onRequestHint: mockCallbacks.onRequestHint,
        isLoading: props.isLoading ?? false,
        verificationStatus: props.verificationStatus ?? 'unverified_manual_review',
        onRetryVerification: mockCallbacks.onRetryVerification,
      })
    );
    
    const wrapper = document.createElement('div');
    wrapper.innerHTML = html;
    return wrapper.firstElementChild as HTMLElement;
  }

  it('renders the concept name', () => {
    const root = renderConceptMatcher();
    expect(root.textContent).toContain('addition');
  });

  it('renders left column items (concepts)', () => {
    const root = renderConceptMatcher();
    expect(root.textContent).toContain('5 + 3');
    expect(root.textContent).toContain('7 + 6');
    expect(root.textContent).toContain('9 + 4');
    expect(root.textContent).toContain('8 + 8');
  });

  it('renders right column items (representations + distractors)', () => {
    const root = renderConceptMatcher();
    expect(root.textContent).toContain('8');
    expect(root.textContent).toContain('13');
    expect(root.textContent).toContain('16');
    expect(root.textContent).toContain('12');
    expect(root.textContent).toContain('14');
    expect(root.textContent).toContain('15');
  });

  it('renders column labels', () => {
    const root = renderConceptMatcher();
    expect(root.textContent).toContain('Concepts / Definitions');
    expect(root.textContent).toContain('Representations / Answers');
  });

  it('renders action buttons', () => {
    const root = renderConceptMatcher();
    expect(root.textContent).toContain('Submit Matches');
    expect(root.textContent).toContain('Next Hint');
  });

  it('shows verification feedback when correct', () => {
    const root = renderConceptMatcher({ 
      verificationStatus: 'verified_correct' 
    });
    expect(root.textContent).toContain('Perfect');
  });

  it('shows verification feedback when incorrect', () => {
    const root = renderConceptMatcher({ 
      verificationStatus: 'verified_incorrect' 
    });
    expect(root.textContent).toContain('incorrect');
  });

  it('shows loading indicator when pending_verification', () => {
    const root = renderConceptMatcher({ verificationStatus: 'pending_verification' });
    expect(root.textContent).toContain('Verifying your matches');
  });

  it('shows retry button when verification_unavailable', () => {
    const root = renderConceptMatcher({ verificationStatus: 'verification_unavailable' });
    expect(root.textContent).toContain('Retry Verification');
  });

  it('has DOM purity attributes when isActiveSolving', () => {
    const root = renderConceptMatcher({ isActiveSolving: true });
    expect(root.getAttribute('data-workspace-state')).toBe('ACTIVE_SOLVING');
  });

  it('disables buttons when isLoading', () => {
    const root = renderConceptMatcher({ isLoading: true });
    const buttons = root.querySelectorAll('button');
    buttons.forEach(button => {
      expect(button.hasAttribute('disabled')).toBe(true);
    });
  });
});
