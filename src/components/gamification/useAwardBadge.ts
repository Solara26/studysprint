/**
 * Badge awarding (Phase 5) — the one write path for `badges` records.
 *
 * `awardBadge(badgeId, label)` creates the badge record if the student
 * doesn't already hold it, plus a kind:'badge' activity event (0 XP —
 * badges are honours, not an XP source) so the dashboard feed shows
 * the moment. Idempotent three ways: the badges query, a per-session
 * attempted set, and the activity refId guard (`badge:<badgeId>`).
 *
 * `useBadgeEngine` additionally evaluates the static badge rules from
 * lib/badges.ts against the student's real records and awards whatever
 * they've earned but don't hold yet. Mount it on the dashboard (and
 * the leaderboard page) — evaluation is cheap and self-limiting.
 */

import { useCallback, useEffect, useRef } from 'react'
import { useAuth, useMutations, useQuery } from 'deepspace'
import type { EarnedBadge } from '../../schemas/gamification-schema'
import type { ActivityEvent } from '../../schemas/activity-schema'
import type { StudentProgress } from '../../schemas/progress-schema'
import type { PracticeAttempt, TeachSession } from '../../schemas/gia-schema'
import { evaluateBadges } from '../../lib/badges'

export function useAwardBadge() {
  const { userId } = useAuth()
  const uid = userId ?? '__none__'
  const { records: myBadges } = useQuery<EarnedBadge>('badges', {
    where: { userId: uid },
    limit: 300,
  })
  const badgesMut = useMutations<EarnedBadge>('badges')
  const activityMut = useMutations<ActivityEvent>('activity')

  const liveRef = useRef({ myBadges })
  liveRef.current = { myBadges }
  const attempted = useRef<Set<string>>(new Set())

  const awardBadge = useCallback(
    async (badgeId: string, label: string): Promise<boolean> => {
      if (!userId) return false
      if (attempted.current.has(badgeId)) return false
      if (liveRef.current.myBadges.some((b) => b.data.badgeId === badgeId)) return false
      attempted.current.add(badgeId)
      try {
        await badgesMut.createConfirmed({ userId, badgeId, label })
        await activityMut.createConfirmed({
          userId,
          kind: 'badge',
          label: `Earned the ${label} badge`,
          xpAwarded: 0,
          minutes: 0,
          refId: `badge:${badgeId}`,
        })
        return true
      } catch {
        return false
      }
    },
    // Mutations and auth are stable; live data is read through liveRef.
    [userId],
  )

  return { awardBadge, myBadges }
}

/** Evaluate the static badge rules and award anything newly earned. */
export function useBadgeEngine() {
  const { userId } = useAuth()
  const uid = userId ?? '__none__'
  const { awardBadge, myBadges } = useAwardBadge()
  const { records: progressRows } = useQuery<StudentProgress>('progress', {
    where: { userId: uid },
  })
  const { records: attempts } = useQuery<PracticeAttempt>('practice-attempts', {
    where: { userId: uid },
    limit: 200,
  })
  const { records: teachSessions } = useQuery<TeachSession>('teach-sessions', {
    where: { userId: uid },
    limit: 50,
  })
  const { records: activity } = useQuery<ActivityEvent>('activity', {
    where: { userId: uid },
    limit: 500,
  })

  const heldRef = useRef<Set<string>>(new Set())
  heldRef.current = new Set(myBadges.map((b) => b.data.badgeId))

  useEffect(() => {
    if (!userId) return
    const earned = evaluateBadges({
      progress: progressRows[0]?.data ?? null,
      attempts: attempts.map((a) => a.data),
      teachSessions: teachSessions.map((s) => s.data),
      activity: activity.map((a) => a.data),
    })
    for (const def of earned) {
      if (!heldRef.current.has(def.id)) {
        void awardBadge(def.id, def.name)
      }
    }
  }, [userId, progressRows, attempts, teachSessions, activity, awardBadge])

  return { myBadges }
}
