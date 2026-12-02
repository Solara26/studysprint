/**
 * Today's challenge card for the landing page.
 *
 * The challenge rotates by calendar date, but the landing page is
 * prerendered at build time — picking the challenge during render would
 * bake in the build date and mismatch on hydration. So the card renders
 * a stable shell first and fills in today's challenge right after mount.
 */

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Trophy } from 'lucide-react'
import { challengeForDate, type Challenge } from '../../lib/challenges'

export default function DailyChallengeCard() {
  const [challenge, setChallenge] = useState<Challenge | null>(null)

  useEffect(() => {
    setChallenge(challengeForDate(new Date()))
  }, [])

  return (
    <section
      aria-label="Daily challenge"
      className="flex h-full flex-col rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-card)]"
    >
      <div className="flex items-center gap-2">
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-accent text-accent-foreground">
          <Trophy className="h-4 w-4" aria-hidden />
        </span>
        <h2 className="font-semibold">Today's challenge</h2>
        {challenge && (
          <span className="ml-auto rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-secondary-foreground">
            {challenge.xp} XP · ~{challenge.minutes} min
          </span>
        )}
      </div>
      {challenge ? (
        <>
          <h3 className="mt-4 text-xl font-bold tracking-tight">{challenge.title}</h3>
          <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
            {challenge.prompt}
          </p>
        </>
      ) : (
        <div aria-hidden className="mt-4 flex-1 space-y-3">
          <div className="h-6 w-2/3 animate-pulse rounded-md bg-muted" />
          <div className="h-4 w-full animate-pulse rounded-md bg-muted" />
          <div className="h-4 w-5/6 animate-pulse rounded-md bg-muted" />
        </div>
      )}
      <Link
        to="/home"
        className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-primary underline"
      >
        Complete it from your dashboard — XP included
      </Link>
    </section>
  )
}
