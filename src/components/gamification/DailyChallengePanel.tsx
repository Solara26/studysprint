/**
 * Today's challenge, completable (Phase 5) — the dashboard version of
 * the Phase 1 landing card.
 *
 * Flow: the challenge names a real action (teach Gia, sit a timed run,
 * study in a room). The panel checks today's real records — activity,
 * practice attempts, teach sessions — for the proof the challenge
 * asks for (see ChallengeProof in lib/challenges.ts). Once the proof
 * exists, "Claim XP" pays the challenge's XP once for the day through
 * the shared capped award path (refId `challenge:<date>:<id>` — the
 * award's activity event IS the completion record).
 */

import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth, useQuery } from 'deepspace'
import { ArrowRight, CheckCircle2, Trophy } from 'lucide-react'
import type { ActivityEvent } from '../../schemas/activity-schema'
import type { PracticeAttempt, TeachSession } from '../../schemas/gia-schema'
import { challengeForDate, type Challenge } from '../../lib/challenges'
import { todayISO } from '../../lib/rooms'
import { useAwardXp } from '../gia/useAwardXp'
import { Button } from '../ui'

function proofMet(
  challenge: Challenge,
  activity: { createdAt: string; data: ActivityEvent }[],
  attempts: { createdAt: string; data: PracticeAttempt }[],
  teachSessions: { createdAt: string }[],
  today: string,
): boolean {
  const todayAttempts = attempts.filter((a) => a.createdAt.slice(0, 10) === today)
  switch (challenge.proof) {
    case 'teach':
      return teachSessions.some((s) => s.createdAt.slice(0, 10) === today)
    case 'timed':
      return todayAttempts.some((a) => a.data.timed === 1)
    case 'practice':
      return todayAttempts.length > 0
    case 'any-study':
      return (
        activity.some(
          (a) =>
            a.createdAt.slice(0, 10) === today &&
            ['sprint', 'quiz', 'teach'].includes(a.data.kind),
        ) || todayAttempts.length > 0
      )
  }
}

export default function DailyChallengePanel() {
  const { userId } = useAuth()
  const uid = userId ?? '__none__'
  const { awardXp } = useAwardXp()
  const [claiming, setClaiming] = useState(false)

  const today = todayISO()
  const challenge = challengeForDate(new Date())
  const refId = `challenge:${today}:${challenge.id}`

  const { records: activity } = useQuery<ActivityEvent>('activity', {
    where: { userId: uid },
    limit: 100,
  })
  const { records: attempts } = useQuery<PracticeAttempt>('practice-attempts', {
    where: { userId: uid },
    orderBy: 'createdAt',
    orderDir: 'desc',
    limit: 30,
  })
  const { records: teachSessions } = useQuery<TeachSession>('teach-sessions', {
    where: { userId: uid },
    orderBy: 'createdAt',
    orderDir: 'desc',
    limit: 10,
  })

  const claimed = activity.some((a) => a.data.refId === refId)
  const ready = !claimed && proofMet(challenge, activity, attempts, teachSessions, today)

  async function claim() {
    setClaiming(true)
    try {
      await awardXp({
        xp: challenge.xp,
        kind: 'challenge',
        label: `Completed today's challenge: ${challenge.title}`,
        refId,
        minutes: challenge.minutes,
      })
    } finally {
      setClaiming(false)
    }
  }

  return (
    <section
      aria-label="Daily challenge"
      className="flex flex-col rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-card)]"
    >
      <h2 className="flex items-center gap-2 font-semibold">
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-accent text-accent-foreground">
          <Trophy className="h-4 w-4" aria-hidden />
        </span>
        Today's challenge
      </h2>
      <h3 className="mt-3 font-bold">{challenge.title}</h3>
      <p className="mt-1.5 flex-1 text-sm leading-relaxed text-muted-foreground">
        {challenge.prompt}
      </p>
      <p className="mt-3 text-xs font-medium text-muted-foreground">
        Worth {challenge.xp} XP · about {challenge.minutes} minutes
      </p>
      {claimed ? (
        <p className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="h-4 w-4" aria-hidden /> Done — XP banked. New challenge tomorrow!
        </p>
      ) : ready ? (
        <Button className="mt-3 self-start" onClick={() => void claim()} disabled={claiming}>
          {claiming ? 'Claiming…' : `Claim ${challenge.xp} XP`}
        </Button>
      ) : (
        <Link
          to={challenge.href}
          className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-primary underline"
        >
          {challenge.cta}
          <ArrowRight className="h-3.5 w-3.5" aria-hidden />
        </Link>
      )}
    </section>
  )
}
