/**
 * StudySprint — gamification + signature-feature collections (Phase 5,
 * additive). Nothing here touches an existing collection.
 *
 *  - `badges`          — one record per badge a student has earned.
 *                        Badge definitions and the rules that earn them
 *                        live in src/lib/badges.ts; scoped badges encode
 *                        their scope in the badgeId (`battle:<id>`,
 *                        `coop:<roomId>:<weekKey>`, `relay:<weekKey>`).
 *  - `standings`       — the weekly leaderboard. One row per student per
 *                        week, written ONLY by students who opted in
 *                        (profiles.leaderboardOptIn = 1): a public
 *                        snapshot of display name, avatar and this
 *                        week's XP/minutes, because `profiles` and
 *                        `progress` themselves stay private (own-read).
 *  - `battles`         — Brain Battle Live matches. The host's record
 *                        carries the whole state machine (lobby →
 *                        question → reveal → finished) plus a snapshot
 *                        of the question set, so every client derives
 *                        the same round from the same fields.
 *  - `battle-players`  — who joined a battle (name + avatar snapshot).
 *  - `battle-answers`  — one record per answer: append-only scoring log;
 *                        the live scoreboard aggregates these.
 *  - `relay-events`    — Global Study Relay contributions: one row per
 *                        student per week with their real study minutes
 *                        (synced from their own `activity`), bucketed by
 *                        a coarse self-selected region. No precise
 *                        location is ever collected.
 */

import type { CollectionSchema } from 'deepspace/schema'

// ── Badges ───────────────────────────────────────────────────────────

export interface EarnedBadge {
  userId: string
  /** Definition id from lib/badges.ts, or a scoped id (see header). */
  badgeId: string
  /** Human-readable name shown on the dashboard/profile. */
  label: string
}

export const badgesSchema: CollectionSchema = {
  name: 'badges',
  columns: [
    { name: 'userId', storage: 'text', interpretation: 'plain', required: true },
    { name: 'badgeId', storage: 'text', interpretation: 'plain', required: true },
    { name: 'label', storage: 'text', interpretation: 'plain' },
  ],
  permissions: {
    viewer: { read: false, create: false, update: false, delete: false },
    // A badge is forever: students create and read their own, never edit.
    member: { read: 'own', create: true, update: false, delete: false },
    admin: { read: true, create: true, update: true, delete: true },
  },
}

// ── Weekly leaderboard standings ─────────────────────────────────────

export interface Standing {
  userId: string
  /** Monday (yyyy-mm-dd, UTC) of the week this row belongs to. */
  weekKey: string
  displayName: string
  /** JSON avatar config snapshot (src/lib/avatar.ts). */
  avatarConfig: string
  /** XP earned inside this week (from the student's own activity). */
  xp: number
  /** Study minutes inside this week. */
  minutes: number
}

export const standingsSchema: CollectionSchema = {
  name: 'standings',
  columns: [
    { name: 'userId', storage: 'text', interpretation: 'plain', required: true },
    { name: 'weekKey', storage: 'text', interpretation: 'plain', required: true },
    { name: 'displayName', storage: 'text', interpretation: 'plain' },
    { name: 'avatarConfig', storage: 'text', interpretation: 'plain' },
    { name: 'xp', storage: 'number', interpretation: 'plain' },
    { name: 'minutes', storage: 'number', interpretation: 'plain' },
  ],
  permissions: {
    viewer: { read: false, create: false, update: false, delete: false },
    // The board is public to signed-in students by design — but only
    // opted-in students ever write a row (see profiles.leaderboardOptIn).
    member: { read: true, create: true, update: 'own', delete: 'own' },
    admin: { read: true, create: true, update: true, delete: true },
  },
}

// ── Brain Battle Live ────────────────────────────────────────────────

export type BattleState = 'lobby' | 'question' | 'reveal' | 'finished'

export interface Battle {
  roomId: string
  /** practice-sets recordId the questions were snapshotted from. */
  setId: string
  subject: string
  topic: string
  /** JSON array of PracticeQuestion (src/lib/gia.ts) — a snapshot, so the
   * battle plays identically even if the set is later deleted. */
  questionsJson: string
  state: BattleState
  /** Index into the question snapshot; -1 while in the lobby. */
  currentQuestion: number
  /** Epoch ms the current question opened (0 when not in a question). */
  questionStartedAt: number
  /** Seconds players get per question. */
  questionDurationSec: number
  /** userId of the winner once finished ('' until then). */
  winnerId: string
}

export interface BattlePlayer {
  battleId: string
  userId: string
  displayName: string
  avatarConfig: string
}

