import { useEffect, useRef, useState } from 'react';
import { Box } from '@mui/material';
import { prefersMotion } from '../theme/globalStyles';

interface Props {
  value: number;
  durationMs?: number;
  format?: (n: number) => string;
  /** Optional aria-label passed through to the wrapper. */
  ariaLabel?: string;
  className?: string;
}

const defaultFormat = (n: number) => Math.round(n).toLocaleString();

/**
 * Animates 0 → `value` with a cubic ease-out when motion is allowed and the tab
 * is visible; otherwise renders the final `value` immediately. This keeps the
 * final state correct under reduced-motion / hidden tab / no-JS (spec FR-004).
 */
export function CountUp({ value, durationMs = 1300, format = defaultFormat, ariaLabel, className }: Props) {
  const skip = !prefersMotion() || (typeof document !== 'undefined' && document.hidden);
  const [display, setDisplay] = useState(skip ? value : 0);
  const frame = useRef<number | null>(null);

  useEffect(() => {
    if (skip) {
      setDisplay(value);
      return;
    }
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3); // cubic ease-out
      setDisplay(value * eased);
      if (t < 1) frame.current = requestAnimationFrame(tick);
      else setDisplay(value);
    };
    frame.current = requestAnimationFrame(tick);
    return () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
    };
  }, [value, durationMs, skip]);

  return (
    <Box component="span" className={className} aria-label={ariaLabel}>
      {format(display)}
    </Box>
  );
}

export default CountUp;
