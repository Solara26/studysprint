/**
 * Group polls (Phase 2) — quick room decisions with live results.
 *
 * A poll is a `polls` record; each member's vote is their own
 * `poll-votes` record, so results tally from real records syncing
 * through the RecordRoom — no fake counters. Voting again changes your
 * vote (update-own). The creator can close or delete their poll.
 */

import { useState } from 'react'
import { useAuth, useMutations, useQuery, useUserLookup } from 'deepspace'
import type { PollVote, RoomPoll } from '../../schemas/polls-schema'
import { hitRateLimit } from '../../lib/rate-limit'
import { Button, Input } from '../ui'

function parseOptions(json: string): string[] {
  try {
    const parsed = JSON.parse(json)
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string')
      : []
  } catch {
    return []
  }
}

export default function Polls({ roomId }: { roomId: string }) {
  const { userId } = useAuth()
  const { getName } = useUserLookup()
  const { records: polls, status } = useQuery<RoomPoll>('polls', {
    where: { roomId },
    orderBy: 'createdAt',
    orderDir: 'desc',
    limit: 20,
  })
  const { records: votes } = useQuery<PollVote>('poll-votes', {
    where: { roomId },
    limit: 500,
  })
  const pollsMut = useMutations<RoomPoll>('polls')
  const votesMut = useMutations<PollVote>('poll-votes')

  const [question, setQuestion] = useState('')
  const [options, setOptions] = useState<string[]>(['', ''])
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function createPoll(event: React.FormEvent) {
    event.preventDefault()
    const cleanOptions = options.map((o) => o.trim()).filter(Boolean)
    if (!question.trim() || cleanOptions.length < 2) {
      setError('A poll needs a question and at least two options.')
      return
    }
    // Anti-spam guard (Phase 6): at most 3 new polls a minute.
    const limit = hitRateLimit('pollCreate')
    if (!limit.allowed) {
      setError(
        `You're creating polls very fast — wait about ${limit.retryAfterSec}s and try again.`,
      )
      return
    }
    setCreating(true)
    setError(null)
    try {
      await pollsMut.createConfirmed({
        roomId,
        question: question.trim(),
        optionsJson: JSON.stringify(cleanOptions),
        status: 'open',
      })
      setQuestion('')
      setOptions(['', ''])
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not create the poll.')
    } finally {
      setCreating(false)
    }
  }

  async function vote(pollId: string, optionIndex: number) {
    if (!userId) return
    const mine = votes.find((v) => v.data.pollId === pollId && v.data.userId === userId)
    try {
      if (mine) {
        if (mine.data.optionIndex !== optionIndex) {
          await votesMut.put(mine.recordId, { optionIndex })
        }
      } else {
        await votesMut.createConfirmed({ pollId, roomId, userId, optionIndex })
      }
    } catch {
      // The vote syncs through the record layer; a refusal just leaves
      // the previous tally standing.
    }
  }

  const sorted = [...polls].sort((a, b) => {
    if (a.data.status !== b.data.status) return a.data.status === 'open' ? -1 : 1
    return b.createdAt.localeCompare(a.createdAt)
  })

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
        {status === 'ready' && sorted.length === 0 && (
          <p className="text-sm leading-relaxed text-muted-foreground">
            No polls yet. Ask the room something — which topic next, ready
            for a break, hardest question so far?
          </p>
        )}
        {sorted.map((poll) => {
          const opts = parseOptions(poll.data.optionsJson)
          const pollVotes = votes.filter((v) => v.data.pollId === poll.recordId)
          const total = pollVotes.length
          const myVote = pollVotes.find((v) => v.data.userId === userId)
          const open = poll.data.status === 'open'
          return (
            <article key={poll.recordId} className="rounded-xl border p-3">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-semibold leading-snug">{poll.data.question}</p>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    open
                      ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200'
                      : 'bg-muted text-muted-foreground'
                  }`}
                >
                  {open ? 'Open' : 'Closed'}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground">
                by {getName(poll.createdBy) ?? 'a student'} · {total}{' '}
                {total === 1 ? 'vote' : 'votes'}
              </p>
              <div className="mt-2 space-y-1.5">
                {opts.map((label, i) => {
                  const count = pollVotes.filter((v) => v.data.optionIndex === i).length
                  const pct = total > 0 ? Math.round((count / total) * 100) : 0
                  const mine = myVote?.data.optionIndex === i
                  return (
                    <button
                      key={i}
                      type="button"
                      disabled={!open}
                      aria-pressed={mine}
                      onClick={() => void vote(poll.recordId, i)}
                      className={`relative block min-h-11 w-full overflow-hidden rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
                        mine
                          ? 'border-primary font-medium'
                          : 'border-input hover:bg-accent'
                      } ${open ? '' : 'cursor-default'}`}
                    >
                      <span
                        className="absolute inset-y-0 left-0 bg-primary/15"
                        style={{ width: `${pct}%` }}
                        aria-hidden
                      />
                      <span className="relative flex items-center justify-between gap-2">
                        <span>
                          {label}
                          {mine ? ' ✓' : ''}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {count} · {pct}%
                        </span>
                      </span>
                    </button>
                  )
                })}
              </div>
              {poll.createdBy === userId && open && (
                <div className="mt-2 flex gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      void pollsMut.put(poll.recordId, { status: 'closed' })
                    }
                  >
                    Close poll
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => void pollsMut.remove(poll.recordId)}
                  >
                    Delete
                  </Button>
                </div>
              )}
            </article>
          )
        })}
      </div>

      <form onSubmit={createPoll} className="space-y-2 border-t pt-3">
        <Input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask the room… e.g. Which topic next?"
          aria-label="Poll question"
        />
        {options.map((opt, i) => (
          <Input
            key={i}
            value={opt}
            onChange={(e) =>
              setOptions(options.map((o, j) => (j === i ? e.target.value : o)))
            }
            placeholder={`Option ${i + 1}`}
            aria-label={`Poll option ${i + 1}`}
          />
        ))}
        {options.length < 4 && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setOptions([...options, ''])}
          >
            + Add option
          </Button>
        )}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" className="w-full" disabled={creating || !pollsMut.ready}>
          {creating ? 'Posting poll…' : 'Post poll'}
        </Button>
      </form>
    </div>
  )
}
