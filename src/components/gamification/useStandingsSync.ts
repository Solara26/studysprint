/**
 * Weekly leaderboard sync (Phase 5).
 *
 * The leaderboard reads the public `standings` collection because
 * `profiles`/`progress` are private by design. A student's own client
 * keeps their standings row honest: when they've opted in
 * (profiles.leaderboardOptIn = 1), this hook recomputes their current
 * week's XP + study minutes from their own `activity` and upserts the
 * row (display name + avatar snapshot included). When they're not
 * opted in, any row of theirs for the week is removed — opting out
 * takes you off the board.
 *
 * Mount it anywhere the student lands often (dashboard, leaderboard);
 * a signature ref keeps it from writing when nothing changed.
 */

import { useEffect, useRef } from 'react'
import { useAuth, useMutations, useQuery } from 'deepspace'
import type { StudentProfile } from '../../schemas/profiles-schema'
import type { ActivityEvent } from '../../schemas/activity-schema'
import type { Standing } from '../../schemas/gamification-schema'
import { currentWeekKey, isInWeek } from '../../lib/xp'

export function useStandingsSync() {
  const { userId } = useAuth()
  const uid = userId ?? '__none__'
  const weekKey = currentWeekKey()

  const { records: profiles } = useQuery<StudentProfile>('profiles', {
    where: { userId: uid },
  })
  const { records: activity } = useQuery<ActivityEvent>('activity', {
    where: { userId: uid },
    limit: 500,
  })
  const { records: standings } = useQuery<Standing>('standings', {
    where: { weekKey },
    limit: 200,
  })
  const standingsMut = useMutations<Standing>('standings')

  const syncedSig = useRef('')

  useEffect(() => {
    if (!userId) return
    const profile = profiles[0]?.data
    if (!profile) return
    const myRow = standings.find((s) => s.data.userId === userId)
    const optedIn = profile.leaderboardOptIn === 1

    if (!optedIn) {
      if (myRow && syncedSig.current !== `out:${myRow.recordId}`) {
        syncedSig.current = `out:${myRow.recordId}`
        void standingsMut.remove(myRow.recordId).catch(() => {})
      }
      return
    }

    const weekEvents = activity.filter((a) => isInWeek(a.createdAt, weekKey))
    const xp = weekEvents.reduce((sum, a) => sum + (a.data.xpAwarded || 0), 0)
    const minutes = weekEvents.reduce((sum, a) => sum + (a.data.minutes || 0), 0)
    const displayName = profile.displayName?.trim() || 'Student'
    const avatarConfig = profile.avatarConfig ?? ''
    const sig = `${weekKey}:${xp}:${minutes}:${displayName}:${avatarConfig}`
    if (syncedSig.current === sig) return

    const row: Standing = {
      userId,
      weekKey,
      displayName,
      avatarConfig,
      xp,
      minutes,
    }
    syncedSig.current = sig
    void (async () => {
      try {
        if (myRow) {
          const d = myRow.data
          if (
            d.xp !== xp ||
            d.minutes !== minutes ||
            d.displayName !== displayName ||
            d.avatarConfig !== avatarConfig
          ) {
            await standingsMut.put(myRow.recordId, row)
          }
        } else {
          await standingsMut.createConfirmed(row)
        }
      } catch {
        // Next mount/refresh retries — the signature only sticks on
        // the values we attempted; a failed write re-syncs when any
        // input changes again.
      }
    })()
  }, [userId, profiles, activity, standings, weekKey])
}
