/**
 * Academy subject page — one exam subject, everything in one place:
 *
 *  - the syllabus topic checklist (writes `syllabus-progress`;
 *    tapping cycles Not started → Learning → Confident → reset),
 *  - how the real exam is structured and how marking works
 *    (curriculum data, labelled as guidance),
 *  - practice routes: the Phase 3 Practice studio pre-filtered to
 *    this subject, the Weak spots review, and a timed assessment
 *    under exam conditions.
 */

import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, Circle, Crosshair, ListChecks, Loader, Timer } from 'lucide-react'
import { useMutations, type RecordData } from 'deepspace'
import type { PracticeAttempt, PracticeSet } from '../../schemas/gia-schema'
import type { SyllabusProgress } from '../../schemas/syllabus-schema'
import type { CurriculumSubject } from '../../lib/curriculum'
import {
  coverageForSubject,
  subjectAnalytics,
  topicStatus,
  type TopicStatus,
} from '../../lib/academy'
import TimedAssessment from './TimedAssessment'
import { Button } from '../ui'

const STATUS_META: Record<
  TopicStatus,
  { label: string; next: TopicStatus; chipClass: string }
> = {
  'not-started': {
    label: 'Not started',
    next: 'learning',
    chipClass: 'border-input bg-background text-muted-foreground',
  },
  learning: {
    label: 'Learning',
    next: 'confident',
    chipClass: 'border-accent bg-accent/40 text-foreground',
  },
  confident: {
    label: 'Confident',
    next: 'not-started',
    chipClass: 'border-secondary bg-secondary/30 text-foreground',
  },
}

