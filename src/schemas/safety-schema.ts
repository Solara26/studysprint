/**
 * StudySprint — safety & moderation collections (Phase 6, additive).
 *
 * StudySprint is used by school students, so chat needs the standard
 * safeguarding loop: report → a trusted adult reviews → action. These
 * two collections are that loop's data layer. Nothing here touches an
 * existing collection.
 *
 *  - `reports` — one record per report a student files (about a chat
 *    message or about another student). Readable ONLY by the student
 *    who filed it and by the platform `admin` role — there is no
 *    separate moderator role in DeepSpace (roles are viewer/member/
 *    admin), so the admin IS the moderator. In practice that is
 *    Karlene's account: she reviews the queue on the /admin page and
 *    can dismiss a report or remove the reported message from there.
 *    The report stores a snapshot of the reported content so the
 *    evidence survives even if the original message is later deleted.
 *
 *  - `blocks` — one record per (blocker → blocked) pair. A student's
 *    own client reads their block list to hide blocked students'
 *    messages, and the room gate asks the `checkRoomAccess` server
 *    action whether a room's owner has blocked a would-be joiner
 *    (block lists themselves are never readable by anyone else, so a
 *    student can't enumerate who blocked them — the action answers
 *    only yes/no for one room).
 */

import type { CollectionSchema } from 'deepspace/schema'

// ── Reports ──────────────────────────────────────────────────────────

export interface SafetyReport {
  /** userId of the student who filed the report (also the record owner). */
  userId: string
  /** 'message' | 'user' — what the report is about. */
  targetType: string
  /** userId of the student being reported. */
  targetUserId: string
  /** Display-name snapshot of the reported student (for the queue). */
  targetName: string
  /** messages recordId when targetType is 'message', else ''. */
  messageId: string
  /** Channel the message lives in ('' for user reports). */
  channelId: string
  /** Study room the report came from ('' when not room-scoped). */
  roomId: string
  /** Snapshot of the reported message text, so evidence survives edits/deletes. */
  contentSnapshot: string
  /** Free-text reason from the reporter (may be ''). */
  reason: string
  /** 'open' | 'reviewed' | 'actioned' | 'dismissed' — admin-managed. */
  status: string
}

export const reportsSchema: CollectionSchema = {
  name: 'reports',
  columns: [
    { name: 'userId', storage: 'text', interpretation: 'plain', required: true },
    { name: 'targetType', storage: 'text', interpretation: 'plain', required: true },
    { name: 'targetUserId', storage: 'text', interpretation: 'plain', required: true },
    { name: 'targetName', storage: 'text', interpretation: 'plain' },
    { name: 'messageId', storage: 'text', interpretation: 'plain' },
    { name: 'channelId', storage: 'text', interpretation: 'plain' },
    { name: 'roomId', storage: 'text', interpretation: 'plain' },
    { name: 'contentSnapshot', storage: 'text', interpretation: 'plain' },
    { name: 'reason', storage: 'text', interpretation: 'plain' },
    { name: 'status', storage: 'text', interpretation: 'plain' },
  ],
  permissions: {
    viewer: { read: false, create: false, update: false, delete: false },
    // Students file reports and can see their own filings; only the
    // admin (moderator) reads the whole queue and works it.
    member: { read: 'own', create: true, update: false, delete: false },
    admin: { read: true, create: true, update: true, delete: true },
  },
}

// ── Blocks ───────────────────────────────────────────────────────────

export interface UserBlock {
  /** userId of the student doing the blocking (also the record owner). */
  userId: string
  /** userId of the student being blocked. */
  blockedUserId: string
  /** Display-name snapshot so Settings can list blocks readably. */
  blockedName: string
}

export const blocksSchema: CollectionSchema = {
  name: 'blocks',
  columns: [
    { name: 'userId', storage: 'text', interpretation: 'plain', required: true },
    { name: 'blockedUserId', storage: 'text', interpretation: 'plain', required: true },
    { name: 'blockedName', storage: 'text', interpretation: 'plain' },
  ],
  permissions: {
    viewer: { read: false, create: false, update: false, delete: false },
    // A block list is private: only its owner reads/writes it. (The
    // room-gate check runs server-side in an action, which is the one
    // sanctioned exception — and it answers yes/no, never the list.)
    member: { read: 'own', create: true, update: false, delete: 'own' },
    admin: { read: true, create: true, update: true, delete: true },
  },
}

export const safetySchemas: CollectionSchema[] = [reportsSchema, blocksSchema]
