/**
 * Session summary + room study goal (Phase 2).
 *
 * After a sprint finishes, useSprintCompletion books a `sessions`
 * record; this card shows it — how long the room studied, who was
 * there, the goal they set (and whether they marked it met) and the XP
 * everyone earned. Below it, the room-goal tracker counts this week's
 * focus sprints against the room's weekly target, which the host can
 * adjust. If a sprint has finished but its record hasn't landed yet,
 * the card derives the same summary straight from the room record so
 * the moment is never lost.
 */

import { useMutations, type RecordData } from 'deepspace'
import type { StudyRoom } from '../../schemas/study-rooms-schema'
import type { StudySession } from '../../schemas/sessions-schema'
import { DEFAULT_WEEKLY_GOAL_SPRINTS, getSprintState } from '../../lib/sprint'
import { useRoomHost } from './useRoomHost'
import { Button } from '../ui'

const WEEK_MS = 7 * 24 * 60 * 60 * 1000

function parseParticipants(json: string): string[] {
  try {
    const parsed = JSON.parse(json)
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

export default function SessionSummary({
  room,
  sessions,
  sessionForCurrentSprint,
  sprintFinished,
}: {
  room: RecordData<StudyRoom>
  sessions: RecordData<StudySession>[]
  sessionForCurrentSprint: RecordData<StudySession> | null
  sprintFinished: boolean
}) {
  const { userId, canControl } = useRoomHost(room)
  const { put: putSession } = useMutations<StudySession>('sessions')
  const { put: putRoom, ready } = useMutations<StudyRoom>('study-rooms')

  const now = Date.now()
  const state = getSprintState(room.data, now)
  const latest = sessionForCurrentSprint ?? sessions[0] ?? null

  const weekFocusCount = sessions.filter(
    (s) => s.data.kind === 'focus' && now - Date.parse(s.createdAt) < WEEK_MS,
  ).length
  const target = room.data.weeklyGoalSprints || DEFAULT_WEEKLY_GOAL_SPRINTS
  const goalPct = Math.min(100, Math.round((weekFocusCount / target) * 100))

  async function setTarget(next: number) {
    await putRoom(room.recordId, {
      weeklyGoalSprints: Math.min(30, Math.max(1, next)),
    })
  }

  async function toggleGoalMet(session: RecordData<StudySession>) {
    await putSession(session.recordId, { goalMet: session.data.goalMet ? 0 : 1 })
  }

  return (
    <div className="space-y-4">
      {latest ? (
        <div>
          <p className="text-sm font-medium">
            {latest.data.kind === 'break' ? '☕ Break' : '🎯 Sprint'} ·{' '}
            {Math.max(1, Math.round(latest.data.durationSec / 60))} minutes ·{' '}
            {latest.data.participantCount}{' '}
            {latest.data.participantCount === 1 ? 'student' : 'students'}
          </p>
          {latest.data.goal ? (
            <p className="mt-1 text-sm text-muted-foreground">
              Goal: {latest.data.goal}
              {latest.data.goalMet ? ' — ✅ met!' : ''}
            </p>
          ) : (
            <p className="mt-1 text-sm text-muted-foreground">
              No goal was set for this one.
            </p>
          )}
          <p className="mt-1 text-xs text-muted-foreground">
            {new Date(latest.createdAt).toLocaleString([], {
              month: 'short',
              day: 'numeric',
              hour: 'numeric',
              minute: '2-digit',
            })}
            {latest.data.xpAwarded > 0
              ? ` · +${latest.data.xpAwarded} XP each`
              : ''}
            {' · '}
            {parseParticipants(latest.data.participantIds).length > 0
              ? 'attendance recorded'
              : 'attendance not captured'}
          </p>
          {latest.data.goal &&
            !latest.data.goalMet &&
            latest.createdBy === userId && (
              <Button
                variant="outline"
                size="sm"
                className="mt-2"
                onClick={() => void toggleGoalMet(latest)}
              >
                Mark goal met 🎉
              </Button>
            )}
        </div>
      ) : sprintFinished ? (
        <p className="text-sm text-muted-foreground">
          That was a {Math.max(1, Math.round(state.durationSec / 60))}-minute{' '}
          {state.kind} sprint{state.goal ? ` working on “${state.goal}”` : ''}.
          Wrapping up the summary…
        </p>
      ) : (
        <p className="text-sm text-muted-foreground">
          No sessions yet. Finish a focus sprint together and its summary —
          length, attendance, goal and XP — lands here.
        </p>
      )}

      <div className="border-t pt-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium">Room goal this week</p>
          {canControl && (
            <span className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                disabled={!ready}
                onClick={() => void setTarget(target - 1)}
                aria-label="Lower weekly goal"
              >
                −
              </Button>
              <Button
                variant="ghost"
                size="sm"
                disabled={!ready}
                onClick={() => void setTarget(target + 1)}
                aria-label="Raise weekly goal"
              >
                +
              </Button>
            </span>
          )}
        </div>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {weekFocusCount} of {target} focus sprints in the last 7 days
          {weekFocusCount >= target ? ' — goal smashed! 🏆' : ''}
        </p>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-emerald-500 transition-[width] duration-500"
            style={{ width: `${goalPct}%` }}
          />
        </div>
      </div>
    </div>
  )
}
