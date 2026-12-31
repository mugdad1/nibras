import { escapeHtml } from './markdown.js'

export const esc = escapeHtml

const PATHS = {
  code: 'M7 6 1.5 12 7 18M17 6l5.5 6-5.5 6M14 3l-4 18',
  book: 'M12 6C9 4 5 3 2 4v15q5-1 10 2 5-3 10-2V4q-5-1-10 2v15',
  test: 'M9 5H6q-2 0-2 2v13q0 2 2 2h12q2 0 2-2V7q0-2-2-2h-3M9 3h6v4H9zM8 14l3 3 5-6',
  sliders: 'M3 6h3m4 0h11M3 12h11m4 0h3M3 18h6m4 0h8M6 4v4h4V4zM14 10v4h4v-4zM9 16v4h4v-4z',
  search: 'M17.5 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0zM16 16l5.5 5.5',
  chat: 'M5 4h14q2 0 2 2v10q0 2-2 2H9l-6 4V6q0-2 2-2ZM7 9h10M7 13h6',
  check: 'm4 12 5 5L20 6',
  cross: 'm6 6 12 12M6 18 18 6',
  reset: 'M4 5v6h6M4 11a8.25 8.25 0 1 1 1.8 6.6',
  lang: 'M2 5h12M8 2v3M4 8q2 5 8 8M12 5q-2 8-10 12M13 21l4.5-12L22 21m-7.5-4h6',
  list: 'M4 6h1m4 0h12M4 12h1m4 0h12M4 18h1m4 0h12',
  sun: 'M12 4V2M12 22v-2M4 12H2M22 12h-2M5.6 5.6 4.2 4.2M19.8 19.8l-1.4-1.4M18.4 5.6l1.4-1.4M4.2 19.8l1.4-1.4M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0z',
  moon: 'M20 15.5A8.5 8.5 0 0 1 8.5 4 8.5 8.5 0 1 0 20 15.5z',
  gear: 'M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1.03 1.56V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1.11-1.56 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.7 1.7 0 0 0 .34-1.87 1.7 1.7 0 0 0-1.56-1.03H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.65 8.6a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34h.08A1.7 1.7 0 0 0 10.12 2.7V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1.03 1.56 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87v.08a1.7 1.7 0 0 0 1.56 1.03H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1.03z',
  download: 'M12 3v12m-5-5 5 5 5-5M4 21h16',
  upload: 'M12 21V9m-5 5 5-5 5 5M4 3h16',
  trash: 'M4 7h16M9 7V4h6v3m-8 0 1 14h8l1-14M10 11v6m4-6v6',
}

export function ico(name, extraClass = '') {
  if (!name || !PATHS[name]) return ''
  return `<svg viewBox="0 0 24 24" class="ico ${extraClass}" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true"><path d="${PATHS[name]}"></path></svg>`
}

export function btn(action, label, variant = '', icon = '', extra = '') {
  return `<button type="button" class="btn ${variant}" data-a="${esc(action)}" ${extra}>${ico(icon)}<span>${esc(String(label ?? ''))}</span></button>`
}

export function meter(done, total) {
  const pct = total > 0 ? Math.min(100, Math.round((done * 100) / total)) : 0
  return `<div class="meter" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${done}"><i style="width:${pct}%"></i></div>`
}

export function badge(label, variant = '') {
  return `<span class="badge ${variant}">${label}</span>`
}