export default function SubjectView({
  subject,
  progress,
  sets,
  attempts,
  userId,
}: {
  subject: CurriculumSubject
  /** The student's own syllabus-progress records (all subjects). */
  progress: RecordData<SyllabusProgress>[]
  /** The student's own practice sets for this subject. */
  sets: RecordData<PracticeSet>[]
  /** The student's own attempts for this subject. */
  attempts: RecordData<PracticeAttempt>[]
  userId: string
}) {
  const mut = useMutations<SyllabusProgress>('syllabus-progress')
  const [showTimed, setShowTimed] = useState(false)
  const [busyTopic, setBusyTopic] = useState<string | null>(null)

  const coverage = useMemo(
    () => coverageForSubject(progress, subject.name),
    [progress, subject.name],
  )
  const analytics = useMemo(
    () => subjectAnalytics(attempts, progress, [subject.name])[0],
    [attempts, progress, subject.name],
  )

  async function cycleTopic(topicId: string) {
    const current = topicStatus(progress, subject.name, topicId)
    const next = STATUS_META[current].next
    const row = progress.find(
      (r) => r.data.subject === subject.name && r.data.topicId === topicId,
    )
    setBusyTopic(topicId)
    try {
      if (next === 'not-started') {
        if (row) await mut.remove(row.recordId)
      } else if (row) {
        await mut.put(row.recordId, { status: next })
      } else {
        await mut.create({ userId, subject: subject.name, topicId, status: next })
      }
    } catch {
      // Realtime sync will show the true state; a failed tap can be retried.
    } finally {
      setBusyTopic(null)
    }
  }

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-medium text-primary">
          {subject.track} · Examination Academy{subject.pilot ? ' · Pilot subject — full syllabus detail' : ''}
        </p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-foreground">{subject.name}</h1>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-border bg-card p-4">
            <p className="text-2xl font-bold tabular-nums text-foreground">{coverage.coveragePct}%</p>
            <p className="text-sm text-muted-foreground">
              syllabus covered ({coverage.started} of {coverage.total} topics started, {coverage.confident} confident)
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-4">
            <p className="text-2xl font-bold tabular-nums text-foreground">
              {analytics.accuracyPct === null ? '—' : `${analytics.accuracyPct}%`}
            </p>
            <p className="text-sm text-muted-foreground">
              practice accuracy{analytics.runs ? ` over ${analytics.runs} run${analytics.runs === 1 ? '' : 's'}` : ' — no runs yet'}
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-4">
            <p className="text-2xl font-bold tabular-nums text-foreground">{analytics.timedRuns}</p>
            <p className="text-sm text-muted-foreground">timed assessments sat for this subject</p>
          </div>
        </div>
      </header>

      <section aria-label="Syllabus checklist" className="rounded-3xl border border-border bg-card p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-semibold text-foreground">Syllabus checklist</h2>
          <p className="text-sm text-muted-foreground">
            Tap a topic to move it along: Not started → Learning → Confident.
          </p>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: `${coverage.coveragePct}%` }}
          />
        </div>
        <ul className="mt-4 space-y-2">
          {subject.topics.map((topic) => {
            const status = topicStatus(progress, subject.name, topic.id)
            const meta = STATUS_META[status]
            const busy = busyTopic === topic.id
            return (
              <li
                key={topic.id}
                className="flex items-start gap-3 rounded-2xl border border-border bg-background px-4 py-3"
              >
                <span className="mt-0.5 shrink-0">
                  {status === 'confident' ? (
                    <CheckCircle2 className="h-5 w-5 text-secondary-foreground" aria-hidden="true" />
                  ) : status === 'learning' ? (
                    <Loader className="h-5 w-5 text-primary" aria-hidden="true" />
                  ) : (
                    <Circle className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-foreground">{topic.title}</p>
                  {topic.summary && (
                    <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">{topic.summary}</p>
                  )}
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void cycleTopic(topic.id)}
                  aria-label={`${topic.title}: currently ${meta.label}. Mark as ${STATUS_META[meta.next].label}.`}
                  className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors hover:opacity-80 disabled:opacity-50 ${meta.chipClass}`}
                >
                  {meta.label}
                </button>
              </li>
            )
          })}
        </ul>
      </section>

      <section aria-label="Practice" className="space-y-3">
        <h2 className="font-semibold text-foreground">Practise this subject</h2>
        <div className="flex flex-wrap gap-2">
          <Link
            to={`/assistant?mode=practice&subject=${encodeURIComponent(subject.name)}`}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            <ListChecks className="h-4 w-4" aria-hidden="true" />
            Practice with Gia
          </Link>
          <Button type="button" variant="outline" onClick={() => setShowTimed((v) => !v)}>
            <Timer className="mr-1.5 h-4 w-4" aria-hidden="true" />
            {showTimed ? 'Hide timed assessment' : 'Timed assessment'}
          </Button>
          <Link
            to="/assistant?mode=weak"
            className="inline-flex items-center gap-2 rounded-full border border-input bg-card px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            <Crosshair className="h-4 w-4" aria-hidden="true" />
            Review my weak spots with Gia
          </Link>
        </div>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Practice with Gia generates a set on any topic above and marks it with you step by step — her
          explanations of your misses live in Weak spots. The timed assessment sits one of your saved sets
          under exam conditions: fixed questions, a countdown, and marking only at the end.
        </p>
        {showTimed && <TimedAssessment subject={subject.name} sets={sets} userId={userId} />}
      </section>

      <section aria-label="Exam format and marking" className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-3xl border border-border bg-card p-5">
          <h2 className="font-semibold text-foreground">How the exam works</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{subject.examFormat}</p>
        </div>
        <div className="rounded-3xl border border-border bg-card p-5">
          <h2 className="font-semibold text-foreground">How marking works</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{subject.markingGuidance}</p>
          <p className="mt-3 text-xs text-muted-foreground">
            Guidance based on the published syllabus and mark-scheme style — not an official mark scheme.
            For feedback on your own answers, Gia marks your practice work in the Practice studio and
            explains every miss in Weak spots.
          </p>
        </div>
      </section>
    </div>
  )
}
