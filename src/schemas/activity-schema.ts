/**
 * StudySprint — student activity feed collection (Phase 1, additive).
 *
 * Append-only event log per student ("Finished a 25-minute sprint",
 * "Earned the First Sprint badge", …). The dashboard's recent-activity
 * feed and weekly-progress chart read from here; Phase 2+ writers append
 * events as things happen. Members can create and read their own events
 * but never edit or delete them — the feed stays trustworthy.
 */

import type { CollectionSchema } from 'deepspace/schema'

export interface ActivityEvent {
  userId: string
  /** 'sprint' | 'room-join' | 'badge' | 'challenge' | 'quiz' | 'profile' | … */
  kind: string
  /** Human-readable line shown in the feed, e.g. "Completed a 25-minute sprint". */
  label: string
  xpAwarded: number
  /** Study minutes this event represents (sprint length etc.), 0 when n/a. */
  minutes: number
  /** Phase 2 (additive, optional): idempotency reference for the event's
   * source — for sprint completions this is the sprintKey
   * (`<roomId>:<sprintStartedAt>`), so a finished sprint can never award
   * the same student twice. Absent on Phase 1 events. */
  refId?: string
}

export const activitySchema: CollectionSchema = {
  name: 'activity',
  columns: [
    { name: 'userId', storage: 'text', interpretation: 'plain', required: true },
    { name: 'kind', storage: 'text', interpretation: 'plain', required: true },
    { name: 'label', storage: 'text', interpretation: 'plain' },
    { name: 'xpAwarded', storage: 'number', interpretation: 'plain' },
    { name: 'minutes', storage: 'number', interpretation: 'plain' },
    { name: 'refId', storage: 'text', interpretation: 'plain' },
  ],
  permissions: {
    viewer: { read: false, create: false, update: false, delete: false },
    member: { read: 'own', create: true, update: false, delete: false },
    admin: { read: true, create: true, update: false, delete: true },
  },
}
