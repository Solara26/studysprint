/**
 * "Study rooms open now" — live room previews for the landing page.
 *
 * The landing is prerendered with no providers, so this section is a
 * client island: it renders a stable skeleton during prerender and first
 * paint, then (after mount) lazy-loads the provider-backed live list.
 * The rooms shown are the app's real study-rooms records — if none are
 * open, the section says so honestly instead of inventing any.
 */

import { Suspense, lazy, useEffect, useState } from 'react'

const LiveRoomsLive = lazy(() => import('./LiveRoomsLive'))

export function LiveRoomsSkeleton() {
  return (
    <section
      aria-label="Study rooms open now"
      className="flex h-full flex-col rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-card)]"
    >
      <div className="flex items-center gap-2">
        <span className="relative flex h-2.5 w-2.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-60" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-success" />
        </span>
        <h2 className="font-semibold">Study rooms open now</h2>
      </div>
      <div aria-hidden className="mt-4 flex-1 space-y-3">
        <div className="h-16 animate-pulse rounded-2xl bg-muted" />
        <div className="h-16 animate-pulse rounded-2xl bg-muted" />
      </div>
      <p className="mt-4 text-sm text-muted-foreground">Checking for open rooms…</p>
    </section>
  )
}

export default function LiveRooms() {
  const [mounted, setMounted] = useState(false)
  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) return <LiveRoomsSkeleton />
  return (
    <Suspense fallback={<LiveRoomsSkeleton />}>
      <LiveRoomsLive />
    </Suspense>
  )
}
