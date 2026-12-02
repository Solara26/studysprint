/**
 * Sprint completion bookkeeping (Phase 2) — where XP becomes real.
 *
 * When a room's sprint clock runs out, this hook (mounted once on the
 * room page) does three things, each guarded so it can only happen
 * once per sprint:
 *
 *  1. Writes the session summary record (`sessions`), keyed by the
 *     sprint's sprintKey and mirrored onto the room's `lastSessionKey`.
 *     The host's client writes immediately; anyone else waits a grace
 *     period in case the host is present, so duplicates are unlikely
 *     (and harmless — readers pick the earliest matching record).
 *  2. Awards the signed-in student their own XP: an append-only
 *     `activity` event carrying the sprintKey as `refId` (the
 *     idempotency guard — the event existing means "already paid"),
 *     plus the matching `progress` totals/streak update.
 *  3. Only within a short window after the finish — a sprint that ran
 *     out hours ago while nobody was around records nothing and pays
 *     nobody; its summary is derived on screen instead.
 *
 * Breaks are summarised but earn no XP and no study minutes.
 */

import { useEffect, useMemo, useRef } from 'react'
import {
  useAuth,
  useMutations,
  usePresenceRoom,
  useQuery,
  type RecordData,
} from 'deepspace'
import type { StudyRoom } from '../../schemas/study-rooms-schema'
import type { StudySession } from '../../schemas/sessions-schema'
import type { StudentProgress } from '../../schemas/progress-schema'
import { levelForXp } from '../../schemas/progress-schema'
import type { ActivityEvent } from '../../schemas/activity-schema'
import { getSprintState, sprintKeyFor, xpForSprint } from '../../lib/sprint'
import { clampXpAward } from '../../lib/xp'
import { daysBetween, todayISO } from '../../lib/rooms'
import { useRoomHost } from './useRoomHost'

/** How long after a sprint ends its completion is still booked. */
const BOOKING_WINDOW_MS = 10 * 60 * 1000
/** Non-host clients wait this long before writing the summary. */
const GUEST_BOOKING_DELAY_MS = 8000

function nextProgress(
  current: StudentProgress | null,
  userId: string,
  xpAward: number,
  minutes: number,
  today: string,
): StudentProgress {
  const base: StudentProgress = current ?? {
    userId,
    xp: 0,
    level: 1,
    streakDays: 0,
    lastStudyDate: '',
    totalSprints: 0,
    totalMinutes: 0,
    dailyGoalMinutes: 25,
  }
  let streakDays = base.streakDays || 0
  if (base.lastStudyDate === today) {
    streakDays = Math.max(1, streakDays)
  } else if (base.lastStudyDate && daysBetween(base.lastStudyDate, today) === 1) {
    streakDays += 1
  } else {
    streakDays = 1
  }
  const xp = (base.xp || 0) + xpAward
  return {
    ...base,
    xp,
    level: levelForXp(xp),
    streakDays,
    lastStudyDate: today,
    totalSprints: (base.totalSprints || 0) + 1,
    totalMinutes: (base.totalMinutes || 0) + minutes,
  }
}

