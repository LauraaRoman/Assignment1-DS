export interface ChatMessageDTO {
  id: string
  sessionId: string
  userId: string
  senderType: 'USER' | 'ADMIN' | 'BOT'
  content: string
  timestamp: string
}

export interface ActiveSessionDTO {
  sessionId: string
  userId: string
  lastMessageAt: string
  lastMessage: string
}

export interface OverconsumptionAlert {
  userId: string
  deviceId: string
  hour: number
  totalKwh: number
  maxHourlyConsumption: number
}
