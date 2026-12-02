/**
 * Client helper for the app's server actions (src/actions/index.ts).
 *
 * The web SDK doesn't ship a `callAction` helper (the native build
 * does), so this follows the same pattern the chat streaming code
 * uses for /api/ai/*: a fetch with the session's bearer token.
 * Actions require the token — a cookie-only session is refused by
 * the action route — so a null token is an error here, not a
 * silent no-op.
 */

import { getAuthToken } from 'deepspace'

export interface ActionResponse<T = unknown> {
  success: boolean
  data?: T
  error?: string
}

export async function callAppAction<T = unknown>(
  name: string,
  params: Record<string, unknown> = {},
): Promise<ActionResponse<T>> {
  const token = await getAuthToken()
  if (!token) {
    return { success: false, error: 'You need to be signed in for that.' }
  }
  try {
    const res = await fetch(`/api/actions/${encodeURIComponent(name)}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(params),
    })
    const payload = (await res.json().catch(() => ({}))) as ActionResponse<T>
    if (!res.ok && payload.success === undefined) {
      return {
        success: false,
        error: payload.error ?? `That didn't work (HTTP ${res.status}).`,
      }
    }
    return payload
  } catch {
    return { success: false, error: 'Could not reach the server — check your connection.' }
  }
}
