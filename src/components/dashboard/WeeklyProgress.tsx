/**
 * Weekly progress — study minutes per day for the last 7 days, computed
 * from the student's real `activity` events. An empty week renders as an
 * honest empty chart, not invented bars.
 */

import type { ActivityEvent } from '../../schemas/activity-schema'

interface DayTotal {
  key: string
  label: string
  minutes: number
  sprints: number
}

export default function WeeklyProgress({
  activity,
}: {
  activity: Array<{ data: ActivityEvent; createdAt: string }>
}) {
  const days: DayTotal[] = []
  const now = new Date()
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i))
    const key = d.toISOString().slice(0, 10)
    const todays = activity.filter((a) => a.createdAt.slice(0, 10) === key)
    days.push({
      key,
      label: d.toLocaleDateString([], { weekday: 'narrow', timeZone: 'UTC' }),
      minutes: todays.reduce((sum, a) => sum + (a.data.minutes || 0), 0),
      sprints: todays.filter((a) => a.data.kind === 'sprint').length,
    })
  }

  const totalMinutes = days.reduce((s, d) => s + d.minutes, 0)
  const totalSprints = days.reduce((s, d) => s + d.sprints, 0)
  const max = Math.max(1, ...days.map((d) => d.minutes))

  return (
    <section
      aria-label="Weekly progress"
      className="rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-card)]"
    >
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="font-semibold">This week</h2>
        <p className="text-sm text-muted-foreground">
          {totalMinutes} min · {totalSprints} sprint{totalSprints === 1 ? '' : 's'}
        </p>
      </div>

      {totalMinutes === 0 ? (
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
          No study minutes logged yet this week. Finish a focus sprint in any
          room and it will show up here.
        </p>
      ) : (
        <div className="mt-5 flex h-28 items-end gap-2" role="img" aria-label={`Study minutes by day: ${days.map((d) => `${d.label} ${d.minutes}`).join(', ')}`}>
          {days.map((d) => (
            <div key={d.key} className="flex flex-1 flex-col items-center gap-1.5">
              <span className="text-[11px] font-medium tabular-nums text-muted-foreground">
                {d.minutes > 0 ? d.minutes : ''}
              </span>
              <div
                className="w-full rounded-t-lg bg-primary/80"
                style={{ height: `${Math.max(4, (d.minutes / max) * 72)}px` }}
              />
              <span className="text-[11px] text-muted-foreground">{d.label}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
