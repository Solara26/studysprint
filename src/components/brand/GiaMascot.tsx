/**
 * Gia, the StudySprint mascot — an inline SVG study-buddy robot.
 *
 * No external assets (per the upgrade spec): the art is drawn here with
 * the brand palette — violet body, navy face screen, mint ears/eyes,
 * warm-yellow smile and antenna star. `variant="face"` renders just the
 * head for tight spots (nav, cards); `animated` adds the gentle float
 * (disabled under prefers-reduced-motion in styles.css).
 */

import { useId } from 'react'

export default function GiaMascot({
  size = 120,
  variant = 'full',
  animated = false,
  className = '',
}: {
  size?: number
  variant?: 'full' | 'face'
  animated?: boolean
  className?: string
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const gradId = `gia-grad-${uid}`

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 140 140"
      role="img"
      aria-label="Gia, your AI study buddy"
      className={`${animated ? 'animate-gia-float' : ''} ${className}`}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#8b5cf6" />
          <stop offset="100%" stopColor="#6d28d9" />
        </linearGradient>
      </defs>

      {/* Antenna + star */}
      <line x1="70" y1="16" x2="70" y2="34" stroke="#1d1b4b" strokeWidth="4" strokeLinecap="round" />
      <circle cx="70" cy="12" r="7" fill="#fbbf24" />
      <circle cx="70" cy="12" r="3" fill="#fde68a" />

      {/* Ears */}
      <circle cx="24" cy="74" r="10" fill="#34d399" />
      <circle cx="116" cy="74" r="10" fill="#34d399" />

      {/* Head */}
      <rect x="30" y="32" width="80" height="78" rx="26" fill={`url(#${gradId})`} />
      {/* Face screen */}
      <rect x="42" y="46" width="56" height="48" rx="18" fill="#171233" />
      {/* Eyes */}
      <circle cx="59" cy="66" r="5.5" fill="#6ee7b7" />
      <circle cx="81" cy="66" r="5.5" fill="#6ee7b7" />
      <circle cx="60.8" cy="64.2" r="1.8" fill="#ffffff" />
      <circle cx="82.8" cy="64.2" r="1.8" fill="#ffffff" />
      {/* Smile */}
      <path d="M59 79 Q70 88 81 79" stroke="#fcd34d" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      {/* Cheeks */}
      <ellipse cx="49" cy="78" rx="4" ry="2.5" fill="#f9a8d4" opacity="0.75" />
      <ellipse cx="91" cy="78" rx="4" ry="2.5" fill="#f9a8d4" opacity="0.75" />

      {variant === 'full' && (
        <>
          {/* Body */}
          <rect x="47" y="106" width="46" height="24" rx="11" fill="#6d28d9" />
          {/* Open book */}
          <g stroke="#1d1b4b" strokeWidth="2" strokeLinejoin="round">
            <path d="M70 116 C62 110 52 108 44 111 L44 126 C52 123 62 125 70 131 Z" fill="#ffffff" />
            <path d="M70 116 C78 110 88 108 96 111 L96 126 C88 123 78 125 70 131 Z" fill="#fef3c7" />
          </g>
          <line x1="70" y1="116" x2="70" y2="131" stroke="#1d1b4b" strokeWidth="2" />
        </>
      )}
    </svg>
  )
}
