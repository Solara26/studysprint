/**
 * Global Study Relay (Phase 5) — one week, one planet, one target.
 *
 * Students everywhere contribute the study minutes they really bank
 * toward a shared weekly goal (6,000 minutes). Contributions sync
 * from each student's own `activity` into their `relay-events` row
 * for the week — minutes, sprint count and practice count, nothing
 * invented — and the board totals them by coarse self-selected
 * region (Caribbean / New York / Other; no precise location exists
 * anywhere in this feature). When the world hits the target,
 * everyone who contributed that week earns the Relay Champion badge.
 * The relay resets every Monday.
 */

import { useEffect, useMemo, useRef } from 'react'
import { Link } from 'react-router-dom'
import { useAuth, useMutations, useQuery } from 'deepspace'
import { Globe2 } from 'lucide-react'
import type { StudentProfile } from '../../../schemas/profiles-schema'
import type { ActivityEvent } from '../../../schemas/activity-schema'
import type { PracticeAttempt } from '../../../schemas/gia-schema'
import type { RelayContribution } from '../../../schemas/gamification-schema'
import { currentWeekKey, isInWeek } from '../../../lib/xp'
import {
  RELAY_REGIONS,
  RELAY_WEEKLY_TARGET_MINUTES,
  isRelayRegion,
  suggestRelayRegion,
} from '../../../lib/relay'
import { useAwardBadge } from '../../../components/gamification/useAwardBadge'
import { Button } from '../../../components/ui'

