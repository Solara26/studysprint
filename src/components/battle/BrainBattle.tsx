/**
 * Brain Battle Live (Phase 5) — a multiplayer quiz inside a study room.
 *
 * The host builds a battle from a practice set — one of their saved
 * sets, or a fresh set Gia generates for the room's subject right here
 * (Phase 3's generate → save → watch flow). The questions are
 * snapshotted onto the `battles` record, whose state machine the host
 * drives: lobby → question → reveal → (next question | finished).
 * Every player answers on their own client into `battle-answers`;
 * points = correctness + speed, and the live scoreboard aggregates
 * the answer log. Rounds are generous (15–30s) because state travels
 * by record sync, not sockets.
 *
 * When the host finishes the battle, the winner's own client awards
 * the Battle Champion badge + win XP through the shared capped paths.
 */

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  useAuth,
  useMutations,
  useQuery,
  useUser,
  type RecordData,
} from 'deepspace'
import type { StudyRoom } from '../../schemas/study-rooms-schema'
import type {
  Battle,
  BattleAnswer,
  BattlePlayer,
} from '../../schemas/gamification-schema'
import type { PracticeSet } from '../../schemas/gia-schema'
import type { StudentProfile } from '../../schemas/profiles-schema'
import type { PracticeQuestion } from '../../lib/gia'
import { answersMatch, parsePracticeQuestions, practiceSetPrompt } from '../../lib/gia'
import { parseAvatarConfig } from '../../lib/avatar'
import { hitRateLimit } from '../../lib/rate-limit'
import { useRoomHost } from '../studysprint/useRoomHost'
import { useGiaSkillChat } from '../gia/useGiaSkillChat'
import { useAwardXp } from '../gia/useAwardXp'
import { useAwardBadge } from '../gamification/useAwardBadge'
import AvatarView from '../gamification/AvatarView'
import { Button, Input, Label } from '../ui'

export const XP_FOR_BATTLE_WIN = 30
const QUESTION_SECONDS = [15, 20, 30]

interface Standing {
  userId: string
  points: number
  correct: number
  totalMs: number
}

function standingsFor(answers: RecordData<BattleAnswer>[]): Standing[] {
  const byUser = new Map<string, Standing>()
  for (const a of answers) {
    const row = byUser.get(a.data.userId) ?? {
      userId: a.data.userId,
      points: 0,
      correct: 0,
      totalMs: 0,
    }
    row.points += a.data.points || 0
    row.correct += a.data.correct ? 1 : 0
    row.totalMs += a.data.msToAnswer || 0
    byUser.set(a.data.userId, row)
  }
  return [...byUser.values()].sort(
    (x, y) => y.points - x.points || y.correct - x.correct || x.totalMs - y.totalMs,
  )
}

