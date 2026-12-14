import { BoltOutlined, LocationOnOutlined, SpeedOutlined } from '@mui/icons-material'
import { Box, Card, CardContent, Chip, Grid, LinearProgress, Paper, Stack, Typography } from '@mui/material'
import { jwtDecode } from 'jwt-decode'
import { useEffect, useState } from 'react'
import api from '../../shared/api/client'
import ErrorMessage from '../../shared/ui/ErrorMessage'
import LoadingIndicator from '../../shared/ui/LoadingIndicator'
import type { DeviceDTO } from './types'

function DeviceCard({ device }: { device: DeviceDTO }) {
  const max = device.maxHourlyEnergyConsumption
  return (
    <Card sx={{ height: '100%' }}>
      <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 }, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        <Stack sx={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 1 }}>
          <Box sx={{ bgcolor: 'primary.main', borderRadius: 2, p: 0.875, display: 'flex', flexShrink: 0 }}>
            <BoltOutlined sx={{ color: 'white', fontSize: 20 }} />
          </Box>
          <Chip label={`${max} kWh/h`} size="small" color="warning" variant="outlined" sx={{ ml: 'auto' }} />
        </Stack>

        <Box>
          <Typography variant="h3" sx={{ mb: 0.25 }}>{device.description}</Typography>
          <Stack sx={{ flexDirection: 'row', alignItems: 'center', gap: 0.5 }}>
            <LocationOnOutlined sx={{ fontSize: 13, color: 'text.disabled' }} />
            <Typography variant="caption" color="text.secondary" noWrap>{device.address}</Typography>
          </Stack>
        </Box>

        <Box>
          <Stack sx={{ flexDirection: 'row', justifyContent: 'space-between', mb: 0.5 }}>
            <Stack sx={{ flexDirection: 'row', alignItems: 'center', gap: 0.5 }}>
              <SpeedOutlined sx={{ fontSize: 13, color: 'text.disabled' }} />
              <Typography variant="caption" color="text.secondary">Max limit</Typography>
            </Stack>
            <Typography variant="caption" sx={{ fontWeight: 600, color: 'warning.main' }}>{max} kWh/h</Typography>
          </Stack>
          <LinearProgress
            variant="determinate"
            value={Math.min((max / 10) * 100, 100)}
            color="warning"
            sx={{ height: 5, borderRadius: 3 }}
          />
        </Box>
      </CardContent>
    </Card>
  )
}

export default function ClientDevicesPage() {
  const [devices, setDevices] = useState<DeviceDTO[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      const token = localStorage.getItem('token')
      if (!token) return
      try {
        const decoded: any = jwtDecode(token)
        const userRes = await api.get(`/users/by-username/${decoded.sub}`)
        const devRes = await api.get(`/devices/user/${userRes.data.id}`)
        setDevices(devRes.data)
      } catch (err: any) {
        if (err?.response?.status === 404) {
          setError('Your profile was not found. Contact an administrator.')
        } else {
          setError('Could not load your devices.')
        }
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  if (loading) return <LoadingIndicator />
  if (error) return <ErrorMessage>{error}</ErrorMessage>

  if (devices.length === 0) {
    return (
      <Paper sx={{ p: 6, textAlign: 'center' }}>
        <Stack sx={{ alignItems: 'center', gap: 1.5 }}>
          <Box sx={{ bgcolor: 'action.hover', borderRadius: 3, p: 2, display: 'inline-flex' }}>
            <BoltOutlined sx={{ fontSize: 36, color: 'text.disabled' }} />
          </Box>
          <Typography variant="h3" color="text.secondary">No devices assigned</Typography>
          <Typography variant="body2" color="text.disabled" sx={{ maxWidth: 320 }}>
            No smart devices have been assigned to your account yet. Contact an administrator.
          </Typography>
        </Stack>
      </Paper>
    )
  }

  const totalMax = devices.reduce((sum, d) => sum + d.maxHourlyEnergyConsumption, 0)

  return (
    <Box>
      <Stack sx={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', mb: 3 }}>
        <Box>
          <Typography variant="h2">My Devices</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
            {devices.length} device{devices.length !== 1 ? 's' : ''} assigned to your account
          </Typography>
        </Box>
        <Chip
          icon={<SpeedOutlined />}
          label={`${totalMax.toFixed(2)} kWh/h total capacity`}
          variant="outlined"
          color="warning"
          size="small"
        />
      </Stack>

      <Grid container spacing={2.5}>
        {devices.map(d => (
          <Grid key={d.id} size={{ xs: 12, sm: 6, md: 4 }}>
            <DeviceCard device={d} />
          </Grid>
        ))}
      </Grid>
    </Box>
  )
}
