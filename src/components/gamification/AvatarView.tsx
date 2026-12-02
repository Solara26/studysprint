/**
 * Renders a student's avatar from its config — a friendly round
 * character drawn entirely in SVG (skin, hair, accessory, outfit,
 * background), in the same no-external-assets spirit as the Gia
 * mascot. Used on the dashboard, in room presence, on the weekly
 * leaderboard and in Brain Battle.
 */

import { HAIR_COLOR, type AvatarConfig } from '../../lib/avatar'

export default function AvatarView({
  config,
  size = 40,
  className = '',
}: {
  config: AvatarConfig
  size?: number
  className?: string
}) {
  const { skin, hair, accessory, color, bg } = config
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      role="img"
      aria-label="Student avatar"
      className={`shrink-0 rounded-full ${className}`}
    >
      <rect x="0" y="0" width="100" height="100" fill={bg} />
      {/* Outfit / shoulders */}
      <path d="M14 100 C14 76 32 68 50 68 C68 68 86 76 86 100 Z" fill={color} />
      {/* Neck */}
      <rect x="44" y="58" width="12" height="12" rx="4" fill={skin} />
      {/* Long hair sits behind the face */}
      {hair === 'long' && (
        <path d="M26 34 C26 16 74 16 74 34 L74 66 C74 72 66 72 66 66 L66 40 L34 40 L34 66 C34 72 26 72 26 66 Z" fill={HAIR_COLOR} />
      )}
      {/* Head */}
      <circle cx="50" cy="42" r="21" fill={skin} />
      {/* Hair styles (top of head) */}
      {hair === 'short' && (
        <path d="M29 40 C29 22 71 22 71 40 C71 33 62 30 50 30 C38 30 29 33 29 40 Z" fill={HAIR_COLOR} />
      )}
      {hair === 'curly' && (
        <g fill={HAIR_COLOR}>
          <circle cx="33" cy="30" r="7" />
          <circle cx="43" cy="25" r="8" />
          <circle cx="54" cy="25" r="8" />
          <circle cx="64" cy="29" r="7" />
          <circle cx="29" cy="38" r="5" />
          <circle cx="71" cy="38" r="5" />
        </g>
      )}
      {hair === 'puffs' && (
        <g fill={HAIR_COLOR}>
          <path d="M31 38 C31 24 69 24 69 38 C69 32 60 29 50 29 C40 29 31 32 31 38 Z" />
          <circle cx="28" cy="24" r="9" />
          <circle cx="72" cy="24" r="9" />
        </g>
      )}
      {/* Eyes + smile */}
      <circle cx="43" cy="44" r="2.4" fill="#26221f" />
      <circle cx="57" cy="44" r="2.4" fill="#26221f" />
      <path d="M44 52 Q50 57 56 52" stroke="#26221f" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <ellipse cx="36" cy="51" rx="3.4" ry="2" fill="#f9a8d4" opacity="0.7" />
      <ellipse cx="64" cy="51" rx="3.4" ry="2" fill="#f9a8d4" opacity="0.7" />
      {/* Accessories */}
      {accessory === 'glasses' && (
        <g stroke="#26221f" strokeWidth="2" fill="none">
          <circle cx="42" cy="44" r="7.5" />
          <circle cx="58" cy="44" r="7.5" />
          <line x1="49.5" y1="43" x2="50.5" y2="43" strokeWidth="2.5" />
        </g>
      )}
      {accessory === 'headphones' && (
        <g>
          <path d="M28 44 C28 24 72 24 72 44" stroke="#374151" strokeWidth="4" fill="none" />
          <rect x="24" y="40" width="9" height="16" rx="4" fill="#374151" />
          <rect x="67" y="40" width="9" height="16" rx="4" fill="#374151" />
        </g>
      )}
      {accessory === 'cap' && (
        <g>
          <path d="M28 36 C28 20 72 20 72 36 L72 38 L28 38 Z" fill={color} />
          <path d="M28 38 L78 38 C78 42 72 44 64 44 L28 44 Z" fill={color} opacity="0.8" />
        </g>
      )}
      {accessory === 'star' && (
        <path
          d="M70 18 L72.2 24 L78.5 24.3 L73.6 28.2 L75.2 34.3 L70 30.9 L64.8 34.3 L66.4 28.2 L61.5 24.3 L67.8 24 Z"
          fill="#fbbf24"
          stroke="#b45309"
          strokeWidth="1"
        />
      )}
    </svg>
  )
}
