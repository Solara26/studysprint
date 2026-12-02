/**
 * StudySprint — syllabus progress collection (Phase 4, additive).
 *
 * One record per (student, syllabus topic) the student has started:
 * the Examination Academy's topic checklist writes here when a topic
 * is marked 'learning' or 'confident', and deletes the record when a
 * topic is reset to 'not-started' — so the ABSENCE of a record means
 * not started, and this collection only ever holds real progress.
 *
 * `subject` is the exact catalog string from src/lib/subjects.ts and
 * `topicId` is the stable topic slug from src/lib/curriculum — the
 * pair is the join key between student progress, the curriculum data
 * layer, and (later) IslandExamGenius.org. See
 * src/lib/curriculum/README.md.
 */

import type { CollectionSchema } from 'deepspace/schema'

export interface SyllabusProgress {
  userId: string
  /** Exact catalog subject string, e.g. 'CSEC Mathematics'. */
  subject: string
  /** Stable topic slug from src/lib/curriculum. */
  topicId: string
  /** 'learning' | 'confident' — 'not-started' is represented by no record. */
  status: string
}

export const syllabusProgressSchema: CollectionSchema = {
  name: 'syllabus-progress',
  columns: [
    { name: 'userId', storage: 'text', interpretation: 'plain', required: true },
    { name: 'subject', storage: 'text', interpretation: 'plain', required: true },
    { name: 'topicId', storage: 'text', interpretation: 'plain', required: true },
    { name: 'status', storage: 'text', interpretation: 'plain' },
  ],
  permissions: {
    // A student's checklist is their own — nobody else reads it here.
    viewer: { read: false, create: false, update: false, delete: false },
    member: { read: 'own', create: true, update: 'own', delete: 'own' },
    admin: { read: true, create: true, update: true, delete: true },
  },
}
