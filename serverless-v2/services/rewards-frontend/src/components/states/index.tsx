import { Box, CircularProgress, Typography, Button } from '@mui/material';
import { neon } from '../../theme/neonTokens';

/**
 * Shared loading / empty / error panels so every card surfaces consistent,
 * human-readable states (Constitution: UX Consistency; spec FR-020). Error copy
 * never leaks internals.
 */

export function LoadingState({ label = 'Loading…' }: { label?: string }) {
  return (
    <Box display="flex" alignItems="center" justifyContent="center" gap={1.5} py={4} color={neon.inkMute}>
      <CircularProgress size={20} thickness={5} />
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
    </Box>
  );
}

export function EmptyState({ message }: { message: string }) {
  return (
    <Box py={4} textAlign="center">
      <Typography variant="body2" color="text.secondary">
        {message}
      </Typography>
    </Box>
  );
}

export function ErrorState({
  message = 'Something went wrong. Please try again.',
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <Box py={4} textAlign="center">
      <Typography variant="body2" sx={{ color: neon.crimson }} gutterBottom>
        {message}
      </Typography>
      {onRetry && (
        <Button size="small" variant="outlined" onClick={onRetry}>
          Retry
        </Button>
      )}
    </Box>
  );
}
