/**
 * Focus sprint timer — shared by the whole room (Phase 2).
 *
 * The sprint state lives on the study-room record and every client
 * derives the countdown from its timestamps via lib/sprint.ts — so a
 * finished sprint reads "finished" everywhere (the Phase 1 lobby could
 * badge it "Sprint live" forever), pause freezes the clock honestly,
 * and the length is the room's own `sprintDurationSec`, not a hardcoded
 * 25 minutes.
 *
 * Controls are host-only (room creator or admin — see useRoomHost):
 * start with a chosen length (15 / 25 / 50 / custom), pause, resume,
 * reset, and start a short break after a focus sprint. Everyone else
 * watches the same shared clock.
 */

import { useEffect, useState } from 'react'
import { useMutations, type RecordData } from 'deepspace'
import type { StudyRoom } from '../../schemas/study-rooms-schema'
import {
  BREAK_MINUTES,
  SPRINT_DURATION_PRESETS_MIN,
  formatClock,
  getSprintState,
  xpForSprint,
} from '../../lib/sprint'
import { useRoomHost } from './useRoomHost'
import { Button, Input } from '../ui'

export default function SprintTimer({ room }: { room: RecordData<StudyRoom> }) {
  const { put, ready } = useMutations<StudyRoom>('study-rooms')
  const { canControl } = useRoomHost(room)
  const [goalDraft, setGoalDraft] = useState('')
  const [minutesDraft, setMinutesDraft] = useState<number | null>(null)
  const [customMinutes, setCustomMinutes] = useState('')
  const [now, setNow] = useState(() => Date.now())

  const state = getSprintState(room.data, now)
  const { phase, kind } = state
  const active = room.data.sprintStatus === 'running' && room.data.sprintStartedAt > 0

  useEffect(() => {
    if (!active) return
    const t = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(t)
  }, [active])

  const roomMinutes = Math.max(1, Math.round(state.durationSec / 60))
  const selectedMinutes =
    minutesDraft ?? (SPRINT_DURATION_PRESETS_MIN.includes(roomMinutes) ? roomMinutes : -1)
  const effectiveMinutes =
    selectedMinutes === -1
      ? Math.min(180, Math.max(1, parseInt(customMinutes, 10) || roomMinutes))
      : selectedMinutes

  async function startSprint(nextKind: 'focus' | 'break') {
    const durationSec =
      nextKind === 'break' ? BREAK_MINUTES * 60 : effectiveMinutes * 60
    const goal =
      nextKind === 'break'
        ? 'Recharge break'
        : (goalDraft || room.data.sprintGoal || '').trim()
    await put(room.recordId, {
      sprintGoal: goal,
      sprintStatus: 'running',
      sprintKind: nextKind,
      sprintStartedAt: Date.now(),
      sprintDurationSec: durationSec,
      sprintPausedAt: 0,
      sprintElapsedBeforePauseSec: 0,
    })
    setGoalDraft('')
  }

  async function pauseSprint() {
    await put(room.recordId, { sprintPausedAt: Date.now() })
  }

  async function resumeSprint() {
    const pausedAt = room.data.sprintPausedAt ?? 0
    const banked =
      (room.data.sprintElapsedBeforePauseSec ?? 0) +
      Math.max(0, (pausedAt - room.data.sprintStartedAt) / 1000)
    await put(room.recordId, {
      sprintStartedAt: Date.now(),
      sprintElapsedBeforePauseSec: banked,
      sprintPausedAt: 0,
    })
  }

  async function resetSprint() {
    await put(room.recordId, {
      sprintStatus: 'idle',
      sprintKind: 'focus',
      sprintStartedAt: 0,
      sprintPausedAt: 0,
      sprintElapsedBeforePauseSec: 0,
    })
  }

  const badge =
    phase === 'finished'
      ? 'Done'
      : phase === 'paused'
        ? 'Paused'
        : phase === 'running'
          ? kind === 'break'
            ? 'On a break'
            : 'Live'
          : 'Ready'
  const xp = xpForSprint('focus', state.durationSec, Boolean(state.goal.trim()))

  return (
    <div>
      <div className="flex items-end justify-between gap-3">
        <div>
          {/* role="timer" exposes the countdown to assistive tech
              without announcing every second (its live region is off
              by default); phase changes are announced by the status
              line below, which is the part that matters. */}
          <p
            role="timer"
            aria-label={`Time remaining: ${formatClock(state.remainingSec)}`}
            className="font-mono text-4xl font-bold tabular-nums tracking-tight"
          >
            {formatClock(state.remainingSec)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground" aria-live="polite">
            {phase === 'finished'
              ? kind === 'break'
                ? 'Break over — ready for the next sprint? 💪'
                : 'Sprint complete — great work, everyone! 🎉 Take a breather.'
              : phase === 'paused'
                ? 'Paused — the clock is frozen for the whole room.'
                : phase === 'running'
                  ? kind === 'break'
                    ? 'Break time — stretch, breathe, sip some water.'
                    : 'Sprint in progress — heads down, phones away.'
                  : `${roomMinutes}-minute focus sprint, shared by the whole room.`}
          </p>
        </div>
        <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-900 dark:bg-amber-950 dark:text-amber-200">
          {badge}
        </span>
      </div>

      <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-amber-500 transition-[width] duration-500"
          style={{ width: `${Math.round(state.progress * 100)}%` }}
        />
      </div>

      {state.goal ? (
        <p className="mt-3 text-sm">
          <span className="font-semibold">{kind === 'break' ? 'Break:' : 'Sprint goal:'}</span>{' '}
          {state.goal}
        </p>
      ) : null}

      {phase === 'finished' && kind === 'focus' && (
        <p className="mt-2 text-sm font-medium text-emerald-700 dark:text-emerald-300">
          Everyone here earned +{xp} XP — check your dashboard!
        </p>
      )}

      {!canControl && phase !== 'idle' && (
        <p className="mt-3 text-xs text-muted-foreground">
          Only the room host controls the sprint — sit tight and study on.
        </p>
      )}

      {canControl && phase === 'idle' && (
        <div className="mt-3 space-y-3">
          <div>
            <p className="mb-1.5 text-xs font-medium text-muted-foreground">
              Sprint length
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              {SPRINT_DURATION_PRESETS_MIN.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMinutesDraft(m)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    selectedMinutes === m
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-input bg-background hover:bg-accent'
                  }`}
                >
                  {m} min
                </button>
              ))}
              <button
                type="button"
                onClick={() => setMinutesDraft(-1)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  selectedMinutes === -1
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-input bg-background hover:bg-accent'
                }`}
              >
                Custom
              </button>
              {selectedMinutes === -1 && (
                <Input
                  value={customMinutes}
                  onChange={(e) => setCustomMinutes(e.target.value.replace(/[^0-9]/g, ''))}
                  placeholder={String(roomMinutes)}
                  inputMode="numeric"
                  aria-label="Custom sprint length in minutes"
                  className="h-8 w-20"
                />
              )}
            </div>
          </div>
          <div className="flex gap-2">
            <Input
              value={goalDraft}
              onChange={(e) => setGoalDraft(e.target.value)}
              placeholder={room.data.sprintGoal || 'Sprint goal — e.g. Finish 10 past-paper questions'}
              aria-label="Sprint goal"
            />
            <Button onClick={() => void startSprint('focus')} disabled={!ready}>
              Start sprint
            </Button>
          </div>
        </div>
      )}

      {canControl && phase === 'running' && (
        <div className="mt-3 flex gap-2">
          <Button variant="outline" onClick={() => void pauseSprint()} disabled={!ready}>
            Pause
          </Button>
          <Button variant="ghost" onClick={() => void resetSprint()} disabled={!ready}>
            Reset sprint
          </Button>
        </div>
      )}

      {canControl && phase === 'paused' && (
        <div className="mt-3 flex gap-2">
          <Button onClick={() => void resumeSprint()} disabled={!ready}>
            Resume
          </Button>
          <Button variant="ghost" onClick={() => void resetSprint()} disabled={!ready}>
            Reset sprint
          </Button>
        </div>
      )}

      {canControl && phase === 'finished' && (
        <div className="mt-3 flex flex-wrap gap-2">
          {kind === 'focus' && (
            <Button onClick={() => void startSprint('break')} disabled={!ready}>
              Start {BREAK_MINUTES}-min break
            </Button>
          )}
          <Button variant="outline" onClick={() => void resetSprint()} disabled={!ready}>
            Start fresh
          </Button>
        </div>
      )}
    </div>
  )
}