function Scoreboard({
  players,
  answers,
  highlightIdx,
}: {
  players: RecordData<BattlePlayer>[]
  answers: RecordData<BattleAnswer>[]
  highlightIdx?: number
}) {
  const standings = standingsFor(answers)
  const byId = new Map(players.map((p) => [p.data.userId, p.data]))
  const rows = standings.length
    ? standings
    : players.map((p) => ({ userId: p.data.userId, points: 0, correct: 0, totalMs: 0 }))
  if (rows.length === 0) {
    return <p className="text-sm text-muted-foreground">No players yet — be the first to join!</p>
  }
  return (
    <ol className="space-y-1.5">
      {rows.map((row, i) => {
        const player = byId.get(row.userId)
        return (
          <li
            key={row.userId}
            className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 text-sm ${
              highlightIdx === i
                ? 'border-primary bg-primary/5 font-medium'
                : 'border-border bg-background'
            }`}
          >
            <span className="w-5 text-center font-bold tabular-nums">{i + 1}</span>
            <AvatarView
              config={parseAvatarConfig(player?.avatarConfig)}
              size={26}
            />
            <span className="min-w-0 flex-1 truncate">
              {player?.displayName?.trim() || 'Student'}
            </span>
            <span className="text-xs tabular-nums text-muted-foreground">
              {row.correct} correct
            </span>
            <span className="font-bold tabular-nums">{row.points} pts</span>
          </li>
        )
      })}
    </ol>
  )
}

// ── One live battle ──────────────────────────────────────────────────

function BattlePlay({
  room,
  battle,
}: {
  room: RecordData<StudyRoom>
  battle: RecordData<Battle>
}) {
  const { userId } = useAuth()
  const uid = userId ?? '__none__'
  const { user } = useUser()
  const { isHost } = useRoomHost(room)
  const { awardXp } = useAwardXp()
  const { awardBadge } = useAwardBadge()

  const { records: players } = useQuery<BattlePlayer>('battle-players', {
    where: { battleId: battle.recordId },
    limit: 50,
  })
  const { records: answers } = useQuery<BattleAnswer>('battle-answers', {
    where: { battleId: battle.recordId },
    limit: 500,
  })
  const { records: profiles } = useQuery<StudentProfile>('profiles', {
    where: { userId: uid },
  })
  const battlesMut = useMutations<Battle>('battles')
  const playersMut = useMutations<BattlePlayer>('battle-players')
  const answersMut = useMutations<BattleAnswer>('battle-answers')

  const questions = useMemo(
    () => parsePracticeQuestions(battle.data.questionsJson),
    [battle.data.questionsJson],
  )
  const state = battle.data.state
  const idx = battle.data.currentQuestion
  const question: PracticeQuestion | null =
    state === 'question' || state === 'reveal' ? (questions[idx] ?? null) : null

  const joined = players.some((p) => p.data.userId === userId)
  const myAnswer = answers.find(
    (a) => a.data.userId === userId && a.data.questionIdx === idx,
  )
  const answersThisRound = answers.filter((a) => a.data.questionIdx === idx)

  const [picked, setPicked] = useState('')
  const [typed, setTyped] = useState('')
  const [nowMs, setNowMs] = useState(() => Date.now())
  const lastIdx = useRef(idx)
  if (lastIdx.current !== idx) {
    lastIdx.current = idx
    // Reset per-question local state during render (React-endorsed
    // "adjust state when a prop changes" pattern).
    setPicked('')
    setTyped('')
  }

  const deadline =
    battle.data.questionStartedAt + (battle.data.questionDurationSec || 20) * 1000
  const timeUp = state === 'question' && nowMs >= deadline
  const secondsLeft =
    state === 'question' ? Math.max(0, Math.ceil((deadline - nowMs) / 1000)) : 0

  useEffect(() => {
    if (state !== 'question') return
    const t = setInterval(() => setNowMs(Date.now()), 250)
    return () => clearInterval(t)
  }, [state, idx])

  // Winner rewards — paid by the winner's own client, once, through
  // the shared capped/badge paths (both are refId-guarded).
  useEffect(() => {
    if (state !== 'finished' || !userId) return
    if (battle.data.winnerId !== userId) return
    void awardBadge(`battle:${battle.recordId}`, `Battle Champion — ${battle.data.subject}`)
    void awardXp({
      xp: XP_FOR_BATTLE_WIN,
      kind: 'battle',
      label: `Won Brain Battle Live (${battle.data.subject})`,
      refId: `battle:${battle.recordId}`,
    })
  }, [state, battle.data.winnerId, battle.recordId, battle.data.subject, userId, awardBadge, awardXp])

  async function join() {
    if (!userId) return
    const profile = profiles[0]?.data
    await playersMut.createConfirmed({
      battleId: battle.recordId,
      userId,
      displayName: profile?.displayName?.trim() || user?.name || 'Student',
      avatarConfig: profile?.avatarConfig ?? '',
    })
  }

  async function answer(choice: string) {
    if (!userId || !question || myAnswer || timeUp) return
    const ms = Math.max(0, Date.now() - battle.data.questionStartedAt)
    const correct = question.choices
      ? choice === question.answer
      : answersMatch(choice, question.answer)
    const windowMs = (battle.data.questionDurationSec || 20) * 1000
    const points = correct
      ? 100 + Math.round(50 * Math.max(0, 1 - ms / windowMs))
      : 0
    await answersMut.createConfirmed({
      battleId: battle.recordId,
      userId,
      questionIdx: idx,
      choice,
      correct: correct ? 1 : 0,
      msToAnswer: ms,
      points,
    })
  }

  async function startBattle() {
    await battlesMut.put(battle.recordId, {
      state: 'question',
      currentQuestion: 0,
      questionStartedAt: Date.now(),
    })
  }

  async function reveal() {
    await battlesMut.put(battle.recordId, { state: 'reveal' })
  }

  async function next() {
    if (idx + 1 >= questions.length) {
      const winner = standingsFor(answers)[0]
      await battlesMut.put(battle.recordId, {
        state: 'finished',
        winnerId: winner?.userId ?? '',
        questionStartedAt: 0,
      })
    } else {
      await battlesMut.put(battle.recordId, {
        state: 'question',
        currentQuestion: idx + 1,
        questionStartedAt: Date.now(),
      })
    }
  }

  const winnerRow =
    state === 'finished' ? standingsFor(answers)[0] : undefined
  const winnerPlayer = winnerRow
    ? players.find((p) => p.data.userId === winnerRow.userId)
    : undefined

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="font-semibold">⚔️ Brain Battle — {battle.data.subject}</span>
        <span className="text-muted-foreground">
          {battle.data.topic} · {questions.length} questions
        </span>
        <span className="ml-auto rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-secondary-foreground">
          {state === 'lobby'
            ? 'Lobby'
            : state === 'finished'
              ? 'Finished'
              : `Question ${idx + 1} of ${questions.length}`}
        </span>
      </div>

      {state === 'lobby' && (
        <>
          <p className="text-sm text-muted-foreground">
            {players.length} {players.length === 1 ? 'player' : 'players'} in the lobby.
            {isHost
              ? ' Start when your fighters are in — latecomers can watch but not score.'
              : ' The host starts the battle when everyone is in.'}
          </p>
          <Scoreboard players={players} answers={answers} />
          <div className="flex flex-wrap gap-2">
            {!joined && (
              <Button onClick={() => void join()}>Join the battle</Button>
            )}
            {isHost && (
              <Button onClick={() => void startBattle()} disabled={players.length === 0}>
                Start battle
              </Button>
            )}
          </div>
          {isHost && players.length === 0 && (
            <p className="text-xs text-muted-foreground">
              At least one player needs to join before you can start (you can play too —
              join first, then start).
            </p>
          )}
        </>
      )}

      {(state === 'question' || state === 'reveal') && question && (
        <>
          <div className="rounded-2xl border border-border bg-background p-4">
            <div className="flex items-center justify-between gap-2 text-xs font-medium text-muted-foreground">
              <span>
                Question {idx + 1} · {battle.data.subject}
              </span>
              {state === 'question' && (
                <span aria-live="polite" className="tabular-nums">
                  {timeUp ? "Time's up!" : `${secondsLeft}s left`}
                </span>
              )}
            </div>
            <p className="mt-2 font-medium leading-relaxed">{question.question}</p>
            {state === 'question' && (
              <>
                {question.choices ? (
                  <div className="mt-3 grid gap-2">
                    {question.choices.map((choice) => (
                      <button
                        key={choice}
                        type="button"
                        disabled={Boolean(myAnswer) || timeUp || !joined}
                        onClick={() => {
                          setPicked(choice)
                          void answer(choice)
                        }}
                        aria-pressed={picked === choice}
                        className={`min-h-11 rounded-xl border px-3 py-2 text-left text-sm transition-colors ${
                          picked === choice
                            ? 'border-primary bg-primary/10 font-medium'
                            : 'border-input bg-background hover:bg-accent disabled:opacity-60'
                        }`}
                      >
                        {choice}
                      </button>
                    ))}
                  </div>
                ) : (
                  <form
                    className="mt-3 flex gap-2"
                    onSubmit={(e) => {
                      e.preventDefault()
                      if (typed.trim()) void answer(typed.trim())
                    }}
                  >
                    <Input
                      value={typed}
                      onChange={(e) => setTyped(e.target.value)}
                      placeholder="Type your answer…"
                      aria-label="Your answer"
                      disabled={Boolean(myAnswer) || timeUp || !joined}
                    />
                    <Button type="submit" disabled={!typed.trim() || Boolean(myAnswer) || timeUp || !joined}>
                      Answer
                    </Button>
                  </form>
                )}
                <p className="mt-2 text-xs text-muted-foreground">
                  {!joined
                    ? 'You are spectating this battle — join the next one from the lobby.'
                    : myAnswer
                      ? 'Answer locked in. Speed counts, so the next one — think fast!'
                      : `${answersThisRound.length} of ${players.length} players have answered.`}
                </p>
              </>
            )}
            {state === 'reveal' && (
              <div className="mt-3 space-y-2">
                <p className="rounded-xl bg-emerald-500/10 px-3 py-2 text-sm">
                  ✅ Correct answer: <strong>{question.answer}</strong>
                  {question.explanation && (
                    <span className="block pt-1 text-muted-foreground">{question.explanation}</span>
                  )}
                </p>
                <p className="text-xs text-muted-foreground">
                  {answersThisRound.filter((a) => a.data.correct === 1).length} of{' '}
                  {answersThisRound.length} answers were right.
                  {myAnswer &&
                    (myAnswer.data.correct === 1
                      ? ` You scored ${myAnswer.data.points} points.`
                      : ' Tough one — next question!')}
                </p>
              </div>
            )}
          </div>
          <Scoreboard players={players} answers={answers} highlightIdx={0} />
          {isHost && (
            <div className="flex gap-2">
              {state === 'question' && (
                <Button onClick={() => void reveal()}>
                  Reveal answer{timeUp || answersThisRound.length >= players.length ? '' : ' (early)'}
                </Button>
              )}
              {state === 'reveal' && (
                <Button onClick={() => void next()}>
                  {idx + 1 >= questions.length ? 'Finish battle' : 'Next question'}
                </Button>
              )}
            </div>
          )}
          {!isHost && (
            <p className="text-xs text-muted-foreground">
              The host drives the rounds — hang tight between questions.
            </p>
          )}
        </>
      )}

      {state === 'finished' && (
        <>
          <p className="text-sm">
            {winnerRow ? (
              <>
                🏆 <strong>{winnerPlayer?.data.displayName?.trim() || 'A student'}</strong> wins
                with {winnerRow.points} points ({winnerRow.correct} correct)!
                {battle.data.winnerId === userId &&
                  ` That's you — ${XP_FOR_BATTLE_WIN} XP and the Battle Champion badge are yours.`}
              </>
            ) : (
              'The battle ended with no answers on the board.'
            )}
          </p>
          <Scoreboard players={players} answers={answers} highlightIdx={0} />
        </>
      )}
    </div>
  )
}

