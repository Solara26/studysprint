/**
 * StudySprint — in-room group polls (Phase 2, additive).
 *
 * `polls` holds one record per poll a room member creates (quick checks
 * like "Which topic next?" or "Ready for a break?"). `poll-votes` holds
 * one record per member per poll; a member changes their vote by updating
 * their own record. Results are computed live from the votes, so every
 * client sees the same running totals through the RecordRoom sync.
 */

import type { CollectionSchema } from 'deepspace/schema'

export interface RoomPoll {
  roomId: string
  question: string
  /** JSON array of option labels (2–4 entries). */
  optionsJson: string
  /** 'open' | 'closed' — the creator closes their own poll. */
  status: 'open' | 'closed'
}

export interface PollVote {
  pollId: string
  roomId: string
  userId: string
  optionIndex: number
}

export const pollsSchema: CollectionSchema = {
  name: 'polls',
  columns: [
    { name: 'roomId', storage: 'text', interpretation: 'plain', required: true },
    { name: 'question', storage: 'text', interpretation: 'plain', required: true },
    { name: 'optionsJson', storage: 'text', interpretation: 'plain', required: true },
    { name: 'status', storage: 'text', interpretation: 'plain' },
  ],
  permissions: {
    viewer: { read: false, create: false, update: false, delete: false },
    member: { read: true, create: true, update: 'own', delete: 'own' },
    admin: { read: true, create: true, update: true, delete: true },
  },
}

export const pollVotesSchema: CollectionSchema = {
  name: 'poll-votes',
  columns: [
    { name: 'pollId', storage: 'text', interpretation: 'plain', required: true },
    { name: 'roomId', storage: 'text', interpretation: 'plain', required: true },
    { name: 'userId', storage: 'text', interpretation: 'plain', required: true },
    { name: 'optionIndex', storage: 'number', interpretation: 'plain' },
  ],
  permissions: {
    // Read is open to members so results can tally live for the whole room.
    viewer: { read: false, create: false, update: false, delete: false },
    member: { read: true, create: true, update: 'own', delete: 'own' },
    admin: { read: true, create: true, update: true, delete: true },
  },
}
