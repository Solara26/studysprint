/**
 * Practice studio — Gia-generated question sets, run one by one.
 *
 * Flow: the student picks subject / topic / difficulty / count and asks
 * Gia, who generates the set in a real Gia chat and saves it with her
 * gia_save_practice_set tool. The studio watches `practice-sets` for
 * the new record and starts the run. Answers are graded locally against
 * the saved answer key; finishing writes a `practice-attempts` record
 * (every answer, right or wrong — the mistake-analysis log Phase 4
 * charts) and awards XP. A missed question can be taken back to Gia,
 * who explains the misconception and poses a follow-up in a side chat.
 *
 * Saved sets can be re-run any time without spending more AI credits.
 */

import { useEffect, useMemo, useRef, useState } from 'react'
import { CheckCircle2, Play, Sparkles, Trash2, XCircle } from 'lucide-react'
import { useAuth, useMutations, useQuery, type RecordData } from 'deepspace'
import type { PracticeAttempt, PracticeSet } from '../../schemas/gia-schema'
import { SUBJECT_GROUPS } from '../../lib/subjects'
import {
  answersMatch,
  mistakePrompt,
  parsePracticeQuestions,
  practiceSetPrompt,
  xpForPractice,
  type AttemptResult,
  type PracticeQuestion,
} from '../../lib/gia'
import { useGiaSkillChat } from './useGiaSkillChat'
import { useAwardXp } from './useAwardXp'
import GiaTranscript from './GiaTranscript'
import { Button, Input, Label } from '../ui'

const SELECT_CLASS =
  'h-10 w-full rounded-lg border border-input bg-background px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50'

const DIFFICULTIES = [
  { value: 'easy', label: 'Easy — recall & one-step' },
  { value: 'medium', label: 'Medium — apply & two-step' },
  { value: 'hard', label: 'Hard — exam-style, multi-step' },
  { value: 'mixed', label: 'Mixed' },
]

