import { Send, SmartToy, Person, SupportAgent, Circle, HeadsetMic } from '@mui/icons-material'
import {
  Avatar, Box, Button, Chip, CircularProgress, IconButton,
  Paper, Stack, TextField, Typography,
} from '@mui/material'
import { Client } from '@stomp/stompjs'
import { jwtDecode } from 'jwt-decode'
import { useCallback, useEffect, useRef, useState } from 'react'
import SockJS from 'sockjs-client'
import api from '../../shared/api/client'
import type { ChatMessageDTO } from './types'

function getUsernameFromToken(): string {
  try {
    const token = localStorage.getItem('token')
    if (!token) return ''
    const decoded: any = jwtDecode(token)
    return decoded.sub ?? ''
  } catch { return '' }
}

function generateUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = Math.random() * 16 | 0
    return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16)
  })
}

function getSessionId(userId: string): string {
  const key = `chat_session_${userId}`
  let id = localStorage.getItem(key)
  if (!id) { id = generateUUID(); localStorage.setItem(key, id) }
  return id
}

const avatarBg: Record<string, string> = {
  USER: 'primary.main',
  BOT:  'secondary.main',
  ADMIN: 'success.main',
}

const avatarIcon: Record<string, React.ReactNode> = {
  USER:  <Person fontSize="small" />,
  BOT:   <SmartToy fontSize="small" />,
  ADMIN: <SupportAgent fontSize="small" />,
}

