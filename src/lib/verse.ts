/**
 * StudyVerse scenes (Phase 5) — a study room's virtual environment.
 *
 * Scoped honestly: these are themed room skins, not a 3D world. Each
 * scene is a CSS gradient + a small inline SVG banner (no external
 * images) + an accent, stored per room in `study-rooms.verseTheme`
 * and applied by the room page. Each scene also names the Phase 2
 * ambient sound that pairs with it — the pairing is a suggestion the
 * room shows; the sound itself stays per-student (AmbientSounds).
 */

export interface VerseTheme {
  id: string
  name: string
  emoji: string
  /** One-line flavour shown in the picker. */
  blurb: string
  /** CSS background for the room's scene banner / header tint. */
  gradient: string
  /** Sound kind from AmbientSounds that pairs with this scene. */
  suggestedSound: 'rain' | 'waves' | 'focus' | 'hush'
  suggestedSoundLabel: string
}

export const VERSE_THEMES: VerseTheme[] = [
  {
    id: 'library',
    name: 'Old Library',
    emoji: '📚',
    blurb: 'Towering shelves, warm lamps, hushed pages.',
    gradient: 'linear-gradient(135deg, #78350f 0%, #92400e 55%, #b45309 100%)',
    suggestedSound: 'hush',
    suggestedSoundLabel: 'Soft hush',
  },
  {
    id: 'beach',
    name: 'Beach Deck',
    emoji: '🏖️',
    blurb: 'Sea breeze and gulls — revision with a view.',
    gradient: 'linear-gradient(135deg, #0284c7 0%, #38bdf8 55%, #fde68a 130%)',
    suggestedSound: 'waves',
    suggestedSoundLabel: 'Ocean waves',
  },
  {
    id: 'space',
    name: 'Space Station',
    emoji: '🚀',
    blurb: 'Orbiting above it all. Zero gravity, zero distractions.',
    gradient: 'linear-gradient(135deg, #171233 0%, #312e81 60%, #6d28d9 100%)',
    suggestedSound: 'focus',
    suggestedSoundLabel: 'Deep focus',
  },
  {
    id: 'cabin',
    name: 'Cozy Cabin',
    emoji: '🏕️',
    blurb: 'Rain on the roof, fire in the grate, books open.',
    gradient: 'linear-gradient(135deg, #431407 0%, #7c2d12 55%, #c2410c 100%)',
    suggestedSound: 'rain',
    suggestedSoundLabel: 'Rain',
  },
  {
    id: 'cafe',
    name: 'Kingston Café',
    emoji: '☕',
    blurb: 'Sunshine, sorrel on ice, and a table by the window.',
    gradient: 'linear-gradient(135deg, #14532d 0%, #16a34a 55%, #facc15 130%)',
    suggestedSound: 'hush',
    suggestedSoundLabel: 'Soft hush',
  },
]

export const DEFAULT_VERSE_THEME = 'library'

export function verseTheme(id: string | undefined | null): VerseTheme {
  return VERSE_THEMES.find((t) => t.id === id) ?? VERSE_THEMES[0]
}
