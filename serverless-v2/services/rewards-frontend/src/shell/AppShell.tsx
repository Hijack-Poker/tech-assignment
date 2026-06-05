import type { ReactNode } from 'react';
import { Box } from '@mui/material';
import { useReady } from '../theme/globalStyles';

/**
 * Shared page shell for both screens: centered 1240px column with the Neon
 * spacing rhythm. Calls `useReady()` so opt-in entrance motion (the `.neon-rise`
 * class on child sections) activates only when motion is allowed.
 */
export function AppShell({ children }: { children: ReactNode }) {
  useReady();
  return (
    <Box
      sx={{
        minHeight: '100vh',
        px: { xs: 2, sm: '28px' },
        pt: '30px',
        pb: '80px',
      }}
    >
      <Box sx={{ maxWidth: 1240, mx: 'auto' }}>{children}</Box>
    </Box>
  );
}

export default AppShell;
