import { Card, CardContent, Box, Stack, Typography, Chip } from '@mui/material';
import AdjustIcon from '@mui/icons-material/Adjust';
import { neon } from '../../theme/neonTokens';
import { TIER_LADDER, rungState, ladderTrackFillPct, LADDER_TRACK_INSET } from '../../config/tierLadder';

interface Props {
  tierValue: number;
  monthlyPoints: number;
}

/**
 * Tier ladder — renders the real four-tier config (Bronze/Silver/Gold/Platinum),
 * never the prototype's fictional five-tier "Diamond" ladder (spec FR-007). Each
 * rung shows completed/current/locked state; the current rung is badged "YOU".
 */
export function TierLadder({ tierValue, monthlyPoints }: Props) {
  const fill = ladderTrackFillPct(tierValue, monthlyPoints);
  const currentName = TIER_LADDER.find((t) => t.value === tierValue)?.name ?? '—';

  return (
    <Card>
      <CardContent sx={{ p: '26px' }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between" mb={3}>
          <Stack direction="row" alignItems="center" gap={1}>
            <AdjustIcon sx={{ color: neon.accent, fontSize: 20 }} />
            <Typography sx={{ fontFamily: neon.fontDisplay, fontWeight: 600, fontSize: 18 }}>
              Tier Ladder
            </Typography>
          </Stack>
          <Chip
            label={`${currentName.toUpperCase()} · ${monthlyPoints.toLocaleString(undefined, { maximumFractionDigits: 0 })} PTS`}
            size="small"
            sx={{ backgroundColor: neon.surface3, color: neon.inkMute, fontSize: 11, letterSpacing: '.06em' }}
          />
        </Stack>

        <Box sx={{ position: 'relative' }}>
          {/* horizontal track behind the rungs */}
          <Box
            aria-hidden
            sx={{
              position: 'absolute',
              left: `${LADDER_TRACK_INSET}%`,
              right: `${LADDER_TRACK_INSET}%`,
              top: 40,
              height: 3,
              backgroundColor: neon.surface3,
              borderRadius: neon.radiusPill,
            }}
          >
            <Box
              sx={{
                width: `${fill}%`,
                height: '100%',
                background: neon.accentGradient,
                borderRadius: neon.radiusPill,
                transition: 'width 0.9s cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            />
          </Box>

          <Box
            sx={{
              position: 'relative',
              display: 'grid',
              gridTemplateColumns: `repeat(${TIER_LADDER.length}, 1fr)`,
              gap: 1,
            }}
            aria-label="tier ladder"
          >
            {TIER_LADDER.map((rung) => {
              const state = rungState(rung.value, tierValue);
              const isCurrent = state === 'current';
              return (
                <Stack
                  key={rung.value}
                  alignItems="center"
                  spacing={1}
                  data-state={state}
                  sx={{
                    opacity: state === 'locked' ? 0.55 : 1,
                    transform: isCurrent ? 'translateY(-2px)' : 'none',
                  }}
                >
                  <Box sx={{ position: 'relative' }}>
                    <Box
                      sx={{
                        width: 66,
                        height: 66,
                        borderRadius: '18px',
                        display: 'grid',
                        placeItems: 'center',
                        fontFamily: neon.fontDisplay,
                        fontWeight: 700,
                        fontSize: 22,
                        ...(isCurrent
                          ? {
                              background: neon.accentGradient,
                              color: neon.bg0,
                              boxShadow: `0 0 0 4px ${neon.accentGlow}`,
                            }
                          : {
                              backgroundColor: neon.surface2,
                              color: rung.color,
                              border: `1px solid ${state === 'completed' ? neon.accent : neon.line}`,
                            }),
                      }}
                    >
                      {rung.name[0]}
                    </Box>
                    {isCurrent && (
                      <Box
                        sx={{
                          position: 'absolute',
                          top: -8,
                          right: -8,
                          px: 0.75,
                          py: 0.1,
                          borderRadius: neon.radiusPill,
                          backgroundColor: neon.feltBright,
                          color: neon.bg0,
                          fontSize: 9,
                          fontWeight: 800,
                        }}
                      >
                        YOU
                      </Box>
                    )}
                  </Box>
                  <Typography
                    sx={{ fontSize: 13, fontWeight: 600, color: isCurrent ? neon.ink : neon.inkMute }}
                  >
                    {rung.name}
                  </Typography>
                  <Typography sx={{ fontSize: 11.5, color: neon.inkFaint }} className="tabular">
                    {rung.threshold.toLocaleString()} pts
                  </Typography>
                  <Typography sx={{ fontSize: 11.5, color: neon.inkFaint }} className="tabular">
                    {rung.multiplier}×
                  </Typography>
                </Stack>
              );
            })}
          </Box>
        </Box>
      </CardContent>
    </Card>
  );
}

export default TierLadder;
