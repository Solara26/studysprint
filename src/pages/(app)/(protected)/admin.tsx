/**
 * Moderation queue (Phase 6) — where reports from room chat land.
 *
 * There is no separate moderator role in DeepSpace: the platform
 * `admin` role IS the moderator, and the `reports` collection is
 * readable in full only by admins (students see only their own
 * filings). In practice the admin is Karlene — she reviews this
 * queue, and from here she can remove a reported message for the
 * whole app (admins hold full message rights) and close the report.
 *
 * The expected flow, also stated on the Privacy & Safety page:
 * a report arrives → the admin reads the snapshot → removes the
 * message if it breaks the rules → marks the report actioned (or
 * dismisses it if there's nothing to act on).
 */

import { useState } from 'react'
import { useMutations, useQuery, useUser, useUserLookup } from 'deepspace'
import { ShieldAlert } from 'lucide-react'
import type { SafetyReport } from '../../../schemas/safety-schema'
import type { Message } from 'deepspace'
import { Button } from '../../../components/ui'
import { cn } from '../../../lib/utils'

const FILTERS = [
  { id: 'open', label: 'Open' },
  { id: 'reviewed', label: 'Reviewed' },
  { id: 'actioned', label: 'Actioned' },
  { id: 'dismissed', label: 'Dismissed' },
  { id: 'all', label: 'All' },
] as const

type Filter = (typeof FILTERS)[number]['id']

export default function AdminPage() {
  const { user } = useUser()
  const { getName } = useUserLookup()
  const isAdmin = user?.role === 'admin'
  const [filter, setFilter] = useState<Filter>('open')
  const [notice, setNotice] = useState<string | null>(null)

  const { records: reports, status } = useQuery<SafetyReport>('reports', {
    orderBy: 'createdAt',
    orderDir: 'desc',
    limit: 200,
  })
  const reportsMut = useMutations<SafetyReport>('reports')
  const messagesMut = useMutations<Message>('messages')

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-16 text-center">
        <h1 className="text-2xl font-bold">Moderation is admin-only</h1>
        <p className="mt-2 text-muted-foreground">
          This page is the review queue for student reports, and only the
          app's admin account can see it. If you reported something, thank
          you — it lands here for the admin to review.
        </p>
      </div>
    )
  }

  const visible = reports.filter((r) => filter === 'all' || r.data.status === filter)
  const openCount = reports.filter((r) => r.data.status === 'open').length

  async function setStatus(reportId: string, next: string) {
    await reportsMut.put(reportId, { status: next })
  }

  async function removeMessage(report: (typeof reports)[number]) {
    if (!report.data.messageId) return
    try {
      await messagesMut.put(report.data.messageId, { deleted: true, content: '' })
      await setStatus(report.recordId, 'actioned')
      setNotice('Message removed for everyone, and the report is marked actioned.')
    } catch {
      setNotice('Could not remove that message — it may already be gone.')
    }
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6">
      <header>
        <h1 className="flex items-center gap-2 text-3xl font-bold tracking-tight">
          <ShieldAlert className="h-7 w-7 text-primary" aria-hidden /> Moderation queue
        </h1>
        <p className="mt-1 max-w-2xl text-muted-foreground">
          Reports filed by students in room chat. You are seeing this because
          your account holds the admin role — you are the moderator. Read the
          snapshot, remove anything that breaks the rules, then close the
          report. {openCount > 0 ? `${openCount} open.` : 'Nothing open right now.'}
        </p>
      </header>

      <div className="mt-6 flex flex-wrap gap-1.5" role="group" aria-label="Filter reports by status">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            aria-pressed={filter === f.id}
            onClick={() => setFilter(f.id)}
            className={cn(
              'min-h-10 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors',
              filter === f.id
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-input bg-background hover:bg-accent',
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {notice && (
        <p aria-live="polite" className="mt-4 text-sm text-muted-foreground">
          {notice}
        </p>
      )}

      <section aria-label="Reports" className="mt-6 space-y-3">
        {status === 'loading' ? (
          <p className="text-sm text-muted-foreground">Loading reports…</p>
        ) : visible.length === 0 ? (
          <div className="rounded-3xl border border-border bg-card p-8 text-center shadow-[var(--shadow-card)]">
            <p className="font-medium">No {filter === 'all' ? '' : filter} reports</p>
            <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
              When a student reports a chat message, it shows up here with the
              message text saved, so you can judge it exactly as it was written.
            </p>
          </div>
        ) : (
          visible.map((report) => (
            <article
              key={report.recordId}
              className="rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-card)]"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-accent-foreground">
                  {report.data.targetType === 'message' ? 'Message report' : 'Student report'}
                </span>
                <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                  {report.data.status}
                </span>
                <span className="text-xs text-muted-foreground">
                  {new Date(report.createdAt).toLocaleString()}
                </span>
              </div>
              <p className="mt-3 text-sm leading-relaxed">
                <strong>{report.data.targetName || 'A student'}</strong> was reported by{' '}
                {getName(report.data.userId) ?? 'a student'}
                {report.data.roomId ? ' in a study room' : ''}.
              </p>
              {report.data.reason && (
                <p className="mt-1 text-sm text-muted-foreground">
                  Reason given: “{report.data.reason}”
                </p>
              )}
              {report.data.contentSnapshot && (
                <blockquote className="mt-3 rounded-xl border border-border bg-muted/40 p-3 text-sm leading-relaxed">
                  {report.data.contentSnapshot}
                </blockquote>
              )}
              <div className="mt-4 flex flex-wrap gap-2">
                {report.data.messageId && report.data.status !== 'actioned' && (
                  <Button type="button" size="sm" onClick={() => void removeMessage(report)}>
                    Remove the message
                  </Button>
                )}
                {report.data.status === 'open' && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void setStatus(report.recordId, 'reviewed')}
                  >
                    Mark reviewed
                  </Button>
                )}
                {report.data.status !== 'dismissed' && report.data.status !== 'actioned' && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => void setStatus(report.recordId, 'dismissed')}
                  >
                    Dismiss
                  </Button>
                )}
              </div>
            </article>
          ))
        )}
      </section>
    </div>
  )
}
