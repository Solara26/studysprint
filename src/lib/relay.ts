/**
 * Global Study Relay (Phase 5) — a weekly, worldwide team effort.
 *
 * Every student who has a profile contributes the study minutes they
 * really bank (synced from their own `activity` into one
 * `relay-events` row per week) toward one shared global target. The
 * board breaks the total down by region — where "region" is a coarse,
 * self-selected label the student picks here ('Caribbean',
 * 'New York', 'Other'). No precise location is collected or stored:
 * the free-text region from profile setup is only ever used to
 * *suggest* a bucket, never copied into the relay.
 */

export const RELAY_REGIONS = ['Caribbean', 'New York', 'Other'] as const
export type RelayRegion = (typeof RELAY_REGIONS)[number]

/** The shared worldwide target, in study minutes, per week. */
export const RELAY_WEEKLY_TARGET_MINUTES = 6000

const CARIBBEAN_HINTS = [
  'jamaica',
  'trinidad',
  'tobago',
  'barbados',
  'bahamas',
  'guyana',
  'grenada',
  'st lucia',
  'saint lucia',
  'antigua',
  'dominica',
  'st kitts',
  'saint kitts',
  'st vincent',
  'saint vincent',
  'belize',
  'caribbean',
  'cayman',
  'haiti',
]

/** Suggest a relay bucket from the profile's free-text region. */
export function suggestRelayRegion(freeText: string | undefined | null): RelayRegion {
  const text = (freeText ?? '').trim().toLowerCase()
  if (!text) return 'Other'
  if (
    text.includes('new york') ||
    text.includes('nyc') ||
    text === 'ny' ||
    text.includes('brooklyn') ||
    text.includes('queens') ||
    text.includes('bronx')
  ) {
    return 'New York'
  }
  if (CARIBBEAN_HINTS.some((hint) => text.includes(hint))) return 'Caribbean'
  return 'Other'
}

export function isRelayRegion(value: string | undefined | null): value is RelayRegion {
  return RELAY_REGIONS.includes(value as RelayRegion)
}
