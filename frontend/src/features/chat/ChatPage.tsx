import { useState, useEffect, useRef, useCallback } from 'react'
import {
  Box, Paper, Typography, TextField, IconButton, Stack, Chip,
  Avatar, Divider, CircularProgress,
} from '@mui/material'
import { Send, SmartToy, Person, SupportAgent } from '@mui/icons-material'
import { jwtDecode } from 'jwt-decode'
import { Client } from '@stomp/stompjs'
import SockJS from 'sockjs-client'
import api from '../../shared/api/client'
import type { ChatMessageDTO } from './types'

function getUserId(): string {
  try {
    const token = localStorage.getItem('token')
    if (!token) return ''
    const decoded: any = jwtDecode(token)
    return decoded.userId ?? decoded.sub ?? ''
  } catch { return '' }
}

function getSessionId(userId: string): string {
  const key = `chat_session_${userId}`
  let id = localStorage.getItem(key)
  if (!id) {
    id = crypto.randomUUID()
    localStorage.setItem(key, id)
  }
  return id
}

const senderIcon = {
  USER: <Person fontSize="small" />,
  BOT: <SmartToy fontSize="small" />,
  ADMIN: <SupportAgent fontSize="small" />,
}

const senderColor = {
  USER: 'primary.main',
  BOT: 'secondary.main',
  ADMIN: 'success.main',
}

export default function ChatPage() {
  const userId = getUserId()
  const sessionId = getSessionId(userId)

  const [messages, setMessages] = useState<ChatMessageDTO[]>([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [connected, setConnected] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const clientRef = useRef<Client | null>(null)

  // Load history
  useEffect(() => {
    api.get<ChatMessageDTO[]>(`/chat/history/${sessionId}`)
      .then(r => setMessages(r.data))
      .catch(() => {})
  }, [sessionId])

  // WebSocket subscription
  useEffect(() => {
    const client = new Client({
      webSocketFactory: () => new SockJS('/ws'),
      reconnectDelay: 5000,
      onConnect: () => {
        setConnected(true)
        client.subscribe(`/topic/chat/${sessionId}`, (msg) => {
          try {
            const m: ChatMessageDTO = JSON.parse(msg.body)
            setMessages(prev => {
              if (prev.some(p => p.id === m.id)) return prev
              return [...prev, m]
            })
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
    if (!input.trim() || sending) return
    setSending(true)
    try {
      await api.post('/chat/send', { userId, sessionId, content: input.trim() })
      setInput('')
    } catch {}
    setSending(false)
  }, [input, sending, userId, sessionId])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage() }
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 160px)', maxWidth: 720, mx: 'auto' }}>
      <Paper elevation={0} sx={{ p: 2, mb: 1, borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
        <Stack direction="row" alignItems="center" spacing={1}>
          <SupportAgent color="primary" />
          <Box>
            <Typography variant="subtitle1" fontWeight={600}>Customer Support</Typography>
            <Typography variant="caption" color="text.secondary">
              {connected ? '● Online' : '○ Connecting...'}
            </Typography>
          </Box>
        </Stack>
      </Paper>

      <Paper
        elevation={0}
        sx={{
          flex: 1, overflowY: 'auto', p: 2, borderRadius: 2,
          border: '1px solid', borderColor: 'divider',
          display: 'flex', flexDirection: 'column', gap: 1.5,
        }}
      >
        {messages.length === 0 && (
          <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Stack alignItems="center" spacing={1}>
              <SmartToy sx={{ fontSize: 48, color: 'text.disabled' }} />
              <Typography color="text.secondary" variant="body2">
                Send a message to start the conversation
              </Typography>
            </Stack>
          </Box>
        )}
        {messages.map(msg => {
          const isUser = msg.senderType === 'USER'
          return (
            <Stack
              key={msg.id}
              direction={isUser ? 'row-reverse' : 'row'}
              spacing={1}
              alignItems="flex-end"
            >
              <Avatar sx={{ width: 28, height: 28, bgcolor: senderColor[msg.senderType], fontSize: '0.75rem' }}>
                {senderIcon[msg.senderType]}
              </Avatar>
              <Box
                sx={{
                  maxWidth: '72%',
                  px: 1.5, py: 1,
                  borderRadius: isUser ? '12px 12px 2px 12px' : '12px 12px 12px 2px',
                  bgcolor: isUser ? 'primary.main' : msg.senderType === 'ADMIN' ? 'success.light' : 'grey.100',
                  color: isUser ? 'primary.contrastText' : 'text.primary',
                }}
              >
                {msg.senderType !== 'USER' && (
                  <Typography variant="caption" fontWeight={600} display="block" sx={{ mb: 0.25 }}>
                    {msg.senderType === 'BOT' ? 'Support Bot' : 'Admin'}
                  </Typography>
                )}
                <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                  {msg.content}
                </Typography>
                <Typography variant="caption" sx={{ display: 'block', mt: 0.25, opacity: 0.7, textAlign: 'right' }}>
                  {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </Typography>
              </Box>
            </Stack>
          )
        })}
        <div ref={bottomRef} />
      </Paper>

      <Paper
        elevation={0}
        sx={{ mt: 1, p: 1, borderRadius: 2, border: '1px solid', borderColor: 'divider' }}
      >
        <Stack direction="row" spacing={1} alignItems="flex-end">
          <TextField
            fullWidth
            multiline
            maxRows={4}
            size="small"
            placeholder="Type a message..."
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            variant="outlined"
            sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
          />
          <IconButton
            color="primary"
            onClick={sendMessage}
            disabled={!input.trim() || sending}
            sx={{ mb: 0.5 }}
          >
            {sending ? <CircularProgress size={20} /> : <Send />}
          </IconButton>
        </Stack>
      </Paper>
    </Box>
  )
}
