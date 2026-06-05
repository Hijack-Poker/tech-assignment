import { Card, CardContent, Box, Stack, Typography, Chip } from '@mui/material';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import BoltIcon from '@mui/icons-material/Bolt';
import { neon } from '../../theme/neonTokens';
import { TIER_LADDER, tierColor } from '../../config/tierLadder';
import CountUp from '../../components/CountUp';
import ProgressBar from '../../components/ProgressBar';
import type { DashboardSummary } from '../../api/types';

interface Props {
  summary: DashboardSummary['summary'];
  rank: number | null;
}

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <Box
      sx={{
        flex: 1,
        backgroundColor: neon.surface2,
        border: `1px solid ${neon.line}`,
        borderRadius: `${neon.radiusMd}px`,
        p: 2,
      }}
    >
      <Typography
        sx={{ fontSize: 11.5, textTransform: 'uppercase', letterSpacing: '.06em', color: neon.inkFaint }}
      >
        {label}
      </Typography>
      <Typography sx={{ fontFamily: neon.fontDisplay, fontWeight: 700, fontSize: 24 }} className="tabular">
        {value}
      </Typography>
    </Box>
  );
}

/**
 * Tier hero: badge + multiplier, count-up monthly-points headline, progress to the
 * next tier, and three stat tiles (spec FR-005). Next-tier name comes from the
 * client tier ladder; at the top tier the next-tier row is replaced by a max badge.
 */
export function TierHero({ summary, rank }: Props) {
  const { tier, monthlyPoints, pointsToNextTier, progressPct } = summary;
  const nextRung = TIER_LADDER.find((t) => t.value === tier.value + 1) ?? null;
  const atMax = !nextRung || pointsToNextTier <= 0;

  return (
    <Card sx={{ height: '100%', position: 'relative', overflow: 'hidden' }}>
      {/* decorative top-right accent glow */}
      <Box
        aria-hidden
        sx={{
          position: 'absolute',
          top: -120,
          right: -80,
          width: 320,
          height: 320,
          borderRadius: '50%',
          background: `radial-gradient(circle, ${neon.accentGlow}, transparent 70%)`,
          opacity: 0.55,
          pointerEvents: 'none',
        }}
      />
      <CardContent sx={{ p: '30px', position: 'relative' }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between" mb={2.5}>
          <Stack direction="row" alignItems="center" gap={1.5}>
            <Box
              sx={{
                width: 64,
                height: 64,
                borderRadius: '18px',
                display: 'grid',
                placeItems: 'center',
                color: neon.bg0,
                background: `conic-gradient(from 140deg, ${tierColor(tier.value)}, ${neon.accent}, ${tierColor(tier.value)})`,
              }}
            >
              <EmojiEventsIcon />
            </Box>
            <Box>
              <Typography sx={{ fontFamily: neon.fontDisplay, fontWeight: 700, fontSize: 22 }}>
                {tier.name} Tier
              </Typography>
              <Typography sx={{ fontSize: 13, color: neon.inkMute }}>
                Season standing · {tier.multiplier}× points
              </Typography>
            </Box>
          </Stack>
          <Chip
            icon={<BoltIcon sx={{ fontSize: 16, color: `${neon.accent} !important` }} />}
            label={`${tier.multiplier}× points`}
            sx={{ backgroundColor: neon.feltDim, color: neon.accentBright, fontWeight: 700 }}
          />
        </Stack>

        <Typography
          component="div"
          sx={{
            fontFamily: neon.fontDisplay,
            fontWeight: 700,
            fontSize: { xs: 64, sm: 80 },
            letterSpacing: '-0.04em',
            lineHeight: 1,
            background: `linear-gradient(180deg, ${neon.ink}, ${neon.inkSoft})`,
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}
          className="tabular"
        >
          <CountUp value={monthlyPoints} ariaLabel="monthly points" />
        </Typography>
        <Typography sx={{ fontSize: 13.5, color: neon.inkMute, mb: 2.5 }}>monthly points earned</Typography>

        {atMax ? (
          <Chip
            label="Top tier reached 🎉"
            sx={{ backgroundColor: neon.feltDim, color: neon.feltBright, mb: 2.5 }}
          />
        ) : (
          <Box mb={2.5}>
            <Stack direction="row" justifyContent="space-between" mb={1}>
              <Typography sx={{ fontSize: 14, whiteSpace: 'nowrap' }}>
                Next:{' '}
                <Box component="span" sx={{ fontWeight: 700 }}>
                  {nextRung!.name}
                </Box>
              </Typography>
              <Typography
                sx={{ fontSize: 14, color: neon.inkMute, whiteSpace: 'nowrap' }}
                className="tabular"
              >
                {pointsToNextTier.toLocaleString(undefined, { maximumFractionDigits: 0 })} pts to go
              </Typography>
            </Stack>
            <ProgressBar pct={progressPct} ariaLabel="tier progress" />
          </Box>
        )}

        <Stack direction="row" gap={1.75}>
          <StatTile label="Global Rank" value={rank ? `#${rank}` : '—'} />
          <StatTile
            label="This Month"
            value={`+${monthlyPoints.toLocaleString(undefined, { maximumFractionDigits: 0 })}`}
          />
          <StatTile label="Multiplier" value={`${tier.multiplier}×`} />
        </Stack>
      </CardContent>
    </Card>
  );
}

export default TierHero;
