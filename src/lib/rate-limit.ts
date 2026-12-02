/**
 * App-level rate limits (Phase 6) — a small sliding-window guard for
 * the surfaces a student can spam: room chat, poll creation, battle
 * creation, and Gia generation requests.
 *
 * How it works: each surface keeps the timestamps of its recent hits
 * (localStorage, so the window survives a page reload; an in-memory
 * copy covers browsers where storage is unavailable). A hit is only
 * recorded when it is allowed, so a blocked student can't extend
 * their own lockout by hammering.
 *
 * HONEST LIMITS — read before trusting this:
 *  - This is a CLIENT-side guard. It stops accidental floods, double-
 *    submits and casual abuse from the real UI. A determined user
 *    with devtools can clear storage or call the record layer
 *    directly; record writes go through the platform RecordRoom,
 *    whose own limits are the platform's domain, not the app's.
 *  - Gia's chat route additionally enforces a per-user window in the
 *    worker (src/ai/chat-routes.ts) — that one a client can't clear,
 *    though it is per-isolate best-effort.
 *  - The collection RBAC in src/schemas/ remains the real security
 *    boundary; rate limits are a courtesy/anti-spam layer on top.
 */

export interface RateLimitRule {
  /** Max hits allowed inside the window. */
  max: number
  /** Window length in milliseconds. */
  windowMs: number
}

export const RATE_LIMITS = {
  /** Room chat: a fast typist sends a few a minute; 10/30s is generous. */
  chatMessage: { max: 10, windowMs: 30_000 },
  /** Polls: nobody legitimately opens more than 3 polls a minute. */
  pollCreate: { max: 3, windowMs: 60_000 },
  /** Battles: setup takes minutes; 2/min only trips on abuse/retries. */
  battleCreate: { max: 2, windowMs: 60_000 },
  /** Gia generations bill credits — 6/min protects the student's pool. */
  giaGenerate: { max: 6, windowMs: 60_000 },
} as const satisfies Record<string, RateLimitRule>

export type RateLimitSurface = keyof typeof RATE_LIMITS

const memory = new Map<string, number[]>()

function storageKey(surface: RateLimitSurface): string {
  return `ss-ratelimit-${surface}`
}

function readHits(surface: RateLimitSurface): number[] {
  try {
    const raw = localStorage.getItem(storageKey(surface))
    if (raw) {
      const parsed: unknown = JSON.parse(raw)
      if (Array.isArray(parsed)) {
        return parsed.filter((t): t is number => typeof t === 'number')
      }
    }
  } catch {
    // Storage unavailable (private mode, blocked cookies) — memory only.
  }
  return memory.get(surface) ?? []
}

function writeHits(surface: RateLimitSurface, hits: number[]): void {
  memory.set(surface, hits)
  try {
    localStorage.setItem(storageKey(surface), JSON.stringify(hits))
  } catch {
    // Memory copy above still guards this session.
  }
}

export interface RateLimitResult {
  allowed: boolean
  /** Seconds until the oldest hit leaves the window (0 when allowed). */
  retryAfterSec: number
}

/**
 * Check AND record a hit on a surface. When the result is not allowed,
 * nothing is recorded — the caller should tell the student to wait
 * `retryAfterSec` seconds.
 */
export function hitRateLimit(surface: RateLimitSurface): RateLimitResult {
  const rule = RATE_LIMITS[surface]
  const now = Date.now()
  const hits = readHits(surface).filter((t) => now - t < rule.windowMs)
  if (hits.length >= rule.max) {
    const retryAfterSec = Math.max(
      1,
      Math.ceil((rule.windowMs - (now - hits[0])) / 1000),
    )
    writeHits(surface, hits)
    return { allowed: false, retryAfterSec }
  }
  hits.push(now)
  writeHits(surface, hits)
  return { allowed: true, retryAfterSec: 0 }
}
