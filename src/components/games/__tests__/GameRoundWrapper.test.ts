import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { JSDOM } from 'jsdom';
import { GameRoundWrapper } from '../GameRoundWrapper';
import React from 'react';
import { renderToString } from 'react-dom/server';

describe('GameRoundWrapper (S-2.2) - DOM Purity Enforcement', () => {
  let dom: JSDOM;
  let document: Document;
  let window: any;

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
    global.MutationObserver = window.MutationObserver;
    
    window.getComputedStyle = vi.fn((el: Element) => {
      const style = el.getAttribute('style') || '';
      const animations = style.match(/animation[^;]*;/g) || [];
      return {
        animationName: animations.length > 0 ? 'test-animation' : 'none',
        getPropertyValue: (prop: string) => {
          if (prop === '--workspace-purity') return el.getAttribute('data-workspace-purity') || '';
          if (prop === '--animation-duration') return el.getAttribute('data-animation-duration') || '';
          if (prop === '--transition-duration') return el.getAttribute('data-transition-duration') || '';
          return '';
        },
      } as CSSStyleDeclaration;
    });
  });

  afterEach(() => {
    dom.window.close();
    vi.clearAllMocks();
  });

  function renderWrapper(isActiveSolving: boolean, children: React.ReactNode = 'Test Content') {
    const html = renderToString(
      React.createElement(GameRoundWrapper, { isActiveSolving, children })
    );
    
    const wrapper = document.createElement('div');
    wrapper.innerHTML = html;
    return wrapper.firstElementChild as HTMLElement;
  }

  // eslint-disable-next-line no-secrets/no-secrets
it('renders with data-workspace-state="ACTIVE_SOLVING" when isActiveSolving=true', () => {
    const root = renderWrapper(true);
    expect(root.getAttribute('data-workspace-state')).toBe('ACTIVE_SOLVING');
  });

  // eslint-disable-next-line no-secrets/no-secrets
it('renders with data-workspace-state="SESSION_COMPLETE" when isActiveSolving=false', () => {
    const root = renderWrapper(false);
    expect(root.getAttribute('data-workspace-state')).toBe('SESSION_COMPLETE');
  });

  it('sets data-workspace-purity for ACTIVE_SOLVING', () => {
    const root = renderWrapper(true);
    expect(root.getAttribute('data-workspace-purity')).toBe('enforced');
    expect(root.getAttribute('data-animation-duration')).toBe('0ms');
    expect(root.getAttribute('data-transition-duration')).toBe('0ms');
  });

  it('sets data-workspace-purity to inactive for SESSION_COMPLETE', () => {
    const root = renderWrapper(false);
    expect(root.getAttribute('data-workspace-purity')).toBe('inactive');
    expect(root.hasAttribute('data-animation-duration')).toBe(false);
    expect(root.hasAttribute('data-transition-duration')).toBe(false);
  });

  it('passes children through correctly', () => {
    const root = renderWrapper(true, React.createElement('span', null, 'Test Content'));
    expect(root.textContent).toContain('Test Content');
  });

  it('applies custom className', () => {
    const html = renderToString(
      React.createElement(GameRoundWrapper, { isActiveSolving: true, className: 'custom-class', children: 'Content' })
    );
    expect(html).toContain('custom-class');
  });
});
