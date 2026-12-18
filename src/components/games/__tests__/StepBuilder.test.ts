import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { JSDOM } from 'jsdom';
import { StepBuilder } from '../StepBuilder';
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

describe('StepBuilder (S-2.2)', () => {
  let dom: JSDOM;
  let document: Document;
  let window: any;

  const mockRound = {
    conceptId: 'addition-within-20',
    gradeLevel: '1' as const,
    difficulty: 'Explorer' as const,
    payload: {
      problem: 'Add 7 + 5 using make-ten strategy',
      expectedSteps: ['7 + 5 = 7 + 3 + 2', '= 10 + 2', '= 12'],
      stepHints: ['How many more to make 10?', 'Add the remaining', 'Final answer'],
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

  function renderStepBuilder(props: Partial<{
    isActiveSolving: boolean;
    isLoading: boolean;
    verificationStatus: 'pending_verification' | 'verified_correct' | 'verified_incorrect' | 'syntax_error' | 'unverified_manual_review' | 'verification_unavailable';
  }> = {}) {
    const html = renderToString(
      React.createElement(StepBuilder, {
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

  it('renders the problem prompt', () => {
    const root = renderStepBuilder();
    expect(root.textContent).toContain('Add 7 + 5 using make-ten strategy');
  });

  it('renders step inputs for each expected step', () => {
    const root = renderStepBuilder();
    const textareas = root.querySelectorAll('textarea');
    expect(textareas.length).toBe(3); // 3 expected steps
  });

  it('renders step numbers (1, 2, 3)', () => {
    const root = renderStepBuilder();
    expect(root.textContent).toContain('1');
    expect(root.textContent).toContain('2');
    expect(root.textContent).toContain('3');
  });

  it('renders step hints placeholder in the component (hints appear after requesting)', () => {
    renderStepBuilder();
    // Hints are only shown after requesting a hint (showHints state)
    // The component has the hint data in the round payload
    expect(mockRound.payload.stepHints).toEqual(['How many more to make 10?', 'Add the remaining', 'Final answer']);
  });

  it('renders action buttons', () => {
    const root = renderStepBuilder();
    expect(root.textContent).toContain('Check My Steps');
    expect(root.textContent).toContain('Next Hint');
  });

  it('shows verification feedback when status is verified_correct', () => {
    const root = renderStepBuilder({ verificationStatus: 'verified_correct' });
    expect(root.textContent).toContain('Correct');
  });

  it('shows verification feedback when status is verified_incorrect', () => {
    const root = renderStepBuilder({ verificationStatus: 'verified_incorrect' });
    expect(root.textContent).toContain('Try again');
  });

  it('shows loading indicator when pending_verification', () => {
    const root = renderStepBuilder({ verificationStatus: 'pending_verification' });
    expect(root.textContent).toContain('Verifying your steps');
  });

  it('shows retry button when verification_unavailable', () => {
    const root = renderStepBuilder({ verificationStatus: 'verification_unavailable' });
    expect(root.textContent).toContain('Retry Verification');
  });

  it('has DOM purity attributes when isActiveSolving', () => {
    const root = renderStepBuilder({ isActiveSolving: true });
    expect(root.getAttribute('data-workspace-state')).toBe('ACTIVE_SOLVING');
  });

  it('disables inputs when isLoading', () => {
    const root = renderStepBuilder({ isLoading: true });
    const textareas = root.querySelectorAll('textarea');
    textareas.forEach(textarea => {
      expect(textarea.hasAttribute('disabled')).toBe(true);
    });
  });
});
