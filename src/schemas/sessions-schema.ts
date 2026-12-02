/**
 * StudySprint — study session summaries collection (Phase 2, additive).
 *
 * One record per completed sprint. When a room's sprint timer runs out,
 * the room writes a summary here (subject, goal, length, who took part)
 * and every participant's client awards their own XP/streak into
 * `progress` + `activity`, guarded by the sprint's `sprintKey` so a
 * sprint can never be recorded or rewarded twice. The room page shows
 * the latest summary; the room-goal card counts this week's focus
 * sessions from these records.
 */

import type { CollectionSchema } from 'deepspace/schema'

export interface StudySession {
  roomId: string
  /** Idempotency key: `<roomId>:<sprintStartedAt>` of the finished sprint. */
  sprintKey: string
  subject: string
  topic: string
  /** The sprint goal the room was working toward ('' when none was set). */
  goal: string
  /** 1 when the room marked its goal met at the end of the sprint. */
  goalMet: number
  /** 'focus' | 'break' — only focus sprints award XP. */
  kind: 'focus' | 'break'
  /** Planned sprint length in seconds. */
  durationSec: number
  /** JSON array of participant user ids (presence at completion). */
  participantIds: string
  participantCount: number
  /** XP each participant earned for this session (0 for breaks). */
  xpAwarded: number
}

export const sessionsSchema: CollectionSchema = {
  name: 'sessions',
  columns: [
    { name: 'roomId', storage: 'text', interpretation: 'plain', required: true },
    { name: 'sprintKey', storage: 'text', interpretation: 'plain', required: true },
    { name: 'subject', storage: 'text', interpretation: 'plain' },
    { name: 'topic', storage: 'text', interpretation: 'plain' },
    { name: 'goal', storage: 'text', interpretation: 'plain' },
    { name: 'goalMet', storage: 'number', interpretation: 'plain' },
    { name: 'kind', storage: 'text', interpretation: 'plain' },
    { name: 'durationSec', storage: 'number', interpretation: 'plain' },
    { name: 'participantIds', storage: 'text', interpretation: 'plain' },
    { name: 'participantCount', storage: 'number', interpretation: 'plain' },
    { name: 'xpAwarded', storage: 'number', interpretation: 'plain' },
  ],
  permissions: {
    viewer: { read: false, create: false, update: false, delete: false },
    // update 'own': whoever booked the summary can mark the goal met.
    member: { read: true, create: true, update: 'own', delete: 'own' },
    admin: { read: true, create: true, update: true, delete: true },
  },
}
