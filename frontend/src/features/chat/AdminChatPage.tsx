import { Send, SupportAgent, Person, Circle, Inbox } from '@mui/icons-material'
import {
  Avatar, Box, Chip, CircularProgress, IconButton,
  List, ListItemButton, ListItemText, Paper, Stack, TextField, Typography,
} from '@mui/material'
import { Client } from '@stomp/stompjs'
import { useCallback, useEffect, useRef, useState } from 'react'
import SockJS from 'sockjs-client'
import api from '../../shared/api/client'
import type { ActiveSessionDTO, ChatMessageDTO } from './types'

export default function AdminChatPage() {
  const [sessions, setSessions]        = useState<ActiveSessionDTO[]>([])
  const [selectedSession, setSelected] = useState<string | null>(null)
  const [messages, setMessages]        = useState<ChatMessageDTO[]>([])
  const [input, setInput]              = useState('')
  const [sending, setSending]          = useState(false)
  const [connected, setConnected]      = useState(false)
  const bottomRef  = useRef<HTMLDivElement>(null)
  const clientRef  = useRef<Client | null>(null)
  const currentRef = useRef<string | null>(null)

  const loadSessions = useCallback(() => {
    api.get<ActiveSessionDTO[]>('/chat/admin/sessions')
      .then(r => setSessions(r.data))
      .catch(() => {})
  }, [])

  useEffect(() => { loadSessions() }, [loadSessions])

  useEffect(() => {
    const client = new Client({
      webSocketFactory: () => new SockJS('/ws'),
      reconnectDelay: 5000,
      onConnect: () => {
        setConnected(true)
        client.subscribe('/topic/admin/sessions', () => loadSessions())
      },
      onDisconnect: () => setConnected(false),
    })
    client.activate()
    clientRef.current = client
    return () => { client.deactivate() }
  }, [loadSessions])

  useEffect(() => {
    if (!selectedSession || !clientRef.current?.connected) return
    currentRef.current = selectedSession
    const sub = clientRef.current.subscribe(`/topic/chat/${selectedSession}`, (msg: any) => {
      try {
        const m: ChatMessageDTO = JSON.parse(msg.body)
        if (currentRef.current === m.sessionId) {
          setMessages(prev => prev.some(p => p.id === m.id) ? prev : [...prev, m])
        }
      } catch {}
    })
    return () => sub.unsubscribe()
  }, [selectedSession])

  function selectSession(s: ActiveSessionDTO) {
    setSelected(s.sessionId)
    currentRef.current = s.sessionId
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

  return (
    <Box sx={{ display: 'flex', height: 'calc(100vh - 120px)', gap: 2 }}>
      {/* Sidebar */}
      <Paper sx={{ width: 288, flexShrink: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <Box sx={{ px: 2, py: 1.75, borderBottom: '1px solid', borderColor: 'divider' }}>
          <Stack sx={{ flexDirection: 'row', alignItems: 'center', gap: 1 }}>
            <SupportAgent sx={{ fontSize: 18, color: 'primary.main' }} />
            <Typography variant="h3" sx={{ flex: 1 }}>Sessions</Typography>
            <Chip label={sessions.length} size="small" color="primary" />
          </Stack>
          <Stack sx={{ flexDirection: 'row', alignItems: 'center', gap: 0.5, mt: 0.5 }}>
            <Circle sx={{ fontSize: 8, color: connected ? 'success.main' : 'text.disabled' }} />
            <Typography variant="caption" color={connected ? 'success.main' : 'text.secondary'}>
              {connected ? 'Live' : 'Connecting…'}
            </Typography>
          </Stack>
        </Box>

        <List disablePadding sx={{ flex: 1, overflowY: 'auto', py: 0.5 }}>
          {sessions.length === 0 && (
            <Box sx={{ p: 3, textAlign: 'center' }}>
              <Inbox sx={{ fontSize: 28, color: 'text.disabled', mb: 0.5 }} />
              <Typography variant="body2" color="text.secondary">No active sessions</Typography>
            </Box>
          )}
          {sessions.map(s => (
            <ListItemButton
              key={s.sessionId}
              selected={selectedSession === s.sessionId}
              onClick={() => selectSession(s)}
              sx={{ px: 2, py: 1.25, mx: 0.5, borderRadius: 2, mb: 0.25 }}
            >
              <Avatar sx={{ width: 34, height: 34, mr: 1.5, bgcolor: 'primary.light', fontSize: '0.75rem', flexShrink: 0 }}>
                <Person fontSize="small" />
              </Avatar>
              <ListItemText
                primary={
                  <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
                    User {s.userId?.slice(0, 8)}…
                  </Typography>
                }
                secondary={
                  <Typography variant="caption" color="text.secondary" noWrap>
                    {s.lastMessage}
                  </Typography>
                }
              />
            </ListItemButton>
          ))}
        </List>
      </Paper>

      {/* Main chat */}
      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 1.5, minWidth: 0 }}>
        {!selectedSession ? (
          <Paper sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Stack sx={{ alignItems: 'center', gap: 1.5 }}>
              <Box sx={{ bgcolor: 'action.hover', borderRadius: 3, p: 2, display: 'inline-flex' }}>
                <SupportAgent sx={{ fontSize: 36, color: 'text.disabled' }} />
              </Box>
              <Typography color="text.secondary">Select a session to start replying</Typography>
            </Stack>
          </Paper>
        ) : (
          <>
            <Paper sx={{ flex: 1, overflowY: 'auto', p: 2, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              {messages.map(msg => {
                const isAdmin = msg.senderType === 'ADMIN'
                return (
                  <Stack key={msg.id} sx={{ flexDirection: isAdmin ? 'row-reverse' : 'row', alignItems: 'flex-end', gap: 1 }}>
                    <Avatar sx={{
                      width: 30, height: 30, flexShrink: 0,
                      bgcolor: isAdmin ? 'success.main' : msg.senderType === 'BOT' ? 'secondary.main' : 'primary.main',
                      fontSize: '0.7rem',
                    }}>
                      {isAdmin ? <SupportAgent fontSize="inherit" /> : <Person fontSize="inherit" />}
                    </Avatar>
                    <Box sx={{
                      maxWidth: '72%',
                      px: 2, py: 1.25,
                      borderRadius: isAdmin ? '14px 14px 2px 14px' : '14px 14px 14px 2px',
                      bgcolor: isAdmin ? 'success.light' : '#f1f5f9',
                      boxShadow: '0 1px 2px rgba(0,0,0,0.06)',
                    }}>
                      <Typography variant="caption" sx={{ fontWeight: 700, display: 'block', mb: 0.25, opacity: 0.65 }}>
                        {msg.senderType === 'ADMIN' ? 'You (Admin)' : msg.senderType === 'BOT' ? 'Bot' : 'User'}
                      </Typography>
                      <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', lineHeight: 1.5 }}>
                        {msg.content}
                      </Typography>
                      <Typography variant="caption" sx={{ display: 'block', mt: 0.375, opacity: 0.55, textAlign: 'right', fontSize: '0.7rem' }}>
                        {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </Typography>
                    </Box>
                  </Stack>
                )
              })}
              <div ref={bottomRef} />
            </Paper>

            <Paper sx={{ px: 1.5, py: 1 }}>
              <Stack sx={{ flexDirection: 'row', alignItems: 'flex-end', gap: 1 }}>
                <TextField
                  fullWidth multiline maxRows={3} size="small"
                  placeholder="Type your reply… (Enter to send)"
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                />
                <IconButton
                  color="primary"
                  onClick={sendReply}
                  disabled={!input.trim() || sending}
                  sx={{ mb: 0.25, bgcolor: 'primary.main', color: 'white', '&:hover': { bgcolor: 'primary.dark' }, '&:disabled': { bgcolor: 'action.disabledBackground', color: 'action.disabled' } }}
                >
                  {sending ? <CircularProgress size={18} sx={{ color: 'white' }} /> : <Send fontSize="small" />}
                </IconButton>
              </Stack>
            </Paper>
          </>
        )}
      </Box>
    </Box>
  )
}
