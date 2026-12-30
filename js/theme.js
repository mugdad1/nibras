import { THEMES } from './store.js'

export function applyTheme(theme) {
  const next = THEMES.includes(theme) ? theme : 'gruvbox'
  document.documentElement.setAttribute('data-theme', next)
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', next === 'gruvbox-light' ? '#fbf1c7' : '#1d2021')
  return next
}

export function toggleTheme(theme) {
  return applyTheme(theme === 'gruvbox' ? 'gruvbox-light' : 'gruvbox')
}
