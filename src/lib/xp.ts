/**
 * Shared XP rules (Phase 5) — daily caps + week math.
 *
 * Every XP award in the app flows through one of two writers: the
 * `useAwardXp` hook (Gia practice/teach, challenges, battles) and the
 * sprint-completion bookkeeping. Both clamp through `clampXpAward`
 * here, so the anti-farming rules live in exactly one place:
 *
 *  - Per-kind daily caps stop any single activity from being farmed
 *    (e.g. re-running a saved practice set all afternoon).
 *  - A total daily cap backstops the mix.
 *  - Minutes, streaks and counters are NEVER capped — only the XP
 *    number is. Studying past the cap still counts as studying.
 *
 * Days are UTC calendar days, matching `todayISO()` in lib/rooms —
 * the same day boundary streaks already use.
 */

import type { ActivityEvent } from '../schemas/activity-schema'

/** The activity kinds that can award XP, and their daily caps. */
export const XP_DAILY_CAPS: Record<string, number> = {
  /** Finished focus sprints (1 XP/min + goal bonus ≈ 30 a sprint). */
  sprint: 150,
  /** Practice + timed runs (2 XP per correct answer). */
  quiz: 100,
  /** Teach Gia teach-backs (10 XP each → 3 paid a day). */
  teach: 30,
  /** The daily challenge (worth 15–30 XP, once a day by design). */
  challenge: 40,
  /** Brain Battle wins (30 XP each). */
  battle: 60,
}

/** No student can earn more than this much XP in one day, all sources. */
export const XP_DAILY_TOTAL_CAP = 300

/** Minimal shape the helpers need from an activity record. */
export interface XpEventLike {
  createdAt: string
  data: Pick<ActivityEvent, 'kind' | 'xpAwarded'>
}

/** XP a student has already banked on a UTC day, optionally per kind. */
export function xpEarnedOn(events: XpEventLike[], dayISO: string, kind?: string): number {
  return events
    .filter(
      (e) => e.createdAt.slice(0, 10) === dayISO && (!kind || e.data.kind === kind),
    )
    .reduce((sum, e) => sum + (e.data.xpAwarded || 0), 0)
}

/**
 * How much of a requested award may actually be paid today, given the
 * student's existing activity: the request clamped by the per-kind cap
 * AND the total daily cap. Returns 0 when the caps are exhausted — the
 * caller still records the activity event (with xpAwarded 0) so the
 * completion itself, its minutes and its idempotency guard all stand.
 */
export function clampXpAward(
  events: XpEventLike[],
  kind: string,
  requested: number,
  dayISO: string,
): number {
  if (requested <= 0) return 0
  const kindCap = XP_DAILY_CAPS[kind] ?? XP_DAILY_TOTAL_CAP
  const kindRoom = kindCap - xpEarnedOn(events, dayISO, kind)
  const totalRoom = XP_DAILY_TOTAL_CAP - xpEarnedOn(events, dayISO)
  return Math.max(0, Math.min(requested, kindRoom, totalRoom))
}

// ── Week math (leaderboard, co-op goals, relay — all Monday-start) ──

/** Monday (yyyy-mm-dd, UTC) of the week containing `date`. */
export function weekStartISO(date = new Date()): string {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()))
  const dow = d.getUTCDay() // 0 = Sunday
  const mondayOffset = (dow + 6) % 7
  d.setUTCDate(d.getUTCDate() - mondayOffset)
  return d.toISOString().slice(0, 10)
}

/** The current week's key — the Monday date string. */
export function currentWeekKey(now = new Date()): string {
  return weekStartISO(now)
}

/** True when an ISO timestamp falls inside the week named by weekKey. */
export function isInWeek(isoTimestamp: string, weekKey: string): boolean {
  if (!isoTimestamp) return false
  const day = isoTimestamp.slice(0, 10)
  if (day < weekKey) return false
  const end = new Date(`${weekKey}T00:00:00Z`)
  end.setUTCDate(end.getUTCDate() + 7)
  return day < end.toISOString().slice(0, 10)
}
