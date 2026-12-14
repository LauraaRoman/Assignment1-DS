import { BoltOutlined, LockOutlined, PersonOutlined } from '@mui/icons-material'
import { Alert, Box, Button, CircularProgress, Divider, InputAdornment, Paper, Stack, TextField, Typography } from '@mui/material'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../../shared/api/client'

export default function RegisterPage() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError]       = useState<string | null>(null)
  const [loading, setLoading]   = useState(false)
  const navigate = useNavigate()

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      await api.post('/auth/register', { username, password, role: 'CLIENT' })
      const loginRes = await api.post('/auth/login', { username, password })
      const token = loginRes.data
      await api.post('/users', { username, password, role: 'CLIENT' }, {
        headers: { Authorization: `Bearer ${token}` }
      })
      navigate('/login')
    } catch (err: any) {
      setError(err?.response?.data || 'Could not create account. Username may already be taken.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Box sx={{
      minHeight: '100vh',
      display: 'flex',
      bgcolor: 'background.default',
    }}>
      {/* Left panel — branding */}
      <Box sx={{
        display: { xs: 'none', md: 'flex' },
        width: 420,
        flexShrink: 0,
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        bgcolor: 'primary.dark',
        p: 6,
        gap: 3,
      }}>
        <Box sx={{ bgcolor: 'rgba(255,255,255,0.15)', borderRadius: 3, p: 2, display: 'flex' }}>
          <BoltOutlined sx={{ color: 'white', fontSize: 40 }} />
        </Box>
        <Box sx={{ textAlign: 'center', color: 'white' }}>
          <Typography variant="h1" sx={{ color: 'white', fontSize: '1.75rem', mb: 1 }}>
            Join EMS
          </Typography>
          <Typography sx={{ color: 'rgba(255,255,255,0.65)', fontSize: '0.9375rem', lineHeight: 1.6 }}>
            Create a client account to start monitoring your energy usage across all connected devices.
          </Typography>
        </Box>
        <Stack sx={{ width: '100%', mt: 2, gap: 1.5 }}>
          {['Instant device assignment', 'Personal energy dashboard', 'Real-time overconsumption alerts'].map(f => (
            <Box key={f} sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: 'rgba(255,255,255,0.5)', flexShrink: 0 }} />
              <Typography sx={{ color: 'rgba(255,255,255,0.75)', fontSize: '0.875rem' }}>{f}</Typography>
            </Box>
          ))}
        </Stack>
      </Box>

      {/* Right panel — form */}
      <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', p: { xs: 2, sm: 4 } }}>
        <Box sx={{ width: '100%', maxWidth: 400 }}>
          {/* Mobile logo */}
          <Stack sx={{ alignItems: 'center', gap: 1, mb: 4, display: { md: 'none' } }}>
            <Box sx={{ bgcolor: 'primary.main', borderRadius: 2, p: 1.5, display: 'flex' }}>
              <BoltOutlined sx={{ color: 'white', fontSize: 28 }} />
            </Box>
            <Typography variant="h2">Energy Management</Typography>
          </Stack>

          <Typography variant="h2" sx={{ mb: 0.5 }}>Create account</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Sign up for free — no credit card required
          </Typography>

          <Paper sx={{ p: { xs: 3, sm: 4 }, borderRadius: 3 }}>
            <Box component="form" onSubmit={handleSubmit} noValidate>
              <Stack sx={{ gap: 2.5 }}>
                <TextField
                  label="Username"
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  autoComplete="username"
                  autoFocus
                  required
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <PersonOutlined sx={{ fontSize: 18, color: 'text.disabled' }} />
                        </InputAdornment>
                      ),
                    },
                  }}
                />
                <TextField
                  label="Password"
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  autoComplete="new-password"
                  required
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <LockOutlined sx={{ fontSize: 16, color: 'text.disabled' }} />
                        </InputAdornment>
                      ),
                    },
                  }}
                />
                {error && <Alert severity="error" sx={{ py: 0.5 }}>{error}</Alert>}
                <Button
                  type="submit"
                  variant="contained"
                  size="large"
                  fullWidth
                  disabled={loading || !username || !password}
                  sx={{ py: 1.25, mt: 0.5 }}
                >
                  {loading ? <CircularProgress size={20} color="inherit" /> : 'Create account'}
                </Button>
              </Stack>
            </Box>
          </Paper>

          <Divider sx={{ my: 3 }} />

          <Typography variant="body2" align="center" color="text.secondary">
            Already have an account?{' '}
            <Box component={Link} to="/login" sx={{ color: 'primary.main', fontWeight: 600, textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}>
              Sign in
            </Box>
          </Typography>
        </Box>
      </Box>
    </Box>
  )
}
