/**
 * Theme switching — the brand light/dark pair.
 *
 * The active theme lives on <html data-theme>; index.html applies the
 * stored choice before first paint (inline script) so a returning dark
 * mode user never sees a light flash. This module is the in-app side:
 * read, apply, persist. The storage key must match index.html's script.
 */

import { THEMES, type ThemeId } from '../themes'

export const THEME_STORAGE_KEY = 'studysprint-theme'
export const LIGHT_THEME: ThemeId = 'studysprint'
export const DARK_THEME: ThemeId = 'studysprint-dark'

export function isThemeId(value: string | null): value is ThemeId {
  return !!value && THEMES.some((t) => t.id === value)
}

export function storedTheme(): ThemeId | null {
  try {
    const value = localStorage.getItem(THEME_STORAGE_KEY)
    return isThemeId(value) ? value : null
  } catch {
    return null
  }
}

export function applyTheme(id: ThemeId): void {
  document.documentElement.setAttribute('data-theme', id)
  try {
    localStorage.setItem(THEME_STORAGE_KEY, id)
  } catch {
    /* private mode etc. — theme still applies for this page view */
  }
}

export function isDarkTheme(id: string | null): boolean {
  return id === DARK_THEME || id === 'slate'
}