export default function ChatPage() {
  const username = getUsernameFromToken()

  const [userId, setUserId]       = useState('')
  const [sessionId, setSessionId] = useState('')
  const [messages, setMessages]   = useState<ChatMessageDTO[]>([])
  const [input, setInput]         = useState('')
  const [sending, setSending]     = useState(false)
  const [connected, setConnected] = useState(false)
  const [humanMode, setHumanMode] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const clientRef = useRef<Client | null>(null)

  // Resolve username → UUID on mount
  useEffect(() => {
    if (!username) return
    api.get<{ id: string }>(`/users/by-username/${username}`)
      .then(r => {
        const id = r.data.id
        setUserId(id)
        setSessionId(getSessionId(id))
      })
      .catch(() => {})
  }, [username])

  useEffect(() => {
    if (!sessionId) return
    api.get<ChatMessageDTO[]>(`/chat/history/${sessionId}`)
      .then(r => setMessages(r.data))
      .catch(() => {})
  }, [sessionId])

  useEffect(() => {
    if (!sessionId) return
    const client = new Client({
      webSocketFactory: () => new SockJS('/ws'),
      reconnectDelay: 5000,
      onConnect: () => {
        setConnected(true)
        client.subscribe(`/topic/chat/${sessionId}`, (msg: any) => {
          try {
            const m: ChatMessageDTO = JSON.parse(msg.body)
            setMessages(prev => prev.some(p => p.id === m.id) ? prev : [...prev, m])
          } catch {}
        })
      },
      onDisconnect: () => setConnected(false),
    })
    client.activate()
    clientRef.current = client
    return () => { client.deactivate() }
  }, [sessionId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const sendMessage = useCallback(async () => {
    if (!input.trim() || sending || !userId || !sessionId) return
    setSending(true)
    try {
      await api.post('/chat/send', { userId, sessionId, content: input.trim(), skipBot: humanMode })
      setInput('')
    } catch (err) {
      console.error('Chat send failed:', err)
    }
    setSending(false)
  }, [input, sending, userId, sessionId])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage() }
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 120px)', maxWidth: 740, mx: 'auto', gap: 1.5 }}>
      {/* Header */}
      <Paper sx={{ px: 2.5, py: 1.75 }}>
        <Stack sx={{ flexDirection: 'row', alignItems: 'center', gap: 1.5 }}>
          <Box sx={{ bgcolor: 'primary.main', borderRadius: 2, p: 0.75, display: 'flex' }}>
            <SupportAgent sx={{ color: 'white', fontSize: 18 }} />
          </Box>
          <Box sx={{ flex: 1 }}>
            <Typography variant="h3">Customer Support</Typography>
            <Stack sx={{ flexDirection: 'row', alignItems: 'center', gap: 0.5, mt: 0.125 }}>
              <Circle sx={{ fontSize: 8, color: connected ? 'success.main' : 'text.disabled' }} />
              <Typography variant="caption" color={connected ? 'success.main' : 'text.secondary'}>
                {connected ? 'Online' : 'Connecting…'}
              </Typography>
            </Stack>
          </Box>
          {humanMode ? (
            <Chip
              icon={<HeadsetMic fontSize="small" />}
              label="Waiting for admin"
              color="warning"
              size="small"
              onDelete={() => setHumanMode(false)}
              deleteIcon={<SmartToy fontSize="small" />}
              title="Switch back to bot"
            />
          ) : (
            <Button
              size="small"
              variant="outlined"
              startIcon={<HeadsetMic fontSize="small" />}
              onClick={() => setHumanMode(true)}
              sx={{ borderRadius: 2, whiteSpace: 'nowrap' }}
            >
              Talk to Admin
            </Button>
          )}
        </Stack>
      </Paper>

      {/* Human mode banner */}
      {humanMode && (
        <Paper sx={{ px: 2, py: 1, bgcolor: 'warning.light', display: 'flex', alignItems: 'center', gap: 1 }}>
          <HeadsetMic sx={{ fontSize: 16, color: 'warning.dark' }} />
          <Typography variant="caption" sx={{ color: 'warning.dark', fontWeight: 600 }}>
            Bot is paused — your messages are going directly to an admin. Click the chip above to re-enable the bot.
          </Typography>
        </Paper>
      )}

      {/* Messages */}
      <Paper sx={{ flex: 1, overflowY: 'auto', p: 2, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        {messages.length === 0 && (
          <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Stack sx={{ alignItems: 'center', gap: 2, maxWidth: 360 }}>
              <Box sx={{ bgcolor: 'primary.main', borderRadius: 3, p: 2, display: 'inline-flex' }}>
                <SmartToy sx={{ fontSize: 36, color: 'white' }} />
              </Box>
              <Box sx={{ textAlign: 'center' }}>
                <Typography variant="h3" sx={{ mb: 0.5 }}>How can we help?</Typography>
                <Typography color="text.secondary" variant="body2">
                  Type a message below or pick a quick start:
                </Typography>
              </Box>
              <Stack sx={{ gap: 1, width: '100%' }}>
                {['How do I read my energy chart?', 'What is overconsumption?', 'I need help with my account'].map(q => (
                  <Button
                    key={q}
                    variant="outlined"
                    size="small"
                    onClick={() => setInput(q)}
                    sx={{ justifyContent: 'flex-start', textAlign: 'left', borderRadius: 2 }}
                  >
                    {q}
                  </Button>
                ))}
              </Stack>
            </Stack>
          </Box>
        )}
        {messages.map(msg => {
          const isUser = msg.senderType === 'USER'
          return (
            <Stack key={msg.id} sx={{ flexDirection: isUser ? 'row-reverse' : 'row', alignItems: 'flex-end', gap: 1 }}>
              <Avatar sx={{ width: 30, height: 30, bgcolor: avatarBg[msg.senderType], fontSize: '0.75rem', flexShrink: 0 }}>
                {avatarIcon[msg.senderType]}
              </Avatar>
              <Box sx={{
                maxWidth: '72%',
                px: 2, py: 1.25,
                borderRadius: isUser ? '14px 14px 2px 14px' : '14px 14px 14px 2px',
                bgcolor: isUser
                  ? 'primary.main'
                  : msg.senderType === 'ADMIN'
                    ? 'success.light'
                    : '#f1f5f9',
                color: isUser ? 'primary.contrastText' : 'text.primary',
                boxShadow: '0 1px 2px rgba(0,0,0,0.06)',
              }}>
                {msg.senderType !== 'USER' && (
                  <Typography variant="caption" sx={{ fontWeight: 700, display: 'block', mb: 0.25, opacity: 0.75 }}>
                    {msg.senderType === 'BOT' ? 'Support Bot' : 'Admin'}
                  </Typography>
                )}
                <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', lineHeight: 1.5 }}>
                  {msg.content}
                </Typography>
                <Typography variant="caption" sx={{ display: 'block', mt: 0.375, opacity: 0.6, textAlign: 'right', fontSize: '0.7rem' }}>
                  {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </Typography>
              </Box>
            </Stack>
          )
        })}
        <div ref={bottomRef} />
      </Paper>

      {/* Input */}
      <Paper sx={{ px: 1.5, py: 1 }}>
        <Stack sx={{ flexDirection: 'row', alignItems: 'flex-end', gap: 1 }}>
          <TextField
            fullWidth
            multiline
            maxRows={4}
            size="small"
            placeholder="Type a message… (Enter to send)"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            variant="outlined"
          />
          <IconButton
            color="primary"
            onClick={sendMessage}
            disabled={!input.trim() || sending}
            sx={{ mb: 0.25, bgcolor: 'primary.main', color: 'white', '&:hover': { bgcolor: 'primary.dark' }, '&:disabled': { bgcolor: 'action.disabledBackground', color: 'action.disabled' } }}
          >
            {sending ? <CircularProgress size={18} sx={{ color: 'white' }} /> : <Send fontSize="small" />}
          </IconButton>
        </Stack>
      </Paper>
    </Box>
  )
}
