/**
 * Provider-backed half of the landing page's live-rooms island.
 * Lazy-loaded after mount so the prerendered landing stays provider-free.
 * Mirrors the (app) layout's wiring (auth → records → scope) in miniature.
 */

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  DeepSpaceAuthProvider,
  RecordProvider,
  RecordScope,
  useAuthStatus,
  useQuery,
} from 'deepspace'
import { schemas } from '../../schemas'
import { SCOPE_ID } from '../../constants'
import type { StudyRoom } from '../../schemas/study-rooms-schema'
import { sprintIsLive } from '../../lib/rooms'
import { LiveRoomsSkeleton } from './LiveRooms'

function RoomsList() {
  const { records: rooms, status } = useQuery<StudyRoom>('study-rooms', {
    orderBy: 'createdAt',
  })
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(t)
  }, [])

  if (status === 'loading') return <LiveRoomsSkeleton />

  const sorted = [...rooms]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 4)

  return (
    <section
      aria-label="Study rooms open now"
      className="flex h-full flex-col rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-card)]"
    >
      <div className="flex items-center gap-2">
        <span className="relative flex h-2.5 w-2.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-60" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-success" />
        </span>
        <h2 className="font-semibold">Study rooms open now</h2>
        {status === 'ready' && (
          <span className="ml-auto text-xs text-muted-foreground">
            {rooms.length} open
          </span>
        )}
      </div>

      {status === 'ready' && sorted.length === 0 ? (
        <p className="mt-4 flex-1 text-sm leading-relaxed text-muted-foreground">
          No rooms are open right this minute — the next study session could be
          yours. Open a room for your subject and your classmates can join.
        </p>
      ) : (
        <ul className="mt-4 flex-1 space-y-3">
          {sorted.map((room) => (
            <li
              key={room.recordId}
              className="rounded-2xl border border-border bg-background px-4 py-3"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="font-medium leading-snug">{room.data.name}</span>
                {sprintIsLive(room.data, now) && (
                  <span className="shrink-0 rounded-full bg-accent px-2 py-0.5 text-xs font-semibold text-accent-foreground">
                    Sprint live
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {room.data.subject}
                {room.data.topic ? ` · ${room.data.topic}` : ''}
              </p>
            </li>
          ))}
        </ul>
      )}

      <Link
        to="/rooms"
        className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-primary underline"
      >
        Browse all study rooms
      </Link>
    </section>
  )
}

function Gated() {
  const { isLoaded } = useAuthStatus()
  if (!isLoaded) return <LiveRoomsSkeleton />
  return (
    <RecordProvider allowAnonymous>
      <RecordScope roomId={SCOPE_ID} schemas={schemas}>
        <RoomsList />
      </RecordScope>
    </RecordProvider>
  )
}

export default function LiveRoomsLive() {
  return (
    <DeepSpaceAuthProvider>
      <Gated />
    </DeepSpaceAuthProvider>
  )
}
