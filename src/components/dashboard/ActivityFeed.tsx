/**
 * Recent activity — the student's own append-only activity feed, newest
 * first. Empty state is honest: nothing appears here until the student
 * actually does something in the app.
 */

import type { ActivityEvent } from '../../schemas/activity-schema'

function formatWhen(iso: string): string {
  const t = Date.parse(iso)
  if (Number.isNaN(t)) return ''
  const diff = Date.now() - t
  if (diff < 60_000) return 'just now'
  const m = Math.floor(diff / 60_000)
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  const d = Math.floor(h / 24)
  if (d < 7) return `${d}d ago`
  return new Date(t).toLocaleDateString([], { month: 'short', day: 'numeric' })
}

export default function ActivityFeed({
  activity,
}: {
  activity: Array<{ recordId: string; data: ActivityEvent; createdAt: string }>
}) {
  return (
    <section
      aria-label="Recent activity"
      className="rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-card)]"
    >
      <h2 className="font-semibold">Recent activity</h2>
      {activity.length === 0 ? (
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Nothing here yet — your sprints, badges and challenge wins will
          appear here as you study.
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-border">
          {activity.slice(0, 8).map((event) => (
            <li key={event.recordId} className="flex items-baseline justify-between gap-3 py-2.5">
              <span className="text-sm leading-snug">
                {event.data.label}
                {event.data.xpAwarded > 0 && (
                  <span className="ml-2 rounded-full bg-secondary px-2 py-0.5 text-xs font-semibold text-secondary-foreground">
                    +{event.data.xpAwarded} XP
                  </span>
                )}
              </span>
              <span className="shrink-0 text-xs text-muted-foreground">
                {formatWhen(event.createdAt)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
