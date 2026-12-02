/**
 * Dashboard exam-readiness card (Phase 4) — the Academy on /home.
 *
 * Readiness for the student's own exam track combines the two honest
 * signals the Academy tracks: syllabus confidence (topics marked
 * confident ÷ all topics in the track, from `syllabus-progress`) and
 * proven practice accuracy (from `practice-attempts`). The card names
 * both inputs separately so the headline number is never dressed up
 * as more than it is; with no profile or no data yet it says so and
 * points into the Academy.
 */

import { Link } from 'react-router-dom'
import { ArrowRight, GraduationCap } from 'lucide-react'
import { useQuery } from 'deepspace'
import type { PracticeAttempt } from '../../schemas/gia-schema'
import type { SyllabusProgress } from '../../schemas/syllabus-schema'
import { TRACK_GUIDANCE, type ExamTrack } from '../../lib/curriculum'
import { coverageForTrack, trackReadiness } from '../../lib/academy'

const TRACKS: ExamTrack[] = ['Regents', 'CSEC', 'CAPE']

export default function ReadinessCard({
  userId,
  examTrack,
}: {
  userId: string
  /** Profile exam track ('' when the student has no profile yet). */
  examTrack: string
}) {
  const { records: progress } = useQuery<SyllabusProgress>('syllabus-progress', {
    where: { userId },
    limit: 500,
  })
  const { records: attempts } = useQuery<PracticeAttempt>('practice-attempts', {
    where: { userId },
    orderBy: 'createdAt',
    orderDir: 'desc',
    limit: 100,
  })

  const track = TRACKS.includes(examTrack as ExamTrack)
    ? (examTrack as ExamTrack)
    : null

  return (
    <section
      aria-label="Exam readiness"
      className="rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-card)]"
    >
      <h2 className="flex items-center gap-2 font-semibold">
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <GraduationCap className="h-4 w-4" aria-hidden />
        </span>
        Examination Academy
      </h2>
      {!track ? (
        <>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            The Academy tracks your syllabus topic by topic and compares it with the accuracy
            you prove in practice. Set your exam track in your profile — or open the Academy
            and start any subject&apos;s checklist — and your readiness shows up here.
          </p>
          <Link
            to="/academy"
            className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-primary underline"
          >
            Explore the Examination Academy
            <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
        </>
      ) : (
        <ReadinessBody track={track} progress={progress} attempts={attempts} />
      )}
    </section>
  )
}

function ReadinessBody({
  track,
  progress,
  attempts,
}: {
  track: ExamTrack
  progress: ReturnType<typeof useQuery<SyllabusProgress>>['records']
  attempts: ReturnType<typeof useQuery<PracticeAttempt>>['records']
}) {
  const coverage = coverageForTrack(progress, track)
  const { readinessPct, confidentPct, accuracyPct } = trackReadiness(attempts, progress, track)
  const untouched = coverage.started === 0 && accuracyPct === null

  return (
    <>
      <div className="mt-3 flex items-end gap-3">
        <p className="text-4xl font-bold tabular-nums leading-none">{readinessPct}%</p>
        <p className="pb-0.5 text-sm text-muted-foreground">
          {TRACK_GUIDANCE[track].title} readiness
        </p>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary transition-all"
          style={{ width: `${readinessPct}%` }}
        />
      </div>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
        {untouched
          ? 'Nothing tracked yet — open a subject in the Academy, work through its checklist, and sit a practice set to start moving this number.'
          : `Built from ${confidentPct}% syllabus confidence (${coverage.confident} of ${coverage.total} topics marked confident)` +
            (accuracyPct === null
              ? ' — practice accuracy joins the score after your first marked run.'
              : ` and ${accuracyPct}% proven practice accuracy.`)}
      </p>
      <div className="mt-3 flex flex-wrap gap-4">
        <Link
          to="/academy"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary underline"
        >
          Open the Academy
          <ArrowRight className="h-3.5 w-3.5" aria-hidden />
        </Link>
        <Link
          to="/academy?view=analytics"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary underline"
        >
          See my analytics
          <ArrowRight className="h-3.5 w-3.5" aria-hidden />
        </Link>
      </div>
    </>
  )
}
