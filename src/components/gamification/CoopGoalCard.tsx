/**
 * Co-op room goal (Phase 5) — the room studies *together* or not at all.
 *
 * The room sets a weekly focus-minutes target (host-adjustable). This
 * card totals the minutes from this week's real `sessions` records;
 * when the target is met, every student who took part in one of those
 * sessions unlocks the shared "Team Goal Hero" badge for the week —
 * awarded by their own client the next time they see this card
 * (badgeId `coop:<roomId>:<weekKey>`, so next week is a fresh unlock).
 */

import { useEffect, useMemo } from 'react'
import { useMutations, type RecordData } from 'deepspace'
import type { StudyRoom } from '../../schemas/study-rooms-schema'
import type { StudySession } from '../../schemas/sessions-schema'
import { currentWeekKey, isInWeek } from '../../lib/xp'
import { useRoomHost } from '../studysprint/useRoomHost'
import { useAwardBadge } from './useAwardBadge'
import { Button } from '../ui'

export const DEFAULT_WEEKLY_GOAL_MINUTES = 125

function parseParticipants(json: string): string[] {
  try {
    const parsed = JSON.parse(json)
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

export default function CoopGoalCard({
  room,
  sessions,
}: {
  room: RecordData<StudyRoom>
  sessions: RecordData<StudySession>[]
}) {
  const { userId, canControl } = useRoomHost(room)
  const { awardBadge } = useAwardBadge()
  const { put: putRoom, ready } = useMutations<StudyRoom>('study-rooms')
  const weekKey = currentWeekKey()

  const { minutes, participants } = useMemo(() => {
    let mins = 0
    const people = new Set<string>()
    for (const s of sessions) {
      if (s.data.kind !== 'focus') continue
      if (!isInWeek(s.createdAt, weekKey)) continue
      mins += Math.max(1, Math.round((s.data.durationSec || 0) / 60))
      for (const id of parseParticipants(s.data.participantIds)) people.add(id)
    }
    return { minutes: mins, participants: people }
  }, [sessions, weekKey])

  const target = room.data.weeklyGoalMinutes || DEFAULT_WEEKLY_GOAL_MINUTES
  const met = minutes >= target
  const pct = Math.min(100, Math.round((minutes / target) * 100))
  const iTookPart = Boolean(userId) && participants.has(userId ?? '')

  useEffect(() => {
    if (met && iTookPart) {
      void awardBadge(`coop:${room.recordId}:${weekKey}`, 'Team Goal Hero')
    }
  }, [met, iTookPart, awardBadge, room.recordId, weekKey])

  async function setTarget(next: number) {
    await putRoom(room.recordId, {
      weeklyGoalMinutes: Math.min(1500, Math.max(25, next)),
    })
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium">Team minutes goal</p>
        {canControl && (
          <span className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              disabled={!ready}
              onClick={() => void setTarget(target - 25)}
              aria-label="Lower team minutes goal"
            >
              −
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={!ready}
              onClick={() => void setTarget(target + 25)}
              aria-label="Raise team minutes goal"
            >
              +
            </Button>
          </span>
        )}
      </div>
      <p className="mt-0.5 text-xs text-muted-foreground">
        {minutes} of {target} focus minutes banked together this week
        {met ? ' — goal met! Everyone who sprinted earns the Team Goal Hero badge 🤝' : ''}
      </p>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-violet-500 transition-[width] duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
      {!met && (
        <p className="mt-2 text-xs text-muted-foreground">
          {participants.size === 0
            ? 'Finish a focus sprint in this room and the minutes start counting.'
            : `${participants.size} ${participants.size === 1 ? 'student has' : 'students have'} contributed so far — ${target - minutes} minutes to go.`}
        </p>
      )}
      {met && !iTookPart && (
        <p className="mt-2 text-xs text-muted-foreground">
          The room hit its goal! Join a focus sprint this week to earn the shared badge too.
        </p>
      )}
    </div>
  )
}
