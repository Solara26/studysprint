/**
 * Study rooms lobby (Phase 2) — browse open rooms, create a public or
 * private room, join a private room by invite code, or start from an
 * example.
 *
 * Privacy is honest about its level: the lobby lists public rooms plus
 * your own, and private rooms are joined by code — enforced at the
 * query/UI level (DeepSpace record permissions are role-based, not
 * per-record ACLs; see the Phase 2 report). Live badges derive from
 * the sprint timestamps, so a finished sprint never shows "live".
 */

import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth, useMutations, useQuery, useUserLookup } from 'deepspace'
import type { StudyRoom } from '../../../schemas/study-rooms-schema'
import { EXAMPLE_ROOMS, SUBJECT_GROUPS } from '../../../lib/subjects'
import {
  SPRINT_DURATION_PRESETS_MIN,
  generateInviteCode,
  getSprintState,
} from '../../../lib/sprint'
import { Badge, Button, Input, Label } from '../../../components/ui'

interface CreateValues {
  name: string
  subject: string
  topic: string
  visibility?: 'public' | 'private'
  durationMin?: number
}

export default function RoomsPage() {
  const { records: rooms, status } = useQuery<StudyRoom>('study-rooms', {
    orderBy: 'createdAt',
  })
  const { createConfirmed, remove, ready } = useMutations<StudyRoom>('study-rooms')
  const { userId } = useAuth()
  const { getName } = useUserLookup()
  const navigate = useNavigate()

  const [name, setName] = useState('')
  const [subject, setSubject] = useState(SUBJECT_GROUPS[0].subjects[0])
  const [topic, setTopic] = useState('')
  const [visibility, setVisibility] = useState<'public' | 'private'>('public')
  const [durationMin, setDurationMin] = useState(25)
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [joinCode, setJoinCode] = useState('')
  const [joinError, setJoinError] = useState<string | null>(null)

  // Live badges need a clock that ticks even when nothing else changes.
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 20000)
    return () => clearInterval(t)
  }, [])

  async function createRoom(values: CreateValues) {
    setCreating(true)
    setError(null)
    try {
      const isPrivate = values.visibility === 'private'
      const id = await createConfirmed({
        name: values.name.trim(),
        subject: values.subject,
        topic: values.topic.trim(),
        sprintGoal: '',
        sprintStatus: 'idle',
        sprintStartedAt: 0,
        sprintDurationSec: (values.durationMin ?? 25) * 60,
        visibility: isPrivate ? 'private' : 'public',
        inviteCode: isPrivate ? generateInviteCode() : '',
        sprintKind: 'focus',
        sprintPausedAt: 0,
        sprintElapsedBeforePauseSec: 0,
        lastSessionKey: '',
        weeklyGoalSprints: 0,
      })
      navigate(`/room?id=${id}`)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not create the room — try again.')
      setCreating(false)
    }
  }

  function handleCreate(event: React.FormEvent) {
    event.preventDefault()
    if (!name.trim()) {
      setError('Give your room a name first — something your classmates will recognise.')
      return
    }
    void createRoom({ name, subject, topic, visibility, durationMin })
  }

  function handleJoinByCode(event: React.FormEvent) {
    event.preventDefault()
    const code = joinCode.trim().toUpperCase()
    if (!code) return
    const match = rooms.find(
      (r) => (r.data.inviteCode ?? '').toUpperCase() === code,
    )
    if (!match) {
      setJoinError("No room matches that code — double-check it with the host.")
      return
    }
    try {
      sessionStorage.setItem(`ss-joined-${match.recordId}`, '1')
    } catch {
      // The room page will simply ask for the code again.
    }
    navigate(`/room?id=${match.recordId}`)
  }

  const visible = rooms.filter(
    (r) => r.data.visibility !== 'private' || r.createdBy === userId,
  )
  const sorted = [...visible].sort((a, b) => b.createdAt.localeCompare(a.createdAt))

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Study rooms</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          Pick a room for your exam and subject, or open a new one. Every room has
          live chat, shared notes, a whiteboard, polls, a focus sprint timer,
          and Gia — your AI study buddy. Studying together beats studying
          alone, every time.
        </p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[380px_1fr]">
        <div className="space-y-6">
          <section className="h-fit rounded-2xl border bg-card p-5 shadow-sm">
            <h2 className="text-lg font-semibold">Open a new room</h2>
            <form onSubmit={handleCreate} className="mt-4 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="room-name">Room name</Label>
                <Input
                  id="room-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Friday Night Algebra Sprint"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="room-subject">Exam subject</Label>
                <select
                  id="room-subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                  {SUBJECT_GROUPS.map((group) => (
                    <optgroup key={group.label} label={group.label}>
                      {group.subjects.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="room-topic">Topic you're tackling</Label>
                <Input
                  id="room-topic"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g. Quadratic equations, chapter 4"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="room-visibility">Who can join?</Label>
                  <select
                    id="room-visibility"
                    value={visibility}
                    onChange={(e) => setVisibility(e.target.value as 'public' | 'private')}
                    className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  >
                    <option value="public">Public — listed for everyone</option>
                    <option value="private">Private — invite code only</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="room-duration">Sprint length</Label>
                  <select
                    id="room-duration"
                    value={durationMin}
                    onChange={(e) => setDurationMin(parseInt(e.target.value, 10))}
                    className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  >
                    {SPRINT_DURATION_PRESETS_MIN.map((m) => (
                      <option key={m} value={m}>
                        {m} minutes
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              {visibility === 'private' && (
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Private rooms don't appear in this list for other students.
                  You'll get an invite code to share with your study group.
                </p>
              )}
              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}
              <Button type="submit" className="w-full" disabled={creating || !ready}>
                {creating ? 'Opening your room…' : 'Create room & join'}
              </Button>
            </form>

            <div className="mt-6 border-t pt-4">
              <h3 className="text-sm font-semibold">Short on ideas? Start an example room</h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {EXAMPLE_ROOMS.map((example) => (
                  <button
                    key={example.name}
                    type="button"
                    disabled={creating || !ready}
                    onClick={() => void createRoom(example)}
                    className="rounded-full border border-input bg-background px-3 py-1.5 text-xs font-medium shadow-sm transition-colors hover:bg-accent disabled:opacity-50"
                  >
                    {example.subject} · {example.topic.split('—')[0].trim()}
                  </button>
                ))}
              </div>
            </div>
          </section>

          <section className="h-fit rounded-2xl border bg-card p-5 shadow-sm">
            <h2 className="text-lg font-semibold">Joining a private room?</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Enter the invite code the host shared with you.
            </p>
            <form onSubmit={handleJoinByCode} className="mt-3 flex gap-2">
              <Input
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value)}
                placeholder="Invite code"
                aria-label="Invite code"
                autoComplete="off"
              />
              <Button type="submit" variant="outline" disabled={!joinCode.trim()}>
                Join
              </Button>
            </form>
            {joinError && (
              <p role="alert" className="mt-2 text-sm text-destructive">
                {joinError}
              </p>
            )}
          </section>
        </div>

        <section>
          <h2 className="mb-4 text-lg font-semibold">
            Open rooms {status === 'ready' ? `· ${sorted.length}` : ''}
          </h2>
          {status === 'loading' && <p className="text-sm text-muted-foreground">Loading rooms…</p>}
          {status === 'ready' && sorted.length === 0 && (
            <div className="rounded-2xl border border-dashed p-8 text-center">
              <p className="font-medium">No rooms yet — yours could be the first! 🌱</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Open a room for your subject and invite your classmates. It takes
                ten seconds.
              </p>
            </div>
          )}
          <ul className="grid gap-4 sm:grid-cols-2">
            {sorted.map((room) => {
              const phase = getSprintState(room.data, now).phase
              const mine = room.createdBy === userId
              const isPrivate = room.data.visibility === 'private'
              return (
                <li
                  key={room.recordId}
                  className="flex flex-col rounded-2xl border bg-card p-5 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-semibold leading-snug">{room.data.name}</h3>
                    {phase === 'running' && (
                      <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900 dark:bg-amber-950 dark:text-amber-200">
                        Sprint live
                      </span>
                    )}
                    {phase === 'paused' && (
                      <span className="shrink-0 rounded-full bg-sky-100 px-2 py-0.5 text-xs font-semibold text-sky-900 dark:bg-sky-950 dark:text-sky-200">
                        Sprint paused
                      </span>
                    )}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <Badge variant="secondary">{room.data.subject}</Badge>
                    {isPrivate && <Badge variant="outline">🔒 Private · yours</Badge>}
                  </div>
                  {room.data.topic && (
                    <p className="mt-2 text-sm text-muted-foreground">{room.data.topic}</p>
                  )}
                  <p className="mt-3 text-xs text-muted-foreground">
                    Hosted by {getName(room.createdBy) ?? 'a student'} · opened{' '}
                    {new Date(room.createdAt).toLocaleDateString([], {
                      month: 'short',
                      day: 'numeric',
                    })}
                  </p>
                  {isPrivate && mine && room.data.inviteCode && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      Invite code: <strong className="font-mono">{room.data.inviteCode}</strong>
                    </p>
                  )}
                  <div className="mt-auto flex items-center gap-2 pt-4">
                    <Link
                      to={`/room?id=${room.recordId}`}
                      className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
                    >
                      Join room
                    </Link>
                    {mine && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => void remove(room.recordId)}
                      >
                        Close room
                      </Button>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
      </div>
    </div>
  )
}
