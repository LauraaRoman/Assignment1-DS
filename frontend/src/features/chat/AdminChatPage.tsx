import { useState, useEffect, useRef, useCallback } from 'react'
import {
  Box, Paper, Typography, TextField, IconButton, Stack, List,
  ListItemButton, ListItemText, Avatar, Badge, Divider, CircularProgress, Chip,
} from '@mui/material'
import { Send, SupportAgent, Person } from '@mui/icons-material'
import { Client } from '@stomp/stompjs'
import SockJS from 'sockjs-client'
import api from '../../shared/api/client'
import type { ChatMessageDTO, ActiveSessionDTO } from './types'

export default function AdminChatPage() {
  const [sessions, setSessions] = useState<ActiveSessionDTO[]>([])
  const [selectedSession, setSelectedSession] = useState<string | null>(null)
  const [messages, setMessages] = useState<ChatMessageDTO[]>([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [connected, setConnected] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const clientRef = useRef<Client | null>(null)
  const currentSessionRef = useRef<string | null>(null)

  // Load sessions
  const loadSessions = useCallback(() => {
    api.get<ActiveSessionDTO[]>('/chat/admin/sessions')
      .then(r => setSessions(r.data))
      .catch(() => {})
  }, [])

  useEffect(() => { loadSessions() }, [loadSessions])

  // WebSocket
  useEffect(() => {
    const client = new Client({
      webSocketFactory: () => new SockJS('/ws'),
      reconnectDelay: 5000,
      onConnect: () => {
        setConnected(true)
        // Listen for new messages on any session
        client.subscribe('/topic/admin/sessions', () => loadSessions())
      },
      onDisconnect: () => setConnected(false),
    })
    client.activate()
    clientRef.current = client
    return () => { client.deactivate() }
  }, [loadSessions])

  // Subscribe to selected session messages
  useEffect(() => {
    if (!selectedSession || !clientRef.current?.connected) return
    currentSessionRef.current = selectedSession
    const sub = clientRef.current.subscribe(`/topic/chat/${selectedSession}`, (msg) => {
      try {
        const m: ChatMessageDTO = JSON.parse(msg.body)
        if (currentSessionRef.current === m.sessionId) {
          setMessages(prev => prev.some(p => p.id === m.id) ? prev : [...prev, m])
        }
      } catch {}
    })
    return () => sub.unsubscribe()
  }, [selectedSession])

  const selectSession = (s: ActiveSessionDTO) => {
    setSelectedSession(s.sessionId)
    setMessages([])
    api.get<ChatMessageDTO[]>(`/chat/history/${s.sessionId}`)
      .then(r => setMessages(r.data))
      .catch(() => {})
  }

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  const sendReply = useCallback(async () => {
    if (!input.trim() || !selectedSession || sending) return
    const session = sessions.find(s => s.sessionId === selectedSession)
    if (!session) return
    setSending(true)
    try {
      await api.post('/chat/admin/reply', {
        userId: session.userId,
        sessionId: selectedSession,
        content: input.trim(),
        fromAdmin: true,
      })
      setInput('')
    } catch {}
    setSending(false)
  }, [input, selectedSession, sessions, sending])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendReply() }
  }

  const selectedMsg = messages

  return (
    <Box sx={{ display: 'flex', height: 'calc(100vh - 160px)', gap: 2 }}>
      {/* Sessions sidebar */}
      <Paper elevation={0} sx={{ width: 280, flexShrink: 0, borderRadius: 2, border: '1px solid', borderColor: 'divider', display: 'flex', flexDirection: 'column' }}>
        <Box sx={{ p: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
          <Stack direction="row" alignItems="center" spacing={1}>
            <SupportAgent color="primary" fontSize="small" />
            <Typography variant="subtitle2" fontWeight={600}>Active Sessions</Typography>
            <Chip label={sessions.length} size="small" color="primary" sx={{ ml: 'auto' }} />
          </Stack>
          <Typography variant="caption" color={connected ? 'success.main' : 'text.secondary'}>
            {connected ? '● Connected' : '○ Connecting...'}
          </Typography>
        </Box>
        <List disablePadding sx={{ flex: 1, overflowY: 'auto' }}>
          {sessions.length === 0 && (
            <Box sx={{ p: 2 }}>
              <Typography variant="body2" color="text.secondary" textAlign="center">No active sessions</Typography>
            </Box>
          )}
          {sessions.map(s => (
            <ListItemButton
              key={s.sessionId}
              selected={selectedSession === s.sessionId}
              onClick={() => selectSession(s)}
              sx={{ px: 2, py: 1.5 }}
            >
              <Avatar sx={{ width: 32, height: 32, mr: 1.5, bgcolor: 'primary.light', fontSize: '0.8rem' }}>
                <Person fontSize="small" />
              </Avatar>
              <ListItemText
                primary={<Typography variant="body2" fontWeight={500} noWrap>User {s.userId?.slice(0, 8)}...</Typography>}
                secondary={<Typography variant="caption" color="text.secondary" noWrap>{s.lastMessage}</Typography>}
              />
            </ListItemButton>
          ))}
        </List>
      </Paper>

      {/* Chat panel */}
      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 1 }}>
        {!selectedSession ? (
          <Paper elevation={0} sx={{ flex: 1, borderRadius: 2, border: '1px solid', borderColor: 'divider', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Stack alignItems="center" spacing={1}>
              <SupportAgent sx={{ fontSize: 48, color: 'text.disabled' }} />
              <Typography color="text.secondary">Select a session to start replying</Typography>
            </Stack>
          </Paper>
        ) : (
          <>
            <Paper elevation={0} sx={{ flex: 1, overflowY: 'auto', p: 2, borderRadius: 2, border: '1px solid', borderColor: 'divider', display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              {selectedMsg.map(msg => {
                const isAdmin = msg.senderType === 'ADMIN'
                return (
                  <Stack key={msg.id} direction={isAdmin ? 'row-reverse' : 'row'} spacing={1} alignItems="flex-end">
                    <Avatar sx={{ width: 28, height: 28, bgcolor: isAdmin ? 'success.main' : msg.senderType === 'BOT' ? 'secondary.main' : 'primary.main', fontSize: '0.7rem' }}>
                      {isAdmin ? <SupportAgent fontSize="inherit" /> : <Person fontSize="inherit" />}
                    </Avatar>
                    <Box sx={{ maxWidth: '72%', px: 1.5, py: 1, borderRadius: isAdmin ? '12px 12px 2px 12px' : '12px 12px 12px 2px', bgcolor: isAdmin ? 'success.light' : 'grey.100', color: 'text.primary' }}>
                      <Typography variant="caption" fontWeight={600} display="block" sx={{ mb: 0.25 }}>
                        {msg.senderType === 'ADMIN' ? 'You (Admin)' : msg.senderType === 'BOT' ? 'Bot' : 'User'}
                      </Typography>
                      <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{msg.content}</Typography>
                      <Typography variant="caption" sx={{ display: 'block', mt: 0.25, opacity: 0.7, textAlign: 'right' }}>
                        {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </Typography>
                    </Box>
                  </Stack>
                )
              })}
              <div ref={bottomRef} />
            </Paper>

            <Paper elevation={0} sx={{ p: 1, borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
              <Stack direction="row" spacing={1} alignItems="flex-end">
                <TextField
                  fullWidth multiline maxRows={3} size="small"
                  placeholder="Type your reply..."
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
                />
                <IconButton color="primary" onClick={sendReply} disabled={!input.trim() || sending} sx={{ mb: 0.5 }}>
                  {sending ? <CircularProgress size={20} /> : <Send />}
                </IconButton>
              </Stack>
            </Paper>
          </>
        )}
      </Box>
    </Box>
  )
}
