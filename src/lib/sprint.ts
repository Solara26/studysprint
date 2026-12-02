/**
 * Shared sprint-state derivation (Phase 2).
 *
 * The sprint lives on the study-room record as timestamps, never as a
 * ticking server timer, so every surface (room page, lobby badge,
 * landing previews, session bookkeeping) must derive the same truth
 * from the same fields. That derivation lives here — including pause
 * support: elapsed time is the banked seconds from earlier segments
 * (`sprintElapsedBeforePauseSec`) plus the current segment, which is
 * frozen at `sprintPausedAt` while paused.
 *
 * Records written before Phase 2 simply omit the new fields; every
 * reader below treats absence as the Phase 1 default.
 */

import type { StudyRoom } from '../schemas/study-rooms-schema'

export type SprintPhase = 'idle' | 'running' | 'paused' | 'finished'

export interface SprintState {
  phase: SprintPhase
  kind: 'focus' | 'break'
  /** The room's chosen sprint length (seconds). */
  durationSec: number
  /** Seconds of sprint time actually elapsed (frozen while paused). */
  elapsedSec: number
  /** Seconds left; 0 once finished. */
  remainingSec: number
  /** 0–1 through the sprint. */
  progress: number
  goal: string
}

export const DEFAULT_SPRINT_MINUTES = 25
export const SPRINT_DURATION_PRESETS_MIN = [15, 25, 50]
export const BREAK_MINUTES = 5
/** XP for finishing a focus sprint: 1 per planned minute… */
export const XP_PER_SPRINT_MINUTE = 1
/** …plus a small bonus when the room set itself a goal for the sprint. */
export const XP_GOAL_BONUS = 5
/** Default room study goal when the host hasn't set one. */
export const DEFAULT_WEEKLY_GOAL_SPRINTS = 5

export function sprintDurationSec(room: StudyRoom): number {
  return room.sprintDurationSec && room.sprintDurationSec > 0
    ? room.sprintDurationSec
    : DEFAULT_SPRINT_MINUTES * 60
}

export function sprintElapsedSec(room: StudyRoom, now: number): number {
  if (room.sprintStatus !== 'running' || !room.sprintStartedAt) return 0
  const banked = room.sprintElapsedBeforePauseSec ?? 0
  const segmentEnd = room.sprintPausedAt && room.sprintPausedAt > 0 ? room.sprintPausedAt : now
  const segment = Math.max(0, (segmentEnd - room.sprintStartedAt) / 1000)
  return banked + segment
}

export function getSprintState(room: StudyRoom, now: number): SprintState {
  const durationSec = sprintDurationSec(room)
  const kind = room.sprintKind === 'break' ? 'break' : 'focus'
  const goal = room.sprintGoal ?? ''
  if (room.sprintStatus !== 'running' || !room.sprintStartedAt) {
    return {
      phase: 'idle',
      kind,
      durationSec,
      elapsedSec: 0,
      remainingSec: durationSec,
      progress: 0,
      goal,
    }
  }
  const elapsedSec = sprintElapsedSec(room, now)
  const remainingSec = Math.max(0, durationSec - elapsedSec)
  const paused = Boolean(room.sprintPausedAt && room.sprintPausedAt > 0)
  const phase: SprintPhase = remainingSec <= 0 ? 'finished' : paused ? 'paused' : 'running'
  return {
    phase,
    kind,
    durationSec,
    elapsedSec,
    remainingSec,
    progress: Math.min(1, Math.max(0, elapsedSec / durationSec)),
    goal,
  }
}

/** A sprint is live while its clock is genuinely ticking or paused
 * mid-session — never after it has run out (the old "Sprint live
 * forever" lobby bug came from trusting the status flag alone). */
export function sprintIsActive(room: StudyRoom, now: number): boolean {
  const phase = getSprintState(room, now).phase
  return phase === 'running' || phase === 'paused'
}

/** Stable identity of one sprint run — used for session records and
 * per-student XP idempotency. A sprint is re-keyed every time it starts
 * because `sprintStartedAt` changes. */
export function sprintKeyFor(roomId: string, room: StudyRoom): string {
  return `${roomId}:${room.sprintStartedAt}`
}

/** XP a participant earns for a completed sprint of this kind/length. */
export function xpForSprint(kind: 'focus' | 'break', durationSec: number, hasGoal: boolean): number {
  if (kind === 'break') return 0
  const minutes = Math.max(1, Math.round(durationSec / 60))
  return minutes * XP_PER_SPRINT_MINUTE + (hasGoal ? XP_GOAL_BONUS : 0)
}

/** Six-character invite code (unambiguous alphabet, no 0/O/1/l). */
export function generateInviteCode(): string {
  const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 6; i++) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)]
  }
  return code
}

export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.ceil(totalSeconds))
  const m = Math.floor(s / 60)
  const r = s % 60
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`
}
