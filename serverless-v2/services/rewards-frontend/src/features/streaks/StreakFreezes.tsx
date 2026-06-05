import { Card, CardContent, Box, Stack, Typography, Chip } from '@mui/material';
import AcUnitIcon from '@mui/icons-material/AcUnit';
import { neon } from '../../theme/neonTokens';
import { useGetFreezesQuery } from '../../api/rewardsApi';
import { LoadingState, ErrorState } from '../../components/states';

/** Freeze token chips (available + used) and explanatory copy (spec FR-013). */
export function StreakFreezes() {
  const { data, isLoading, isError, refetch } = useGetFreezesQuery();
  const available = data?.freezesAvailable ?? 0;
  const used = data?.freezesUsedThisMonth ?? 0;
  const total = available + used;

  return (
    <Card sx={{ height: '100%' }}>
      <CardContent sx={{ p: '26px' }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between" mb={2.5}>
          <Stack direction="row" alignItems="center" gap={1}>
            <AcUnitIcon sx={{ color: neon.frost, fontSize: 20 }} />
            <Typography sx={{ fontFamily: neon.fontDisplay, fontWeight: 600, fontSize: 18 }}>
              Streak Freezes
            </Typography>
          </Stack>
          <Chip
            label={`${available} AVAILABLE`}
            size="small"
            sx={{ backgroundColor: neon.frostDim, color: neon.frost, fontSize: 11, letterSpacing: '.06em' }}
          />
        </Stack>

        {isError && <ErrorState message="Could not load your freeze tokens." onRetry={() => refetch()} />}
        {!isError && isLoading && <LoadingState />}

        {!isError && !isLoading && (
          <>
            <Stack direction="row" gap={1.25} mb={2} aria-label="freeze tokens">
              {Array.from({ length: total }).map((_, i) => {
                const isAvailable = i < available;
                return (
                  <Box
                    key={i}
                    data-available={isAvailable ? '' : undefined}
                    sx={{
                      width: 52,
                      height: 52,
                      borderRadius: '14px',
                      display: 'grid',
                      placeItems: 'center',
                      backgroundColor: isAvailable ? neon.frostDim : neon.surface2,
                      border: `1px solid ${isAvailable ? neon.frost : neon.line}`,
                      color: isAvailable ? neon.frost : neon.inkFaint,
                    }}
                  >
                    <AcUnitIcon fontSize="small" />
                  </Box>
                );
              })}
              {total === 0 && (
                <Typography variant="body2" color="text.secondary">
                  No freeze tokens.
                </Typography>
              )}
            </Stack>
            <Typography variant="body2" sx={{ color: neon.inkMute }}>
              <Box component="span" sx={{ fontWeight: 700, color: neon.inkSoft }}>
                {used} used
              </Box>{' '}
              this month. A freeze automatically protects your streak on a missed day — you&apos;re covered
              for {available} more.
            </Typography>
          </>
        )}
      </CardContent>
    </Card>
  );
}

export default StreakFreezes;
