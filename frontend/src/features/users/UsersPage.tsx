import { PersonAdd, PeopleAlt, AdminPanelSettings } from '@mui/icons-material'
import { Box, Button, Card, CardContent, Grid, Stack, Typography } from '@mui/material'
import { useEffect, useState } from 'react'
import api from '../../shared/api/client'
import ErrorMessage from '../../shared/ui/ErrorMessage'
import LoadingIndicator from '../../shared/ui/LoadingIndicator'
import UserFormDialog from './UserFormDialog'
import UserTable from './UserTable'
import type { UserDTO } from './types'

function StatCard({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: number; color: string }) {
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

export default function UsersPage() {
  const [users, setUsers] = useState<UserDTO[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<UserDTO | null>(null)

  async function loadUsers() {
    try {
      const res = await api.get('/users')
      setUsers(res.data)
    } catch {
      setError('Could not load users.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadUsers() }, [])

  function openCreate() { setEditing(null); setDialogOpen(true) }
  function openEdit(u: UserDTO) { setEditing(u); setDialogOpen(true) }

  async function handleSave(data: { username: string; password: string; role: string }, id?: string) {
    if (id) {
      await api.put(`/users/${id}`, data)
    } else {
      await api.post('/auth/register', { ...data, role: 'CLIENT' })
      await api.post('/users', { ...data, role: 'CLIENT' })
    }
    await loadUsers()
  }

  async function handleDelete(user: UserDTO) {
    if (!window.confirm(`Delete "${user.username}"? This cannot be undone.`)) return
    await api.delete(`/users/${user.id}`)
    setUsers(prev => prev.filter(u => u.id !== user.id))
  }

  const clientCount = users.filter(u => u.role !== 'ADMIN').length
  const adminCount  = users.filter(u => u.role === 'ADMIN').length

  return (
    <Box>
      <Stack sx={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h2">Users</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
            Manage system accounts
          </Typography>
        </Box>
        <Button variant="contained" startIcon={<PersonAdd />} onClick={openCreate}>
          New user
        </Button>
      </Stack>

      {!loading && !error && (
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid size={{ xs: 12, sm: 4 }}>
            <StatCard icon={<PeopleAlt fontSize="small" />} label="Total users" value={users.length} color="primary.main" />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <StatCard icon={<PeopleAlt fontSize="small" />} label="Clients" value={clientCount} color="secondary.main" />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <StatCard icon={<AdminPanelSettings fontSize="small" />} label="Admins" value={adminCount} color="warning.main" />
          </Grid>
        </Grid>
      )}

      {loading && <LoadingIndicator />}
      {error && <ErrorMessage>{error}</ErrorMessage>}
      {!loading && !error && (
        <UserTable users={users} onEdit={openEdit} onDelete={handleDelete} />
      )}

      <UserFormDialog
        open={dialogOpen}
        editing={editing}
        onClose={() => setDialogOpen(false)}
        onSave={handleSave}
      />
    </Box>
  )
}
