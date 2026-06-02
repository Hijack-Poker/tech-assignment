import { Card, CardContent, Typography, Table, TableHead, TableBody, TableRow, TableCell, Chip } from '@mui/material';
import { useGetStreakRewardsQuery } from '../../api/rewardsApi';

/** Streak reward history (FR-020). */
export function StreakRewardLog() {
  const { data, isLoading } = useGetStreakRewardsQuery();
  return (
    <Card>
      <CardContent>
        <Typography variant="h6" fontWeight={700} gutterBottom>
          Streak Rewards
        </Typography>
        {isLoading && <Typography color="text.secondary">Loading…</Typography>}
        {!isLoading && (data?.length ?? 0) === 0 && (
          <Typography color="text.secondary">No streak rewards yet — keep your streak going!</Typography>
        )}
        {(data?.length ?? 0) > 0 && (
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Date</TableCell>
                <TableCell>Type</TableCell>
                <TableCell align="right">Milestone</TableCell>
                <TableCell align="right">Points</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {(data ?? []).map((r) => (
                <TableRow key={r.rewardId}>
                  <TableCell>{new Date(r.createdAt).toLocaleDateString()}</TableCell>
                  <TableCell>
                    <Chip label={r.type === 'login_milestone' ? 'Login' : 'Play'} size="small" variant="outlined" />
                  </TableCell>
                  <TableCell align="right">{r.milestone}-day</TableCell>
                  <TableCell align="right">+{r.points}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}

export default StreakRewardLog;
