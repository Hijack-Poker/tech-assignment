import { Card, CardContent, Typography, Stack, Chip, List, ListItem, ListItemText } from '@mui/material';
import AcUnitIcon from '@mui/icons-material/AcUnit';
import { useGetFreezesQuery } from '../../api/rewardsApi';

/** Freeze balance + usage history (FR-019). */
export function FreezePanel() {
  const { data, isLoading } = useGetFreezesQuery();
  return (
    <Card sx={{ height: '100%' }}>
      <CardContent>
        <Stack direction="row" alignItems="center" justifyContent="space-between" mb={1}>
          <Stack direction="row" alignItems="center" gap={1}>
            <AcUnitIcon sx={{ color: '#388BFD' }} />
            <Typography variant="h6" fontWeight={700}>
              Freezes
            </Typography>
          </Stack>
          <Chip label={`${data?.freezesAvailable ?? 0} available`} color="primary" size="small" />
        </Stack>
        {isLoading && <Typography color="text.secondary">Loading…</Typography>}
        <Typography variant="caption" color="text.secondary">
          {data?.freezesUsedThisMonth ?? 0} used this month
        </Typography>
        <List dense>
          {(data?.history ?? []).length === 0 && (
            <Typography variant="body2" color="text.secondary">
              No freezes used yet.
            </Typography>
          )}
          {(data?.history ?? []).map((h) => (
            <ListItem key={h.date} disableGutters>
              <ListItemText primary={h.date} secondary={h.source.replace('_', ' ')} />
            </ListItem>
          ))}
        </List>
      </CardContent>
    </Card>
  );
}

export default FreezePanel;
