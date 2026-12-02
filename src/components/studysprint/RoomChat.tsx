/**
 * Per-room chat. Each study room owns one public messaging channel, found or
 * created deterministically by name (`study-<roomId>`) — the SDK's own
 * convergence pattern from `useChatChannel`, so every member lands in the
 * same channel. Messages stream in real time through the RecordRoom.
 *
 * Safety (Phase 6 — this chat serves school students):
 *  - Every message carries an options menu: delete your own message,
 *    report a message (goes to the admin moderation queue with a
 *    content snapshot), or block its author (their messages disappear
 *    for you, everywhere, immediately).
 *  - The room HOST can also remove anyone's message — collection RBAC
 *    only allows members to edit their own records, so host removal
 *    goes through the `moderateMessage` server action, which verifies
 *    hostship server-side before soft-deleting.
 *  - Blocked authors' messages are filtered out of this view; the
 *    block list itself lives in the own-read `blocks` collection.
 *  - Sending is rate-limited (lib/rate-limit) against floods.
 */

import { useEffect, useRef, useState } from 'react'
import {
  useAuth,
  useMessages,
  useMutations,
  usePresenceRoom,
  useQuery,
  useUserLookup,
} from 'deepspace'
import { useChatChannel } from '../messaging/hooks/useChatChannel'
import { hitRateLimit } from '../../lib/rate-limit'
import { callAppAction } from '../../lib/actions'
import type { SafetyReport, UserBlock } from '../../schemas/safety-schema'
import { Button, Input } from '../ui'

