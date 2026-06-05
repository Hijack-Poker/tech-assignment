import { Box } from '@mui/material';
import { neon, progressGradients } from '../theme/neonTokens';

interface Props {
  /** Target fill 0–100 (clamped). */
  pct: number;
  gradient?: keyof typeof progressGradients;
  height?: number;
  ariaLabel?: string;
}

/**
 * Token-driven gradient progress bar. The base width IS the final width, so it
 * renders correctly with no animation; when motion is enabled (body[data-ready])
 * it transitions from 0 via the CSS transition below.
 */
export function ProgressBar({ pct, gradient = 'accent', height = 12, ariaLabel }: Props) {
  const clamped = Math.max(0, Math.min(100, pct));
  return (
    <Box
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={ariaLabel}
      sx={{
        height,
        borderRadius: neon.radiusPill,
        backgroundColor: neon.surface3,
        overflow: 'hidden',
      }}
    >
      <Box
        sx={{
          width: `${clamped}%`,
          height: '100%',
          borderRadius: neon.radiusPill,
          background: progressGradients[gradient],
          boxShadow: `0 0 14px -2px ${neon.accentGlow}`,
          transition: 'width 0.9s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      />
    </Box>
  );
}

export default ProgressBar;
