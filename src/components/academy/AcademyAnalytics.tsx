/**
 * Academy analytics — "what the exam needs vs what I've proven".
 *
 * Extends Phase 3's Weak spots data into a full Academy view:
 *  - per subject: syllabus coverage (checklist) beside proven
 *    accuracy (practice-attempts), attempts count and last studied;
 *  - per topic, for a chosen subject: the syllabus checklist status
 *    beside the practice topics the student has actually attempted,
 *    with accuracy, runs and recency;
 *  - a score trend across all attempts (timed runs badged);
 *  - Gia's revision recommendation over the same numbers, via the
 *    Phase 3 weak-spots prompt (she can save a follow-up plan).
 *
 * All figures come from the student's real records — with no data,
 * the view says so and points at the first step.
 */

import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { BarChart3, Sparkles } from 'lucide-react'
import type { RecordData } from 'deepspace'
import type { PracticeAttempt } from '../../schemas/gia-schema'
import type { SyllabusProgress } from '../../schemas/syllabus-schema'
import { CURRICULUM_SUBJECTS, curriculumForSubject } from '../../lib/curriculum'
import {
  attemptTrend,
  practiceTopicStats,
  subjectAnalytics,
  topicStatus,
} from '../../lib/academy'
import { weakSpotsPrompt, type TopicStat } from '../../lib/gia'
import { useGiaSkillChat } from '../gia/useGiaSkillChat'
import GiaTranscript from '../gia/GiaTranscript'
import { Button } from '../ui'

