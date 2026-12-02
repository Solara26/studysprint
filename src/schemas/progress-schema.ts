/**
 * StudySprint — student progress collection (Phase 1, additive).
 *
 * One record per student holding the gamification totals the dashboard
 * shows: XP, level, streak, lifetime sprints/minutes, and the student's
 * daily goal. Created (all zeros) alongside the profile; Phase 2 session
 * summaries are what increment totalSprints/totalMinutes and award XP —
 * until then the dashboard honestly shows a fresh start.
 */

import type { CollectionSchema } from 'deepspace/schema'

export interface StudentProgress {
  userId: string
  xp: number
  level: number
  streakDays: number
  /** ISO date (yyyy-mm-dd) of the last day a study session was recorded, '' when never. */
  lastStudyDate: string
  totalSprints: number
  totalMinutes: number
  dailyGoalMinutes: number
}

/** XP needed per level — level is derived from XP wherever it is shown. */
export const XP_PER_LEVEL = 100

export function levelForXp(xp: number): number {
  return Math.floor(Math.max(0, xp) / XP_PER_LEVEL) + 1
}

export const progressSchema: CollectionSchema = {
  name: 'progress',
  columns: [
    { name: 'userId', storage: 'text', interpretation: 'plain', required: true },
    { name: 'xp', storage: 'number', interpretation: 'plain' },
    { name: 'level', storage: 'number', interpretation: 'plain' },
    { name: 'streakDays', storage: 'number', interpretation: 'plain' },
    { name: 'lastStudyDate', storage: 'text', interpretation: 'plain' },
    { name: 'totalSprints', storage: 'number', interpretation: 'plain' },
    { name: 'totalMinutes', storage: 'number', interpretation: 'plain' },
    { name: 'dailyGoalMinutes', storage: 'number', interpretation: 'plain' },
  ],
  permissions: {
    viewer: { read: false, create: false, update: false, delete: false },
    member: { read: 'own', create: true, update: 'own', delete: false },
    admin: { read: true, create: true, update: true, delete: true },
  },
}
