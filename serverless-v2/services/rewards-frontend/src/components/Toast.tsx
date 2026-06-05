import { Snackbar, Box, Typography } from '@mui/material';
import { neon } from '../theme/neonTokens';

export interface ToastData {
  id: number;
  title: string;
  sub?: string;
}

interface Props {
  toast: ToastData | null;
  onClose: () => void;
}

/** Neon toast: bottom-left, ~3.8s auto-dismiss, title + optional sub-line. */
export function Toast({ toast, onClose }: Props) {
  return (
    <Snackbar
      open={!!toast}
      autoHideDuration={3800}
      onClose={onClose}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
      key={toast?.id}
    >
      <Box
        sx={{
          minWidth: 260,
          px: 2,
          py: 1.5,
          borderRadius: `${neon.radiusMd}px`,
          backgroundColor: neon.surface2,
          border: `1px solid ${neon.lineStrong}`,
          boxShadow: neon.shadowPop,
        }}
      >
        <Typography sx={{ fontFamily: neon.fontDisplay, fontWeight: 700, color: neon.ink }}>
          {toast?.title}
        </Typography>
        {toast?.sub && (
          <Typography variant="body2" sx={{ color: neon.accentBright }}>
            {toast.sub}
          </Typography>
        )}
      </Box>
    </Snackbar>
  );
}

export default Toast;
