import { useEffect, useState } from 'react';
import { neon } from './neonTokens';

/**
 * Global base styles + motion keyframes for the Neon shell.
 *
 * Design pattern (from the handoff): the *final* visual state is the CSS base —
 * fully visible, final widths/numbers. Motion is opt-in and applied only when the
 * `data-ready` attribute is present on <body>, which `useReady()` sets on mount and
 * ONLY when the user has not requested reduced motion. This guarantees correct
 * rendering with no JS/animation (print, reduced-motion, paused tabs, SSR).
 */
export const globalStyles = {
  ':root': {
    colorScheme: 'dark',
  },
  body: {
    margin: 0,
    background: neon.pageBackground,
    backgroundAttachment: 'fixed',
    color: neon.ink,
    fontFamily: neon.fontBody,
    letterSpacing: '-0.01em',
    WebkitFontSmoothing: 'antialiased',
  },
  '*': {
    boxSizing: 'border-box',
  },
  '.tabular': {
    fontVariantNumeric: 'tabular-nums',
  },
  // Entrance animation — opt-in via body[data-ready] and reduced-motion safe.
  '@media (prefers-reduced-motion: no-preference)': {
    'body[data-ready] .neon-rise': {
      animation: 'neonRise 0.6s cubic-bezier(0.16, 1, 0.3, 1) both',
    },
    '@keyframes neonRise': {
      from: { opacity: 0, transform: 'translateY(14px)' },
      to: { opacity: 1, transform: 'translateY(0)' },
    },
  },
} as const;

/** True when the environment allows motion (no `prefers-reduced-motion: reduce`). */
export function prefersMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: no-preference)').matches;
}

/**
 * Adds `data-ready` to <body> on mount when motion is allowed, enabling opt-in
 * entrance/transition animations. Returns whether motion is active so components
 * can decide to count-up / fire confetti or render the final state immediately.
 */
export function useReady(): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!prefersMotion()) return;
    setReady(true);
    document.body.setAttribute('data-ready', '');
    return () => document.body.removeAttribute('data-ready');
  }, []);
  return ready;
}
