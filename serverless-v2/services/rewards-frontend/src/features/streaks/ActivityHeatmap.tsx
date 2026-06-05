import { Card, CardContent, Box, Stack, Typography, Chip, Tooltip } from '@mui/material';
import BoltIcon from '@mui/icons-material/Bolt';
import { neon } from '../../theme/neonTokens';
import { useGetStreakCalendarQuery } from '../../api/rewardsApi';
import { LoadingState, ErrorState } from '../../components/states';
import type { StreakActivity } from '../../api/types';

/** Neon heatmap level colors per activity state (handoff "Activity heatmap"). */
const LEVEL_COLOR: Record<StreakActivity, string> = {
  none: neon.surface3,
  login_only: 'rgba(70,201,142,0.32)',
  played: neon.felt,
  freeze: 'rgba(90,176,255,0.40)',
  broken: 'rgba(255,92,108,0.35)',
};

const LEVEL_LABEL: Record<StreakActivity, string> = {
  none: 'None',
  login_only: 'Logged in',
  played: 'Played',
  freeze: 'Freeze used',
  broken: 'Streak broken',
};

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const LEGEND: StreakActivity[] = ['none', 'login_only', 'played', 'freeze', 'broken'];

/** Day-of-month from a YYYY-MM-DD string. */
const dayNum = (date: string) => Number(date.slice(8, 10));
/** Monday-based weekday index (0=Mon … 6=Sun) for a YYYY-MM-DD string. */
const mondayIndex = (date: string) => (new Date(`${date}T00:00:00`).getDay() + 6) % 7;

function todayISO(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

/** Monthly activity calendar with level colors, today ring, and legend (spec FR-012). */
export function ActivityHeatmap() {
  const { data, isLoading, isError, refetch } = useGetStreakCalendarQuery();
  const days = data?.days ?? [];
  const activeDays = days.filter((d) => d.activity !== 'none').length;
  const leadingBlanks = days.length > 0 ? mondayIndex(days[0].date) : 0;
  const today = todayISO();

  return (
    <Card>
      <CardContent sx={{ p: '26px' }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between" mb={2.5}>
          <Stack direction="row" alignItems="center" gap={1}>
            <BoltIcon sx={{ color: neon.accent, fontSize: 20 }} />
            <Typography sx={{ fontFamily: neon.fontDisplay, fontWeight: 600, fontSize: 18 }}>
              Activity{data ? ` — ${data.month}` : ''}
            </Typography>
          </Stack>
          <Chip
            label={`${activeDays} ACTIVE DAYS`}
            size="small"
            sx={{ backgroundColor: neon.surface3, color: neon.inkMute, fontSize: 11, letterSpacing: '.06em' }}
          />
        </Stack>

        {isError && <ErrorState message="Could not load your activity calendar." onRetry={() => refetch()} />}
        {!isError && isLoading && <LoadingState />}

        {!isError && !isLoading && (
          <Box sx={{ maxWidth: 600 }}>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: 'repeat(7, 1fr)',
                gap: 1,
                mb: 1,
              }}
            >
              {WEEKDAYS.map((d, i) => (
                <Typography
                  key={i}
                  sx={{
                    fontSize: 10.5,
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    color: neon.inkFaint,
                    textAlign: 'center',
                  }}
                >
                  {d}
                </Typography>
              ))}
            </Box>
            <Box
              sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 1 }}
              aria-label="activity heat map"
            >
              {Array.from({ length: leadingBlanks }).map((_, i) => (
                <Box key={`blank-${i}`} sx={{ aspectRatio: '1' }} />
              ))}
              {days.map((d) => {
                const isToday = d.date === today;
                return (
                  <Tooltip key={d.date} title={`${d.date}: ${LEVEL_LABEL[d.activity]}`}>
                    <Box
                      data-activity={d.activity}
                      data-today={isToday ? '' : undefined}
                      sx={{
                        aspectRatio: '1',
                        borderRadius: '9px',
                        backgroundColor: LEVEL_COLOR[d.activity],
                        border: `1px solid ${neon.line}`,
                        position: 'relative',
                        transition: 'transform 0.12s',
                        '&:hover': { transform: 'scale(1.08)' },
                        ...(isToday ? { boxShadow: `0 0 0 2px ${neon.accent}` } : {}),
                      }}
                    >
                      <Typography
                        sx={{
                          position: 'absolute',
                          top: 3,
                          right: 5,
                          fontSize: 11,
                          fontWeight: 700,
                          color: neon.inkFaint,
                        }}
                        className="tabular"
                      >
                        {dayNum(d.date)}
                      </Typography>
                    </Box>
                  </Tooltip>
                );
              })}
            </Box>

            <Stack direction="row" spacing={2} mt={2} flexWrap="wrap" useFlexGap>
              {LEGEND.map((a) => (
                <Stack key={a} direction="row" alignItems="center" spacing={0.75}>
                  <Box sx={{ width: 13, height: 13, borderRadius: '3px', backgroundColor: LEVEL_COLOR[a] }} />
                  <Typography sx={{ fontSize: 12, color: neon.inkMute }}>{LEVEL_LABEL[a]}</Typography>
                </Stack>
              ))}
            </Stack>
          </Box>
        )}
      </CardContent>
    </Card>
  );
}

export default ActivityHeatmap;
