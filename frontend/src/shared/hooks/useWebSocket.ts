import { useEffect, useRef, useState, useCallback } from 'react'
import { Client } from '@stomp/stompjs'
import SockJS from 'sockjs-client'

const WS_URL = '/ws'

export function useWebSocket() {
  const clientRef = useRef<Client | null>(null)
  const [connected, setConnected] = useState(false)

  useEffect(() => {
    const client = new Client({
      webSocketFactory: () => new SockJS(WS_URL),
      reconnectDelay: 5000,
      onConnect: () => setConnected(true),
      onDisconnect: () => setConnected(false),
    })
    client.activate()
    clientRef.current = client
    return () => { client.deactivate() }
  }, [])

  const subscribe = useCallback(<T>(destination: string, callback: (data: T) => void) => {
    const client = clientRef.current
    if (!client) return () => {}
    // If already connected, subscribe immediately; otherwise wait
    const doSubscribe = () => {
      const sub = client.subscribe(destination, (msg) => {
        try { callback(JSON.parse(msg.body) as T) } catch {}
      })
      return () => sub.unsubscribe()
    }
    if (client.connected) return doSubscribe()
    // Queue subscription after connect
    const originalOnConnect = client.onConnect
    client.onConnect = (frame) => {
      originalOnConnect?.(frame)
      doSubscribe()
    }
    return () => {}
  }, [])

  const send = useCallback((destination: string, body: unknown) => {
    clientRef.current?.publish({
      destination,
      body: JSON.stringify(body),
    })
  }, [])

  return { connected, subscribe, send, client: clientRef }
}
