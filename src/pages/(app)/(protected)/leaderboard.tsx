/**
 * Weekly leaderboard (Phase 5) — this week's XP race, Monday to Sunday.
 *
 * Privacy first: the board reads the public `standings` collection,
 * and a student only appears after opting in here (which flips
 * profiles.leaderboardOptIn and lets their own client publish a
 * standings row — see useStandingsSync). Names are display names,
 * faces are avatars; no emails, no profiles, nothing else is exposed.
 * Opting out removes the row. The board resets every Monday.
 */

import { Link } from 'react-router-dom'
import { useAuth, useMutations, useQuery } from 'deepspace'
import { Trophy } from 'lucide-react'
import type { StudentProfile } from '../../../schemas/profiles-schema'
import type { Standing } from '../../../schemas/gamification-schema'
import { currentWeekKey } from '../../../lib/xp'
import { parseAvatarConfig } from '../../../lib/avatar'
import AvatarView from '../../../components/gamification/AvatarView'
import { useStandingsSync } from '../../../components/gamification/useStandingsSync'
import { Button } from '../../../components/ui'

export default function LeaderboardPage() {
  const { userId } = useAuth()
  const uid = userId ?? '__none__'
  const weekKey = currentWeekKey()
  useStandingsSync()

  const { records: profiles } = useQuery<StudentProfile>('profiles', {
    where: { userId: uid },
  })
  const { records: standings, status } = useQuery<Standing>('standings', {
    where: { weekKey },
    limit: 200,
  })
  const profilesMut = useMutations<StudentProfile>('profiles')

  const profileRecord = profiles[0] ?? null
  const profile = profileRecord?.data ?? null
  const optedIn = profile?.leaderboardOptIn === 1
  const board = [...standings].sort(
    (a, b) => (b.data.xp || 0) - (a.data.xp || 0) || (b.data.minutes || 0) - (a.data.minutes || 0),
  )

  async function setOptIn(next: boolean) {
    if (!profileRecord) return
    await profilesMut.put(profileRecord.recordId, { leaderboardOptIn: next ? 1 : 0 })
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6">
      <header>
        <h1 className="flex items-center gap-2 text-3xl font-bold tracking-tight">
          <Trophy className="h-7 w-7 text-primary" aria-hidden /> Weekly leaderboard
        </h1>
        <p className="mt-1 text-muted-foreground">
          XP earned this week (Monday–Sunday) by students who chose to appear.
          Daily XP caps keep the race honest — nobody can farm their way up.
        </p>
      </header>

      <section className="mt-6 rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-card)]">
        {profile ? (
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm leading-relaxed">
              {optedIn ? (
                <>
                  You're <strong>on the board</strong> as{' '}
                  <strong>{profile.displayName?.trim() || 'Student'}</strong> — your XP and
                  minutes update as you study.
                </>
              ) : (
                <>
                  You're <strong>not on the board</strong>. Opt in to race under your display
                  name and avatar — nothing else about you is shown.
                </>
              )}
            </p>
            <Button
              variant={optedIn ? 'outline' : 'default'}
              size="sm"
              className="ml-auto"
              onClick={() => void setOptIn(!optedIn)}
            >
              {optedIn ? 'Leave the board' : 'Join the board'}
            </Button>
          </div>
        ) : (
          <p className="text-sm leading-relaxed text-muted-foreground">
            Set up your study profile on the{' '}
            <Link to="/home" className="font-medium text-primary underline">
              dashboard
            </Link>{' '}
            first — the board shows your display name and avatar, both of which live there.
          </p>
        )}
      </section>

      <section aria-label="This week's standings" className="mt-6">
        {status === 'loading' ? (
          <p className="text-sm text-muted-foreground">Loading the board…</p>
        ) : board.length === 0 ? (
          <div className="rounded-3xl border border-border bg-card p-8 text-center shadow-[var(--shadow-card)]">
            <p className="font-medium">The board is empty — for now</p>
            <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
              Nobody has opted in this week yet. Be the first name up here: opt in
              above, finish a sprint or a practice run, and you set the pace.
            </p>
          </div>
        ) : (
          <ol className="space-y-2">
            {board.map((row, i) => {
              const mine = row.data.userId === userId
              return (
                <li
                  key={row.recordId}
                  className={`flex items-center gap-3 rounded-2xl border px-4 py-3 shadow-[var(--shadow-card)] ${
                    mine ? 'border-primary bg-primary/5' : 'border-border bg-card'
                  }`}
                >
                  <span className="w-8 text-center text-lg font-bold tabular-nums">
                    {i + 1}
                  </span>
                  <AvatarView config={parseAvatarConfig(row.data.avatarConfig)} size={40} />
                  <span className="min-w-0 flex-1 truncate font-medium">
                    {row.data.displayName?.trim() || 'Student'}
                    {mine && <span className="text-muted-foreground"> (you)</span>}
                  </span>
                  <span className="text-sm tabular-nums text-muted-foreground">
                    {row.data.minutes || 0} min
                  </span>
                  <span className="w-20 text-right font-bold tabular-nums">
                    {row.data.xp || 0} XP
                  </span>
                </li>
              )
            })}
          </ol>
        )}
        <p className="mt-4 text-xs text-muted-foreground">
          Week of {weekKey} (UTC). The board resets every Monday — last week's
          glory is this week's motivation.
        </p>
      </section>
    </div>
  )
}
