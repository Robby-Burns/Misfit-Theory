import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { JSDOM } from 'jsdom';
import { SpotTheBug } from '../SpotTheBug';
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

describe('SpotTheBug (S-2.2)', () => {
  let dom: JSDOM;
  let document: Document;
  let window: any;

  const mockRound = {
    conceptId: 'addition-within-20',
    gradeLevel: '1' as const,
    difficulty: 'Explorer' as const,
    payload: {
      problem: 'Add 9 + 6 using make-ten',
      correctSteps: ['9 + 6 = 9 + 1 + 5', '= 10 + 5', '= 15'],
      buggyStepIndex: 1,
      buggyStep: '= 10 + 4',
      bugType: 'arithmetic' as const,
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

  function renderSpotTheBug(props: Partial<{
    isActiveSolving: boolean;
    isLoading: boolean;
    verificationStatus: 'pending_verification' | 'verified_correct' | 'verified_incorrect' | 'syntax_error' | 'unverified_manual_review' | 'verification_unavailable';
  }> = {}) {
    const html = renderToString(
      React.createElement(SpotTheBug, {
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
    const root = renderSpotTheBug();
    expect(root.textContent).toContain('Add 9 + 6 using make-ten');
  });

  it('renders "Spot the Bug" instruction', () => {
    const root = renderSpotTheBug();
    expect(root.textContent).toContain('Spot the Bug');
    expect(root.textContent).toContain('contains an error');
  });

  it('renders all steps with bug injected', () => {
    const root = renderSpotTheBug();
    expect(root.textContent).toContain('9 + 6 = 9 + 1 + 5'); // Step 1 (correct)
    expect(root.textContent).toContain('= 10 + 4'); // Step 2 (buggy)
    expect(root.textContent).toContain('= 15'); // Step 3 (correct)
  });

  it('renders step numbers', () => {
    const root = renderSpotTheBug();
    expect(root.textContent).toContain('1');
    expect(root.textContent).toContain('2');
    expect(root.textContent).toContain('3');
  });

  it('renders action buttons', () => {
    const root = renderSpotTheBug();
    expect(root.textContent).toContain('Submit Bug Location');
    expect(root.textContent).toContain('Next Hint');
  });

  it('has bug type in round payload', () => {
    expect(mockRound.payload.bugType).toBe('arithmetic');
  });

  it('shows verification feedback when correct', () => {
    const root = renderSpotTheBug({ 
      verificationStatus: 'verified_correct' 
    });
    expect(root.textContent).toContain('Correct');
  });

  it('shows verification feedback when incorrect', () => {
    const root = renderSpotTheBug({ 
      verificationStatus: 'verified_incorrect' 
    });
    expect(root.textContent).toContain('not the buggy one');
  });

  it('shows loading indicator when pending_verification', () => {
    const root = renderSpotTheBug({ verificationStatus: 'pending_verification' });
    expect(root.textContent).toContain('Verifying your selection');
  });

  it('shows retry button when verification_unavailable', () => {
    const root = renderSpotTheBug({ verificationStatus: 'verification_unavailable' });
    expect(root.textContent).toContain('Retry Verification');
  });

  it('has DOM purity attributes when isActiveSolving', () => {
    const root = renderSpotTheBug({ isActiveSolving: true });
    expect(root.getAttribute('data-workspace-state')).toBe('ACTIVE_SOLVING');
  });

  it('disables buttons when isLoading', () => {
    const root = renderSpotTheBug({ isLoading: true });
    const buttons = root.querySelectorAll('button');
    buttons.forEach(button => {
      expect(button.hasAttribute('disabled')).toBe(true);
    });
  });
});