function formatDate(iso: string): string {
  if (!iso) return 'never'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return 'never'
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export default function AcademyAnalytics({
  attempts,
  progress,
  examTrack,
  userId,
}: {
  attempts: RecordData<PracticeAttempt>[]
  progress: RecordData<SyllabusProgress>[]
  examTrack: string
  userId: string
}) {
  const skill = useGiaSkillChat()

  const rows = useMemo(
    () =>
      subjectAnalytics(
        attempts,
        progress,
        CURRICULUM_SUBJECTS.map((s) => s.name),
      ),
    [attempts, progress],
  )
  const rowsWithData = useMemo(
    () =>
      rows
        .filter((r) => r.runs > 0 || r.coverage.started > 0)
        .sort((a, b) => {
          const aTrack = curriculumForSubject(a.subject)?.track === examTrack ? 0 : 1
          const bTrack = curriculumForSubject(b.subject)?.track === examTrack ? 0 : 1
          if (aTrack !== bTrack) return aTrack - bTrack
          return (a.accuracyPct ?? 101) - (b.accuracyPct ?? 101)
        }),
    [rows, examTrack],
  )

  const topicStats = useMemo(() => practiceTopicStats(attempts), [attempts])
  const trend = useMemo(() => attemptTrend(attempts).slice(-12), [attempts])

  const [selectedSubject, setSelectedSubject] = useState('')
  const detailSubject =
    rowsWithData.find((r) => r.subject === selectedSubject)?.subject ??
    rowsWithData[0]?.subject ??
    ''
  const detailCurriculum = detailSubject ? curriculumForSubject(detailSubject) : undefined
  const detailTopics = useMemo(
    () => topicStats.filter((s) => s.subject === detailSubject),
    [topicStats, detailSubject],
  )

  const giaStats: TopicStat[] = useMemo(
    () =>
      topicStats.map((s) => ({
        subject: s.subject,
        topic: s.topic,
        questions: s.questions,
        correct: s.correct,
      })),
    [topicStats],
  )
  const asked = skill.chatId !== null

  if (attempts.length === 0 && progress.length === 0) {
    return (
      <div className="rounded-3xl border border-border bg-card p-8 text-center">
        <BarChart3 className="mx-auto h-8 w-8 text-muted-foreground" aria-hidden="true" />
        <h1 className="mt-3 text-2xl font-bold text-foreground">No Academy data yet</h1>
        <p className="mx-auto mt-2 max-w-md leading-relaxed text-muted-foreground">
          This page compares what each syllabus needs with what you have proven in practice.
          Start a topic checklist on any subject page, or run a practice set, and your
          analytics begin here.
        </p>
        <Link
          to="/academy"
          className="mt-5 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
        >
          Browse the Academy subjects
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <header>
        <p className="text-sm font-medium text-primary">Examination Academy · Analytics</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-foreground">
          What the exam needs vs what you&apos;ve proven
        </h1>
        <p className="mt-2 max-w-2xl leading-relaxed text-muted-foreground">
          Coverage is your syllabus checklist; accuracy is what you scored when Gia marked your
          practice. A subject is exam-ready when both are high — coverage alone is just reading,
          and accuracy on two topics is not the whole paper.
        </p>
      </header>

      <section aria-label="By subject" className="space-y-2">
        <h2 className="font-semibold text-foreground">By subject</h2>
        {rowsWithData.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nothing charted yet — your subjects appear here after your first checklist tap or practice run.
          </p>
        ) : (
          rowsWithData.map((row) => (
            <button
              key={row.subject}
              type="button"
              onClick={() => setSelectedSubject(row.subject)}
              className={`block w-full rounded-2xl border px-4 py-3 text-left transition-colors ${
                row.subject === detailSubject
                  ? 'border-primary bg-primary/5'
                  : 'border-border bg-card hover:bg-accent'
              }`}
            >
              <span className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <span className="text-sm font-medium text-foreground">{row.subject}</span>
                <span className="text-xs text-muted-foreground">
                  last studied {formatDate(row.lastAttemptAt)}
                  {row.timedRuns > 0 ? ` · ${row.timedRuns} timed` : ''}
                </span>
              </span>
              <span className="mt-2 grid gap-2 sm:grid-cols-2">
                <span>
                  <span className="flex justify-between text-xs text-muted-foreground">
                    <span>Syllabus coverage</span>
                    <span className="font-medium text-foreground">
                      {row.coverage.coveragePct}% ({row.coverage.started}/{row.coverage.total})
                    </span>
                  </span>
                  <span className="mt-1 block h-2 overflow-hidden rounded-full bg-muted">
                    <span className="block h-full rounded-full bg-primary" style={{ width: `${row.coverage.coveragePct}%` }} />
                  </span>
                </span>
                <span>
                  <span className="flex justify-between text-xs text-muted-foreground">
                    <span>Proven accuracy</span>
                    <span className="font-medium text-foreground">
                      {row.accuracyPct === null ? 'no runs yet' : `${row.accuracyPct}% (${row.correct}/${row.questions})`}
                    </span>
                  </span>
                  <span className="mt-1 block h-2 overflow-hidden rounded-full bg-muted">
                    <span
                      className={`block h-full rounded-full ${row.accuracyPct === null ? '' : row.accuracyPct >= 80 ? 'bg-secondary' : row.accuracyPct >= 50 ? 'bg-accent' : 'bg-destructive'}`}
                      style={{ width: `${row.accuracyPct ?? 0}%` }}
                    />
                  </span>
                </span>
              </span>
            </button>
          ))
        )}
      </section>

      {detailCurriculum && (
        <section aria-label="Topic detail" className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-3xl border border-border bg-card p-5">
            <h2 className="font-semibold text-foreground">
              {detailCurriculum.name} — syllabus topics
            </h2>
            <ul className="mt-3 space-y-1.5">
              {detailCurriculum.topics.map((topic) => {
                const status = topicStatus(progress, detailCurriculum.name, topic.id)
                return (
                  <li key={topic.id} className="flex items-center justify-between gap-3 text-sm">
                    <span className="min-w-0 truncate text-foreground">{topic.title}</span>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${
                        status === 'confident'
                          ? 'bg-secondary/30 text-foreground'
                          : status === 'learning'
                            ? 'bg-accent/40 text-foreground'
                            : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {status === 'not-started' ? 'Not started' : status === 'learning' ? 'Learning' : 'Confident'}
                    </span>
                  </li>
                )
              })}
            </ul>
            <Link
              to={`/academy?subject=${encodeURIComponent(detailCurriculum.name)}`}
              className="mt-4 inline-block text-sm font-medium text-primary underline"
            >
              Open the subject page to update the checklist
            </Link>
          </div>

          <div className="rounded-3xl border border-border bg-card p-5">
            <h2 className="font-semibold text-foreground">
              {detailCurriculum.name} — proven by topic
            </h2>
            {detailTopics.length === 0 ? (
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                No practice attempts on this subject yet. Run a set in the Practice studio and
                per-topic accuracy appears here — Gia&apos;s practice topics are free-text, so
                they sit beside the syllabus list rather than pretending to be it.
              </p>
            ) : (
              <ul className="mt-3 space-y-3">
                {detailTopics.map((stat) => (
                  <li key={stat.topic}>
                    <span className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="min-w-0 truncate font-medium text-foreground">{stat.topic}</span>
                      <span className="shrink-0 text-muted-foreground">
                        {stat.accuracyPct}% ({stat.correct}/{stat.questions}) · {stat.runs} run{stat.runs === 1 ? '' : 's'}
                        {stat.hasTimedRun ? ' · incl. timed' : ''} · {formatDate(stat.lastAttemptAt)}
                      </span>
                    </span>
                    <span className="mt-1 block h-2 overflow-hidden rounded-full bg-muted">
                      <span
                        className={`block h-full rounded-full ${stat.accuracyPct >= 80 ? 'bg-secondary' : stat.accuracyPct >= 50 ? 'bg-accent' : 'bg-destructive'}`}
                        style={{ width: `${stat.accuracyPct}%` }}
                      />
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}

      {trend.length > 0 && (
        <section aria-label="Score trend" className="rounded-3xl border border-border bg-card p-5">
          <h2 className="font-semibold text-foreground">Score trend — your last {trend.length} attempts</h2>
          <div className="mt-4 flex h-32 items-end gap-1.5" role="img" aria-label="Bar chart of recent practice scores">
            {trend.map((point, i) => (
              <div key={i} className="flex min-w-0 flex-1 flex-col items-center gap-1">
                <span className="text-[10px] font-medium tabular-nums text-muted-foreground">{point.scorePct}%</span>
                <div
                  className={`w-full rounded-t ${point.timed ? 'bg-primary' : 'bg-accent'}`}
                  style={{ height: `${Math.max(4, point.scorePct)}%` }}
                  title={`${point.subject} · ${point.topic} — ${point.scorePct}%${point.timed ? ' (timed)' : ''} · ${formatDate(point.at)}`}
                />
                <span className="w-full truncate text-center text-[10px] text-muted-foreground">
                  {formatDate(point.at)}
                </span>
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Purple bars are timed assessments — the scores that best predict the real paper.
          </p>
        </section>
      )}

      {giaStats.length > 0 && (
        <section aria-label="Gia recommendation" className="space-y-3 rounded-3xl border border-border bg-card p-5">
          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              onClick={() => void skill.send(weakSpotsPrompt(giaStats))}
              disabled={skill.isLoading}
            >
              <Sparkles className="mr-1.5 h-4 w-4" aria-hidden="true" />
              {asked ? 'Ask Gia again' : 'Ask Gia what to revise first'}
            </Button>
            <p className="text-sm text-muted-foreground">
              Gia reads these same numbers, names the likely misconceptions, and can save you a
              follow-up study plan. Per-question marking feedback lives in{' '}
              <Link to="/assistant?mode=weak" className="font-medium text-primary underline">
                Weak spots
              </Link>
              .
            </p>
          </div>
          {asked && (
            <GiaTranscript
              chatId={skill.chatId}
              userId={userId}
              inFlight={skill.inFlight}
              isLoading={skill.isLoading}
              maxHeightClass="max-h-96"
            />
          )}
          {skill.error && (
            <p className="text-sm text-destructive">Gia couldn&apos;t be reached ({skill.error.message}).</p>
          )}
        </section>
      )}
    </div>
  )
}
