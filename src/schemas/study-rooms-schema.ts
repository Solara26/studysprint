/**
 * StudySprint — study rooms collection.
 *
 * One record per study room. The room list, room details, and the shared
 * focus-sprint state all live on this record and sync in real time through
 * the RecordRoom. Per-room chat uses the bundled messaging collections
 * (one channel per room); shared notes use a YjsRoom keyed by the room id;
 * presence uses a PresenceRoom scoped per room — see the room page.
 */

import type { CollectionSchema } from 'deepspace/schema'

export interface StudyRoom {
  name: string
  subject: string
  topic: string
  /** Shared sprint state — written by any member, read by everyone. */
  sprintGoal: string
  sprintStatus: 'idle' | 'running'
  /** Epoch ms when the current sprint started (0 when idle). */
  sprintStartedAt: number
  /** Sprint length in seconds (1500 = 25 minutes). */
  sprintDurationSec: number

  // ── Phase 2 additions (all optional — pre-upgrade rooms omit them and
  // every reader applies the default noted here) ──────────────────────
  /** 'public' (default) | 'private'. Private rooms are hidden from the
   * lobby list and joined by invite code (UI/query-level privacy — see
   * the Phase 2 report for the honest data-layer limit). */
  visibility?: 'public' | 'private'
  /** Unguessable join code for private rooms ('' / absent on public). */
  inviteCode?: string
  /** What kind of sprint is running: 'focus' (default) | 'break'. */
  sprintKind?: 'focus' | 'break'
  /** Epoch ms when the sprint was paused (0 / absent = not paused). */
  sprintPausedAt?: number
  /** Seconds banked in earlier run segments before the latest pause. */
  sprintElapsedBeforePauseSec?: number
  /** sprintKey of the most recent sprint whose session summary has been
   * recorded — the idempotency guard against duplicate summaries. */
  lastSessionKey?: string
  /** Room study goal: focus sprints the room aims to finish per week
   * (0 / absent = the default target of 5). */
  weeklyGoalSprints?: number

  // ── Phase 5 additions (optional — older rooms omit them) ──────────
  /** StudyVerse scene id (src/lib/verse.ts): 'library' (default) |
   * 'beach' | 'space' | 'cabin' | 'cafe'. Purely visual. */
  verseTheme?: string
  /** Co-op team goal: focus-study minutes the room aims to bank
   * together per week (0 / absent = the default target). Meeting it
   * unlocks a shared badge for the week's participants. */
  weeklyGoalMinutes?: number
}

export const studyRoomsSchema: CollectionSchema = {
  name: 'study-rooms',
  columns: [
    { name: 'name', storage: 'text', interpretation: 'plain', required: true },
    { name: 'subject', storage: 'text', interpretation: 'plain', required: true },
    { name: 'topic', storage: 'text', interpretation: 'plain' },
    { name: 'sprintGoal', storage: 'text', interpretation: 'plain' },
    { name: 'sprintStatus', storage: 'text', interpretation: 'plain' },
    { name: 'sprintStartedAt', storage: 'number', interpretation: 'plain' },
    { name: 'sprintDurationSec', storage: 'number', interpretation: 'plain' },
    // Phase 2 (additive) — privacy, pauseable timer, session bookkeeping.
    { name: 'visibility', storage: 'text', interpretation: 'plain' },
    { name: 'inviteCode', storage: 'text', interpretation: 'plain' },
    { name: 'sprintKind', storage: 'text', interpretation: 'plain' },
    { name: 'sprintPausedAt', storage: 'number', interpretation: 'plain' },
    { name: 'sprintElapsedBeforePauseSec', storage: 'number', interpretation: 'plain' },
    { name: 'lastSessionKey', storage: 'text', interpretation: 'plain' },
    { name: 'weeklyGoalSprints', storage: 'number', interpretation: 'plain' },
    // Phase 5 (additive) — StudyVerse scene + co-op minutes goal.
    { name: 'verseTheme', storage: 'text', interpretation: 'plain' },
    { name: 'weeklyGoalMinutes', storage: 'number', interpretation: 'plain' },
  ],
  permissions: {
    // Signed-out visitors can't reach the room pages (AuthGate), but keep
    // the data layer honest too: viewers may look, only members may write.
    viewer: { read: true, create: false, update: false, delete: false },
    member: { read: true, create: true, update: true, delete: 'own' },
    admin: { read: true, create: true, update: true, delete: true },
  },
}
