/**
 * A dedicated Gia chat for one structured skill (practice generation,
 * flashcards, plans, teach-back…).
 *
 * Wraps the same streaming machinery the ChatPanel uses — a real chat
 * record on the app's AI routes, billed the same way, with Gia's tutor
 * persona and tools server-side. The chat is created lazily on first
 * send; the owning studio watches the Gia collections for whatever Gia
 * saves during the conversation.
 *
 * Phase 6: sends pass through the shared Gia rate limit (lib/rate-
 * limit) — generations bill the student's own credits, so the cap
 * protects their pool from runaway loops and double-taps. A blocked
 * send surfaces through the same `error` channel the studios already
 * render. The worker enforces a second, independent window on the
 * chat route itself.
 */

import { useCallback, useState } from 'react'
import { useStreamingChat } from '../ChatPanel.stream'
import { GIA_MODELS } from '../studysprint/StudyBuddy'
import { hitRateLimit } from '../../lib/rate-limit'

export function useGiaSkillChat() {
  const [chatId, setChatId] = useState<string | null>(null)
  const [limitError, setLimitError] = useState<Error | null>(null)
  const {
    send: rawSend,
    stop,
    isLoading,
    error,
    inFlight,
  } = useStreamingChat({
    chatId,
    // Haiku first — the free-plan-safe default (see StudyBuddy).
    modelId: GIA_MODELS[0]?.id,
    onChatCreated: setChatId,
  })

  const send = useCallback(
    async (content: string) => {
      const limit = hitRateLimit('giaGenerate')
      if (!limit.allowed) {
        setLimitError(
          new Error(
            `Gia needs a breather — too many requests in a row. Wait about ${limit.retryAfterSec}s and try again.`,
          ),
        )
        return
      }
      setLimitError(null)
      await rawSend(content)
    },
    [rawSend],
  )

  return { chatId, send, stop, isLoading, error: limitError ?? error, inFlight }
}

export type GiaSkillChat = ReturnType<typeof useGiaSkillChat>
