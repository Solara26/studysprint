/**
 * Mobile bottom navigation (Phase 6) — the five primary destinations
 * pinned to the bottom of the screen on small viewports: Home, Rooms,
 * Academy, Gia, Profile.
 *
 * It renders in-flow at the bottom of the app layout's full-height
 * flex column (only <main> scrolls), so it is always visible and can
 * never cover page content — no padding hacks, nothing hides behind
 * it. Safe-area padding keeps it clear of the iPhone home indicator.
 * Visibility mirrors the top nav's role rules: Academy and Gia are
 * member+ destinations and only appear for signed-in members/admins.
 */

import { Link, useLocation } from 'react-router-dom'
import { useAuthProfileReady } from 'deepspace'
import {
  CircleUserRound,
  GraduationCap,
  Home,
  Sparkles,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { cn } from '../lib/utils'

interface BottomItem {
  path: string
  label: string
  icon: LucideIcon
  memberOnly?: boolean
  /** Extra pathnames that count as "here" (the room page lives under Rooms). */
  alsoActiveOn?: string[]
}

const ITEMS: BottomItem[] = [
  { path: '/home', label: 'Home', icon: Home },
  { path: '/rooms', label: 'Rooms', icon: Users, alsoActiveOn: ['/room'] },
  { path: '/academy', label: 'Academy', icon: GraduationCap, memberOnly: true },
  { path: '/assistant', label: 'Gia', icon: Sparkles, memberOnly: true },
  { path: '/settings', label: 'Profile', icon: CircleUserRound },
]

export default function MobileBottomNav() {
  const { isSignedIn, user, userLoading } = useAuthProfileReady({ requireUser: true })
  const location = useLocation()

  const profileReady = !isSignedIn || (!userLoading && !!user)
  const role = user?.role ?? 'anonymous'
  const memberPlus = profileReady && (role === 'member' || role === 'admin')
  const visible = ITEMS.filter((item) => !item.memberOnly || memberPlus)

  return (
    <nav
      aria-label="Primary"
      className="border-t border-border bg-background pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="flex">
        {visible.map((item) => {
          const active =
            location.pathname === item.path ||
            (item.alsoActiveOn ?? []).includes(location.pathname)
          const Icon = item.icon
          return (
            <li key={item.path} className="flex-1">
              <Link
                to={item.path}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex min-h-[52px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[11px] font-medium',
                  active ? 'text-primary' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                <Icon className="h-5 w-5" aria-hidden />
                {item.label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
