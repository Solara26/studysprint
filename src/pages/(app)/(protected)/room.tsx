/**
 * Inside a study room — everything live, in one place (Phase 2):
 * shared sprint timer (host-controlled, pauseable), session summaries
 * and the room goal, who's here, room chat, a collaborative whiteboard,
 * shared notes, group polls, ambient focus sounds, and Gia.
 *
 * On phones the panels sit behind a tab bar (Sprint / Chat / Board /
 * Notes / Gia / More) instead of one endless scroll; on desktop they
 * form the three-column grid. Private rooms ask for their invite code
 * before any panel mounts (UI-level privacy — see the Phase 2 report).
 */

import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth, useQuery, useUserLookup, type RecordData } from 'deepspace'
import { callAppAction } from '../../../lib/actions'
import type { StudyRoom } from '../../../schemas/study-rooms-schema'
import { Badge, Button, Input } from '../../../components/ui'
import PresenceList from '../../../components/studysprint/PresenceList'
import RoomChat from '../../../components/studysprint/RoomChat'
import SharedNotes from '../../../components/studysprint/SharedNotes'
import SprintTimer from '../../../components/studysprint/SprintTimer'
import StudyBuddy from '../../../components/studysprint/StudyBuddy'
import Whiteboard from '../../../components/studysprint/Whiteboard'
import Polls from '../../../components/studysprint/Polls'
import AmbientSounds from '../../../components/studysprint/AmbientSounds'
import SessionSummary from '../../../components/studysprint/SessionSummary'
import CoopGoalCard from '../../../components/gamification/CoopGoalCard'
import VerseScene from '../../../components/gamification/VerseScene'
import BrainBattle from '../../../components/battle/BrainBattle'
import { useSprintCompletion } from '../../../components/studysprint/useSprintCompletion'

function Card({
  title,
  children,
  className = '',
}: {
  title: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <section className={`flex flex-col rounded-2xl border bg-card p-4 shadow-sm ${className}`}>
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
        {title}
      </h2>
      {children}
    </section>
  )
}

type RoomTab = 'sprint' | 'chat' | 'board' | 'battle' | 'notes' | 'gia' | 'more'

const TABS: { id: RoomTab; label: string }[] = [
  { id: 'sprint', label: '⏱ Sprint' },
  { id: 'chat', label: '💬 Chat' },
  { id: 'board', label: '🎨 Board' },
  { id: 'battle', label: '⚔️ Battle' },
  { id: 'notes', label: '📝 Notes' },
  { id: 'gia', label: '🤖 Gia' },
  { id: 'more', label: '📊 More' },
]