export default function RelayPage() {
  const { userId } = useAuth()
  const uid = userId ?? '__none__'
  const weekKey = currentWeekKey()
  const { awardBadge } = useAwardBadge()

  const { records: profiles } = useQuery<StudentProfile>('profiles', {
    where: { userId: uid },
  })
  const { records: activity } = useQuery<ActivityEvent>('activity', {
    where: { userId: uid },
    limit: 500,
  })
  const { records: attempts } = useQuery<PracticeAttempt>('practice-attempts', {
    where: { userId: uid },
    limit: 200,
  })
  const { records: contributions, status } = useQuery<RelayContribution>('relay-events', {
    where: { weekKey },
    limit: 500,
  })
  const profilesMut = useMutations<StudentProfile>('profiles')
  const relayMut = useMutations<RelayContribution>('relay-events')

  const profileRecord = profiles[0] ?? null
  const profile = profileRecord?.data ?? null
  const region = isRelayRegion(profile?.relayRegion) ? profile.relayRegion : null

  // ── Sync my real activity into my relay row ──────────────────────
  const myTotals = useMemo(() => {
    const weekActivity = activity.filter((a) => isInWeek(a.createdAt, weekKey))
    return {
      minutes: weekActivity.reduce((sum, a) => sum + (a.data.minutes || 0), 0),
      sprintCount: weekActivity.filter((a) => a.data.kind === 'sprint').length,
      practiceCount: attempts.filter((a) => isInWeek(a.createdAt, weekKey)).length,
    }
  }, [activity, attempts, weekKey])

  const syncedSig = useRef('')
  useEffect(() => {
    if (!userId || !profile || !region) return
    const { minutes, sprintCount, practiceCount } = myTotals
    const myRow = contributions.find((c) => c.data.userId === userId)
    if (minutes <= 0 && !myRow) return
    const displayName = profile.displayName?.trim() || 'Student'
    const sig = `${weekKey}:${region}:${minutes}:${sprintCount}:${practiceCount}:${displayName}`
    if (syncedSig.current === sig) return
    syncedSig.current = sig
    const row: RelayContribution = {
      userId,
      weekKey,
      region,
      displayName,
      minutes,
      sprintCount,
      practiceCount,
    }
    void (async () => {
      try {
        if (myRow) await relayMut.put(myRow.recordId, row)
        else await relayMut.createConfirmed(row)
      } catch {
        // Retried on the next change of any input.
      }
    })()
  }, [userId, profile, region, myTotals, contributions, weekKey])

  // ── The board ────────────────────────────────────────────────────
  const byRegion = useMemo(() => {
    const map = new Map<string, { minutes: number; students: number }>()
    for (const c of contributions) {
      const key = isRelayRegion(c.data.region) ? c.data.region : 'Other'
      const agg = map.get(key) ?? { minutes: 0, students: 0 }
      agg.minutes += c.data.minutes || 0
      agg.students += 1
      map.set(key, agg)
    }
    return RELAY_REGIONS.map((r) => ({
      region: r,
      minutes: map.get(r)?.minutes ?? 0,
      students: map.get(r)?.students ?? 0,
    })).sort((a, b) => b.minutes - a.minutes)
  }, [contributions])

  const totalMinutes = byRegion.reduce((sum, r) => sum + r.minutes, 0)
  const totalStudents = contributions.length
  const targetMet = totalMinutes >= RELAY_WEEKLY_TARGET_MINUTES
  const totalPct = Math.min(100, Math.round((totalMinutes / RELAY_WEEKLY_TARGET_MINUTES) * 100))
  const myRow = contributions.find((c) => c.data.userId === userId)

  // Relay Champion: the world hit the target and I contributed.
  useEffect(() => {
    if (targetMet && myRow && (myRow.data.minutes || 0) > 0) {
      void awardBadge(`relay:${weekKey}`, 'Relay Champion')
    }
  }, [targetMet, myRow, awardBadge, weekKey])

  async function pickRegion(next: string) {
    if (!profileRecord) return
    await profilesMut.put(profileRecord.recordId, { relayRegion: next })
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6">
      <header>
        <h1 className="flex items-center gap-2 text-3xl font-bold tracking-tight">
          <Globe2 className="h-7 w-7 text-primary" aria-hidden /> Global Study Relay
        </h1>
        <p className="mt-1 max-w-2xl text-muted-foreground">
          One shared target for every StudySprint student on Earth:{' '}
          <strong className="text-foreground">
            {RELAY_WEEKLY_TARGET_MINUTES.toLocaleString()} study minutes this week
          </strong>
          . Every real sprint and practice run you finish adds your minutes to your
          region's leg. Hit the target together and every contributor earns the Relay
          Champion badge.
        </p>
      </header>

      <section
        aria-label="World progress"
        className="mt-6 rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-card)]"
      >
        <div className="flex flex-wrap items-baseline gap-x-3">
          <p className="text-3xl font-bold tabular-nums">
            {totalMinutes.toLocaleString()}
            <span className="text-base font-medium text-muted-foreground">
              {' '}
              / {RELAY_WEEKLY_TARGET_MINUTES.toLocaleString()} min
            </span>
          </p>
          <p className="text-sm text-muted-foreground">
            {totalStudents} {totalStudents === 1 ? 'student' : 'students'} contributing · week
            of {weekKey}
          </p>
          {targetMet && (
            <p className="w-full pt-1 font-medium text-emerald-600 dark:text-emerald-400">
              🌍 Target smashed! Every contributor this week earns the Relay Champion badge.
            </p>
          )}
        </div>
        <div className="mt-3 h-3 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-emerald-500 transition-[width] duration-500"
            style={{ width: `${totalPct}%` }}
          />
        </div>
        <div className="mt-5 space-y-3">
          {byRegion.map((r) => (
            <div key={r.region}>
              <div className="flex items-baseline justify-between text-sm">
                <span className="font-medium">{r.region}</span>
                <span className="tabular-nums text-muted-foreground">
                  {r.minutes.toLocaleString()} min · {r.students}{' '}
                  {r.students === 1 ? 'student' : 'students'}
                </span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-violet-500 transition-[width] duration-500"
                  style={{
                    width: `${Math.min(100, Math.round((r.minutes / Math.max(1, totalMinutes)) * 100))}%`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
        {status === 'ready' && contributions.length === 0 && (
          <p className="mt-4 text-sm text-muted-foreground">
            No minutes on the board yet this week — the first sprint of the week starts
            the relay. It could be yours.
          </p>
        )}
      </section>

      <section
        aria-label="Your relay contribution"
        className="mt-6 rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-card)]"
      >
        <h2 className="font-semibold">Your leg of the relay</h2>
        {!profile ? (
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Set up your study profile on the{' '}
            <Link to="/home" className="font-medium text-primary underline">
              dashboard
            </Link>{' '}
            first — the relay needs to know which region your minutes belong to.
          </p>
        ) : !region ? (
          <div className="mt-2 space-y-3">
            <p className="text-sm leading-relaxed text-muted-foreground">
              Pick the region your minutes count for. It's a coarse label on purpose —
              StudySprint never collects or stores your precise location.
              {profile.region && (
                <>
                  {' '}
                  Based on your profile ("{profile.region}"), we'd suggest{' '}
                  <strong className="text-foreground">{suggestRelayRegion(profile.region)}</strong>.
                </>
              )}
            </p>
            <div className="flex flex-wrap gap-2">
              {RELAY_REGIONS.map((r) => (
                <Button key={r} variant="outline" onClick={() => void pickRegion(r)}>
                  {r}
                </Button>
              ))}
            </div>
          </div>
        ) : (
          <div className="mt-2 space-y-2 text-sm leading-relaxed">
            <p>
              You're running for <strong>{region}</strong>. This week you've added{' '}
              <strong>{myTotals.minutes} minutes</strong> ({myTotals.sprintCount} sprints,{' '}
              {myTotals.practiceCount} practice runs) — they land on the board above
              automatically as you study.
            </p>
            <div className="flex flex-wrap gap-2">
              {RELAY_REGIONS.filter((r) => r !== region).map((r) => (
                <Button key={r} variant="ghost" size="sm" onClick={() => void pickRegion(r)}>
                  Switch to {r}
                </Button>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
