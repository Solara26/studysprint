/**
 * Shared study-room derivations.
 *
 * A sprint counts as live only while its time window is actually open.
 * `sprintStatus` alone can keep saying "running" after the timer ran out
 * (nothing writes the finished state back), so every surface that badges
 * a room "live" must derive it from the timestamps — this helper is the
 * one place that derivation lives.
 */

import type { StudyRoom } from '../schemas/study-rooms-schema'
import { sprintIsActive } from './sprint'

export function sprintIsLive(room: StudyRoom, now: number): boolean {
  // Phase 2: pause-aware — a paused sprint is still a live session, and
  // banked pause time no longer counts against the clock. The full
  // derivation lives in lib/sprint.ts; this stays as the shared entry
  // point the Phase 1 surfaces already import.
  return sprintIsActive(room, now)
}

/** Whole days between two yyyy-mm-dd dates (b − a), UTC-based. */
export function daysBetween(aISO: string, bISO: string): number {
  const a = Date.parse(`${aISO}T00:00:00Z`)
  const b = Date.parse(`${bISO}T00:00:00Z`)
  if (Number.isNaN(a) || Number.isNaN(b)) return 0
  return Math.round((b - a) / 86_400_000)
}

/** Today as a yyyy-mm-dd string (UTC — consistent for streaks/countdowns). */
export function todayISO(now = new Date()): string {
  return now.toISOString().slice(0, 10)
}
