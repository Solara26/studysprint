/**
 * Read-only Gia conversation view for the skill studios.
 *
 * Renders a chat's persisted messages plus the in-flight streaming
 * overlay, merged exactly the way ChatPanel merges them (overlay rows
 * are dropped once their persisted twin — matched by the server id —
 * arrives). Studios pair this with their own inputs and buttons; the
 * free-form tutor chat keeps using the full ChatPanel.
 */

import { useEffect, useMemo, useRef } from 'react'
import { useQuery } from 'deepspace'
import { MessageTurn, ThinkingIndicator } from '../ChatPanel.messages'
import type { InFlightMessage } from '../ChatPanel.stream'

interface AiMessageData {
  chatId: string
  userId: string
  role: 'user' | 'assistant' | 'system'
  content: string
  parts?: unknown[]
}

export default function GiaTranscript({
  chatId,
  userId,
  inFlight,
  isLoading,
  emptyText,
  maxHeightClass = 'max-h-80',
}: {
  chatId: string | null
  userId: string
  inFlight: InFlightMessage[]
  isLoading: boolean
  emptyText?: string
  maxHeightClass?: string
}) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const { records } = useQuery<AiMessageData>('ai-messages', {
    where: { chatId: chatId ?? '__none__', userId },
    orderBy: 'createdAt',
    orderDir: 'asc',
  })

  const messages = useMemo(() => {
    const persisted = records.map((record) => ({
      id: record.recordId,
      role: record.data.role,
      content: record.data.content ?? '',
      parts: record.data.parts,
    }))
    const persistedIds = new Set(persisted.map((m) => m.id))
    const overlay = inFlight.filter((message) => {
      if (message.forChatId !== chatId) return false
      if (persistedIds.has(message.id)) return false
      return !message.serverId || !persistedIds.has(message.serverId)
    })
    return [...persisted, ...overlay]
  }, [records, inFlight, chatId])

  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
  }, [messages, isLoading])

  const last = messages[messages.length - 1]
  const waiting = isLoading && (!last || last.role === 'user')

  if (messages.length === 0 && !isLoading) {
    if (!emptyText) return null
    return <p className="text-sm text-muted-foreground">{emptyText}</p>
  }

  return (
    <div
      ref={scrollRef}
      role="log"
      aria-label="Conversation with Gia"
      className={`space-y-4 overflow-y-auto pr-1 ${maxHeightClass}`}
    >
      {messages.map((message) => (
        <MessageTurn
          key={message.id}
          role={message.role}
          content={message.content}
          parts={message.parts}
          isStreaming={isLoading && message === last && message.role === 'assistant'}
        />
      ))}
      {waiting && <ThinkingIndicator />}
    </div>
  )
}
