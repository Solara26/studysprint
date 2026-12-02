/**
 * Light/dark toggle for the brand themes. Flips <html data-theme> between
 * `studysprint` and `studysprint-dark` and persists the choice (index.html
 * re-applies it before first paint on the next load).
 */

import { useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import { getActiveTheme } from '../themes'
import { applyTheme, isDarkTheme, DARK_THEME, LIGHT_THEME } from '../lib/theme'

export default function ThemeToggle() {
  const [theme, setTheme] = useState<string>(() => getActiveTheme())
  const dark = isDarkTheme(theme)

  function toggle() {
    const next = dark ? LIGHT_THEME : DARK_THEME
    applyTheme(next)
    setTheme(next)
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      className="inline-flex h-10 w-10 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
    >
      {dark ? (
        <Sun className="h-4 w-4" aria-hidden />
      ) : (
        <Moon className="h-4 w-4" aria-hidden />
      )}
    </button>
  )
}
