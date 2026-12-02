/**
 * Offline banner (Phase 6) — honest degradation, in one line.
 *
 * The PWA shell loads offline, but StudySprint is a live app: rooms,
 * chat, and Gia all need the network. When the browser reports
 * offline, this banner says so plainly instead of letting features
 * fail silently or look frozen.
 */

import { useEffect, useState } from 'react'

export default function OfflineBanner() {
  const [online, setOnline] = useState<boolean>(
    () => typeof navigator === 'undefined' || navigator.onLine,
  )

  useEffect(() => {
    const goOnline = () => setOnline(true)
    const goOffline = () => setOnline(false)
    window.addEventListener('online', goOnline)
    window.addEventListener('offline', goOffline)
    return () => {
      window.removeEventListener('online', goOnline)
      window.removeEventListener('offline', goOffline)
    }
  }, [])

  if (online) return null

  return (
    <div
      role="status"
      className="bg-accent px-4 py-2 text-center text-xs font-medium text-accent-foreground"
    >
      You're offline — StudySprint will reconnect when you do. Anything you
      change right now may not save.
    </div>
  )
}
