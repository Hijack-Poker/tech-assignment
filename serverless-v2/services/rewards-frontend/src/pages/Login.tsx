import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { Box, Card, CardContent, TextField, Button, Typography, Stack } from '@mui/material';
import { login } from '../store';
import { rewardsApi } from '../api/rewardsApi';
import { neon } from '../theme/neonTokens';
import { BrandMark } from '../shell/BrandMark';

function Login() {
  const [playerId, setPlayerId] = useState('');
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleLogin = () => {
    if (playerId.trim()) {
      localStorage.setItem('playerId', playerId.trim());
      dispatch(login(playerId.trim()));
      // Clear any cached data from a previous identity so the new player's data is fetched.
      dispatch(rewardsApi.util.resetApiState());
      navigate('/');
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', px: 2 }}>
      <Card sx={{ width: '100%', maxWidth: 400 }}>
        <CardContent sx={{ p: '32px' }}>
          <Stack direction="row" alignItems="center" gap={1.5} mb={2}>
            <BrandMark size={44} />
            <Box>
              <Typography sx={{ fontFamily: neon.fontDisplay, fontWeight: 700, fontSize: 22 }}>
                Hijack Poker
              </Typography>
              <Typography sx={{ fontSize: 12.5, color: neon.inkMute }}>Rewards &amp; Streaks</Typography>
            </Box>
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Enter a player ID to view your rewards. This is a stub — no real authentication.
          </Typography>
          <TextField
            fullWidth
            label="Player ID"
            value={playerId}
            onChange={(e) => setPlayerId(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
            placeholder="e.g. p1-uuid-0001"
            sx={{ mb: 2 }}
          />
          <Button fullWidth variant="contained" onClick={handleLogin} disabled={!playerId.trim()}>
            Sign in
          </Button>
        </CardContent>
      </Card>
    </Box>
  );
}

export default Login;
