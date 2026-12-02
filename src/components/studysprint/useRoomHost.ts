/**
 * Who may drive a room's shared state (Phase 2).
 *
 * Sprint controls moved from "any member" (Phase 1 — one restless
 * student could reset the whole room) to host-only: the room's creator,
 * or an app admin. Everyone else gets a read-only timer.
 */

import { useAuth, useUser, type RecordData } from 'deepspace'
import type { StudyRoom } from '../../schemas/study-rooms-schema'

export function useRoomHost(room: RecordData<StudyRoom>) {
  const { userId } = useAuth()
  const { user } = useUser()
  const isHost = Boolean(userId) && room.createdBy === userId
  const isAdmin = user?.role === 'admin'
  return {
    userId,
    isHost,
    isAdmin,
    /** May start / pause / resume / reset the room's sprint. */
    canControl: isHost || isAdmin,
  }
}
