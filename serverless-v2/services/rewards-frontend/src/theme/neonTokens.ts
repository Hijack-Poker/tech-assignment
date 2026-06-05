/**
 * Single source of truth for the Neon design direction.
 *
 * Values are transcribed from `design_handoff_rewards_streaks_neon/README.md`
 * ("Design Tokens — Neon direction"). Every component reads colors/spacing/radii
 * from here (directly or via the MUI theme) so there is exactly one place to
 * change a token — no per-component magic values (Constitution: Code Quality).
 */

export const neon = {
  // Accent (primary)
  accent: '#38e6ff',
  accentBright: '#8df4ff',
  accentDeep: '#7b5cff',
  accentGradient: 'linear-gradient(135deg, #6ef0ff, #7b5cff)',
  accentGlow: 'rgba(78,200,255,0.40)',

  // Secondary / semantic
  felt: '#19c7ac',
  feltBright: '#46f0d2',
  feltDim: 'rgba(70,240,210,0.14)',
  flame: '#ff48c4',
  flameBright: '#ff7ad8',
  flameGradient: 'linear-gradient(135deg, #ff7ad8, #ff48c4)',
  indigoGradient: 'linear-gradient(135deg, #8aa0ff, #7b5cff)',
  feltGradient: 'linear-gradient(135deg, #46f0d2, #19c7ac)',
  frost: '#4cb4ff',
  frostDim: 'rgba(76,180,255,0.16)',
  crimson: '#ff4d6d',

  // Surfaces & lines
  bg0: '#06060f',
  bg1: '#0a0b18',
  surface: '#10121f',
  surface2: '#171a2c',
  surface3: '#1e2340',
  line: 'rgba(120,150,255,0.12)',
  lineStrong: 'rgba(120,150,255,0.26)',
  pageBackground:
    'radial-gradient(1100px 720px at 80% -8%, rgba(123,92,255,0.18), transparent 60%), ' +
    'radial-gradient(900px 620px at 8% 2%, rgba(56,230,255,0.12), transparent 55%), #06060f',

  // Text
  ink: '#eef1ff',
  inkSoft: '#c3c8e0',
  inkMute: '#818aae',
  inkFaint: '#59618a',

  // Radii
  radiusSm: 10,
  radiusMd: 14,
  radiusLg: 20,
  radiusXl: 28,
  radiusPill: 999,

  // Shadows
  shadowCard: '0 1px 0 rgba(255,255,255,.02) inset, 0 18px 40px -24px rgba(0,0,0,.9)',
  shadowPop: '0 24px 60px -20px rgba(0,0,0,.85)',

  // Medal gradients (leaderboard / ladder)
  medalGold: 'linear-gradient(135deg, #ffe08a, #e7c873)',
  medalSilver: 'linear-gradient(135deg, #e8edf4, #cdd3da)',
  medalBronze: 'linear-gradient(135deg, #e6a877, #c98a5e)',

  // Fonts
  fontDisplay: '"Space Grotesk", "Segoe UI", system-ui, sans-serif',
  fontBody: '"Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif',
} as const;

export type NeonTokens = typeof neon;

/** Progress-bar gradient variants keyed by name (used by ProgressBar). */
export const progressGradients: Record<'accent' | 'flame' | 'indigo' | 'felt', string> = {
  accent: neon.accentGradient,
  flame: neon.flameGradient,
  indigo: neon.indigoGradient,
  felt: neon.feltGradient,
};
