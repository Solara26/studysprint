/**
 * XP / level / streak / daily-goal card.
 *
 * Everything shown is read from the student's real `progress` record and
 * today's `activity` minutes. A brand-new student honestly sees zeros —
 * XP and streaks start accruing when Phase 2 session summaries land.
 */

import { Flame, Target, Zap } from 'lucide-react'
import { levelForXp, XP_PER_LEVEL, type StudentProgress } from '../../schemas/progress-schema'

export default function ProgressCard({
  progress,
  todayMinutes,
}: {
  progress: StudentProgress | null
  todayMinutes: number
}) {
  const xp = progress?.xp ?? 0
  const level = levelForXp(xp)
  const xpIntoLevel = xp - (level - 1) * XP_PER_LEVEL
  const streak = progress?.streakDays ?? 0
  const goal = progress?.dailyGoalMinutes ?? 25
  const goalPct = Math.max(0, Math.min(100, Math.round((todayMinutes / Math.max(1, goal)) * 100)))

  // Daily-goal ring geometry.
  const R = 34
  const CIRC = 2 * Math.PI * R

  return (
    <section
      aria-label="Your progress"
      className="rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-card)]"
    >
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="flex items-center gap-2 font-semibold">
            <Zap className="h-4 w-4 text-primary" aria-hidden />
            Level {level}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {xp} XP total · {xpIntoLevel}/{XP_PER_LEVEL} XP to level {level + 1}
          </p>
        </div>
        <div className="text-right">
          <p className="flex items-center justify-end gap-1.5 font-semibold">
            <Flame className="h-4 w-4 text-warning" aria-hidden />
            {streak} day{streak === 1 ? '' : 's'}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">study streak</p>
        </div>
      </div>

      <div
        className="mt-4 h-2.5 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-valuenow={xpIntoLevel}
        aria-valuemin={0}
        aria-valuemax={XP_PER_LEVEL}
        aria-label={`XP progress to level ${level + 1}`}
      >
        <div
          className="h-full rounded-full bg-primary transition-all"
          style={{ width: `${(xpIntoLevel / XP_PER_LEVEL) * 100}%` }}
        />
      </div>

      <div className="mt-5 flex items-center gap-4">
        <div className="relative h-20 w-20 shrink-0">
          <svg viewBox="0 0 80 80" className="h-20 w-20 -rotate-90">
            <circle cx="40" cy="40" r={R} fill="none" strokeWidth="8" className="stroke-muted" />
            <circle
              cx="40"
              cy="40"
              r={R}
              fill="none"
              strokeWidth="8"
              strokeLinecap="round"
              className="stroke-success transition-all"
              strokeDasharray={CIRC}
              strokeDashoffset={CIRC - (CIRC * goalPct) / 100}
            />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-sm font-bold">
            {goalPct}%
          </span>
        </div>
        <div>
          <h3 className="flex items-center gap-2 font-semibold">
            <Target className="h-4 w-4 text-success" aria-hidden />
            Today's goal
          </h3>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            {todayMinutes} of {goal} minutes studied today.
            {todayMinutes === 0
              ? ' Join a room and finish a sprint to get on the board.'
              : goalPct >= 100
                ? ' Goal smashed — anything more is bonus XP territory.'
                : ' Keep going — one sprint at a time.'}
          </p>
        </div>
      </div>

      <p className="mt-4 border-t border-border pt-3 text-xs text-muted-foreground">
        Lifetime: {progress?.totalSprints ?? 0} sprints · {progress?.totalMinutes ?? 0} minutes
        of focused study.
      </p>
    </section>
  )
}
