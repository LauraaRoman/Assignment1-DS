import { Delete, Edit, PeopleAlt } from '@mui/icons-material'
import {
  Box, Chip, IconButton, Paper, Stack, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Tooltip, Typography,
} from '@mui/material'
import type { UserDTO } from './types'

interface Props {
  users: UserDTO[]
  onEdit: (user: UserDTO) => void
  onDelete: (user: UserDTO) => void
}

export default function UserTable({ users, onEdit, onDelete }: Props) {
  if (users.length === 0) {
    return (
      <Paper sx={{ p: 6, textAlign: 'center' }}>
        <Stack sx={{ alignItems: 'center', gap: 1.5 }}>
          <Box sx={{ bgcolor: 'action.hover', borderRadius: 3, p: 2, display: 'inline-flex' }}>
            <PeopleAlt sx={{ fontSize: 32, color: 'text.disabled' }} />
          </Box>
          <Typography variant="h3" color="text.secondary">No users yet</Typography>
          <Typography variant="body2" color="text.disabled">Click "New user" to add the first account.</Typography>
        </Stack>
      </Paper>
    )
  }

  return (
    <TableContainer component={Paper}>
      <Table size="small" aria-label="Users">
        <TableHead>
          <TableRow>
            <TableCell>Username</TableCell>
            <TableCell>Role</TableCell>
            <TableCell sx={{ width: 90 }} align="right">Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {users.map(u => (
            <TableRow key={u.id} hover>
              <TableCell sx={{ fontWeight: 500 }}>{u.username}</TableCell>
              <TableCell>
                <Chip
                  label={u.role}
                  size="small"
                  color={u.role === 'ADMIN' ? 'primary' : 'default'}
                  variant={u.role === 'ADMIN' ? 'filled' : 'outlined'}
                />
              </TableCell>
              <TableCell align="right" sx={{ pr: 1 }}>
                <Tooltip title="Edit">
                  <IconButton size="small" onClick={() => onEdit(u)} aria-label={`Edit ${u.username}`}>
                    <Edit fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Delete">
                  <IconButton size="small" color="error" onClick={() => onDelete(u)} aria-label={`Delete ${u.username}`}>
                    <Delete fontSize="small" />
                  </IconButton>
                </Tooltip>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  )
}
