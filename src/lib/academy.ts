/**
 * Examination Academy — aggregation helpers (Phase 4).
 *
 * Pure functions that join the curriculum data layer
 * (src/lib/curriculum) with the student's own records:
 *
 *  - `syllabus-progress` → coverage: what the exam needs, and how
 *    much of it the student has started / feels confident in.
 *  - `practice-attempts` → accuracy: what the student has actually
 *    proven under practice conditions (Phase 3's attempt log,
 *    including Academy timed runs, which carry `timed: 1`).
 *
 * The Academy analytics view and the dashboard readiness card both
 * read through these helpers so the two surfaces can never disagree.
 * Everything is computed from real records; an empty history yields
 * nulls and zeroes, never invented numbers.
 */

import type { RecordData } from 'deepspace'
import type { PracticeAttempt } from '../schemas/gia-schema'
import type { SyllabusProgress } from '../schemas/syllabus-schema'
import {
  curriculumForSubject,
  subjectsForTrack,
  type ExamTrack,
} from './curriculum'

export type TopicStatus = 'not-started' | 'learning' | 'confident'

export const TOPIC_STATUSES: TopicStatus[] = ['not-started', 'learning', 'confident']

/** Status of one topic for one student. No record = not started. */
export function topicStatus(
  progress: RecordData<SyllabusProgress>[],
  subject: string,
  topicId: string,
): TopicStatus {
  const row = progress.find(
    (r) => r.data.subject === subject && r.data.topicId === topicId,
  )
  if (!row) return 'not-started'
  return row.data.status === 'confident' ? 'confident' : 'learning'
}

export interface SubjectCoverage {
  /** Total syllabus topics in the curriculum data for this subject. */
  total: number
  /** Topics marked learning or confident. */
  started: number
  /** Topics marked confident. */
  confident: number
  /** started / total, 0–100 rounded. 0 when the subject is unknown. */
  coveragePct: number
  /** confident / total, 0–100 rounded. */
  confidentPct: number
}

export function coverageForSubject(
  progress: RecordData<SyllabusProgress>[],
  subject: string,
): SubjectCoverage {
  const curriculum = curriculumForSubject(subject)
  const total = curriculum?.topics.length ?? 0
  let started = 0
  let confident = 0
  if (curriculum) {
    const ids = new Set(curriculum.topics.map((t) => t.id))
    for (const row of progress) {
      if (row.data.subject !== subject || !ids.has(row.data.topicId)) continue
      started += 1
      if (row.data.status === 'confident') confident += 1
    }
  }
  return {
    total,
    started,
    confident,
    coveragePct: total ? Math.round((100 * started) / total) : 0,
    confidentPct: total ? Math.round((100 * confident) / total) : 0,
  }
}

export interface TrackCoverage extends SubjectCoverage {
  subjects: number
}

/** Coverage rolled up across every subject in a track. */
export function coverageForTrack(
  progress: RecordData<SyllabusProgress>[],
  track: ExamTrack,
): TrackCoverage {
  const subjects = subjectsForTrack(track)
  let total = 0
  let started = 0
  let confident = 0
  for (const s of subjects) {
    const c = coverageForSubject(progress, s.name)
    total += c.total
    started += c.started
    confident += c.confident
  }
  return {
    total,
    started,
    confident,
    coveragePct: total ? Math.round((100 * started) / total) : 0,
    confidentPct: total ? Math.round((100 * confident) / total) : 0,
    subjects: subjects.length,
  }
}

// ── Practice accuracy (from practice-attempts) ───────────────────────

export interface PracticeTopicStat {
  subject: string
  /** The free-text topic the set was generated for. */
  topic: string
  questions: number
  correct: number
  runs: number
  /** correct / questions, 0–100 rounded. */
  accuracyPct: number
  /** ISO timestamp of the most recent attempt on this topic, '' if none. */
  lastAttemptAt: string
  /** True when any run on this topic used Academy timed mode. */
  hasTimedRun: boolean
}