function RoomContent({ room }: { room: RecordData<StudyRoom> }) {
  const roomId = room.recordId
  const [activeTab, setActiveTab] = useState<RoomTab>('sprint')
  const completion = useSprintCompletion(room)

  const tabCls = (tab: RoomTab) => (activeTab === tab ? '' : 'hidden lg:flex')

  return (
    <div>
      <VerseScene room={room} />
      <div
        className="mb-4 flex gap-1.5 overflow-x-auto pb-1 lg:hidden"
        role="tablist"
        aria-label="Room panels"
      >
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`min-h-11 shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
              activeTab === tab.id
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-input bg-background'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[300px_minmax(0,1fr)_340px]">
        <div className="contents lg:flex lg:flex-col lg:gap-4">
          <Card title="⏱ Focus sprint" className={tabCls('sprint')}>
            <SprintTimer room={room} />
          </Card>
          <Card title="👥 In this room" className={tabCls('sprint')}>
            <PresenceList roomId={roomId} />
          </Card>
          <Card title="🏁 Session summary" className={tabCls('sprint')}>
            <SessionSummary
              room={room}
              sessions={completion.sessions}
              sessionForCurrentSprint={completion.sessionForCurrentSprint}
              sprintFinished={completion.sprintFinished}
            />
          </Card>
          <Card title="🤝 Team goal" className={tabCls('sprint')}>
            <CoopGoalCard room={room} sessions={completion.sessions} />
          </Card>
        </div>

        <div className="contents lg:flex lg:flex-col lg:gap-4">
          <Card title="💬 Room chat" className={`min-h-[480px] ${tabCls('chat')}`}>
            <RoomChat roomId={roomId} roomOwnerId={room.createdBy} />
          </Card>
          <Card title="🎨 Whiteboard" className={tabCls('board')}>
            <Whiteboard roomId={roomId} />
          </Card>
          <Card title="⚔️ Brain Battle Live" className={tabCls('battle')}>
            <BrainBattle room={room} />
          </Card>
        </div>

        <div className="contents lg:flex lg:flex-col lg:gap-4">
          <Card title="📝 Shared notes" className={`min-h-[260px] ${tabCls('notes')}`}>
            <SharedNotes roomId={roomId} subject={room.data.subject} />
          </Card>
          <Card title="🤖 Gia — AI study buddy" className={`min-h-[380px] ${tabCls('gia')}`}>
            <StudyBuddy subject={room.data.subject} />
          </Card>
          <Card title="📊 Group polls" className={tabCls('more')}>
            <Polls roomId={roomId} />
          </Card>
          <Card title="🎧 Focus sounds" className={tabCls('more')}>
            <AmbientSounds />
          </Card>
        </div>
      </div>
    </div>
  )
}

function PrivateRoomGate({
  room,
  onUnlock,
}: {
  room: RecordData<StudyRoom>
  onUnlock: () => void
}) {
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (code.trim().toUpperCase() === (room.data.inviteCode ?? '').toUpperCase()) {
      try {
        sessionStorage.setItem(`ss-joined-${room.recordId}`, '1')
      } catch {
        // Storage unavailable — unlock for this view anyway.
      }
      onUnlock()
    } else {
      setError("That code doesn't match this room — check with the host and try again.")
    }
  }

  return (
    <div className="mx-auto max-w-md px-6 py-16 text-center">
      <h1 className="text-2xl font-bold">🔒 This room is private</h1>
      <p className="mt-2 text-muted-foreground">
        <strong className="text-foreground">{room.data.name}</strong> is only
        open to students with its invite code. Ask the host for the code,
        then pop it in here.
      </p>
      <form onSubmit={handleSubmit} className="mt-5 flex gap-2">
        <Input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Invite code — e.g. K7QX2M"
          aria-label="Room invite code"
          autoComplete="off"
        />
        <Button type="submit">Join room</Button>
      </form>
      {error && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {error}
        </p>
      )}
      <Link to="/rooms" className="mt-5 inline-block font-medium text-primary underline">
        Browse public rooms instead
      </Link>
    </div>
  )
}

export default function RoomPage() {
  const [params] = useSearchParams()
  const roomId = params.get('id') ?? ''
  const { records: rooms, status } = useQuery<StudyRoom>('study-rooms')
  const { getName } = useUserLookup()
  const { userId } = useAuth()
  const [unlocked, setUnlocked] = useState(false)
  const room = rooms.find((r) => r.recordId === roomId)

  // Block enforcement for private rooms (Phase 6): if the room's owner
  // has blocked this student, the invite code must not let them in.
  // Block lists are own-read only, so the check runs server-side via
  // the checkRoomAccess action, which answers only allowed/blocked.
  const gateRoom = room
  const gateIsPrivate = gateRoom?.data.visibility === 'private'
  const gateIsOwner = !!gateRoom && gateRoom.createdBy === userId
  const [access, setAccess] = useState<'unknown' | 'allowed' | 'blocked'>('unknown')
  useEffect(() => {
    if (!gateRoom || !gateIsPrivate || gateIsOwner || !userId) {
      setAccess('allowed')
      return
    }
    let cancelled = false
    setAccess('unknown')
    void callAppAction<{ allowed: boolean }>('checkRoomAccess', {
      roomId: gateRoom.recordId,
    }).then((res) => {
      if (cancelled) return
      setAccess(res.success && res.data?.allowed === false ? 'blocked' : 'allowed')
    })
    return () => {
      cancelled = true
    }
  }, [gateRoom, gateIsPrivate, gateIsOwner, userId])

  if (!roomId) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-16 text-center">
        <h1 className="text-2xl font-bold">Which room?</h1>
        <p className="mt-2 text-muted-foreground">
          This link is missing its room. Head back to the lobby and pick one.
        </p>
        <Link to="/rooms" className="mt-4 inline-block font-medium text-primary underline">
          Browse study rooms
        </Link>
      </div>
    )
  }

  if (status === 'ready' && !room) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-16 text-center">
        <h1 className="text-2xl font-bold">That room has closed</h1>
        <p className="mt-2 text-muted-foreground">
          The host may have wrapped it up. No worries — there are plenty more
          rooms, or you can open your own in ten seconds.
        </p>
        <Link to="/rooms" className="mt-4 inline-block font-medium text-primary underline">
          Browse study rooms
        </Link>
      </div>
    )
  }

  if (!room) {
    return <p className="px-6 py-16 text-center text-muted-foreground">Opening your room…</p>
  }

  const isPrivate = room.data.visibility === 'private'
  const isOwner = room.createdBy === userId
  let joinedByCode = false
  try {
    joinedByCode = sessionStorage.getItem(`ss-joined-${roomId}`) === '1'
  } catch {
    joinedByCode = false
  }
  const locked = isPrivate && !isOwner && !joinedByCode && !unlocked

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6">
      <Link to="/rooms" className="text-sm font-medium text-muted-foreground hover:text-foreground">
        ← All study rooms
      </Link>
      <header className="mt-2 mb-6 flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{room.data.name}</h1>
        <Badge>{room.data.subject}</Badge>
        {isPrivate && <Badge variant="secondary">🔒 Private</Badge>}
        <span className="text-sm text-muted-foreground">
          {room.data.topic} · hosted by {getName(room.createdBy) ?? 'a student'}
        </span>
        {isPrivate && isOwner && room.data.inviteCode && (
          <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium">
            Invite code: <strong className="font-mono">{room.data.inviteCode}</strong> —
            share it with your study group
          </span>
        )}
      </header>

      {locked && access === 'blocked' ? (
        <div className="mx-auto max-w-md px-6 py-16 text-center">
          <h2 className="text-2xl font-bold">You can't join this room</h2>
          <p className="mt-2 text-muted-foreground">
            The host of <strong className="text-foreground">{room.data.name}</strong>{' '}
            has blocked your account from their rooms. If you think this is a
            mistake, ask a teacher or an admin for help.
          </p>
          <Link to="/rooms" className="mt-5 inline-block font-medium text-primary underline">
            Browse public rooms instead
          </Link>
        </div>
      ) : locked && access === 'unknown' ? (
        <p className="px-6 py-16 text-center text-muted-foreground">Checking your invite…</p>
      ) : locked ? (
        <PrivateRoomGate room={room} onUnlock={() => setUnlocked(true)} />
      ) : (
        <RoomContent room={room} />
      )}
    </div>
  )
}
