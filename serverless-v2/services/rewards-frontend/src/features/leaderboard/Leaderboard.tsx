import { Card, CardContent, Box, Stack, Typography, Chip, Divider } from '@mui/material';
import StarIcon from '@mui/icons-material/Star';
import { neon } from '../../theme/neonTokens';
import type { DashboardSummary, RankEntry, OwnRank } from '../../api/types';
import { EmptyState } from '../../components/states';

interface Props {
  top: DashboardSummary['leaderboardTop'];
  ownRank: DashboardSummary['ownRank'];
}

const MEDALS = [neon.medalGold, neon.medalSilver, neon.medalBronze];

function initials(name: string): string {
  return name.slice(0, 2).toUpperCase();
}

function Row({ entry, you = false }: { entry: RankEntry | OwnRank; you?: boolean }) {
  const medal = entry.rank <= 3 ? MEDALS[entry.rank - 1] : null;
  return (
    <Box
      aria-label={you ? 'your rank' : undefined}
      sx={{
        display: 'grid',
        gridTemplateColumns: '34px 1fr auto',
        alignItems: 'center',
        gap: 1.75,
        px: 1.25,
        py: '11px',
        borderRadius: '12px',
        ...(you
          ? { backgroundColor: neon.feltDim, border: `1px solid ${neon.accent}` }
          : { '&:hover': { backgroundColor: neon.surface2 } }),
      }}
    >
      {medal ? (
        <Box
          sx={{
            width: 30,
            height: 30,
            borderRadius: '9px',
            display: 'grid',
            placeItems: 'center',
            background: medal,
            color: neon.bg0,
            fontWeight: 700,
            fontFamily: neon.fontDisplay,
          }}
        >
          {entry.rank}
        </Box>
      ) : (
        <Typography
          sx={{
            fontFamily: neon.fontDisplay,
            fontWeight: 700,
            color: you ? neon.accent : neon.inkMute,
            textAlign: 'center',
          }}
          className="tabular"
        >
          {entry.rank}
        </Typography>
      )}

      <Stack direction="row" alignItems="center" gap={1.25} minWidth={0}>
        <Box
          sx={{
            width: 30,
            height: 30,
            borderRadius: '9px',
            display: 'grid',
            placeItems: 'center',
            backgroundColor: neon.surface3,
            border: `1px solid ${neon.line}`,
            fontSize: 11,
            fontWeight: 700,
            color: you ? neon.accent : neon.inkSoft,
          }}
        >
          {you ? 'YOU' : initials(entry.displayName)}
        </Box>
        <Typography noWrap sx={{ fontSize: 14.5, fontWeight: 600, color: you ? neon.accent : neon.ink }}>
          {you ? 'You' : entry.displayName}
        </Typography>
      </Stack>

      <Box
        sx={{
          px: 1.25,
          py: 0.5,
          borderRadius: neon.radiusPill,
          ...(you
            ? { background: neon.accentGradient, color: neon.bg0 }
            : { backgroundColor: neon.feltDim, color: neon.feltBright }),
          fontFamily: neon.fontDisplay,
          fontWeight: 700,
        }}
        className="tabular"
      >
        {entry.monthlyPoints.toLocaleString(undefined, { maximumFractionDigits: 0 })}
      </Box>
    </Box>
  );
}

/**
 * Season leaderboard: ranked rows with medals for the top three and a pinned,
 * highlighted "You" row when the player is outside the visible list (spec FR-006).
 */
export function Leaderboard({ top, ownRank }: Props) {
  const ownInTop = ownRank ? top.some((e) => e.rank === ownRank.rank) : false;
  return (
    <Card sx={{ height: '100%' }}>
      <CardContent sx={{ p: '26px' }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between" mb={2}>
          <Stack direction="row" alignItems="center" gap={1}>
            <StarIcon sx={{ color: neon.accent, fontSize: 20 }} />
            <Typography sx={{ fontFamily: neon.fontDisplay, fontWeight: 600, fontSize: 18 }}>
              Leaderboard
            </Typography>
          </Stack>
          <Chip
            label="SEASON"
            size="small"
            sx={{ backgroundColor: neon.surface3, color: neon.inkMute, fontSize: 11, letterSpacing: '.08em' }}
          />
        </Stack>

        {top.length === 0 ? (
          <EmptyState message="No ranked players yet." />
        ) : (
          <Stack spacing={0.25} aria-label="leaderboard">
            {top.map((e) => (
              <Row key={e.rank} entry={e} />
            ))}
          </Stack>
        )}

        {ownRank && !ownInTop && (
          <>
            <Divider sx={{ my: 1.25, borderColor: neon.line }} />
            <Row entry={ownRank} you />
          </>
        )}
      </CardContent>
    </Card>
  );
}

export default Leaderboard;
