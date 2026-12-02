/**
 * Install prompt (Phase 6) — a small, dismissible card offering to
 * install StudySprint as an app.
 *
 * Chromium/Android fires `beforeinstallprompt`: we stash it and show
 * our own card (the browser's mini-infobar is easy to miss and can't
 * be styled), then call prompt() when the student taps Install.
 * iOS Safari has no such event, so there the card explains the
 * Share → "Add to Home Screen" path instead. If neither applies (or
 * the app is already installed / the card was dismissed), nothing
 * renders — no nagging.
 */

import { useEffect, useState } from 'react'
import { Download, X } from 'lucide-react'
import { Button } from './ui'
import GiaMascot from './brand/GiaMascot'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const DISMISS_KEY = 'ss-install-dismissed'

function wasDismissed(): boolean {
  try {
    return localStorage.getItem(DISMISS_KEY) === '1'
  } catch {
    return false
  }
}

export default function InstallPrompt() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null)
  const [iosHint, setIosHint] = useState(false)
  const [dismissed, setDismissed] = useState<boolean>(wasDismissed)

  useEffect(() => {
    const handler = (event: Event) => {
      event.preventDefault()
      setDeferred(event as BeforeInstallPromptEvent)
    }
    window.addEventListener('beforeinstallprompt', handler)

    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent)
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true
    if (isIos && !standalone) setIosHint(true)

    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [])

  if (dismissed || (!deferred && !iosHint)) return null

  function dismiss() {
    setDismissed(true)
    try {
      localStorage.setItem(DISMISS_KEY, '1')
    } catch {
      // Session-only dismissal is fine.
    }
  }

  async function install() {
    if (!deferred) return
    await deferred.prompt()
    const choice = await deferred.userChoice
    if (choice.outcome === 'accepted') {
      setDeferred(null)
    }
    dismiss()
  }

  return (
    <div
      role="dialog"
      aria-label="Install StudySprint"
      className="fixed inset-x-4 bottom-20 z-40 mx-auto max-w-sm rounded-3xl border border-border bg-card p-4 shadow-[var(--shadow-card-hover)] md:inset-x-auto md:bottom-4 md:right-4 md:mx-0"
    >
      <div className="flex items-start gap-3">
        <GiaMascot size={44} variant="face" className="shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="font-semibold leading-snug">Put StudySprint on your home screen</p>
          <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
            {iosHint
              ? 'Tap the Share button in Safari, then "Add to Home Screen" — StudySprint opens like an app, full-screen.'
              : 'Install the app for one-tap study rooms — it opens full-screen and loads fast, even on a shaky connection.'}
          </p>
        </div>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss install suggestion"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground"
        >
          <X className="h-4 w-4" aria-hidden />
        </button>
      </div>
      {!iosHint && (
        <div className="mt-3 flex gap-2">
          <Button type="button" size="sm" onClick={() => void install()}>
            <Download className="mr-1.5 h-4 w-4" aria-hidden /> Install
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={dismiss}>
            Not now
          </Button>
        </div>
      )}
    </div>
  )
}
