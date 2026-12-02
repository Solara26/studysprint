/**
 * Server actions (Phase 6) — the two moderation operations the record
 * layer's role-based RBAC cannot express on its own:
 *
 *  - `moderateMessage` — a room HOST removing someone else's chat
 *    message. Collection RBAC gives members update-own only, so a
 *    host's delete would be refused at the record layer; this action
 *    verifies hostship (or admin role) itself, then performs the
 *    soft-delete. Admins don't need it (their role already has full
 *    message rights) but it works for them too.
 *  - `checkRoomAccess` — the private-room gate asking "has this
 *    room's owner blocked me?" Block lists are own-read only, so a
 *    joiner's client can never read the owner's list; the action
 *    answers a single yes/no and reveals nothing else.
 *
 * TRUST MODEL (see src/server/action-routes.ts): action tools run
 * with per-record RBAC OFF. Every check below is therefore done by
 * hand against records loaded inside the action — never trust an id
 * or a role claim from `params`.
 */

import type { ActionHandler, ActionResult } from 'deepspace/worker'
import type { Env } from '../../worker'

type Rec = { recordId: string; createdBy: string; data: Record<string, unknown> }

function str(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

async function callerIsAdmin(
  tools: Parameters<ActionHandler<Env>>[0]['tools'],
  userId: string,
): Promise<boolean> {
  try {
    const me = await tools.get('users', userId)
    return me.success && me.data.record?.data?.role === 'admin'
  } catch {
    return false
  }
}

const moderateMessage: ActionHandler<Env> = async ({ userId, params, tools }) => {
  const roomId = str(params.roomId)
  const messageId = str(params.messageId)
  if (!roomId || !messageId) {
    return { success: false, error: 'roomId and messageId are required.' }
  }

  const roomRes = await tools.get('study-rooms', roomId)
  if (!roomRes.success) return { success: false, error: 'Room not found.' }
  const room = roomRes.data.record as Rec

  const isHost = room.createdBy === userId
  if (!isHost && !(await callerIsAdmin(tools, userId))) {
    return {
      success: false,
      error: 'Only the room host (or an admin) can remove messages in this room.',
    }
  }

  const msgRes = await tools.get('messages', messageId)
  if (!msgRes.success) return { success: false, error: 'Message not found.' }
  const message = msgRes.data.record as Rec

  // The message must actually belong to this room's channel — the
  // channel is found/created deterministically by name (study-<roomId>).
  const channelRes = await tools.query('channels', {
    where: { name: `study-${roomId}` },
    limit: 1,
  })
  const channel = channelRes.success
    ? (channelRes.data.records[0] as Rec | undefined)
    : undefined
  if (!channel || message.data.channelId !== channel.recordId) {
    return { success: false, error: 'That message is not in this room.' }
  }

  // Soft-delete + scrub: the tombstone renders in chat, and the raw
  // text does not linger in the record. (Reports keep their own
  // content snapshot as the moderation evidence.)
  const updated = await tools.update('messages', messageId, {
    deleted: 1,
    content: '',
  })
  if (!updated.success) {
    return { success: false, error: 'Could not remove the message.' }
  }
  return { success: true, data: { moderated: true } }
}

const checkRoomAccess: ActionHandler<Env> = async ({ userId, params, tools }) => {
  const roomId = str(params.roomId)
  if (!roomId) return { success: false, error: 'roomId is required.' }

  const roomRes = await tools.get('study-rooms', roomId)
  if (!roomRes.success) {
    // A missing room grants nothing; the page shows its closed state.
    return { success: true, data: { allowed: false, reason: 'not-found' } }
  }
  const room = roomRes.data.record as Rec
  if (room.createdBy === userId) {
    return { success: true, data: { allowed: true, reason: 'owner' } }
  }

  const blocksRes = await tools.query('blocks', {
    where: { userId: room.createdBy, blockedUserId: userId },
    limit: 1,
  })
  const blocked = blocksRes.success && blocksRes.data.records.length > 0
  const result: ActionResult = {
    success: true,
    data: { allowed: !blocked, reason: blocked ? 'blocked' : 'ok' },
  }
  return result
}

export const actions: Record<string, ActionHandler<Env>> = {
  moderateMessage,
  checkRoomAccess,
}
