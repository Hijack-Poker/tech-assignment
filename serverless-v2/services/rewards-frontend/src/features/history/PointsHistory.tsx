import { useState } from 'react';
import {
  Card,
  CardContent,
  Box,
  Stack,
  Typography,
  Chip,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  Select,
  MenuItem,
  IconButton,
} from '@mui/material';
import HistoryIcon from '@mui/icons-material/History';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { neon } from '../../theme/neonTokens';
import { useGetHistoryQuery } from '../../api/rewardsApi';
import { LoadingState, EmptyState, ErrorState } from '../../components/states';

const ROWS_OPTIONS = [10, 25, 50];

/** Colored dot keyed to the transaction type (spec FR-008). */
function typeColor(type: string): string {
  const t = type.toLowerCase();
  if (t.includes('bonus')) return neon.accent;
  if (t.includes('tourney') || t.includes('tournament')) return neon.frost;
  if (t.includes('streak')) return neon.flame;
  return neon.feltBright; // gameplay / default
}

const headCell = {
  fontSize: 11.5,
  fontWeight: 700,
  textTransform: 'uppercase' as const,
  letterSpacing: '.08em',
  color: neon.inkFaint,
  borderBottom: `1px solid ${neon.line}`,
};
const bodyCell = { fontSize: 14, borderBottom: `1px solid ${neon.line}`, py: '15px' };

/**
 * Points-history ledger with server-driven pagination. Rows-per-page (10/25/50)
 * resets to the first page; prev/next clamp and disable at the bounds; the
 * "x–y of total" label is derived from the server `meta.total` (spec FR-008/009).
 */
export function PointsHistory() {
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const { data, isLoading, isError, refetch } = useGetHistoryQuery({
    limit: rowsPerPage,
    offset: page * rowsPerPage,
  });

  const total = data?.meta.total ?? 0;
  const rows = data?.rows ?? [];
  const lastPage = Math.max(0, Math.ceil(total / rowsPerPage) - 1);
  const rangeStart = total === 0 ? 0 : page * rowsPerPage + 1;
  const rangeEnd = page * rowsPerPage + rows.length;

  return (
    <Card>
      <CardContent sx={{ p: '26px' }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between" mb={2}>
          <Stack direction="row" alignItems="center" gap={1}>
            <HistoryIcon sx={{ color: neon.accent, fontSize: 20 }} />
            <Typography sx={{ fontFamily: neon.fontDisplay, fontWeight: 600, fontSize: 18 }}>
              Points History
            </Typography>
          </Stack>
          <Chip
            label={`${total} ENTRIES`}
            size="small"
            sx={{ backgroundColor: neon.surface3, color: neon.inkMute, fontSize: 11, letterSpacing: '.06em' }}
          />
        </Stack>

        {isError && <ErrorState message="Could not load your points history." onRetry={() => refetch()} />}
        {!isError && isLoading && <LoadingState />}
        {!isError && !isLoading && total === 0 && <EmptyState message="No points earned yet." />}

        {!isError && total > 0 && (
          <>
            <Box sx={{ overflowX: 'auto' }}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell sx={headCell}>Date</TableCell>
                    <TableCell sx={headCell}>Type</TableCell>
                    <TableCell sx={headCell}>Stakes</TableCell>
                    <TableCell sx={headCell} align="right">
                      Base
                    </TableCell>
                    <TableCell sx={headCell} align="right">
                      Mult
                    </TableCell>
                    <TableCell sx={headCell} align="right">
                      Earned
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {rows.map((r) => (
                    <TableRow key={r.timestamp} sx={{ '&:hover': { backgroundColor: neon.surface2 } }}>
                      <TableCell sx={bodyCell}>{new Date(r.date).toLocaleDateString()}</TableCell>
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
                              backgroundColor: typeColor(r.type),
                            }}
                          />
                          <Typography sx={{ fontSize: 12.5 }}>{r.type}</Typography>
                        </Stack>
                      </TableCell>
                      <TableCell sx={bodyCell}>{r.tableStakes ?? r.reason ?? '—'}</TableCell>
                      <TableCell sx={{ ...bodyCell }} align="right" className="tabular">
                        {r.basePoints}
                      </TableCell>
                      <TableCell sx={{ ...bodyCell, color: neon.inkMute }} align="right" className="tabular">
                        {r.multiplier}×
                      </TableCell>
                      <TableCell
                        sx={{ ...bodyCell, color: neon.accentBright, fontWeight: 700 }}
                        align="right"
                        className="tabular"
                      >
                        +{r.earnedPoints.toLocaleString(undefined, { maximumFractionDigits: 1 })}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Box>

            <Stack direction="row" alignItems="center" justifyContent="flex-end" gap={2.75} mt={2}>
              <Stack direction="row" alignItems="center" gap={1}>
                <Typography sx={{ fontSize: 13, color: neon.inkMute }}>Rows per page:</Typography>
                <Select
                  size="small"
                  value={rowsPerPage}
                  onChange={(e) => {
                    setRowsPerPage(Number(e.target.value));
                    setPage(0);
                  }}
                  aria-label="rows per page"
                  sx={{ fontSize: 13, '& .MuiSelect-select': { py: 0.5 } }}
                >
                  {ROWS_OPTIONS.map((n) => (
                    <MenuItem key={n} value={n}>
                      {n}
                    </MenuItem>
                  ))}
                </Select>
              </Stack>
              <Typography
                sx={{ fontSize: 13, color: neon.inkMute }}
                className="tabular"
                aria-label="page range"
              >
                {rangeStart}–{rangeEnd} of {total}
              </Typography>
              <Stack direction="row" gap={0.5}>
                <IconButton
                  size="small"
                  aria-label="previous page"
                  disabled={page === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  sx={{ width: 36, height: 36, border: `1px solid ${neon.line}`, borderRadius: '10px' }}
                >
                  <ChevronLeftIcon fontSize="small" />
                </IconButton>
                <IconButton
                  size="small"
                  aria-label="next page"
                  disabled={page >= lastPage}
                  onClick={() => setPage((p) => Math.min(lastPage, p + 1))}
                  sx={{ width: 36, height: 36, border: `1px solid ${neon.line}`, borderRadius: '10px' }}
                >
                  <ChevronRightIcon fontSize="small" />
                </IconButton>
              </Stack>
            </Stack>
          </>
        )}
      </CardContent>
    </Card>
  );
}

export default PointsHistory;
