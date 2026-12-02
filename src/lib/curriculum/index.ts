/**
 * Examination Academy — curriculum registry (Phase 4).
 *
 * Single entry point for the Academy's data layer. Every subject in
 * the app's catalog (`src/lib/subjects.ts`) has a curriculum entry
 * here, keyed by the exact catalog subject string; the Academy hub,
 * syllabus checklists, analytics and dashboard readiness all join on
 * that string. See README.md for the data contract and the planned
 * IslandExamGenius.org integration points.
 */

import { SUBJECT_GROUPS } from '../subjects'
import type { CurriculumSubject, ExamTrack, TrackGuidance } from './types'
import { CAPE_GUIDANCE, CAPE_SUBJECTS } from './cape'
import { CSEC_GUIDANCE, CSEC_SUBJECTS } from './csec'
import { REGENTS_GUIDANCE, REGENTS_SUBJECTS } from './regents'

export type { CurriculumSubject, CurriculumTopic, ExamTrack, TrackGuidance } from './types'

export const TRACKS: ExamTrack[] = ['Regents', 'CSEC', 'CAPE']

export const TRACK_GUIDANCE: Record<ExamTrack, TrackGuidance> = {
  Regents: REGENTS_GUIDANCE,
  CSEC: CSEC_GUIDANCE,
  CAPE: CAPE_GUIDANCE,
}

/** All curriculum subjects, in catalog order within each track. */
export const CURRICULUM_SUBJECTS: CurriculumSubject[] = [
  ...REGENTS_SUBJECTS,
  ...CSEC_SUBJECTS,
  ...CAPE_SUBJECTS,
]

const BY_NAME = new Map(CURRICULUM_SUBJECTS.map((s) => [s.name, s]))

/** Curriculum entry for an exact catalog subject string, if any.
 * ('Other / General Study' intentionally has none — it is not an
 * exam subject.) */
export function curriculumForSubject(name: string): CurriculumSubject | undefined {
  return BY_NAME.get(name)
}

export function subjectsForTrack(track: ExamTrack): CurriculumSubject[] {
  return CURRICULUM_SUBJECTS.filter((s) => s.track === track)
}

/** The catalog strings for a track, straight from subjects.ts — the
 * same strings rooms and Gia use. Kept here so Academy code never
 * re-derives track membership by prefix-matching by hand. */
export function catalogSubjectsForTrack(track: ExamTrack): string[] {
  const all = SUBJECT_GROUPS.flatMap((g) => g.subjects)
  return all.filter((s) => s.startsWith(track))
}

/** Total syllabus topics across a track's subjects — the denominator
 * for track-level coverage on the dashboard. */
export function trackTopicTotal(track: ExamTrack): number {
  return subjectsForTrack(track).reduce((sum, s) => sum + s.topics.length, 0)
}
