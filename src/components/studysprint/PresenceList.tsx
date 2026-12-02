/**
 * Who's studying in this room right now — live presence via the SDK's
 * PresenceRoom (`usePresenceRoom`). Peers exclude the current user, so the
 * signed-in student is rendered first from their own profile.
 *
 * Phase 5: avatars ride the presence state. Each client broadcasts its
 * display name + avatar config (small JSON) via updateState; peers who
 * have one render the Phase 5 AvatarView, everyone else keeps the
 * coloured-initials fallback.
 */

import { useEffect, useRef } from 'react'
import { getUserColor, useAuth, usePresenceRoom, useQuery, useUser } from 'deepspace'
import type { StudentProfile } from '../../schemas/profiles-schema'
import { parseAvatarConfig } from '../../lib/avatar'
import AvatarView from '../gamification/AvatarView'
import { Avatar, AvatarFallback } from '../ui'

function initials(name: string) {
  return name
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

function peerAvatarConfig(state: Record<string, unknown>): string {
  return typeof state.avatarConfig === 'string' ? state.avatarConfig : ''
}

function peerDisplayName(state: Record<string, unknown>, fallback: string): string {
  return typeof state.displayName === 'string' && state.displayName.trim()
    ? state.displayName
    : fallback
}

export default function PresenceList({ roomId }: { roomId: string }) {
  const { peers, connected, updateState } = usePresenceRoom(`study-room:${roomId}`)
  const { user } = useUser()
  const { userId } = useAuth()
  const uid = userId ?? '__none__'
  const { records: profiles } = useQuery<StudentProfile>('profiles', {
    where: { userId: uid },
  })
  const profile = profiles[0]?.data ?? null

  const selfName = profile?.displayName?.trim() || user?.name || user?.email || 'You'
  const selfAvatar = profile?.avatarConfig ?? ''

  // Broadcast my name + avatar so peers can render them. Signature-
  // guarded: presence state only changes when my profile does.
  const sentSig = useRef('')
  useEffect(() => {
    const sig = `${selfName}:${selfAvatar}`
    if (sentSig.current === sig) return
    sentSig.current = sig
    updateState({ displayName: selfName, avatarConfig: selfAvatar })
  }, [selfName, selfAvatar, updateState])

  return (
    <div>
      <div className="mb-3 flex items-center gap-2">
        {/* Connection state is never colour-only (Phase 6): the dot is
            decorative; the state is announced in text for assistive
            tech and available as a tooltip for sighted users. */}
        <span
          aria-hidden
          title={connected ? 'Connected' : 'Reconnecting'}
          className={`inline-block size-2 rounded-full ${connected ? 'bg-emerald-500' : 'bg-amber-500'}`}
        />
        <span className="sr-only" role="status">
          {connected ? 'Connected to the room' : 'Reconnecting to the room'}
        </span>
        <h3 className="text-sm font-semibold">
          Studying now · {peers.length + 1}
        </h3>
      </div>
      <ul className="space-y-2">
        <li className="flex items-center gap-2.5">
          {selfAvatar ? (
            <AvatarView config={parseAvatarConfig(selfAvatar)} size={32} />
          ) : (
            <Avatar className="size-8">
              <AvatarFallback
                className="text-xs font-semibold text-white"
                style={{ backgroundColor: getUserColor(user?.id ?? 'me') }}
              >
                {initials(selfName)}
              </AvatarFallback>
            </Avatar>
          )}
          <span className="text-sm font-medium">{selfName} (you)</span>
        </li>
        {peers.map((peer) => {
          const avatar = peerAvatarConfig(peer.state)
          const name = peerDisplayName(peer.state, peer.userName || 'Student')
          return (
            <li key={peer.userId} className="flex items-center gap-2.5">
              {avatar ? (
                <AvatarView config={parseAvatarConfig(avatar)} size={32} />
              ) : (
                <Avatar className="size-8">
                  <AvatarFallback
                    className="text-xs font-semibold text-white"
                    style={{ backgroundColor: getUserColor(peer.userId) }}
                  >
                    {initials(name)}
                  </AvatarFallback>
                </Avatar>
              )}
              <span className="text-sm">{name}</span>
              {peer.state.typing ? (
                <span className="text-xs text-muted-foreground">typing…</span>
              ) : null}
            </li>
          )
        })}
      </ul>
      {peers.length === 0 && (
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          You're the first one here — nice and early! Share the room link with a
          classmate and they'll pop up here the moment they join.
        </p>
      )}
    </div>
  )
}
