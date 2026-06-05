import {
  Card,
  CardContent,
  Box,
  Stack,
  Typography,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
} from '@mui/material';
import StarIcon from '@mui/icons-material/Star';
import { neon } from '../../theme/neonTokens';
import { useGetStreakRewardsQuery } from '../../api/rewardsApi';
import { LoadingState, EmptyState, ErrorState } from '../../components/states';

const headCell = {
  fontSize: 11.5,
  fontWeight: 700,
  textTransform: 'uppercase' as const,
  letterSpacing: '.08em',
  color: neon.inkFaint,
  borderBottom: `1px solid ${neon.line}`,
};
const bodyCell = { fontSize: 14, borderBottom: `1px solid ${neon.line}`, py: '13px' };

/** Recent streak-reward ledger (spec FR-014). */
export function StreakRewards() {
  const { data, isLoading, isError, refetch } = useGetStreakRewardsQuery();
  const rows = data ?? [];

  return (
    <Card sx={{ height: '100%' }}>
      <CardContent sx={{ p: '26px' }}>
        <Stack direction="row" alignItems="center" gap={1} mb={2}>
          <StarIcon sx={{ color: neon.accent, fontSize: 20 }} />
          <Typography sx={{ fontFamily: neon.fontDisplay, fontWeight: 600, fontSize: 18 }}>
            Streak Rewards
          </Typography>
        </Stack>

        {isError && <ErrorState message="Could not load your streak rewards." onRetry={() => refetch()} />}
        {!isError && isLoading && <LoadingState />}
        {!isError && !isLoading && rows.length === 0 && (
          <EmptyState message="No streak rewards yet — keep your streak going!" />
        )}

        {!isError && rows.length > 0 && (
          <Box sx={{ overflowX: 'auto' }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell sx={headCell}>Date</TableCell>
                  <TableCell sx={headCell}>Type</TableCell>
                  <TableCell sx={headCell}>Milestone</TableCell>
                  <TableCell sx={headCell} align="right">
                    Points
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map((r) => {
                  const isLogin = r.type === 'login_milestone';
                  return (
                    <TableRow key={r.rewardId} sx={{ '&:hover': { backgroundColor: neon.surface2 } }}>
                      <TableCell sx={bodyCell}>{new Date(r.createdAt).toLocaleDateString()}</TableCell>
                      <TableCell sx={bodyCell}>
                        <Stack
                          direction="row"
                          alignItems="center"
                          gap={0.75}
                          sx={{
                            display: 'inline-flex',
                            px: 1,
                            py: 0.4,
                            borderRadius: '8px',
                            backgroundColor: neon.surface3,
                            border: `1px solid ${neon.line}`,
                          }}
                        >
                          <Box
                            sx={{
                              width: 6,
                              height: 6,
                              borderRadius: '50%',
                              backgroundColor: isLogin ? neon.flame : '#9aa6ff',
                            }}
                          />
                          <Typography sx={{ fontSize: 12.5 }}>{isLogin ? 'Login' : 'Play'}</Typography>
                        </Stack>
                      </TableCell>
                      <TableCell sx={bodyCell}>{r.milestone}-day</TableCell>
                      <TableCell
                        sx={{ ...bodyCell, color: neon.feltBright, fontWeight: 700 }}
                        align="right"
                        className="tabular"
                      >
                        +{r.points}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Box>
        )}
      </CardContent>
    </Card>
  );
}

export default StreakRewards;
