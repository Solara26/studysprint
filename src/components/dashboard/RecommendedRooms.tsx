/**
 * Recommended rooms — rooms on the student's own exam track first
 * (subject strings carry the track prefix: "Regents …", "CSEC …",
 * "CAPE …"), live sprints ahead of idle rooms, then newest. Falls back
 * to the newest rooms overall when the track has none yet.
 */

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import type { StudyRoom } from '../../schemas/study-rooms-schema'
import { sprintIsLive } from '../../lib/rooms'
import { Badge } from '../ui'

type RoomRecord = { recordId: string; data: StudyRoom; createdAt: string }

export default function RecommendedRooms({
  rooms,
  examTrack,
}: {
  rooms: RoomRecord[]
  examTrack: string
}) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(t)
  }, [])

  const onTrack = examTrack
    ? rooms.filter((r) => r.data.subject.startsWith(examTrack))
    : []
  const pool = onTrack.length > 0 ? onTrack : rooms
  const usingFallback = onTrack.length === 0 && rooms.length > 0

  const sorted = [...pool]
    .sort((a, b) => {
      const liveDiff =
        Number(sprintIsLive(b.data, now)) - Number(sprintIsLive(a.data, now))
      if (liveDiff !== 0) return liveDiff
      return b.createdAt.localeCompare(a.createdAt)
    })
    .slice(0, 3)

  return (
    <section
      aria-label="Recommended rooms"
      className="rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-card)]"
    >
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="font-semibold">Recommended rooms</h2>
        <Link to="/rooms" className="text-sm font-medium text-primary underline">
          See all rooms
        </Link>
      </div>
      {usingFallback && (
        <p className="mt-1 text-xs text-muted-foreground">
          No {examTrack} rooms are open yet — here is what's freshest overall.
        </p>
      )}
      {sorted.length === 0 ? (
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          No rooms are open yet. Start the first one for your subject — it
          takes ten seconds, and classmates can join right away.
        </p>
      ) : (
        <ul className="mt-4 grid gap-3 sm:grid-cols-3">
          {sorted.map((room) => (
            <li
              key={room.recordId}
              className="flex flex-col rounded-2xl border border-border bg-background p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-medium leading-snug">{room.data.name}</h3>
                {sprintIsLive(room.data, now) && (
                  <span className="shrink-0 rounded-full bg-accent px-2 py-0.5 text-xs font-semibold text-accent-foreground">
                    Live
                  </span>
                )}
              </div>
              <div className="mt-2">
                <Badge variant="secondary">{room.data.subject}</Badge>
              </div>
              {room.data.topic && (
                <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
                  {room.data.topic}
                </p>
              )}
              <Link
                to={`/room?id=${room.recordId}`}
                className="mt-auto inline-flex pt-3 text-sm font-medium text-primary underline"
              >
                Join room
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
