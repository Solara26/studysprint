/**
 * StudySprint — Gia AI companion collections (Phase 3, additive).
 *
 * Everything Gia generates for a student is saved as records the student
 * owns, so it survives the chat, feeds the dashboard, and gives Phase 4's
 * Examination Academy real data to analyse:
 *
 *  - `practice-sets`     — question sets Gia generated (questions as JSON).
 *  - `practice-attempts` — one record per completed run of a set, with the
 *                          per-question results (incl. every wrong answer)
 *                          as JSON. This is the mistake-analysis log.
 *  - `flashcard-decks` / `flashcards` — generated decks and their cards;
 *                          a card's `status` flips as the student studies.
 *  - `study-plans`       — Gia-built revision plans (sessions as JSON);
 *                          the student checks sessions off by editing the
 *                          JSON on their own record.
 *  - `teach-sessions`    — Teach Gia wrap-ups: Gia's rubric score +
 *                          feedback for a teach-back conversation.
 *  - `note-summaries`    — Gia summaries of a room's shared notes. Unlike
 *                          the rest these are room-shared (read: true for
 *                          members, like `sessions`/`polls`): a summary of
 *                          the room's notes belongs to the room.
 *
 * All JSON payloads are plain text columns, parsed defensively in
 * `src/lib/gia.ts`. Nothing here touches any existing collection.
 */

import type { CollectionSchema } from 'deepspace/schema'

// ── Practice ─────────────────────────────────────────────────────────

export interface PracticeSet {
  userId: string
  subject: string
  topic: string
  /** 'easy' | 'medium' | 'hard' | 'mixed' */
  difficulty: string
  /** JSON array of PracticeQuestion (see src/lib/gia.ts). */
  questionsJson: string
  /** 'gia' — how this set came to exist. */
  source: string
}

export interface PracticeAttempt {
  userId: string
  /** practice-sets recordId this attempt ran. */
  setId: string
  subject: string
  topic: string
  totalQuestions: number
  correctCount: number
  /** 0–100, rounded. */
  scorePct: number
  /** JSON array of AttemptResult (see src/lib/gia.ts) — one per question,
   * including the student's chosen answer on every miss. */
  resultsJson: string
  /** 1 when the run used Phase 4's timed mode, else 0. */
  timed: number
}

// ── Flashcards ───────────────────────────────────────────────────────

export interface FlashcardDeck {
  userId: string
  title: string
  subject: string
  topic: string
  /** 'topic' | 'notes' — generated from a topic prompt or from room notes. */
  source: string
  /** Room the notes came from when source is 'notes', else ''. */
  roomId: string
}

export interface Flashcard {
  userId: string
  deckId: string
  front: string
  back: string
  /** 'learning' | 'known' */
  status: string
}

// ── Study plans ──────────────────────────────────────────────────────

export interface StudyPlan {
  userId: string
  title: string
  /** ISO date (yyyy-mm-dd) the plan counts down to, '' when unset. */
  examDate: string
  /** JSON array of StudyPlanSession (see src/lib/gia.ts). */
  sessionsJson: string
  source: string
}

// ── Teach Gia ────────────────────────────────────────────────────────

export interface TeachSession {
  userId: string
  /** The ai-chats recordId of the teach-back conversation. */
  chatId: string
  subject: string
  topic: string
  /** Gia's rubric score, 0–10. */
  score: number
  /** Gia's feedback: what landed, what to tighten, misconceptions flagged. */
  feedback: string
}

// ── Note summaries ───────────────────────────────────────────────────

export interface NoteSummary {
  userId: string
  roomId: string
  title: string
  summary: string
  /** JSON array of key-point strings. */
  keyPointsJson: string
}

const ownOnly = {
  viewer: { read: false, create: false, update: false, delete: false },
  member: { read: 'own', create: true, update: 'own', delete: 'own' },
  admin: { read: true, create: true, update: true, delete: true },
} as const

export const practiceSetsSchema: CollectionSchema = {
  name: 'practice-sets',
  columns: [
    { name: 'userId', storage: 'text', interpretation: 'plain', required: true },
    { name: 'subject', storage: 'text', interpretation: 'plain' },
    { name: 'topic', storage: 'text', interpretation: 'plain' },
    { name: 'difficulty', storage: 'text', interpretation: 'plain' },
    { name: 'questionsJson', storage: 'text', interpretation: 'plain' },
    { name: 'source', storage: 'text', interpretation: 'plain' },
  ],
  permissions: ownOnly,
}