/** Per-(subject, topic) accuracy over the attempt log, weakest first. */
export function practiceTopicStats(
  attempts: RecordData<PracticeAttempt>[],
): PracticeTopicStat[] {
  const byKey = new Map<string, PracticeTopicStat>()
  for (const attempt of attempts) {
    const { subject, topic } = attempt.data
    if (!subject || !topic) continue
    const key = `${subject}|${topic}`
    const entry = byKey.get(key) ?? {
      subject,
      topic,
      questions: 0,
      correct: 0,
      runs: 0,
      accuracyPct: 0,
      lastAttemptAt: '',
      hasTimedRun: false,
    }
    entry.questions += attempt.data.totalQuestions || 0
    entry.correct += attempt.data.correctCount || 0
    entry.runs += 1
    const at = attempt.createdAt ?? ''
    if (at > entry.lastAttemptAt) entry.lastAttemptAt = at
    if (attempt.data.timed) entry.hasTimedRun = true
    byKey.set(key, entry)
  }
  const stats = [...byKey.values()].filter((s) => s.questions > 0)
  for (const s of stats) {
    s.accuracyPct = Math.round((100 * s.correct) / Math.max(1, s.questions))
  }
  return stats.sort((a, b) => a.accuracyPct - b.accuracyPct)
}

export interface SubjectAnalytics {
  subject: string
  runs: number
  questions: number
  correct: number
  /** null when the student has never attempted this subject. */
  accuracyPct: number | null
  /** ISO timestamp of the most recent attempt, '' if none. */
  lastAttemptAt: string
  timedRuns: number
  coverage: SubjectCoverage
}

/** One row per curriculum subject: practice proof + syllabus coverage. */
export function subjectAnalytics(
  attempts: RecordData<PracticeAttempt>[],
  progress: RecordData<SyllabusProgress>[],
  subjects: string[],
): SubjectAnalytics[] {
  return subjects.map((subject) => {
    let runs = 0
    let questions = 0
    let correct = 0
    let timedRuns = 0
    let lastAttemptAt = ''
    for (const attempt of attempts) {
      if (attempt.data.subject !== subject) continue
      runs += 1
      questions += attempt.data.totalQuestions || 0
      correct += attempt.data.correctCount || 0
      if (attempt.data.timed) timedRuns += 1
      const at = attempt.createdAt ?? ''
      if (at > lastAttemptAt) lastAttemptAt = at
    }
    return {
      subject,
      runs,
      questions,
      correct,
      accuracyPct: questions ? Math.round((100 * correct) / questions) : null,
      lastAttemptAt,
      timedRuns,
      coverage: coverageForSubject(progress, subject),
    }
  })
}

export interface TrendPoint {
  at: string
  subject: string
  topic: string
  scorePct: number
  timed: boolean
}

/** Attempt scores in chronological order (oldest first) for trends. */
export function attemptTrend(attempts: RecordData<PracticeAttempt>[]): TrendPoint[] {
  return attempts
    .map((a) => ({
      at: a.createdAt ?? '',
      subject: a.data.subject,
      topic: a.data.topic,
      scorePct: a.data.scorePct || 0,
      timed: !!a.data.timed,
    }))
    .filter((p) => p.at !== '')
    .sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0))
}

/**
 * Dashboard "exam readiness" for a track: half syllabus confidence
 * (topics marked confident ÷ all topics in the track) and half proven
 * practice accuracy across the track's subjects. With no attempts yet,
 * readiness is the confidence figure alone — the card labels which
 * inputs are live so the number is never dressed up as more than it is.
 */
export function trackReadiness(
  attempts: RecordData<PracticeAttempt>[],
  progress: RecordData<SyllabusProgress>[],
  track: ExamTrack,
): { readinessPct: number; confidentPct: number; accuracyPct: number | null } {
  const coverage = coverageForTrack(progress, track)
  const trackSubjects = new Set(subjectsForTrack(track).map((s) => s.name))
  let questions = 0
  let correct = 0
  for (const attempt of attempts) {
    if (!trackSubjects.has(attempt.data.subject)) continue
    questions += attempt.data.totalQuestions || 0
    correct += attempt.data.correctCount || 0
  }
  const accuracyPct = questions ? Math.round((100 * correct) / questions) : null
  const readinessPct =
    accuracyPct === null
      ? coverage.confidentPct
      : Math.round((coverage.confidentPct + accuracyPct) / 2)
  return { readinessPct, confidentPct: coverage.confidentPct, accuracyPct }
}
