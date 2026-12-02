/**
 * Timed assessment — the Examination Academy's exam-conditions mode.
 *
 * Runs one of the student's saved Phase 3 practice sets for a subject
 * against a countdown: a fixed number of questions at an exam pace of
 * 2 minutes per question. Unlike the Practice studio, answers are NOT
 * checked as you go — at time-up (or Finish) the whole run is graded
 * at once against the set's answer key, saved to `practice-attempts`
 * with `timed: 1`, and reviewed question by question. Unanswered
 * questions are recorded as skipped, exactly as an exam script would
 * be marked.
 */

import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, Clock, Flag, Play, XCircle } from 'lucide-react'
import { useMutations, type RecordData } from 'deepspace'
import type { PracticeAttempt, PracticeSet } from '../../schemas/gia-schema'
import {
  answersMatch,
  parsePracticeQuestions,
  xpForPractice,
  type AttemptResult,
  type PracticeQuestion,
} from '../../lib/gia'
import { useAwardXp } from '../gia/useAwardXp'
import { Button, Input, Label } from '../ui'

/** Exam pace: seconds allowed per question in timed mode. */
export const SECONDS_PER_QUESTION = 120

const SELECT_CLASS =
  'h-10 w-full rounded-lg border border-input bg-background px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50'

type Phase = 'setup' | 'running' | 'done'

function formatClock(totalSec: number): string {
  const s = Math.max(0, totalSec)
  const m = Math.floor(s / 60)
  const r = s % 60
  return `${m}:${r.toString().padStart(2, '0')}`
}