export const practiceAttemptsSchema: CollectionSchema = {
  name: 'practice-attempts',
  columns: [
    { name: 'userId', storage: 'text', interpretation: 'plain', required: true },
    { name: 'setId', storage: 'text', interpretation: 'plain' },
    { name: 'subject', storage: 'text', interpretation: 'plain' },
    { name: 'topic', storage: 'text', interpretation: 'plain' },
    { name: 'totalQuestions', storage: 'number', interpretation: 'plain' },
    { name: 'correctCount', storage: 'number', interpretation: 'plain' },
    { name: 'scorePct', storage: 'number', interpretation: 'plain' },
    { name: 'resultsJson', storage: 'text', interpretation: 'plain' },
    { name: 'timed', storage: 'number', interpretation: 'plain' },
  ],
  permissions: {
    // Attempts are a log: students create and read their own, never edit.
    viewer: { read: false, create: false, update: false, delete: false },
    member: { read: 'own', create: true, update: false, delete: 'own' },
    admin: { read: true, create: true, update: true, delete: true },
  },
}

export const flashcardDecksSchema: CollectionSchema = {
  name: 'flashcard-decks',
  columns: [
    { name: 'userId', storage: 'text', interpretation: 'plain', required: true },
    { name: 'title', storage: 'text', interpretation: 'plain' },
    { name: 'subject', storage: 'text', interpretation: 'plain' },
    { name: 'topic', storage: 'text', interpretation: 'plain' },
    { name: 'source', storage: 'text', interpretation: 'plain' },
    { name: 'roomId', storage: 'text', interpretation: 'plain' },
  ],
  permissions: ownOnly,
}

export const flashcardsSchema: CollectionSchema = {
  name: 'flashcards',
  columns: [
    { name: 'userId', storage: 'text', interpretation: 'plain', required: true },
    { name: 'deckId', storage: 'text', interpretation: 'plain', required: true },
    { name: 'front', storage: 'text', interpretation: 'plain' },
    { name: 'back', storage: 'text', interpretation: 'plain' },
    { name: 'status', storage: 'text', interpretation: 'plain' },
  ],
  permissions: ownOnly,
}

export const studyPlansSchema: CollectionSchema = {
  name: 'study-plans',
  columns: [
    { name: 'userId', storage: 'text', interpretation: 'plain', required: true },
    { name: 'title', storage: 'text', interpretation: 'plain' },
    { name: 'examDate', storage: 'text', interpretation: 'plain' },
    { name: 'sessionsJson', storage: 'text', interpretation: 'plain' },
    { name: 'source', storage: 'text', interpretation: 'plain' },
  ],
  permissions: ownOnly,
}

export const teachSessionsSchema: CollectionSchema = {
  name: 'teach-sessions',
  columns: [
    { name: 'userId', storage: 'text', interpretation: 'plain', required: true },
    { name: 'chatId', storage: 'text', interpretation: 'plain' },
    { name: 'subject', storage: 'text', interpretation: 'plain' },
    { name: 'topic', storage: 'text', interpretation: 'plain' },
    { name: 'score', storage: 'number', interpretation: 'plain' },
    { name: 'feedback', storage: 'text', interpretation: 'plain' },
  ],
  permissions: ownOnly,
}

export const noteSummariesSchema: CollectionSchema = {
  name: 'note-summaries',
  columns: [
    { name: 'userId', storage: 'text', interpretation: 'plain', required: true },
    { name: 'roomId', storage: 'text', interpretation: 'plain', required: true },
    { name: 'title', storage: 'text', interpretation: 'plain' },
    { name: 'summary', storage: 'text', interpretation: 'plain' },
    { name: 'keyPointsJson', storage: 'text', interpretation: 'plain' },
  ],
  permissions: {
    viewer: { read: false, create: false, update: false, delete: false },
    // Room-shared: any member can read a room's summaries; only the
    // student who asked Gia for one can change or remove it.
    member: { read: true, create: true, update: 'own', delete: 'own' },
    admin: { read: true, create: true, update: true, delete: true },
  },
}

export const giaSchemas: CollectionSchema[] = [
  practiceSetsSchema,
  practiceAttemptsSchema,
  flashcardDecksSchema,
  flashcardsSchema,
  studyPlansSchema,
  teachSessionsSchema,
  noteSummariesSchema,
]
