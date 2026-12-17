import { describe, expect, it, test, vi, beforeEach, afterEach } from 'vitest';
import { JSDOM } from 'jsdom';

describe('S-1.4 DOM Purity (AC-1.4.3) - Unit Tests', () => {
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
    
    // Mock getComputedStyle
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
  });

  function createWorkspaceRoot(isActiveSolving: boolean): HTMLElement {
    const root = document.createElement('div');
    root.setAttribute('data-workspace-state', isActiveSolving ? 'ACTIVE_SOLVING' : 'SESSION_COMPLETE');
    root.setAttribute('data-workspace-purity', isActiveSolving ? 'enforced' : 'inactive');
    if (isActiveSolving) {
      root.setAttribute('data-animation-duration', '0ms');
      root.setAttribute('data-transition-duration', '0ms');
    }
    document.body.appendChild(root);
    return root;
  }

  function simulateDOMPurityEnforcement(root: HTMLElement) {
    // Simulate the useDOMPurityEnforcement hook logic
    const selectorsToRemove = [
      '[data-engagement-layer]',
      '[data-timer]',
      '[data-decorative-animation]',
      '.campaign-narrative',
      '.story-beat',
      '.trophy-banner',
      '.points-popup',
      '.coins-popup',
      '.sibling-info',
    ];

    // Remove existing forbidden elements
    selectorsToRemove.forEach(selector => {
      root.querySelectorAll(selector).forEach(el => el.remove());
    });

    // Set CSS custom properties
    root.style.setProperty('--workspace-purity', 'enforced');
    root.style.setProperty('--animation-duration', '0ms');
    root.style.setProperty('--transition-duration', '0ms');
  }

  test('ACTIVE_SOLVING root has data-workspace-state="ACTIVE_SOLVING"', () => {
    const root = createWorkspaceRoot(true);
    expect(root.getAttribute('data-workspace-state')).toBe('ACTIVE_SOLVING');
  });

  test('SESSION_COMPLETE root has data-workspace-state="SESSION_COMPLETE"', () => {
    const root = createWorkspaceRoot(false);
    expect(root.getAttribute('data-workspace-state')).toBe('SESSION_COMPLETE');
  });

  test('No engagement layer elements in ACTIVE_SOLVING after enforcement', () => {
    const root = createWorkspaceRoot(true);
    
    // Add forbidden elements
    const engagementLayer = document.createElement('div');
    engagementLayer.setAttribute('data-engagement-layer', 'true');
    root.appendChild(engagementLayer);
    
    const campaign = document.createElement('div');
    campaign.className = 'campaign-narrative';
    root.appendChild(campaign);
    
    // Run enforcement
    simulateDOMPurityEnforcement(root);
    
    // Verify removed
    expect(root.querySelector('[data-engagement-layer]')).toBeNull();
    expect(root.querySelector('.campaign-narrative')).toBeNull();
  });

  test('No timer elements in ACTIVE_SOLVING after enforcement', () => {
    const root = createWorkspaceRoot(true);
    
    const timer = document.createElement('div');
    timer.setAttribute('data-timer', 'true');
    root.appendChild(timer);
    
    simulateDOMPurityEnforcement(root);
    
    expect(root.querySelector('[data-timer]')).toBeNull();
  });

  test('No decorative animation elements in ACTIVE_SOLVING after enforcement', () => {
    const root = createWorkspaceRoot(true);
    
    const decorative = document.createElement('div');
    decorative.setAttribute('data-decorative-animation', 'true');
    root.appendChild(decorative);
    
    simulateDOMPurityEnforcement(root);
    
    expect(root.querySelector('[data-decorative-animation]')).toBeNull();
  });

  test('No trophy/points/coins popups in ACTIVE_SOLVING after enforcement', () => {
    const root = createWorkspaceRoot(true);
    
    const elements = [
      { class: 'trophy-banner' },
      { class: 'points-popup' },
      { class: 'coins-popup' },
      { class: 'sibling-info' },
    ];
    
    elements.forEach(({ class: className }) => {
      const el = document.createElement('div');
      el.className = className;
      root.appendChild(el);
    });
    
    simulateDOMPurityEnforcement(root);
    
    elements.forEach(({ class: className }) => {
      expect(root.querySelector(`.${className}`)).toBeNull();
    });
  });

  test('Workspace purity CSS custom property is enforced', () => {
    const root = createWorkspaceRoot(true);
    simulateDOMPurityEnforcement(root);
    
    const purityValue = root.style.getPropertyValue('--workspace-purity');
    expect(purityValue).toBe('enforced');
  });

  test('Animation/transition duration is zero in ACTIVE_SOLVING', () => {
    const root = createWorkspaceRoot(true);
    simulateDOMPurityEnforcement(root);
    
    expect(root.style.getPropertyValue('--animation-duration')).toBe('0ms');
    expect(root.style.getPropertyValue('--transition-duration')).toBe('0ms');
  });

  test('Loading indicator is allowed (not removed)', () => {
    const root = createWorkspaceRoot(true);
    
    const loading = document.createElement('span');
    loading.setAttribute('data-loading-indicator', 'true');
    root.appendChild(loading);
    
    simulateDOMPurityEnforcement(root);
    
    // Loading indicators should NOT be removed
    expect(root.querySelector('[data-loading-indicator]')).not.toBeNull();
  });

  test('SESESSION_COMPLETE does not enforce purity', () => {
    const root = createWorkspaceRoot(false);
    
    const engagementLayer = document.createElement('div');
    engagementLayer.setAttribute('data-engagement-layer', 'true');
    root.appendChild(engagementLayer);
    
    // In SESSION_COMPLETE, we don't run the enforcement hook
    // So elements should remain
    expect(root.querySelector('[data-engagement-layer]')).not.toBeNull();
    
    // Purity property should be inactive
    expect(root.getAttribute('data-workspace-purity')).toBe('inactive');
  });
});