export function useSprintCompletion(room: RecordData<StudyRoom>) {
  const roomId = room.recordId
  const { userId } = useAuth()
  const uid = userId ?? '__none__'
  const { isHost } = useRoomHost(room)
  const { peers } = usePresenceRoom(`study-room:${roomId}`)

  const { records: sessions } = useQuery<StudySession>('sessions', {
    where: { roomId },
    orderBy: 'createdAt',
    orderDir: 'desc',
    limit: 30,
  })
  const { records: myActivity } = useQuery<ActivityEvent>('activity', {
    where: { userId: uid },
    limit: 500,
  })
  const { records: myProgressRows } = useQuery<StudentProgress>('progress', {
    where: { userId: uid },
  })

  const sessionsMut = useMutations<StudySession>('sessions')
  const activityMut = useMutations<ActivityEvent>('activity')
  const progressMut = useMutations<StudentProgress>('progress')
  const roomsMut = useMutations<StudyRoom>('study-rooms')

  const attempted = useRef<Set<string>>(new Set())
  const liveRef = useRef({ peers, sessions, myActivity, myProgressRows, room })
  liveRef.current = { peers, sessions, myActivity, myProgressRows, room }

  const now = Date.now()
  const state = getSprintState(room.data, now)
  const sprintKey = sprintKeyFor(roomId, room.data)
  const finished = state.phase === 'finished' && room.data.sprintStartedAt > 0
  // Approximate wall-clock finish (pause drift ignored — the window is
  // generous): start + planned length.
  const finishAt = room.data.sprintStartedAt + state.durationSec * 1000
  const withinWindow = finished && now - finishAt < BOOKING_WINDOW_MS

  const sessionForCurrentSprint = useMemo(
    () => sessions.find((s) => s.data.sprintKey === sprintKey) ?? null,
    [sessions, sprintKey],
  )
  const latestSession = sessions[0] ?? null

  // ── 1 + 2: booking (session summary + own XP) ─────────────────────
  useEffect(() => {
    if (!withinWindow || !userId) return
    const key = sprintKey
    const { room: liveRoom, sessions: liveSessions, myActivity: liveActivity, myProgressRows: liveProgress, peers: livePeers } =
      liveRef.current
    const liveState = getSprintState(liveRoom.data, Date.now())
    if (liveState.phase !== 'finished') return

    const timers: ReturnType<typeof setTimeout>[] = []

    // Session summary — host writes at once, guests after a grace period.
    const sessionAlready =
      liveRoom.data.lastSessionKey === key ||
      liveSessions.some((s) => s.data.sprintKey === key)
    if (!sessionAlready && !attempted.current.has(`session:${key}`)) {
      const t = setTimeout(
        () => {
          attempted.current.add(`session:${key}`)
          const current = liveRef.current
          if (
            current.room.data.lastSessionKey === key ||
            current.sessions.some((s) => s.data.sprintKey === key)
          ) {
            return
          }
          const participantIds = Array.from(
            new Set([userId, ...current.peers.map((p) => p.userId)]),
          )
          const xp = xpForSprint(
            liveState.kind,
            liveState.durationSec,
            Boolean(liveState.goal.trim()),
          )
          void (async () => {
            try {
              await sessionsMut.createConfirmed({
                roomId,
                sprintKey: key,
                subject: liveRoom.data.subject,
                topic: liveRoom.data.topic ?? '',
                goal: liveState.goal,
                goalMet: 0,
                kind: liveState.kind,
                durationSec: liveState.durationSec,
                participantIds: JSON.stringify(participantIds),
                participantCount: participantIds.length,
                xpAwarded: xp,
              })
              await roomsMut.put(roomId, { lastSessionKey: key })
            } catch {
              // Another client may have won the race — the record syncs
              // in and this sprint still shows its summary.
            }
          })()
        },
        isHost ? 0 : GUEST_BOOKING_DELAY_MS,
      )
      timers.push(t)
    }

    // Own XP — focus sprints only, once, guarded by the activity refId.
    if (liveState.kind === 'focus' && !attempted.current.has(`xp:${key}`)) {
      const alreadyPaid = liveActivity.some((a) => a.data.refId === key)
      if (!alreadyPaid) {
        attempted.current.add(`xp:${key}`)
        const minutes = Math.max(1, Math.round(liveState.durationSec / 60))
        const today = todayISO()
        // Phase 5 daily caps (lib/xp.ts): the nominal sprint XP is
        // clamped against what this student already earned today. The
        // session record keeps the nominal figure (it describes the
        // sprint); the personal award is what's capped. Minutes and
        // the sprint counter are never capped.
        const xp = clampXpAward(
          liveActivity,
          'sprint',
          xpForSprint('focus', liveState.durationSec, Boolean(liveState.goal.trim())),
          today,
        )
        void (async () => {
          try {
            const progressRow = liveProgress[0] ?? null
            await activityMut.createConfirmed({
              userId,
              kind: 'sprint',
              label: `Completed a ${minutes}-minute focus sprint in ${liveRoom.data.name}`,
              xpAwarded: xp,
              minutes,
              refId: key,
            })
            const updated = nextProgress(
              progressRow?.data ?? null,
              userId,
              xp,
              minutes,
              today,
            )
            if (progressRow) {
              await progressMut.put(progressRow.recordId, updated)
            } else {
              await progressMut.createConfirmed(updated)
            }
          } catch {
            // Sync will reconcile; the dashboard reads the same records.
          }
        })()
      }
    }

    return () => timers.forEach(clearTimeout)
  }, [withinWindow, sprintKey, userId, isHost, roomId])

  return {
    /** The recorded summary for the sprint that just finished, if any. */
    sessionForCurrentSprint,
    /** Most recent recorded summary in this room (any sprint). */
    latestSession,
    /** All recorded summaries (newest first) — room-goal counting. */
    sessions,
    /** True while the room's latest sprint sits finished, unreset. */
    sprintFinished: finished,
  }
}
