import { BoltOutlined, LockOutlined } from '@mui/icons-material'
import { Alert, Box, Button, CircularProgress, Divider, InputAdornment, Paper, Stack, TextField, Typography } from '@mui/material'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../../shared/api/client'

export default function LoginPage() {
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
      const res = await api.post('/auth/login', { username, password })
      localStorage.setItem('token', res.data)
      navigate('/')
    } catch {
      setError('Invalid username or password.')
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
            Energy Management System
          </Typography>
          <Typography sx={{ color: 'rgba(255,255,255,0.65)', fontSize: '0.9375rem', lineHeight: 1.6 }}>
            Monitor and manage energy consumption across all your devices in real time.
          </Typography>
        </Box>
        <Stack sx={{ width: '100%', mt: 2, gap: 1.5 }}>
          {['Real-time WebSocket notifications', 'Hourly consumption charts', 'Multi-device monitoring'].map(f => (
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

          <Typography variant="h2" sx={{ mb: 0.5 }}>Welcome back</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Sign in to your account to continue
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
                          <Box component="span" sx={{ color: 'text.disabled', fontSize: '0.875rem', fontWeight: 500 }}>@</Box>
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
                  autoComplete="current-password"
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
                  {loading ? <CircularProgress size={20} color="inherit" /> : 'Sign in'}
                </Button>
              </Stack>
            </Box>
          </Paper>

          <Divider sx={{ my: 3 }} />

          <Typography variant="body2" align="center" color="text.secondary">
            Don't have an account?{' '}
            <Box component={Link} to="/register" sx={{ color: 'primary.main', fontWeight: 600, textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}>
              Create one
            </Box>
          </Typography>
        </Box>
      </Box>
    </Box>
  )
}