export interface BattleAnswer {
  battleId: string
  userId: string
  questionIdx: number
  /** The answer text the player gave ('' when time ran out unanswered —
   * though unanswered questions simply have no record). */
  choice: string
  /** 1 when correct, else 0. */
  correct: number
  /** Milliseconds from question open to this answer. */
  msToAnswer: number
  /** Points banked: correctness + speed bonus, computed at answer time. */
  points: number
}

const roomShared = {
  viewer: { read: false, create: false, update: false, delete: false },
  member: { read: true, create: true, update: 'own', delete: 'own' },
  admin: { read: true, create: true, update: true, delete: true },
} as const

export const battlesSchema: CollectionSchema = {
  name: 'battles',
  columns: [
    { name: 'roomId', storage: 'text', interpretation: 'plain', required: true },
    { name: 'setId', storage: 'text', interpretation: 'plain' },
    { name: 'subject', storage: 'text', interpretation: 'plain' },
    { name: 'topic', storage: 'text', interpretation: 'plain' },
    { name: 'questionsJson', storage: 'text', interpretation: 'plain' },
    { name: 'state', storage: 'text', interpretation: 'plain' },
    { name: 'currentQuestion', storage: 'number', interpretation: 'plain' },
    { name: 'questionStartedAt', storage: 'number', interpretation: 'plain' },
    { name: 'questionDurationSec', storage: 'number', interpretation: 'plain' },
    { name: 'winnerId', storage: 'text', interpretation: 'plain' },
  ],
  // Readable by every member (the room drives the game off this record);
  // only the host who created it can move the state machine.
  permissions: roomShared,
}

export const battlePlayersSchema: CollectionSchema = {
  name: 'battle-players',
  columns: [
    { name: 'battleId', storage: 'text', interpretation: 'plain', required: true },
    { name: 'userId', storage: 'text', interpretation: 'plain', required: true },
    { name: 'displayName', storage: 'text', interpretation: 'plain' },
    { name: 'avatarConfig', storage: 'text', interpretation: 'plain' },
  ],
  permissions: roomShared,
}

export const battleAnswersSchema: CollectionSchema = {
  name: 'battle-answers',
  columns: [
    { name: 'battleId', storage: 'text', interpretation: 'plain', required: true },
    { name: 'userId', storage: 'text', interpretation: 'plain', required: true },
    { name: 'questionIdx', storage: 'number', interpretation: 'plain' },
    { name: 'choice', storage: 'text', interpretation: 'plain' },
    { name: 'correct', storage: 'number', interpretation: 'plain' },
    { name: 'msToAnswer', storage: 'number', interpretation: 'plain' },
    { name: 'points', storage: 'number', interpretation: 'plain' },
  ],
  permissions: {
    viewer: { read: false, create: false, update: false, delete: false },
    // Answers are a scoring log: readable by the room, never editable.
    member: { read: true, create: true, update: false, delete: false },
    admin: { read: true, create: true, update: true, delete: true },
  },
}

// ── Global Study Relay ───────────────────────────────────────────────

export interface RelayContribution {
  userId: string
  /** Monday (yyyy-mm-dd, UTC) of the relay week. */
  weekKey: string
  /** Coarse self-selected region: 'Caribbean' | 'New York' | 'Other'. */
  region: string
  displayName: string
  /** Real study minutes this week (synced from the student's activity). */
  minutes: number
  /** Focus sprints completed this week. */
  sprintCount: number
  /** Practice/timed runs completed this week. */
  practiceCount: number
}

export const relayEventsSchema: CollectionSchema = {
  name: 'relay-events',
  columns: [
    { name: 'userId', storage: 'text', interpretation: 'plain', required: true },
    { name: 'weekKey', storage: 'text', interpretation: 'plain', required: true },
    { name: 'region', storage: 'text', interpretation: 'plain' },
    { name: 'displayName', storage: 'text', interpretation: 'plain' },
    { name: 'minutes', storage: 'number', interpretation: 'plain' },
    { name: 'sprintCount', storage: 'number', interpretation: 'plain' },
    { name: 'practiceCount', storage: 'number', interpretation: 'plain' },
  ],
  permissions: {
    viewer: { read: false, create: false, update: false, delete: false },
    // The relay board aggregates every contributor's row; each student
    // only ever writes their own.
    member: { read: true, create: true, update: 'own', delete: 'own' },
    admin: { read: true, create: true, update: true, delete: true },
  },
}

export const gamificationSchemas: CollectionSchema[] = [
  badgesSchema,
  standingsSchema,
  battlesSchema,
  battlePlayersSchema,
  battleAnswersSchema,
  relayEventsSchema,
]
