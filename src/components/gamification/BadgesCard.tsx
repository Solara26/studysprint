/**
 * Dashboard badge shelf — the badges the student actually holds
 * (from the `badges` collection, newest last), plus a peek at the
 * next ones to chase. Honest empty state for a brand-new student.
 */

import type { RecordData } from 'deepspace'
import type { EarnedBadge } from '../../schemas/gamification-schema'
import { BADGE_DEFS, badgeDisplay } from '../../lib/badges'

export default function BadgesCard({ badges }: { badges: RecordData<EarnedBadge>[] }) {
  const held = new Set(badges.map((b) => b.data.badgeId))
  const nextUp = BADGE_DEFS.filter((d) => !held.has(d.id)).slice(0, 3)

  return (
    <section
      aria-label="Your badges"
      className="rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-card)]"
    >
      <h2 className="flex items-center gap-2 font-semibold">
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-accent text-accent-foreground">
          🏅
        </span>
        Your badges
        <span className="ml-auto text-sm font-normal text-muted-foreground">
          {badges.length} earned
        </span>
      </h2>
      {badges.length === 0 ? (
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          No badges yet — finish a focus sprint, ace a practice run or teach Gia a
          topic and your first one lands here.
        </p>
      ) : (
        <ul className="mt-4 flex flex-wrap gap-2">
          {badges.map((b) => {
            const display = badgeDisplay(b.data.badgeId)
            return (
              <li
                key={b.recordId}
                title={new Date(b.createdAt).toLocaleDateString()}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/40 px-3 py-1.5 text-sm font-medium"
              >
                <span aria-hidden>{display.icon}</span>
                {b.data.label || display.name}
              </li>
            )
          })}
        </ul>
      )}
      {nextUp.length > 0 && (
        <div className="mt-4 border-t border-border pt-3">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Next up
          </p>
          <ul className="mt-2 space-y-1.5">
            {nextUp.map((d) => (
              <li key={d.id} className="text-sm text-muted-foreground">
                <span aria-hidden>{d.icon}</span>{' '}
                <span className="font-medium text-foreground">{d.name}</span> — {d.description}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
