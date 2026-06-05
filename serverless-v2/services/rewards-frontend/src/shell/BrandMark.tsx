import { Box } from '@mui/material';
import { neon } from '../theme/neonTokens';

/** 52×52 gradient brand mark holding a spade glyph (the only brand-specific icon). */
export function BrandMark({ size = 52 }: { size?: number }) {
  return (
    <Box
      aria-hidden
      sx={{
        width: size,
        height: size,
        borderRadius: '15px',
        display: 'grid',
        placeItems: 'center',
        background: `radial-gradient(120% 120% at 30% 20%, ${neon.surface3}, ${neon.surface})`,
        border: `1px solid ${neon.lineStrong}`,
        boxShadow: `inset 0 0 18px -6px ${neon.accentGlow}`,
      }}
    >
      <svg width={size * 0.5} height={size * 0.5} viewBox="0 0 24 24" fill={neon.accentBright} aria-hidden>
        <path d="M12 2C9 6 4 8.5 4 13a4 4 0 0 0 6.5 3.1c-.2 1.7-.9 3-2 3.9h7c-1.1-.9-1.8-2.2-2-3.9A4 4 0 0 0 20 13c0-4.5-5-7-8-11z" />
      </svg>
    </Box>
  );
}

export default BrandMark;
