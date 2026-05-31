import { Card, CardContent, Typography, List, ListItem, ListItemText, Divider, Box, Chip } from '@mui/material';
import { tierColor } from '../tierMeta';
import type { DashboardSummary } from '../../api/types';

interface Props {
  top: DashboardSummary['leaderboardTop'];
  ownRank: DashboardSummary['ownRank'];
}

/** Top-10 leaderboard plus the player's own rank (FR-011/012). */
export function LeaderboardWidget({ top, ownRank }: Props) {
  const ownInTop = ownRank ? top.some((e) => e.rank === ownRank.rank) : false;
  return (
    <Card sx={{ height: '100%' }}>
      <CardContent>
        <Typography variant="h6" fontWeight={700} gutterBottom>
          Leaderboard
        </Typography>
        <List dense aria-label="leaderboard">
          {top.length === 0 && <Typography color="text.secondary">No ranked players yet.</Typography>}
          {top.map((e) => (
            <ListItem key={e.rank} disableGutters>
              <Box width={28}>
                <Typography fontWeight={700}>{e.rank}</Typography>
              </Box>
              <ListItemText primary={e.displayName} />
              <Chip
                label={e.monthlyPoints.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                size="small"
                sx={{ bgcolor: tierColor(e.tier), color: '#0D1117', fontWeight: 700 }}
              />
            </ListItem>
          ))}
        </List>
        {ownRank && !ownInTop && (
          <>
            <Divider sx={{ my: 1 }} />
            <ListItem disableGutters aria-label="your rank">
              <Box width={28}>
                <Typography fontWeight={700} color="primary">
                  {ownRank.rank}
                </Typography>
              </Box>
              <ListItemText primary="You" />
              <Chip
                label={ownRank.monthlyPoints.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                size="small"
                color="primary"
              />
            </ListItem>
          </>
        )}
      </CardContent>
    </Card>
  );
}

export default LeaderboardWidget;
