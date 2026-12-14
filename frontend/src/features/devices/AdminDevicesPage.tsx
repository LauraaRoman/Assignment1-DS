import { AddCircleOutlined, DevicesOther, ElectricBolt, PeopleAlt } from '@mui/icons-material'
import { Box, Button, Card, CardContent, Grid, Stack, Typography } from '@mui/material'
import { useEffect, useState } from 'react'
import api from '../../shared/api/client'
import ErrorMessage from '../../shared/ui/ErrorMessage'
import LoadingIndicator from '../../shared/ui/LoadingIndicator'
import DeviceFormDialog from './DeviceFormDialog'
import DeviceTable from './DeviceTable'
import type { DeviceDTO, UserDTO } from './types'

function StatCard({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: string | number; color: string }) {
  return (
    <Card>
      <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
        <Stack sx={{ flexDirection: 'row', alignItems: 'center', gap: 1.5 }}>
          <Box sx={{ bgcolor: color, borderRadius: 2, p: 1, display: 'flex', color: 'white' }}>
            {icon}
          </Box>
          <Box>
            <Typography variant="h2" sx={{ lineHeight: 1 }}>{value}</Typography>
            <Typography variant="caption" color="text.secondary">{label}</Typography>
          </Box>
        </Stack>
      </CardContent>
    </Card>
  )
}

export default function AdminDevicesPage() {
  const [devices, setDevices] = useState<DeviceDTO[]>([])
  const [users, setUsers] = useState<UserDTO[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<DeviceDTO | null>(null)

  async function loadAll() {
    try {
      const [devRes, usrRes] = await Promise.all([api.get('/devices'), api.get('/users')])
      setDevices(devRes.data)
      setUsers(usrRes.data)
    } catch {
      setError('Could not load data.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadAll() }, [])

  function openCreate() { setEditing(null); setDialogOpen(true) }
  function openEdit(d: DeviceDTO) { setEditing(d); setDialogOpen(true) }

  async function handleSave(data: Omit<DeviceDTO, 'id'>, id?: string) {
    if (id) {
      await api.put(`/devices/${id}`, data)
    } else {
      await api.post('/devices', data)
    }
    await loadAll()
  }

  async function handleDelete(device: DeviceDTO) {
    if (!window.confirm(`Delete "${device.description}"?`)) return
    await api.delete(`/devices/${device.id}`)
    setDevices(prev => prev.filter(d => d.id !== device.id))
  }

  const totalCapacity = devices.reduce((s, d) => s + d.maxHourlyEnergyConsumption, 0)
  const uniqueOwners = new Set(devices.map(d => d.userId)).size

  return (
    <Box>
      <Stack sx={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h2">Devices</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
            Manage smart devices across all users
          </Typography>
        </Box>
        <Button variant="contained" startIcon={<AddCircleOutlined />} onClick={openCreate}>
          New device
        </Button>
      </Stack>

      {!loading && !error && (
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid size={{ xs: 12, sm: 4 }}>
            <StatCard icon={<DevicesOther fontSize="small" />} label="Total devices" value={devices.length} color="primary.main" />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <StatCard icon={<ElectricBolt fontSize="small" />} label="Total capacity" value={`${totalCapacity.toFixed(1)} kWh/h`} color="warning.main" />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <StatCard icon={<PeopleAlt fontSize="small" />} label="Assigned users" value={uniqueOwners} color="secondary.main" />
          </Grid>
        </Grid>
      )}

      {loading && <LoadingIndicator />}
      {error && <ErrorMessage>{error}</ErrorMessage>}
      {!loading && !error && (
        <DeviceTable devices={devices} users={users} onEdit={openEdit} onDelete={handleDelete} />
      )}

      <DeviceFormDialog
        open={dialogOpen}
        editing={editing}
        users={users}
        onClose={() => setDialogOpen(false)}
        onSave={handleSave}
      />
    </Box>
  )
}
