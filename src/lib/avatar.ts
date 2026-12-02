/**
 * Student avatars (Phase 5) — a Gia-style inline SVG character the
 * student customizes: skin tone, hair, hat/accessory, outfit colour
 * and background. No external assets; the whole config is a small JSON
 * string stored in `profiles.avatarConfig` (the column has existed
 * since Phase 1 for exactly this) and snapshotted into `standings`
 * and `battle-players` rows wherever other students need to see it —
 * profiles themselves stay private.
 *
 * Every parse is defensive: a malformed or older config yields the
 * default avatar, never a crash.
 */

export interface AvatarConfig {
  skin: string
  hair: string
  accessory: string
  color: string
  bg: string
}

export const SKIN_TONES = ['#ffdfc4', '#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#5c3836']
export const HAIR_STYLES = ['short', 'curly', 'puffs', 'long', 'none'] as const
export const ACCESSORIES = ['none', 'glasses', 'headphones', 'cap', 'star'] as const
export const OUTFIT_COLORS = ['#7c3aed', '#2563eb', '#059669', '#d97706', '#db2777', '#0e7490']
export const AVATAR_BGS = ['#ede9fe', '#dbeafe', '#d1fae5', '#fef3c7', '#ffe4e6', '#e0e7ff']

export const HAIR_COLOR = '#2b2118'

export const DEFAULT_AVATAR: AvatarConfig = {
  skin: SKIN_TONES[2],
  hair: 'short',
  accessory: 'none',
  color: OUTFIT_COLORS[0],
  bg: AVATAR_BGS[0],
}

export function parseAvatarConfig(json: string | undefined | null): AvatarConfig {
  if (!json) return { ...DEFAULT_AVATAR }
  try {
    const raw: unknown = JSON.parse(json)
    if (!raw || typeof raw !== 'object') return { ...DEFAULT_AVATAR }
    const c = raw as Record<string, unknown>
    const pick = (value: unknown, allowed: readonly string[], fallback: string) =>
      typeof value === 'string' && allowed.includes(value) ? value : fallback
    return {
      skin: pick(c.skin, SKIN_TONES, DEFAULT_AVATAR.skin),
      hair: pick(c.hair, HAIR_STYLES, DEFAULT_AVATAR.hair),
      accessory: pick(c.accessory, ACCESSORIES, DEFAULT_AVATAR.accessory),
      color: pick(c.color, OUTFIT_COLORS, DEFAULT_AVATAR.color),
      bg: pick(c.bg, AVATAR_BGS, DEFAULT_AVATAR.bg),
    }
  } catch {
    return { ...DEFAULT_AVATAR }
  }
}

export function stringifyAvatarConfig(config: AvatarConfig): string {
  return JSON.stringify(config)
}

/** True when the stored config is anything beyond untouched default —
 * used to decide whether presence should bother broadcasting it. */
export function hasCustomAvatar(json: string | undefined | null): boolean {
  return Boolean(json && json.trim().length > 0)
}
