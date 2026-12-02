/**
 * Examination Academy — curriculum data types (Phase 4).
 *
 * The Academy's subject directories, syllabus checklists, exam-format
 * pages and marking guidance all read from plain data files in this
 * folder — one per exam track. The shapes here are deliberately simple
 * and JSON-serializable (no functions, no class instances) so a future
 * IslandExamGenius.org integration can consume the same data without
 * refactoring; see README.md in this folder for the integration notes.
 *
 * Identity rules (stable IDs — do not renumber or rename casually):
 *  - `CurriculumSubject.id` is a slug unique across all tracks
 *    (e.g. 'csec-mathematics').
 *  - `CurriculumSubject.name` is the EXACT subject string used by the
 *    app's catalog (`src/lib/subjects.ts`) — rooms, Gia practice sets
 *    and attempts all key on that string, and the Academy joins on it.
 *  - `CurriculumTopic.id` is a slug unique within its subject. Student
 *    checklist records (`syllabus-progress`) store subject name +
 *    topic id, so renaming a topic id would orphan checklist data.
 */

export type ExamTrack = 'Regents' | 'CSEC' | 'CAPE'

export interface CurriculumTopic {
  /** Stable slug, unique within the subject. */
  id: string
  title: string
  /** One-line scope note: what "covered" means for this topic. */
  summary?: string
}

export interface CurriculumSubject {
  /** Stable slug, unique across all tracks. */
  id: string
  /** Exact catalog string from src/lib/subjects.ts. */
  name: string
  track: ExamTrack
  /** True for the three pilot subjects with full topic detail. */
  pilot?: boolean
  /** How the real exam is structured (papers, timing, weighting). */
  examFormat: string
  /** How answers are marked, in student language. Guidance, not an
   * official mark scheme — the UI labels it as such. */
  markingGuidance: string
  topics: CurriculumTopic[]
}

/** Per-track overview shown on the Academy hub and guidance views. */
export interface TrackGuidance {
  track: ExamTrack
  title: string
  /** What the qualification is and who awards it. */
  overview: string
  /** How grading works overall (scale, pass marks, profiles). */
  grading: string
  /** Marking style across the track's papers. */
  markingStyle: string
}