// ── Setup + shell ────────────────────────────────────────────────────

export default function BrainBattle({ room }: { room: RecordData<StudyRoom> }) {
  const { userId } = useAuth()
  const uid = userId ?? '__none__'
  const { isHost } = useRoomHost(room)
  const skill = useGiaSkillChat()

  const { records: battles } = useQuery<Battle>('battles', {
    where: { roomId: room.recordId },
    orderBy: 'createdAt',
    orderDir: 'desc',
    limit: 10,
  })
  const { records: mySets } = useQuery<PracticeSet>('practice-sets', {
    where: { userId: uid },
    orderBy: 'createdAt',
    orderDir: 'desc',
    limit: 30,
  })
  const battlesMut = useMutations<Battle>('battles')

  const [chosenSetId, setChosenSetId] = useState('')
  const [seconds, setSeconds] = useState(20)
  const [generating, setGenerating] = useState(false)
  const [generatedSetId, setGeneratedSetId] = useState('')
  const [dismissedFinishedId, setDismissedFinishedId] = useState('')
  const [createError, setCreateError] = useState<string | null>(null)
  const baselineSetIds = useRef<Set<string>>(new Set())

  const active = battles.find((b) => b.data.state !== 'finished')
  const latestFinished = battles.find((b) => b.data.state === 'finished')
  const showFinished =
    !active && latestFinished && latestFinished.recordId !== dismissedFinishedId

  // Adopt a Gia-generated set when it lands (same watch pattern as the
  // Practice studio).
  useEffect(() => {
    if (!generating) return
    const fresh = mySets.find((s) => !baselineSetIds.current.has(s.recordId))
    if (fresh) {
      setGenerating(false)
      setGeneratedSetId(fresh.recordId)
      setChosenSetId(fresh.recordId)
    }
  }, [generating, mySets])

  function generateWithGia() {
    baselineSetIds.current = new Set(mySets.map((s) => s.recordId))
    setGeneratedSetId('')
    setGenerating(true)
    void skill.send(
      practiceSetPrompt({
        subject: room.data.subject,
        topic: room.data.topic?.trim() || 'General revision',
        difficulty: 'mixed',
        count: 8,
      }),
    )
  }

  async function createBattle() {
    // Anti-spam guard (Phase 6): at most 2 new battles a minute.
    const limit = hitRateLimit('battleCreate')
    if (!limit.allowed) {
      setCreateError(
        `You're starting battles very fast — wait about ${limit.retryAfterSec}s and try again.`,
      )
      return
    }
    setCreateError(null)
    const set = mySets.find((s) => s.recordId === chosenSetId)
    if (!set) return
    const questions = parsePracticeQuestions(set.data.questionsJson)
    if (questions.length === 0) return
    await battlesMut.createConfirmed({
      roomId: room.recordId,
      setId: set.recordId,
      subject: set.data.subject,
      topic: set.data.topic,
      questionsJson: JSON.stringify(questions),
      state: 'lobby',
      currentQuestion: -1,
      questionStartedAt: 0,
      questionDurationSec: seconds,
      winnerId: '',
    })
  }

  if (active) return <BattlePlay room={room} battle={active} />
  if (showFinished && latestFinished) {
    return (
      <div className="space-y-3">
        <BattlePlay room={room} battle={latestFinished} />
        {isHost && (
          <Button variant="outline" onClick={() => setDismissedFinishedId(latestFinished.recordId)}>
            Set up a new battle
          </Button>
        )}
      </div>
    )
  }

  if (!isHost) {
    return (
      <p className="text-sm leading-relaxed text-muted-foreground">
        No battle running right now. When the room's host sets one up — questions on{' '}
        {room.data.subject}, everyone answering against the clock — it appears here
        live. Battles are a great way to end a study session.
      </p>
    )
  }

  const roomSets = mySets.filter((s) => s.data.subject === room.data.subject)
  const otherSets = mySets.filter((s) => s.data.subject !== room.data.subject)
  const chosenSet = mySets.find((s) => s.recordId === chosenSetId)
  const chosenCount = chosenSet ? parsePracticeQuestions(chosenSet.data.questionsJson).length : 0

  return (
    <div className="space-y-4">
      <p className="text-sm leading-relaxed text-muted-foreground">
        You're the host. Pick a question set, open the lobby, and your room battles
        through it together — fastest correct answers score most.
      </p>
      <div className="space-y-1.5">
        <Label htmlFor="battle-set">Question set</Label>
        <select
          id="battle-set"
          value={chosenSetId}
          onChange={(e) => setChosenSetId(e.target.value)}
          className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <option value="">Choose one of your saved practice sets…</option>
          {roomSets.length > 0 && (
            <optgroup label={`Your ${room.data.subject} sets`}>
              {roomSets.map((s) => (
                <option key={s.recordId} value={s.recordId}>
                  {s.data.topic} ({parsePracticeQuestions(s.data.questionsJson).length} questions)
                </option>
              ))}
            </optgroup>
          )}
          {otherSets.length > 0 && (
            <optgroup label="Your other sets">
              {otherSets.map((s) => (
                <option key={s.recordId} value={s.recordId}>
                  {s.data.subject} · {s.data.topic} ({parsePracticeQuestions(s.data.questionsJson).length} questions)
                </option>
              ))}
            </optgroup>
          )}
        </select>
        {mySets.length === 0 && (
          <p className="text-xs text-muted-foreground">
            You have no saved sets yet — generate one with Gia below, or build one in
            the Practice studio.
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" onClick={generateWithGia} disabled={generating || skill.isLoading}>
          {generating ? 'Gia is writing questions…' : `Generate a fresh set with Gia`}
        </Button>
        {generatedSetId && !generating && (
          <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
            Fresh set saved and selected ✓
          </span>
        )}
        {skill.error && (
          <span className="text-xs text-destructive">Gia couldn't be reached — try again.</span>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="battle-seconds">Seconds per question</Label>
          <select
            id="battle-seconds"
            value={seconds}
            onChange={(e) => setSeconds(Number(e.target.value))}
            className="h-10 rounded-lg border border-input bg-background px-3 text-sm shadow-sm"
          >
            {QUESTION_SECONDS.map((s) => (
              <option key={s} value={s}>
                {s}s
              </option>
            ))}
          </select>
        </div>
        <Button
          className="mt-auto"
          onClick={() => void createBattle()}
          disabled={!chosenSet || chosenCount === 0}
        >
          Open battle lobby{chosenCount > 0 ? ` (${chosenCount} questions)` : ''}
        </Button>
      </div>
      {createError && (
        <p role="alert" className="text-sm text-destructive">
          {createError}
        </p>
      )}
    </div>
  )
}
