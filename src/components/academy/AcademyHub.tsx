/**
 * Academy hub — the three exam sections (Regents / CSEC / CAPE),
 * each a directory of its subjects from the app's real catalog.
 * Every card joins the curriculum data layer with the student's own
 * records: syllabus coverage from `syllabus-progress`, proven
 * accuracy from `practice-attempts`. The student's own track (from
 * their profile) is shown first and badged.
 */

import { Link } from 'react-router-dom'
import { BarChart3, GraduationCap } from 'lucide-react'
import type { RecordData } from 'deepspace'
import type { PracticeAttempt } from '../../schemas/gia-schema'
import type { SyllabusProgress } from '../../schemas/syllabus-schema'
import {
  TRACKS,
  TRACK_GUIDANCE,
  subjectsForTrack,
} from '../../lib/curriculum'
import { subjectAnalytics } from '../../lib/academy'

function shortName(name: string): string {
  return name.replace(/^(Regents|CSEC|CAPE)\s+/, '')
}

export default function AcademyHub({
  attempts,
  progress,
  examTrack,
}: {
  attempts: RecordData<PracticeAttempt>[]
  progress: RecordData<SyllabusProgress>[]
  /** The student's profile exam track ('' when no profile yet). */
  examTrack: string
}) {
  const orderedTracks = [...TRACKS].sort((a, b) => {
    if (a === examTrack) return -1
    if (b === examTrack) return 1
    return 0
  })

  return (
    <div className="space-y-10">
      <header>
        <p className="flex items-center gap-2 text-sm font-medium text-primary">
          <GraduationCap className="h-4 w-4" aria-hidden="true" />
          Examination Academy
        </p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-foreground">
          Know your syllabus. Prove it under practice.
        </h1>
        <p className="mt-2 max-w-2xl leading-relaxed text-muted-foreground">
          Every subject below has its real syllabus as a checklist, the exam format and marking
          guidance, and a direct route into practice. Your checklist coverage and your proven
          accuracy sit side by side — so you always know the gap between what the exam needs
          and what you have shown you can do.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            to="/academy?view=analytics"
            className="inline-flex items-center gap-2 rounded-full border border-input bg-card px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            <BarChart3 className="h-4 w-4" aria-hidden="true" />
            My Academy analytics
          </Link>
          <Link
            to="/assistant?mode=teach"
            className="inline-flex items-center gap-2 rounded-full border border-input bg-card px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            <GraduationCap className="h-4 w-4" aria-hidden="true" />
            Teach Gia — prove it by teaching it
          </Link>
        </div>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          The deepest check on this page isn't a checklist — it's Teach Gia. Explain a topic
          to Gia in your own words, answer her questions, and get a rubric score out of 10.
          Your teach-back history and best scores live in the Gia hub.
        </p>
      </header>

      {orderedTracks.map((track) => {
        const guidance = TRACK_GUIDANCE[track]
        const subjects = subjectsForTrack(track)
        const rows = subjectAnalytics(
          attempts,
          progress,
          subjects.map((s) => s.name),
        )
        const bySubject = new Map(rows.map((r) => [r.subject, r]))
        return (
          <section key={track} aria-label={guidance.title} className="space-y-4">
            <div>
              <h2 className="flex flex-wrap items-center gap-2 text-xl font-bold text-foreground">
                {guidance.title}
                {examTrack === track && (
                  <span className="rounded-full bg-primary px-2.5 py-0.5 text-xs font-medium text-primary-foreground">
                    Your track
                  </span>
                )}
              </h2>
              <p className="mt-1 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                {guidance.overview}
              </p>
              <p className="mt-1 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                <span className="font-medium text-foreground">Grading: </span>
                {guidance.grading}
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {subjects.map((subject) => {
                const row = bySubject.get(subject.name)
                const coverage = row?.coverage
                return (
                  <Link
                    key={subject.id}
                    to={`/academy?subject=${encodeURIComponent(subject.name)}`}
                    className="flex flex-col rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-card)] transition-colors hover:bg-accent"
                  >
                    <span className="flex items-start justify-between gap-2">
                      <span className="font-semibold text-foreground">{shortName(subject.name)}</span>
                      {subject.pilot && (
                        <span className="shrink-0 rounded-full bg-secondary px-2 py-0.5 text-[11px] font-medium text-secondary-foreground">
                          Full syllabus
                        </span>
                      )}
                    </span>
                    <span className="mt-1 text-sm text-muted-foreground">
                      {subject.topics.length} syllabus topics
                    </span>
                    <span className="mt-4 block">
                      <span className="flex items-baseline justify-between text-xs text-muted-foreground">
                        <span>Checklist coverage</span>
                        <span className="font-medium text-foreground">{coverage?.coveragePct ?? 0}%</span>
                      </span>
                      <span className="mt-1 block h-2 overflow-hidden rounded-full bg-muted">
                        <span
                          className="block h-full rounded-full bg-primary"
                          style={{ width: `${coverage?.coveragePct ?? 0}%` }}
                        />
                      </span>
                    </span>
                    <span className="mt-2 text-xs text-muted-foreground">
                      {row && row.accuracyPct !== null
                        ? `Proven accuracy ${row.accuracyPct}% across ${row.runs} practice run${row.runs === 1 ? '' : 's'}`
                        : 'No practice runs yet — start from the subject page'}
                    </span>
                  </Link>
                )
              })}
            </div>
          </section>
        )
      })}
    </div>
  )
}