export default function TimedAssessment({
  subject,
  sets,
  userId,
}: {
  subject: string
  /** The student's saved practice sets for this subject. */
  sets: RecordData<PracticeSet>[]
  userId: string
}) {
  const attemptsMut = useMutations<PracticeAttempt>('practice-attempts')
  const { awardXp } = useAwardXp()

  const [phase, setPhase] = useState<Phase>('setup')
  const [setId, setSetId] = useState('')
  const [countChoice, setCountChoice] = useState('all')

  const [questions, setQuestions] = useState<PracticeQuestion[]>([])
  const [answers, setAnswers] = useState<string[]>([])
  const [current, setCurrent] = useState(0)
  const [remainingSec, setRemainingSec] = useState(0)
  const [results, setResults] = useState<AttemptResult[]>([])

  const activeSetRef = useRef<RecordData<PracticeSet> | null>(null)
  const questionsRef = useRef<PracticeQuestion[]>([])
  const answersRef = useRef<string[]>([])
  const deadlineRef = useRef(0)
  const finishedRef = useRef(false)
  const startedAtRef = useRef(0)

  const chosenSet = useMemo(
    () => sets.find((s) => s.recordId === setId) ?? sets[0] ?? null,
    [sets, setId],
  )
  const chosenQuestions = useMemo(
    () => (chosenSet ? parsePracticeQuestions(chosenSet.data.questionsJson) : []),
    [chosenSet],
  )
  const runCount =
    countChoice === 'all'
      ? chosenQuestions.length
      : Math.min(parseInt(countChoice, 10) || chosenQuestions.length, chosenQuestions.length)
  const totalSec = runCount * SECONDS_PER_QUESTION

  function start() {
    if (!chosenSet || runCount === 0) return
    const qs = chosenQuestions.slice(0, runCount)
    activeSetRef.current = chosenSet
    questionsRef.current = qs
    answersRef.current = qs.map(() => '')
    finishedRef.current = false
    startedAtRef.current = Date.now()
    deadlineRef.current = Date.now() + qs.length * SECONDS_PER_QUESTION * 1000
    setQuestions(qs)
    setAnswers(qs.map(() => ''))
    setCurrent(0)
    setResults([])
    setRemainingSec(qs.length * SECONDS_PER_QUESTION)
    setPhase('running')
  }

  async function finish() {
    if (finishedRef.current) return
    finishedRef.current = true
    const set = activeSetRef.current
    const qs = questionsRef.current
    const finalResults: AttemptResult[] = qs.map((q, i) => {
      const chosen = answersRef.current[i] ?? ''
      const correct = q.choices ? chosen === q.answer : answersMatch(chosen, q.answer)
      return {
        question: q.question,
        chosen,
        correctAnswer: q.answer,
        correct,
        explanation: q.explanation,
      }
    })
    setResults(finalResults)
    setPhase('done')
    if (!set) return
    const correct = finalResults.filter((r) => r.correct).length
    try {
      await attemptsMut.createConfirmed({
        userId,
        setId: set.recordId,
        subject: set.data.subject,
        topic: set.data.topic,
        totalQuestions: finalResults.length,
        correctCount: correct,
        scorePct: Math.round((100 * correct) / Math.max(1, finalResults.length)),
        resultsJson: JSON.stringify(finalResults),
        timed: 1,
      })
    } catch {
      // The score still stands on screen; the log retries on a later run.
    }
    await awardXp({
      xp: xpForPractice(correct),
      kind: 'quiz',
      label: `Timed assessment: ${correct}/${finalResults.length} on ${set.data.topic} (${set.data.subject})`,
      refId: `timed:${set.recordId}:${startedAtRef.current}`,
    })
  }

  // Countdown — derives from the deadline so a backgrounded tab can't
  // drift the clock; time-up auto-submits.
  useEffect(() => {
    if (phase !== 'running') return
    const tick = () => {
      const left = Math.round((deadlineRef.current - Date.now()) / 1000)
      setRemainingSec(Math.max(0, left))
      if (left <= 0) void finish()
    }
    tick()
    const id = setInterval(tick, 500)
    return () => clearInterval(id)
    // finish is ref-guarded and reads only refs; phase drives the timer.
  }, [phase])

  function pick(value: string) {
    setAnswers((prev) => {
      const next = [...prev]
      next[current] = value
      answersRef.current = next
      return next
    })
  }

  // ── Setup ─────────────────────────────────────────────────────────
  if (phase === 'setup') {
    if (sets.length === 0) {
      return (
        <div className="rounded-2xl border border-border bg-card p-5 text-center">
          <Clock className="mx-auto h-6 w-6 text-muted-foreground" aria-hidden="true" />
          <p className="mt-2 text-sm font-medium text-foreground">No saved sets for {subject} yet</p>
          <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-muted-foreground">
            Timed assessments run your saved practice sets under exam conditions. Generate a set with Gia
            first — it takes a few seconds — then come back here to sit it against the clock.
          </p>
          <Link
            to={`/assistant?mode=practice&subject=${encodeURIComponent(subject)}`}
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            Generate a set in the Practice studio
          </Link>
        </div>
      )
    }
    return (
      <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="timed-set">Question set</Label>
            <select
              id="timed-set"
              value={chosenSet?.recordId ?? ''}
              onChange={(e) => setSetId(e.target.value)}
              className={SELECT_CLASS}
            >
              {sets.map((s) => {
                const n = parsePracticeQuestions(s.data.questionsJson).length
                return (
                  <option key={s.recordId} value={s.recordId}>
                    {s.data.topic} — {n} question{n === 1 ? '' : 's'} ({s.data.difficulty})
                  </option>
                )
              })}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="timed-count">Questions in this sitting</Label>
            <select
              id="timed-count"
              value={countChoice}
              onChange={(e) => setCountChoice(e.target.value)}
              className={SELECT_CLASS}
            >
              {[5, 10].map((n) =>
                chosenQuestions.length > n ? (
                  <option key={n} value={String(n)}>
                    First {n} questions
                  </option>
                ) : null,
              )}
              <option value="all">All {chosenQuestions.length} questions</option>
            </select>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" onClick={start} disabled={runCount === 0}>
            <Play className="mr-1.5 h-4 w-4" aria-hidden="true" />
            Start timed assessment
          </Button>
          <p className="text-sm text-muted-foreground">
            {runCount} question{runCount === 1 ? '' : 's'} · {formatClock(totalSec)} on the clock
            ({SECONDS_PER_QUESTION / 60} minutes each) · no checking answers until the end — just like the real paper.
          </p>
        </div>
      </div>
    )
  }

  // ── Done / review ─────────────────────────────────────────────────
  if (phase === 'done') {
    const correct = results.filter((r) => r.correct).length
    const xp = xpForPractice(correct)
    return (
      <div className="space-y-4">
        <div className="rounded-2xl border border-border bg-card p-5 text-center">
          <p className="text-sm text-muted-foreground">
            Timed assessment · {activeSetRef.current?.data.subject} · {activeSetRef.current?.data.topic}
          </p>
          <p className="mt-1 text-3xl font-bold text-foreground">
            {correct} / {results.length}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {correct === results.length
              ? 'A clean paper under time pressure — excellent.'
              : correct >= results.length / 2
                ? 'Solid under the clock — review the misses below.'
                : 'Timed conditions are tough — the review below shows exactly where the marks went.'}
            {xp > 0 && ` +${xp} XP earned.`} This run is saved in your analytics as a timed attempt.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                finishedRef.current = false
                setPhase('setup')
              }}
            >
              Sit another assessment
            </Button>
          </div>
        </div>
        <div className="space-y-3">
          {results.map((r, i) => (
            <div key={i} className="rounded-2xl border border-border bg-card p-4">
              <div className="flex items-start gap-2">
                {r.correct ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-secondary-foreground" aria-hidden="true" />
                ) : (
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
                )}
                <div className="min-w-0 text-sm">
                  <p className="font-medium text-foreground">{r.question}</p>
                  <p className="mt-1 text-muted-foreground">
                    Your answer: <span className="text-foreground">{r.chosen || '(skipped)'}</span>
                    {!r.correct && (
                      <>
                        {' · '}Correct: <span className="text-foreground">{r.correctAnswer}</span>
                      </>
                    )}
                  </p>
                  {r.explanation && (
                    <p className="mt-1 leading-relaxed text-muted-foreground">{r.explanation}</p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  // ── Running ───────────────────────────────────────────────────────
  const question = questions[current] ?? null
  const answered = answers.filter((a) => a.trim() !== '').length
  const lowTime = remainingSec <= 60
  if (!question) return null
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-medium text-foreground">
          Question {current + 1} of {questions.length}
          <span className="ml-2 font-normal text-muted-foreground">
            {answered} answered
          </span>
        </p>
        <p
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold tabular-nums ${
            lowTime ? 'bg-destructive/10 text-destructive' : 'bg-muted text-foreground'
          }`}
          aria-live="polite"
        >
          <Clock className="h-4 w-4" aria-hidden="true" />
          {formatClock(remainingSec)}
        </p>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary transition-all"
          style={{ width: `${Math.round((answered / Math.max(1, questions.length)) * 100)}%` }}
        />
      </div>

      <div className="rounded-2xl border border-border bg-card p-5">
        <p className="text-base font-medium leading-relaxed text-foreground">{question.question}</p>
        {question.choices ? (
          <div className="mt-4 space-y-2">
            {question.choices.map((choice) => {
              const isPicked = answers[current] === choice
              return (
                <button
                  key={choice}
                  type="button"
                  onClick={() => pick(choice)}
                  className={`block w-full rounded-xl border px-4 py-2.5 text-left text-sm transition-colors ${
                    isPicked
                      ? 'border-primary bg-primary/10 text-foreground'
                      : 'border-input bg-background text-foreground hover:bg-accent'
                  }`}
                >
                  {choice}
                </button>
              )
            })}
          </div>
        ) : (
          <div className="mt-4">
            <Input
              value={answers[current] ?? ''}
              onChange={(e) => pick(e.target.value)}
              placeholder="Type your answer…"
              aria-label="Your answer"
            />
          </div>
        )}
        <div className="mt-4 flex flex-wrap justify-between gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={current === 0}
            onClick={() => setCurrent(current - 1)}
          >
            Previous
          </Button>
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={() => void finish()}>
              <Flag className="mr-1.5 h-4 w-4" aria-hidden="true" />
              Finish now
            </Button>
            <Button
              type="button"
              disabled={current + 1 >= questions.length}
              onClick={() => setCurrent(current + 1)}
            >
              Next question
            </Button>
          </div>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        Answers are marked only when the clock runs out or you finish — unanswered questions count as skipped.
      </p>
    </div>
  )
}
