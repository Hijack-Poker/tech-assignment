import { createTheme } from '@mui/material/styles';
import { neon } from './neonTokens';

/**
 * MUI theme built from the Neon tokens. Components consume these via the theme
 * (palette/typography) or directly from `neonTokens` for bespoke surfaces.
 */
export const theme = createTheme({
  palette: {
    mode: 'dark',
    primary: { main: neon.accent, light: neon.accentBright, dark: neon.accentDeep },
    secondary: { main: neon.flame },
    error: { main: neon.crimson },
    success: { main: neon.felt },
    info: { main: neon.frost },
    background: { default: neon.bg0, paper: neon.surface },
    text: { primary: neon.ink, secondary: neon.inkMute },
    divider: neon.line,
  },
  shape: { borderRadius: neon.radiusMd },
  typography: {
    fontFamily: neon.fontBody,
    // Display/number-heavy variants use Space Grotesk with tight tracking.
    h1: { fontFamily: neon.fontDisplay, fontWeight: 700, letterSpacing: '-0.04em' },
    h2: { fontFamily: neon.fontDisplay, fontWeight: 700, letterSpacing: '-0.03em' },
    h3: { fontFamily: neon.fontDisplay, fontWeight: 700, letterSpacing: '-0.02em' },
    h4: { fontFamily: neon.fontDisplay, fontWeight: 700 },
    h5: { fontFamily: neon.fontDisplay, fontWeight: 700 },
    h6: { fontFamily: neon.fontDisplay, fontWeight: 600 },
    button: { textTransform: 'none', fontWeight: 600 },
  },
  components: {
    MuiCard: {
      styleOverrides: {
        root: {
          backgroundColor: neon.surface,
          backgroundImage: 'none',
          border: `1px solid ${neon.line}`,
          borderRadius: neon.radiusLg,
          boxShadow: neon.shadowCard,
        },
      },
    },
    MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
    MuiButton: {
      styleOverrides: {
        root: { borderRadius: neon.radiusSm },
        containedPrimary: {
          background: neon.accentGradient,
          color: neon.bg0,
          fontWeight: 700,
          boxShadow: `0 8px 24px -10px ${neon.accentGlow}`,
          '&:hover': { background: neon.accentGradient, filter: 'brightness(1.05)' },
        },
        outlined: {
          borderColor: neon.line,
          color: neon.inkSoft,
          '&:hover': { borderColor: neon.lineStrong, backgroundColor: neon.surface2 },
        },
      },
    },
    MuiChip: { styleOverrides: { root: { fontWeight: 700 } } },
  },
});