export default function RoomChat({
  roomId,
  roomOwnerId,
}: {
  roomId: string
  roomOwnerId?: string
}) {
  const { userId } = useAuth()
  const uid = userId ?? '__none__'
  const { channelId, status: channelStatus } = useChatChannel(`study-${roomId}`)
  const { messages, status, send, softDelete } = useMessages(channelId)
  const { getName } = useUserLookup()
  const { peers, updateState } = usePresenceRoom(`study-room:${roomId}`)
  const { records: myBlocks } = useQuery<UserBlock>('blocks', {
    where: { userId: uid },
    limit: 200,
  })
  const blocksMut = useMutations<UserBlock>('blocks')
  const reportsMut = useMutations<SafetyReport>('reports')

  const [draft, setDraft] = useState('')
  const [slowDown, setSlowDown] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [openMenuId, setOpenMenuId] = useState<string | null>(null)
  const [reportingId, setReportingId] = useState<string | null>(null)
  const [reportReason, setReportReason] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)
  const typingTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const blockedIds = new Set(myBlocks.map((b) => b.data.blockedUserId))
  const isHost = !!userId && !!roomOwnerId && userId === roomOwnerId

  const sorted = [...messages]
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    // Blocked students vanish from my view (their own view is untouched).
    .filter((m) => m.data.authorId === userId || !blockedIds.has(m.data.authorId))
  const typers = peers
    .filter((p) => p.state.typing && !blockedIds.has(p.userId))
    .map((p) => p.userName)

  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [sorted.length])

  function handleChange(value: string) {
    setDraft(value)
    updateState({ typing: true })
    clearTimeout(typingTimer.current)
    typingTimer.current = setTimeout(() => updateState({ typing: false }), 1500)
  }

  function handleSend(event: React.FormEvent) {
    event.preventDefault()
    const content = draft.trim()
    if (!content || !channelId) return
    // Anti-spam guard (Phase 6): a human never sends 10 messages in
    // 30 seconds; a flood script does. The draft stays put on a block.
    const limit = hitRateLimit('chatMessage')
    if (!limit.allowed) {
      setSlowDown(
        `Easy does it — you're sending messages very fast. You can send again in about ${limit.retryAfterSec}s.`,
      )
      return
    }
    setSlowDown(null)
    void send(content)
    setDraft('')
    updateState({ typing: false })
  }

  async function blockAuthor(authorId: string, authorName: string) {
    if (!userId) return
    setOpenMenuId(null)
    try {
      await blocksMut.createConfirmed({
        userId,
        blockedUserId: authorId,
        blockedName: authorName,
      })
      setNotice(
        `${authorName} is blocked — you won't see their messages anymore. You can unblock them in Settings.`,
      )
    } catch {
      setNotice('Could not block that student — please try again.')
    }
  }

  async function submitReport(message: (typeof sorted)[number]) {
    if (!userId || !channelId) return
    const authorName = getName(message.data.authorId) ?? 'Student'
    try {
      await reportsMut.createConfirmed({
        userId,
        targetType: 'message',
        targetUserId: message.data.authorId,
        targetName: authorName,
        messageId: message.recordId,
        channelId,
        roomId,
        contentSnapshot: message.data.content ?? '',
        reason: reportReason.trim(),
        status: 'open',
      })
      setNotice(
        'Reported — thank you. A moderator will take a look. You can also block this student so you stop seeing their messages.',
      )
    } catch {
      setNotice('Could not file that report — please try again.')
    }
    setReportingId(null)
    setReportReason('')
    setOpenMenuId(null)
  }

  async function hostRemove(messageId: string) {
    setOpenMenuId(null)
    const res = await callAppAction('moderateMessage', { roomId, messageId })
    setNotice(
      res.success
        ? 'Message removed for the whole room.'
        : (res.error ?? 'Could not remove that message.'),
    )
  }

  if (channelStatus !== 'ready' || !channelId || status === 'loading') {
    return <p className="text-sm text-muted-foreground">Opening the room chat…</p>
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div
        ref={scrollRef}
        role="log"
        aria-label="Room chat messages"
        className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-1"
      >
        {sorted.length === 0 && (
          <p className="text-sm leading-relaxed text-muted-foreground">
            No messages yet. Say hello, share what you're working on, or drop a
            question for the room — somebody here is revising the same topic.
          </p>
        )}
        {sorted.map((message) => {
          const mine = message.data.authorId === userId
          const authorName = getName(message.data.authorId) ?? 'Student'
          const deleted = Boolean(message.data.deleted)
          const menuOpen = openMenuId === message.recordId
          return (
            <div key={message.recordId} className="group space-y-0.5">
              <div className="flex items-baseline gap-2">
                <span className="text-sm font-semibold">{authorName}</span>
                <time className="text-xs text-muted-foreground">
                  {new Date(message.createdAt).toLocaleTimeString([], {
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
                </time>
                {!deleted && (
                  <button
                    type="button"
                    className="ml-auto inline-flex min-h-8 min-w-8 items-center justify-center rounded-full px-1 text-sm leading-none text-muted-foreground hover:bg-accent hover:text-foreground"
                    aria-label={`Options for ${authorName}'s message`}
                    aria-expanded={menuOpen}
                    onClick={() => {
                      setOpenMenuId(menuOpen ? null : message.recordId)
                      setReportingId(null)
                    }}
                  >
                    <span aria-hidden>•••</span>
                  </button>
                )}
              </div>
              <p className="text-sm leading-relaxed">
                {deleted ? (
                  <span className="italic text-muted-foreground">[message deleted]</span>
                ) : (
                  message.data.content
                )}
              </p>
              {menuOpen && !deleted && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {mine ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        softDelete(message.recordId)
                        setOpenMenuId(null)
                      }}
                    >
                      Delete my message
                    </Button>
                  ) : (
                    <>
                      {isHost && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => void hostRemove(message.recordId)}
                        >
                          Remove (host)
                        </Button>
                      )}
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setReportingId(message.recordId)}
                      >
                        Report
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => void blockAuthor(message.data.authorId, authorName)}
                      >
                        Block {authorName}
                      </Button>
                    </>
                  )}
                </div>
              )}
              {reportingId === message.recordId && (
                <form
                  className="space-y-2 rounded-xl border border-border bg-muted/40 p-3"
                  onSubmit={(e) => {
                    e.preventDefault()
                    void submitReport(message)
                  }}
                >
                  <label
                    htmlFor={`report-reason-${message.recordId}`}
                    className="text-xs font-medium"
                  >
                    Report this message — what happened? (optional)
                  </label>
                  <Input
                    id={`report-reason-${message.recordId}`}
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    placeholder="e.g. mean comments, spam, sharing personal info"
                  />
                  <div className="flex gap-2">
                    <Button type="submit" size="sm">
                      Send report
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setReportingId(null)}
                    >
                      Cancel
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Reports go to a moderator (an adult admin). The message is
                    saved with your report so they can see exactly what happened.
                  </p>
                </form>
              )}
            </div>
          )
        })}
      </div>
      {notice && (
        <p aria-live="polite" className="pt-2 text-xs text-muted-foreground">
          {notice}
        </p>
      )}
      {typers.length > 0 && (
        <p className="pt-2 text-xs text-muted-foreground">{typers.join(', ')} typing…</p>
      )}
      {slowDown && (
        <p role="alert" className="pt-2 text-xs text-destructive">
          {slowDown}
        </p>
      )}
      <form onSubmit={handleSend} className="flex gap-2 pt-3">
        <Input
          value={draft}
          onChange={(e) => handleChange(e.target.value)}
          placeholder="Message the room…"
          aria-label="Message the room"
        />
        <Button type="submit" disabled={!draft.trim()}>
          Send
        </Button>
      </form>
    </div>
  )
}
