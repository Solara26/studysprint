/**
 * StudyVerse scene banner — the room's chosen environment, drawn as a
 * small inline SVG scene over the theme gradient (no external images).
 * The host can switch scenes; everyone in the room sees the change
 * live because it rides the room record.
 */

import { useMutations, type RecordData } from 'deepspace'
import type { StudyRoom } from '../../schemas/study-rooms-schema'
import { VERSE_THEMES, verseTheme } from '../../lib/verse'
import { useRoomHost } from '../studysprint/useRoomHost'

function SceneArt({ id }: { id: string }) {
  switch (id) {
    case 'beach':
      return (
        <g>
          <circle cx="196" cy="22" r="13" fill="#fde68a" />
          <path d="M0 62 Q30 54 60 62 T120 62 T180 62 T240 62 V84 H0 Z" fill="#fef3c7" opacity="0.9" />
          <path d="M0 70 Q30 63 60 70 T120 70 T180 70 T240 70 V84 H0 Z" fill="#fde68a" />
          <path d="M28 58 q6 -14 16 -16 M36 44 q10 -2 14 4" stroke="#0ea5e9" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </g>
      )
    case 'space':
      return (
        <g fill="#ffffff">
          <circle cx="30" cy="18" r="1.8" />
          <circle cx="80" cy="10" r="1.3" />
          <circle cx="150" cy="16" r="1.6" />
          <circle cx="205" cy="30" r="1.3" />
          <circle cx="110" cy="30" r="1.2" />
          <circle cx="55" cy="34" r="1.1" />
          <circle cx="215" cy="58" r="16" fill="#a78bfa" />
          <ellipse cx="215" cy="58" rx="26" ry="6" fill="none" stroke="#c4b5fd" strokeWidth="2.5" />
          <path d="M36 62 l6 -12 6 12 -6 -3 Z" fill="#fbbf24" />
        </g>
      )
    case 'cabin':
      return (
        <g>
          <path d="M96 66 L120 40 L144 66 Z" fill="#451a03" />
          <rect x="104" y="58" width="32" height="20" fill="#78350f" />
          <rect x="115" y="64" width="10" height="14" fill="#fbbf24" />
          <path d="M30 78 L42 52 L54 78 Z" fill="#14532d" />
          <path d="M180 78 L194 46 L208 78 Z" fill="#14532d" />
          <g stroke="#bae6fd" strokeWidth="1.6" strokeLinecap="round" opacity="0.8">
            <line x1="20" y1="8" x2="16" y2="18" />
            <line x1="70" y1="4" x2="66" y2="14" />
            <line x1="160" y1="8" x2="156" y2="18" />
            <line x1="225" y1="4" x2="221" y2="14" />
          </g>
        </g>
      )
    case 'cafe':
      return (
        <g>
          <circle cx="34" cy="20" r="12" fill="#fde047" />
          <g stroke="#fde047" strokeWidth="2" strokeLinecap="round">
            <line x1="34" y1="2" x2="34" y2="6" />
            <line x1="16" y1="20" x2="20" y2="20" />
            <line x1="48" y1="20" x2="52" y2="20" />
          </g>
          <path d="M96 78 q-4 -22 10 -30 M150 78 q4 -22 -10 -30" stroke="#166534" strokeWidth="3" fill="none" />
          <path d="M100 52 q14 -10 26 0 q-14 8 -26 0 M124 52 q14 -10 26 0 q-14 8 -26 0" fill="#22c55e" />
          <g>
            <path d="M196 56 h26 l-3 16 h-20 Z" fill="#ffffff" />
            <path d="M222 60 q8 2 0 10" stroke="#ffffff" strokeWidth="3" fill="none" />
            <path d="M202 50 q3 -4 0 -8 M212 50 q3 -4 0 -8" stroke="#fef9c3" strokeWidth="2" fill="none" strokeLinecap="round" />
          </g>
        </g>
      )
    default: // library
      return (
        <g>
          <g>
            <rect x="18" y="34" width="10" height="34" fill="#fbbf24" />
            <rect x="30" y="28" width="10" height="40" fill="#f87171" />
            <rect x="42" y="38" width="9" height="30" fill="#60a5fa" />
            <rect x="53" y="31" width="10" height="37" fill="#34d399" />
            <rect x="14" y="68" width="54" height="4" fill="#451a03" />
          </g>
          <g>
            <rect x="178" y="30" width="10" height="38" fill="#a78bfa" />
            <rect x="190" y="36" width="9" height="32" fill="#fbbf24" />
            <rect x="201" y="27" width="10" height="41" fill="#f472b6" />
            <rect x="174" y="68" width="54" height="4" fill="#451a03" />
          </g>
          <circle cx="120" cy="30" r="9" fill="#fef3c7" opacity="0.95" />
          <path d="M120 39 v6 M108 52 h24" stroke="#fef3c7" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )
  }
}

export default function VerseScene({ room }: { room: RecordData<StudyRoom> }) {
  const theme = verseTheme(room.data.verseTheme)
  const { canControl } = useRoomHost(room)
  const { put: putRoom } = useMutations<StudyRoom>('study-rooms')

  return (
    <div
      className="relative mb-4 overflow-hidden rounded-2xl text-white shadow-sm"
      style={{ background: theme.gradient }}
    >
      <svg
        viewBox="0 0 240 84"
        preserveAspectRatio="xMidYMid slice"
        className="block h-24 w-full sm:h-28"
        aria-hidden
      >
        <SceneArt id={theme.id} />
      </svg>
      <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end gap-x-3 gap-y-1 bg-gradient-to-t from-black/45 to-transparent p-3 pt-8">
        <p className="text-sm font-semibold">
          {theme.emoji} StudyVerse · {theme.name}
        </p>
        <p className="text-xs text-white/85">{theme.blurb}</p>
        <p className="text-xs text-white/70">Pairs with 🎧 {theme.suggestedSoundLabel}</p>
        {canControl && (
          <label className="ml-auto flex items-center gap-1.5 text-xs">
            Scene
            <select
              value={theme.id}
              onChange={(e) => void putRoom(room.recordId, { verseTheme: e.target.value })}
              className="rounded-md border border-white/40 bg-black/30 px-2 py-1 text-xs text-white"
              aria-label="Change the room's StudyVerse scene"
            >
              {VERSE_THEMES.map((t) => (
                <option key={t.id} value={t.id} className="text-foreground">
                  {t.emoji} {t.name}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
    </div>
  )
}
