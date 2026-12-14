import { Close, NotificationsOutlined, WarningAmber } from '@mui/icons-material'
import {
  Badge, Box, Chip, Divider, IconButton, List, ListItem, ListItemText,
  Popover, Stack, Typography,
} from '@mui/material'
import { Client } from '@stomp/stompjs'
import { jwtDecode } from 'jwt-decode'
import { useEffect, useRef, useState } from 'react'
import SockJS from 'sockjs-client'
import api from '../../shared/api/client'
import type { OverconsumptionAlert } from './types'

function getUsernameFromToken(): string {
  try {
    const token = localStorage.getItem('token')
    if (!token) return ''
    const decoded: any = jwtDecode(token)
    return decoded.sub ?? ''
  } catch { return '' }
}

export default function NotificationBell() {
  const username = getUsernameFromToken()
  const [userId, setUserId] = useState('')
  const [alerts, setAlerts]   = useState<OverconsumptionAlert[]>([])
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null)
  const clientRef = useRef<Client | null>(null)

  // Resolve username → UUID
  useEffect(() => {
    if (!username) return
    api.get<{ id: string }>(`/users/by-username/${username}`)
      .then(r => setUserId(r.data.id))
      .catch(() => {})
  }, [username])

  useEffect(() => {
    if (!userId) return
    const client = new Client({
      webSocketFactory: () => new SockJS('/ws'),
      reconnectDelay: 5000,
      onConnect: () => {
        client.subscribe(`/topic/notifications/${userId}`, (msg: any) => {
          try {
            const alert: OverconsumptionAlert = JSON.parse(msg.body)
            setAlerts(prev => [alert, ...prev].slice(0, 50))
          } catch {}
        })
      },
    })
    client.activate()
    clientRef.current = client
    return () => { client.deactivate() }
  }, [userId])

  const unread = alerts.length
  const open   = Boolean(anchorEl)

  return (
    <>
      <IconButton color="inherit" onClick={e => setAnchorEl(e.currentTarget)} size="small">
        <Badge badgeContent={unread > 0 ? unread : undefined} color="error" max={99}>
          <NotificationsOutlined />
        </Badge>
      </IconButton>

      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { sx: { width: 360, maxHeight: 480, borderRadius: 2 } } }}
      >
        <Stack sx={{ flexDirection: 'row', alignItems: 'center', px: 2, py: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
          <WarningAmber color="warning" fontSize="small" sx={{ mr: 1 }} />
          <Typography variant="subtitle2" sx={{ fontWeight: 600, flex: 1 }}>Overconsumption Alerts</Typography>
          {alerts.length > 0 && (
            <Chip label="Clear all" size="small" onClick={() => setAlerts([])} sx={{ mr: 1 }} />
          )}
          <IconButton size="small" onClick={() => setAnchorEl(null)}><Close fontSize="small" /></IconButton>
        </Stack>

        {alerts.length === 0 ? (
          <Box sx={{ p: 3, textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary">No alerts</Typography>
          </Box>
        ) : (
          <List disablePadding sx={{ overflowY: 'auto', maxHeight: 380 }}>
            {alerts.map((alert, i) => (
              <Box key={i}>
                <ListItem sx={{ px: 2, py: 1.5 }} alignItems="flex-start">
                  <WarningAmber color="error" sx={{ mr: 1.5, mt: 0.25, fontSize: 18 }} />
                  <ListItemText
                    primary={
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>
                        Device exceeded limit at hour {String(alert.hour).padStart(2, '0')}:00
                      </Typography>
                    }
                    secondary={
                      <Typography variant="caption" color="text.secondary">
                        Consumed <strong>{alert.totalKwh.toFixed(3)} kWh</strong> (limit: {alert.maxHourlyConsumption} kWh)
                        &nbsp;· Device {alert.deviceId?.slice(0, 8)}...
                      </Typography>
                    }
                  />
                </ListItem>
                {i < alerts.length - 1 && <Divider />}
              </Box>
            ))}
          </List>
        )}
      </Popover>
    </>
  )
}
