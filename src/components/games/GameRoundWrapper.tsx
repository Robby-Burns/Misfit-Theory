"use client";

import React, { useEffect, useRef } from 'react';

/**
 * GameRoundWrapper (S-2.2)
 * Enforces ACTIVE_SOLVING DOM purity - removes Engagement Layer,
 * decorative animations, and unrequested timers when active.
 */

const WORKSPACE_STATE_ACTIVE = 'ACTIVE_SOLVING' as const;
const WORKSPACE_STATE_SELECTOR_ACTIVE = `[data-workspace-state="${WORKSPACE_STATE_ACTIVE}"]` as const;

export interface GameRoundWrapperProps {
  children: React.ReactNode;
  isActiveSolving: boolean;
  className?: string;
}

export function GameRoundWrapper({ children, isActiveSolving, className = '' }: GameRoundWrapperProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);

  // DOM Purity Enforcement for ACTIVE_SOLVING state
  useEffect(() => {
    if (!isActiveSolving || typeof window === 'undefined') return;

    const root = wrapperRef.current;
    if (!root) return;

    // Elements to remove/unmount when in ACTIVE_SOLVING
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

    const removeForbiddenElements = () => {
      selectorsToRemove.forEach(selector => {
        root.querySelectorAll(selector).forEach(el => {
          el.remove();
        });
      });
    };

    // Initial cleanup
    removeForbiddenElements();

    // Use MutationObserver to prevent forbidden elements from being added
    const observer = new MutationObserver((mutations) => {
      mutations.forEach(mutation => {
        mutation.addedNodes.forEach(node => {
          if (node.nodeType === Node.ELEMENT_NODE) {
            const element = node as Element;
            selectorsToRemove.forEach(selector => {
              if (element.matches(selector) || element.querySelector(selector)) {
                element.remove();
              }
            });

            // Also check for decorative animations via computed style
            if (element instanceof HTMLElement) {
              const computedStyle = window.getComputedStyle(element);
              if (computedStyle.animationName !== 'none' &&
                  !element.closest('[data-loading-indicator]') &&
                  !element.matches('svg animate-spin, [class*="animate-spin"]')) {
                element.style.animation = 'none';
                element.style.transition = 'none';
              }
            }
          }
        });
      });
    });

    observer.observe(root, { childList: true, subtree: true });

    // Enforce via CSS custom property
    root.style.setProperty('--workspace-purity', 'enforced');
    root.style.setProperty('--animation-duration', '0ms');
    root.style.setProperty('--transition-duration', '0ms');

    return () => {
      observer.disconnect();
      root.style.removeProperty('--workspace-purity');
      root.style.removeProperty('--animation-duration');
      root.style.removeProperty('--transition-duration');
    };
  }, [isActiveSolving]);

  // Use data attributes for CSS custom properties instead of style prop
  const dataAttributes: Record<string, string> = {
    'data-workspace-state': isActiveSolving ? WORKSPACE_STATE_ACTIVE : 'SESSION_COMPLETE',
    'data-workspace-purity': isActiveSolving ? 'enforced' : 'inactive',
  };

  if (isActiveSolving) {
    dataAttributes['data-animation-duration'] = '0ms';
    dataAttributes['data-transition-duration'] = '0ms';
  }

  return (
    <div
      ref={wrapperRef}
      className={`min-h-0 flex flex-col ${className}`}
      {...dataAttributes}
    >
      {children}
    </div>
  );
}
