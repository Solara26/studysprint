/**
 * Award XP for a Gia activity (practice run, teach-back, challenge,
 * battle win) — the shared award path. Bookkeeping matches Phase 2's
 * sprint completion, minus the sprint counters: an append-only
 * `activity` event whose `refId` is the idempotency guard (the event
 * existing means "already paid"), plus the matching `progress`
 * totals/streak update.
 *
 * Phase 5: the amount actually paid is clamped by the daily caps in
 * lib/xp.ts (per-kind + total). When the caps are exhausted the event
 * is still recorded — with xpAwarded 0 — so the completion, its study
 * minutes and the idempotency guard all stand; only the XP stops.
 */

import { useCallback, useRef } from 'react'
import { useAuth, useMutations, useQuery } from 'deepspace'
import type { ActivityEvent } from '../../schemas/activity-schema'
import { levelForXp, type StudentProgress } from '../../schemas/progress-schema'
import { daysBetween, todayISO } from '../../lib/rooms'
import { clampXpAward } from '../../lib/xp'

export function useAwardXp() {
  const { userId } = useAuth()
  const uid = userId ?? '__none__'
  const { records: myActivity } = useQuery<ActivityEvent>('activity', {
    where: { userId: uid },
    limit: 500,
  })
  const { records: myProgressRows } = useQuery<StudentProgress>('progress', {
    where: { userId: uid },
  })
  const activityMut = useMutations<ActivityEvent>('activity')
  const progressMut = useMutations<StudentProgress>('progress')

  const liveRef = useRef({ myActivity, myProgressRows })
  liveRef.current = { myActivity, myProgressRows }
  const attempted = useRef<Set<string>>(new Set())

  const awardXp = useCallback(
    async (args: {
      xp: number
      kind: string
      label: string
      refId: string
      minutes?: number
    }): Promise<boolean> => {
      if (!userId || args.xp <= 0) return false
      if (attempted.current.has(args.refId)) return false
      const { myActivity: liveActivity, myProgressRows: liveProgress } = liveRef.current
      if (liveActivity.some((a) => a.data.refId === args.refId)) return false
      attempted.current.add(args.refId)

      const minutes = args.minutes ?? 0
      const today = todayISO()
      // Daily caps (lib/xp.ts): re-running saved sets, teach-backs or
      // battles past the cap still records the activity — it just
      // stops paying XP for the day.
      const paidXp = clampXpAward(liveActivity, args.kind, args.xp, today)
      try {
        await activityMut.createConfirmed({
          userId,
          kind: args.kind,
          label: args.label,
          xpAwarded: paidXp,
          minutes,
          refId: args.refId,
        })
        const row = liveProgress[0] ?? null
        const base: StudentProgress = row?.data ?? {
          userId,
          xp: 0,
          level: 1,
          streakDays: 0,
          lastStudyDate: '',
          totalSprints: 0,
          totalMinutes: 0,
          dailyGoalMinutes: 25,
        }
        let streakDays = base.streakDays || 0
        if (base.lastStudyDate === today) {
          streakDays = Math.max(1, streakDays)
        } else if (base.lastStudyDate && daysBetween(base.lastStudyDate, today) === 1) {
          streakDays += 1
        } else {
          streakDays = 1
        }
        const xp = (base.xp || 0) + paidXp
        const updated: StudentProgress = {
          ...base,
          xp,
          level: levelForXp(xp),
          streakDays,
          lastStudyDate: today,
          totalMinutes: (base.totalMinutes || 0) + minutes,
        }
        if (row) await progressMut.put(row.recordId, updated)
        else await progressMut.createConfirmed(updated)
        return true
      } catch {
        // Sync reconciles; the dashboard reads the same records.
        return false
      }
    },
    // Mutations and auth are stable for the life of the page; live data
    // is read through liveRef so the callback never goes stale.
    [userId],
  )

  return { awardXp }
}