export default function PracticeStudio({
  initialSubject,
  initialTopic,
}: {
  /** Pre-filter from the Examination Academy subject pages
   * (/assistant?mode=practice&subject=…). Ignored when it isn't a
   * real catalog subject. */
  initialSubject?: string
  initialTopic?: string
} = {}) {
  const { userId } = useAuth()
  const uid = userId ?? '__none__'
  const skill = useGiaSkillChat()
  const explain = useGiaSkillChat()
  const { awardXp } = useAwardXp()

  const { records: sets } = useQuery<PracticeSet>('practice-sets', {
    where: { userId: uid },
    orderBy: 'createdAt',
    orderDir: 'desc',
    limit: 20,
  })
  const setsMut = useMutations<PracticeSet>('practice-sets')
  const attemptsMut = useMutations<PracticeAttempt>('practice-attempts')
  const setsRef = useRef(sets)
  setsRef.current = sets

  // ── Setup form ────────────────────────────────────────────────────
  const [subject, setSubject] = useState(() => {
    const all = SUBJECT_GROUPS.flatMap((g) => g.subjects)
    return initialSubject && all.includes(initialSubject)
      ? initialSubject
      : 'CSEC Mathematics'
  })
  const [topic, setTopic] = useState(initialTopic ?? '')
  const [difficulty, setDifficulty] = useState('medium')
  const [count, setCount] = useState(5)

  // ── Generation watch ──────────────────────────────────────────────
  const [genSince, setGenSince] = useState<number | null>(null)
  const [genFailed, setGenFailed] = useState(false)
  const baselineIds = useRef<Set<string>>(new Set())
  const streamEndTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // ── Run state ─────────────────────────────────────────────────────
  const [activeSet, setActiveSet] = useState<RecordData<PracticeSet> | null>(null)
  const [questions, setQuestions] = useState<PracticeQuestion[]>([])
  const [current, setCurrent] = useState(0)
  const [picked, setPicked] = useState('')
  const [checked, setChecked] = useState<AttemptResult | null>(null)
  const [results, setResults] = useState<AttemptResult[]>([])
  const [finished, setFinished] = useState(false)
  const [runError, setRunError] = useState<string | null>(null)
  const [explainedIdx, setExplainedIdx] = useState<number | null>(null)
  const [explainReply, setExplainReply] = useState('')
  const runIdRef = useRef('')

  const generating = genSince !== null

  function startRun(set: RecordData<PracticeSet>) {
    const parsed = parsePracticeQuestions(set.data.questionsJson)
    if (parsed.length === 0) {
      setRunError('Gia saved that set without usable questions — try generating it again.')
      return
    }
    runIdRef.current = `${set.recordId}:${Date.now()}`
    setActiveSet(set)
    setQuestions(parsed)
    setCurrent(0)
    setPicked('')
    setChecked(null)
    setResults([])
    setFinished(false)
    setRunError(null)
    setExplainedIdx(null)
  }

  function generate() {
    baselineIds.current = new Set(setsRef.current.map((s) => s.recordId))
    setGenFailed(false)
    setGenSince(Date.now())
    void skill.send(
      practiceSetPrompt({
        subject,
        topic: topic.trim() || 'General revision',
        difficulty,
        count,
      }),
    )
  }

  // Adopt a freshly saved set as soon as it syncs in.
  useEffect(() => {
    if (genSince === null) return
    const fresh = sets.find(
      (s) =>
        !baselineIds.current.has(s.recordId) &&
        (Date.parse(s.createdAt ?? '') || 0) >= genSince - 10_000,
    )
    if (fresh) {
      setGenSince(null)
      setGenFailed(false)
      startRun(fresh)
    }
    // startRun is stable enough for this watch; sets/genSince drive it.
  }, [sets, genSince])

  // If Gia's turn ends and no set appears shortly after, surface it —
  // her reply (in the transcript) explains, and the student can retry.
  useEffect(() => {
    if (genSince === null || skill.isLoading) return
    streamEndTimer.current = setTimeout(() => setGenFailed(true), 5_000)
    return () => {
      if (streamEndTimer.current) clearTimeout(streamEndTimer.current)
    }
  }, [genSince, skill.isLoading])

  // ── Running ───────────────────────────────────────────────────────
  const question = questions[current] ?? null
  const correctCount = useMemo(
    () => results.filter((r) => r.correct).length,
    [results],
  )

  function checkAnswer() {
    if (!question || checked) return
    const correct = question.choices
      ? picked === question.answer
      : answersMatch(picked, question.answer)
    setChecked({
      question: question.question,
      chosen: picked,
      correctAnswer: question.answer,
      correct,
      explanation: question.explanation,
    })
  }

  async function completeRun(finalResults: AttemptResult[], set: RecordData<PracticeSet>) {
    const correct = finalResults.filter((r) => r.correct).length
    const total = finalResults.length
    try {
      await attemptsMut.createConfirmed({
        userId: uid,
        setId: set.recordId,
        subject: set.data.subject,
        topic: set.data.topic,
        totalQuestions: total,
        correctCount: correct,
        scorePct: Math.round((100 * correct) / Math.max(1, total)),
        resultsJson: JSON.stringify(finalResults),
        timed: 0,
      })
    } catch {
      // The run still counts on screen; the attempt log retries next run.
    }
    await awardXp({
      xp: xpForPractice(correct),
      kind: 'quiz',
      label: `Scored ${correct}/${total} on ${set.data.topic} practice (${set.data.subject})`,
      refId: `practice:${runIdRef.current}`,
    })
  }

  function next() {
    if (!checked || !activeSet) return
    const finalResults = [...results, checked]
    setResults(finalResults)
    setChecked(null)
    setPicked('')
    setExplainedIdx(null)
    if (current + 1 >= questions.length) {
      setFinished(true)
      void completeRun(finalResults, activeSet)
    } else {
      setCurrent(current + 1)
    }
  }

  function askGiaAboutMiss() {
    if (!question || !checked || !activeSet) return
    setExplainedIdx(current)
    void explain.send(
      mistakePrompt({
        subject: activeSet.data.subject,
        topic: activeSet.data.topic,
        question: question.question,
        chosen: checked.chosen,
        correctAnswer: checked.correctAnswer,
      }),
    )
  }

  function sendExplainReply() {
    const text = explainReply.trim()
    if (!text || explain.isLoading) return
    setExplainReply('')
    void explain.send(text)
  }

  // ── Views ─────────────────────────────────────────────────────────
  if (activeSet && finished) {
    const xp = xpForPractice(correctCount)
    return (
      <div className="space-y-4">
        <div className="rounded-2xl border border-border bg-card p-5 text-center">
          <p className="text-sm text-muted-foreground">
            {activeSet.data.subject} · {activeSet.data.topic}
          </p>
          <p className="mt-1 text-3xl font-bold text-foreground">
            {correctCount} / {results.length}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {correctCount === results.length
              ? 'Perfect run — Gia is impressed. 🎉'
              : correctCount >= results.length / 2
                ? 'Solid work — review the misses below while they are fresh.'
                : 'Tough set — the review below is where the learning is.'}
            {xp > 0 && ` +${xp} XP earned.`}
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Button type="button" onClick={() => startRun(activeSet)}>
              <Play className="mr-1.5 h-4 w-4" aria-hidden="true" /> Run it again
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setActiveSet(null)
                setFinished(false)
              }}
            >
              New set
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

  if (activeSet && question) {
    const progressPct = Math.round((current / questions.length) * 100)
    return (
      <div className="space-y-4">
        <div>
          <div className="flex items-baseline justify-between text-sm">
            <p className="font-medium text-foreground">
              {activeSet.data.subject} · {activeSet.data.topic}
            </p>
            <p className="text-muted-foreground">
              Question {current + 1} of {questions.length}
            </p>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${progressPct}%` }} />
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5">
          <p className="text-base font-medium leading-relaxed text-foreground">{question.question}</p>
          {question.choices ? (
            <div className="mt-4 space-y-2">
              {question.choices.map((choice) => {
                const isPicked = picked === choice
                const isAnswer = checked && choice === question.answer
                const isWrongPick = checked && isPicked && !checked.correct
                return (
                  <button
                    key={choice}
                    type="button"
                    disabled={checked !== null}
                    onClick={() => setPicked(choice)}
                    className={`block w-full rounded-xl border px-4 py-2.5 text-left text-sm transition-colors ${
                      isAnswer
                        ? 'border-secondary bg-secondary/25 text-foreground'
                        : isWrongPick
                          ? 'border-destructive bg-destructive/10 text-foreground'
                          : isPicked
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
                value={picked}
                onChange={(e) => setPicked(e.target.value)}
                disabled={checked !== null}
                placeholder="Type your answer…"
                aria-label="Your answer"
              />
            </div>
          )}

          {!checked ? (
            <div className="mt-4 flex justify-end">
              <Button type="button" onClick={checkAnswer} disabled={!picked.trim()}>
                Check answer
              </Button>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              <p className={`text-sm font-medium ${checked.correct ? 'text-secondary-foreground' : 'text-destructive'}`}>
                {checked.correct ? 'Correct — nice work!' : `Not quite — the answer is ${checked.correctAnswer}.`}
              </p>
              {checked.explanation && (
                <p className="text-sm leading-relaxed text-muted-foreground">{checked.explanation}</p>
              )}
              <div className="flex flex-wrap gap-2">
                {!checked.correct && explainedIdx !== current && (
                  <Button type="button" variant="outline" onClick={askGiaAboutMiss} disabled={explain.isLoading}>
                    <Sparkles className="mr-1.5 h-4 w-4" aria-hidden="true" />
                    Ask Gia why I missed this
                  </Button>
                )}
                <Button type="button" onClick={next}>
                  {current + 1 >= questions.length ? 'See my results' : 'Next question'}
                </Button>
              </div>
              {explainedIdx === current && (
                <div className="space-y-3 rounded-xl border border-border bg-background p-3">
                  <GiaTranscript
                    chatId={explain.chatId}
                    userId={uid}
                    inFlight={explain.inFlight}
                    isLoading={explain.isLoading}
                    emptyText="Gia is thinking about your answer…"
                  />
                  <div className="flex gap-2">
                    <Input
                      value={explainReply}
                      onChange={(e) => setExplainReply(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          sendExplainReply()
                        }
                      }}
                      placeholder="Answer Gia's follow-up, or ask more…"
                      aria-label="Reply to Gia"
                    />
                    <Button type="button" onClick={sendExplainReply} disabled={!explainReply.trim() || explain.isLoading}>
                      Send
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => setActiveSet(null)}
          className="text-sm text-muted-foreground underline-offset-4 hover:underline"
        >
          Quit this run
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <form
        className="space-y-3 rounded-2xl border border-border bg-card p-4"
        onSubmit={(e) => {
          e.preventDefault()
          generate()
        }}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="practice-subject">Subject</Label>
            <select
              id="practice-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className={SELECT_CLASS}
            >
              {SUBJECT_GROUPS.map((group) => (
                <optgroup key={group.label} label={group.label}>
                  {group.subjects.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="practice-topic">Topic</Label>
            <Input
              id="practice-topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. Quadratic equations"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="practice-difficulty">Difficulty</Label>
            <select
              id="practice-difficulty"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className={SELECT_CLASS}
            >
              {DIFFICULTIES.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="practice-count">Questions</Label>
            <select
              id="practice-count"
              value={count}
              onChange={(e) => setCount(parseInt(e.target.value, 10))}
              className={SELECT_CLASS}
            >
              {[3, 5, 8, 10].map((n) => (
                <option key={n} value={n}>
                  {n} questions
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={generating || skill.isLoading}>
            <Sparkles className="mr-1.5 h-4 w-4" aria-hidden="true" />
            {generating ? 'Gia is building your set…' : 'Generate with Gia'}
          </Button>
          {generating && !genFailed && (
            <p className="text-sm text-muted-foreground">This takes a few seconds — the run starts on its own.</p>
          )}
          {genFailed && (
            <p className="text-sm text-destructive">
              Gia didn't save a set that time — check her reply below, then try again.
              <button
                type="button"
                className="ml-2 underline underline-offset-4"
                onClick={() => {
                  setGenSince(null)
                  setGenFailed(false)
                }}
              >
                Dismiss
              </button>
            </p>
          )}
        </div>
        {(generating || genFailed) && (
          <GiaTranscript
            chatId={skill.chatId}
            userId={uid}
            inFlight={skill.inFlight}
            isLoading={skill.isLoading}
          />
        )}
        {skill.error && (
          <p className="text-sm text-destructive">
            Gia couldn't be reached ({skill.error.message}). Check your connection and try again.
          </p>
        )}
        {runError && <p className="text-sm text-destructive">{runError}</p>}
      </form>

      <div>
        <h3 className="text-sm font-semibold text-foreground">Your saved sets</h3>
        {sets.length === 0 ? (
          <p className="mt-1 text-sm text-muted-foreground">
            No sets yet — generate your first one above and it will live here for re-runs.
          </p>
        ) : (
          <ul className="mt-2 space-y-2">
            {sets.map((set) => {
              const n = parsePracticeQuestions(set.data.questionsJson).length
              return (
                <li
                  key={set.recordId}
                  className="flex items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">
                      {set.data.topic} <span className="font-normal text-muted-foreground">· {set.data.subject}</span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {n} question{n === 1 ? '' : 's'} · {set.data.difficulty}
                    </p>
                  </div>
                  <Button type="button" size="sm" onClick={() => startRun(set)}>
                    <Play className="mr-1 h-3.5 w-3.5" aria-hidden="true" /> Run
                  </Button>
                  <button
                    type="button"
                    aria-label={`Delete ${set.data.topic} set`}
                    onClick={() => {
                      void setsMut.remove(set.recordId).catch(() => {})
                    }}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
