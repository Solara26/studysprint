/**
 * StudySprint — student profiles collection (Phase 1, additive).
 *
 * One record per student, created by the student from the dashboard's
 * "complete your profile" prompt. The exam track + exam date collected here
 * are what make the dashboard's exam countdown real — nothing about a
 * profile is seeded or inferred.
 *
 * `avatarConfig` is a JSON string reserved for the Phase 5 avatar builder;
 * it is stored now so that phase needs no schema change.
 */

import type { CollectionSchema } from 'deepspace/schema'

export interface StudentProfile {
  userId: string
  displayName: string
  /** 'Regents' | 'CSEC' | 'CAPE' — matches the subject-string prefixes in lib/subjects. */
  examTrack: string
  /** ISO date (yyyy-mm-dd) of the student's next big exam, '' when unset. */
  examDate: string
  /** Self-declared region (e.g. 'New York', 'Jamaica') — free text from setup. */
  region: string
  /** JSON string; avatar choices (Phase 5). '' until the student customizes. */
  avatarConfig: string

  // ── Phase 5 additions (optional — pre-upgrade profiles omit them) ──
  /** 1 when the student opted in to the weekly leaderboard, else 0/absent.
   * Opt-in is what publishes a `standings` row; profiles stay private. */
  leaderboardOptIn?: number
  /** Coarse relay region the student picked for the Global Study Relay:
   * 'Caribbean' | 'New York' | 'Other' ('' / absent = not picked yet).
   * Deliberately NOT a precise location. */
  relayRegion?: string
}

export const profilesSchema: CollectionSchema = {
  name: 'profiles',
  columns: [
    { name: 'userId', storage: 'text', interpretation: 'plain', required: true },
    { name: 'displayName', storage: 'text', interpretation: 'plain' },
    { name: 'examTrack', storage: 'text', interpretation: 'plain' },
    { name: 'examDate', storage: 'text', interpretation: 'plain' },
    { name: 'region', storage: 'text', interpretation: 'plain' },
    { name: 'avatarConfig', storage: 'text', interpretation: 'plain' },
    // Phase 5 (additive) — leaderboard opt-in + relay region.
    { name: 'leaderboardOptIn', storage: 'number', interpretation: 'plain' },
    { name: 'relayRegion', storage: 'text', interpretation: 'plain' },
  ],
  permissions: {
    // A profile is the student's own — nobody else reads it at this layer.
    viewer: { read: false, create: false, update: false, delete: false },
    member: { read: 'own', create: true, update: 'own', delete: 'own' },
    admin: { read: true, create: true, update: true, delete: true },
  },
}
