import { BoltOutlined, Logout, ChatBubbleOutlined, PeopleAlt, DevicesOther, BarChart, SupportAgent } from '@mui/icons-material'
import { AppBar, Box, Button, Container, Tab, Tabs, Toolbar, Typography, Avatar, Chip } from '@mui/material'
import { jwtDecode } from 'jwt-decode'
import { useState, useEffect } from 'react'
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import LoginPage from '../features/auth/LoginPage'
import RegisterPage from '../features/auth/RegisterPage'
import AdminDevicesPage from '../features/devices/AdminDevicesPage'
import ClientDevicesPage from '../features/devices/ClientDevicesPage'
import EnergyChartPage from '../features/monitoring/EnergyChartPage'
import UsersPage from '../features/users/UsersPage'
import ChatPage from '../features/chat/ChatPage'
import AdminChatPage from '../features/chat/AdminChatPage'
import NotificationBell from '../features/chat/NotificationBell'

interface JwtPayload { role?: string; sub?: string; exp?: number; userId?: string }

function getPayload(): JwtPayload | null {
  try {
    const token = localStorage.getItem('token')
    if (!token) return null
    const decoded = jwtDecode<JwtPayload>(token)
    if ((decoded.exp ?? 0) * 1000 < Date.now()) { localStorage.removeItem('token'); return null }
    return decoded
  } catch { return null }
}

function getInitials(username: string) {
  return username.slice(0, 2).toUpperCase()
}

function AuthLayout() {
  const payload = getPayload()
  const navigate = useNavigate()
  const location = useLocation()
  if (!payload) return <Navigate to="/login" replace />

  const isAdmin = payload.role === 'ADMIN'
  const username = payload.sub ?? 'User'

  const tabs = isAdmin
    ? [
        { label: 'Users',   path: '/users',   icon: <PeopleAlt fontSize="small" /> },
        { label: 'Devices', path: '/devices', icon: <DevicesOther fontSize="small" /> },
        { label: 'Chat',    path: '/chat',    icon: <SupportAgent fontSize="small" /> },
      ]
    : [
        { label: 'My Devices', path: '/devices', icon: <DevicesOther fontSize="small" /> },
        { label: 'Energy',     path: '/energy',  icon: <BarChart fontSize="small" /> },
        { label: 'Support',    path: '/chat',    icon: <ChatBubbleOutlined fontSize="small" /> },
      ]

  const currentTab = Math.max(0, tabs.findIndex(t => location.pathname.startsWith(t.path)))

  function handleLogout() {
    localStorage.removeItem('token')
    navigate('/login')
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <AppBar position="sticky">
        <Container maxWidth="xl">
          <Toolbar disableGutters sx={{ gap: 2, minHeight: { xs: 56, sm: 64 } }}>
            {/* Logo */}
            <Box
              component={Link}
              to={isAdmin ? '/users' : '/devices'}
              sx={{ display: 'flex', alignItems: 'center', gap: 1, textDecoration: 'none', color: 'inherit', flexShrink: 0 }}
            >
              <Box sx={{
                bgcolor: 'rgba(255,255,255,0.15)',
                borderRadius: 2,
                p: 0.75,
                display: 'flex',
                backdropFilter: 'blur(8px)',
              }}>
                <BoltOutlined sx={{ fontSize: 20 }} />
              </Box>
              <Typography variant="h3" sx={{ color: 'white', fontWeight: 700, fontSize: '0.9375rem', letterSpacing: '-0.01em' }}>
                EMS
              </Typography>
            </Box>

            {/* Nav tabs */}
            <Tabs
              value={currentTab}
              textColor="inherit"
              sx={{
                flex: 1,
                minHeight: 0,
                '& .MuiTabs-indicator': { backgroundColor: 'rgba(255,255,255,0.9)', height: 3 },
                '& .MuiTab-root': {
                  minHeight: { xs: 56, sm: 64 },
                  color: 'rgba(255,255,255,0.65)',
                  '&.Mui-selected': { color: '#fff' },
                  py: 0,
                },
              }}
            >
              {tabs.map(t => (
                <Tab
                  key={t.path}
                  label={t.label}
                  icon={t.icon}
                  iconPosition="start"
                  component={Link}
                  to={t.path}
                  sx={{ gap: 0.5 }}
                />
              ))}
            </Tabs>

            {/* Right side */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <NotificationBell />
              <Chip
                avatar={<Avatar sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: 'white !important', fontSize: '0.65rem', fontWeight: 700 }}>{getInitials(username)}</Avatar>}
                label={username}
                size="small"
                sx={{ color: 'rgba(255,255,255,0.9)', borderColor: 'rgba(255,255,255,0.2)', border: '1px solid', bgcolor: 'rgba(255,255,255,0.08)' }}
              />
              <Button
                color="inherit"
                size="small"
                onClick={handleLogout}
                startIcon={<Logout fontSize="small" />}
                sx={{ color: 'rgba(255,255,255,0.75)', '&:hover': { color: '#fff', bgcolor: 'rgba(255,255,255,0.1)' }, minWidth: 0 }}
              >
                Sign out
              </Button>
            </Box>
          </Toolbar>
        </Container>
      </AppBar>

      <Box component="main" sx={{ flex: 1, bgcolor: 'background.default' }}>
        <Container maxWidth="xl" sx={{ py: { xs: 3, sm: 4 } }}>
          <Routes>
            {isAdmin && <Route path="/users"   element={<UsersPage />} />}
            <Route path="/devices" element={isAdmin ? <AdminDevicesPage /> : <ClientDevicesPage />} />
            {!isAdmin && <Route path="/energy" element={<EnergyChartPage />} />}
            <Route path="/chat" element={isAdmin ? <AdminChatPage /> : <ChatPage />} />
            <Route path="*" element={<Navigate to={isAdmin ? '/users' : '/devices'} replace />} />
          </Routes>
        </Container>
      </Box>
    </Box>
  )
}

export default function App() {
  const [, forceUpdate] = useState(0)
  useEffect(() => {
    const handler = () => forceUpdate(n => n + 1)
    window.addEventListener('storage', handler)
    return () => window.removeEventListener('storage', handler)
  }, [])

  return (
    <Routes>
      <Route path="/login"    element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/*"        element={<AuthLayout />} />
    </Routes>
  )
}
