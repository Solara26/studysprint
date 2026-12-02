/**
 * Navigation Config
 *
 * Add one entry per nav item. Routes are handled by generouted
 * (file-based routing in src/pages/), this just controls what
 * appears in the navigation bar.
 */

import type { Role } from './constants'

export interface NavItem {
  path: string
  label: string
  roles?: Role[]
  devOnly?: boolean
}

export const nav: NavItem[] = [
  { path: '/home', label: 'Home' },
  { path: '/rooms', label: 'Study Rooms' },
  { path: '/settings', label: 'Settings' },
  // The /api-status debug page still exists — add
  // `{ path: '/api-status', label: 'API Status', devOnly: true }` to surface it.
  // ── Features add nav items below this line ──
  { path: '/assistant', label: 'AI Study Buddy', roles: ['member' as Role] },
  { path: '/academy', label: 'Examination Academy', roles: ['member' as Role] },
  { path: '/leaderboard', label: 'Leaderboard', roles: ['member' as Role] },
  { path: '/relay', label: 'Study Relay', roles: ['member' as Role] },
  { path: '/privacy', label: 'Privacy & Safety' },
  // Moderation queue — the reports students file land here. Admin role
  // only; the reports collection itself enforces the same boundary.
  { path: '/admin', label: 'Moderation', roles: ['admin' as Role] },
]
