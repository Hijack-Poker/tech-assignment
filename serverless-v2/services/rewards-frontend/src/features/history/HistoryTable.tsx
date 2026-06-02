import { useState } from 'react';
import {
  Card,
  CardContent,
  Typography,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  TablePagination,
  Chip,
} from '@mui/material';
import { useGetHistoryQuery } from '../../api/rewardsApi';

/** Paginated points-transaction history, newest-first (FR-015). */
export function HistoryTable() {
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const { data, isLoading, isError } = useGetHistoryQuery({ limit: rowsPerPage, offset: page * rowsPerPage });

  return (
    <Card>
      <CardContent>
        <Typography variant="h6" fontWeight={700} gutterBottom>
          Points History
        </Typography>
        {isError && <Typography color="error">Could not load history.</Typography>}
        {isLoading && <Typography color="text.secondary">Loading…</Typography>}
        {!isLoading && data && data.rows.length === 0 && (
          <Typography color="text.secondary">No transactions yet.</Typography>
        )}
        {data && data.rows.length > 0 && (
          <>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Date</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Stakes</TableCell>
                  <TableCell align="right">Base</TableCell>
                  <TableCell align="right">×</TableCell>
                  <TableCell align="right">Earned</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {data.rows.map((r) => (
                  <TableRow key={r.timestamp}>
                    <TableCell>{new Date(r.date).toLocaleString()}</TableCell>
                    <TableCell>
                      <Chip label={r.type} size="small" variant="outlined" />
                    </TableCell>
                    <TableCell>{r.tableStakes ?? r.reason ?? '—'}</TableCell>
                    <TableCell align="right">{r.basePoints}</TableCell>
                    <TableCell align="right">{r.multiplier}</TableCell>
                    <TableCell align="right">{r.earnedPoints.toLocaleString(undefined, { maximumFractionDigits: 1 })}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <TablePagination
              component="div"
              count={data.meta.total}
              page={page}
              onPageChange={(_e, p) => setPage(p)}
              rowsPerPage={rowsPerPage}
              onRowsPerPageChange={(e) => {
                setRowsPerPage(parseInt(e.target.value, 10));
                setPage(0);
              }}
              rowsPerPageOptions={[5, 10, 20]}
            />
          </>
        )}
      </CardContent>
    </Card>
  );
}

export default HistoryTable;
