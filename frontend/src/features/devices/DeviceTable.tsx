import { Delete, Edit, DevicesOther } from '@mui/icons-material'
import {
  Box, Chip, IconButton, Paper, Stack, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Tooltip, Typography,
} from '@mui/material'
import type { DeviceDTO, UserDTO } from './types'

interface Props {
  devices: DeviceDTO[]
  users: UserDTO[]
  onEdit: (device: DeviceDTO) => void
  onDelete: (device: DeviceDTO) => void
}

export default function DeviceTable({ devices, users, onEdit, onDelete }: Props) {
  if (devices.length === 0) {
    return (
      <Paper sx={{ p: 6, textAlign: 'center' }}>
        <Stack sx={{ alignItems: 'center', gap: 1.5 }}>
          <Box sx={{ bgcolor: 'action.hover', borderRadius: 3, p: 2, display: 'inline-flex' }}>
            <DevicesOther sx={{ fontSize: 32, color: 'text.disabled' }} />
          </Box>
          <Typography variant="h3" color="text.secondary">No devices yet</Typography>
          <Typography variant="body2" color="text.disabled">Click "New device" to add the first one.</Typography>
        </Stack>
      </Paper>
    )
  }

  function ownerName(userId: string) {
    return users.find(u => u.id === userId)?.username ?? userId.substring(0, 8) + '…'
  }

  return (
    <TableContainer component={Paper}>
      <Table size="small" aria-label="Devices">
        <TableHead>
          <TableRow>
            <TableCell>Description</TableCell>
            <TableCell>Address</TableCell>
            <TableCell align="right">Max kWh/h</TableCell>
            <TableCell>Owner</TableCell>
            <TableCell sx={{ width: 90 }} align="right">Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {devices.map(d => (
            <TableRow key={d.id} hover>
              <TableCell sx={{ fontWeight: 500 }}>{d.description}</TableCell>
              <TableCell sx={{ color: 'text.secondary' }}>{d.address}</TableCell>
              <TableCell align="right">
                <Chip label={`${d.maxHourlyEnergyConsumption} kWh`} size="small" variant="outlined" color="warning" />
              </TableCell>
              <TableCell>
                <Chip label={ownerName(d.userId)} size="small" variant="outlined" />
              </TableCell>
              <TableCell align="right" sx={{ pr: 1 }}>
                <Tooltip title="Edit">
                  <IconButton size="small" onClick={() => onEdit(d)} aria-label={`Edit ${d.description}`}>
                    <Edit fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Delete">
                  <IconButton size="small" color="error" onClick={() => onDelete(d)} aria-label={`Delete ${d.description}`}>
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
