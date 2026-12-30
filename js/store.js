// Versioned progress storage. Works with localStorage in the browser and with
// any tiny storage adapter in tests; falls back to memory if storage is blocked.
//
// Document shape (version 2):
//   { version, settings: { theme, language, pack }, packs: { [packId]: packState } }
// Each content pack (subject) has isolated runs, best scores, reading marks and
// question stats, while appearance/language/active subject stay global. Version 1
// documents (flat single-pack state) are migrated automatically under "demo".

export const STORAGE_KEY = 'nibras.progress.v1'
export const VERSION = 2
export const THEMES = ['gruvbox', 'gruvbox-light']
export const LANGUAGES = ['ar', 'en']
export const DEFAULT_PACK_ID = 'demo'

export function emptyPackState() {
  return {
    runs: {},
    last: '',
    best: {},
    seen: {},
    q: {},
    lastPg: 0,
  }
}

export function emptyState() {
  return {
    version: VERSION,
    settings: { theme: 'gruvbox', language: 'ar', pack: DEFAULT_PACK_ID },
    packs: {},
  }
}

function isObject(value) {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

function normalizePackState(input) {
  return {
    runs: isObject(input?.runs) ? input.runs : {},
    last: typeof input?.last === 'string' ? input.last : '',
    best: isObject(input?.best) ? input.best : {},
    seen: isObject(input?.seen) ? input.seen : {},
    q: isObject(input?.q) ? input.q : {},
    lastPg: Number.isFinite(input?.lastPg) ? input.lastPg : 0,
  }
}

function normalizeSettings(input) {
  return {
    theme: THEMES.includes(input?.theme) ? input.theme : 'gruvbox',
    language: LANGUAGES.includes(input?.language) ? input.language : 'ar',
    pack: typeof input?.pack === 'string' && input.pack.trim() ? input.pack.trim() : DEFAULT_PACK_ID,
  }
}

export function isValidState(value) {
  return isObject(value)
    && value.version === VERSION
    && isObject(value.packs)
    && isObject(value.settings)
}

export function isLegacyState(value) {
  return isObject(value)
    && value.version === 1
    && isObject(value.runs)
    && isObject(value.best)
    && isObject(value.seen)
    && isObject(value.q)
}

function migrateLegacy(input) {
  const packId = typeof input.settings?.pack === 'string' && input.settings.pack.trim()
    ? input.settings.pack.trim()
    : DEFAULT_PACK_ID
  return {
    version: VERSION,
    settings: normalizeSettings({ theme: input.settings?.theme, language: 'ar', pack: packId }),
    packs: { [packId]: normalizePackState(input) },
  }
}

export function normalizeState(input) {
  if (isLegacyState(input)) return migrateLegacy(input)
  if (!isValidState(input)) return emptyState()
  const packs = {}
  for (const [id, value] of Object.entries(input.packs)) {
    if (typeof id === 'string' && id.trim() && isObject(value)) packs[id] = normalizePackState(value)
  }
  return {
    version: VERSION,
    settings: normalizeSettings(input.settings),
    packs,
  }
}

function codedError(code, message) {
  const error = new Error(message)
  error.code = code
  return error
}

function defaultStorage() {
  try {
    if (typeof globalThis.localStorage !== 'undefined') return globalThis.localStorage
  } catch {
    // Accessing localStorage can throw in sandboxed/private contexts.
  }
  return null
}

export function createStore({ storage = defaultStorage(), key = STORAGE_KEY, defaultPack = DEFAULT_PACK_ID } = {}) {
  let memory = null
  let persistent = true

  function persist(state) {
    try {
      if (!storage) throw new Error('no storage')
      storage.setItem(key, JSON.stringify(state))
      persistent = true
    } catch {
      persistent = false
    }
  }

  function read() {
    try {
      if (!storage) throw new Error('no storage')
      const raw = storage.getItem(key)
      if (!raw) return emptyState()
      const parsed = JSON.parse(raw)
      if (isValidState(parsed) || isLegacyState(parsed)) return normalizeState(parsed)
      return emptyState()
    } catch {
      persistent = false
      return memory ? normalizeState(memory) : emptyState()
    }
  }

  const state = read()
  if (!isValidState(state)) throw new Error('invalid Nibras state')
  memory = state

  function ensurePack(id) {
    const packId = typeof id === 'string' && id.trim() ? id.trim() : defaultPack
    if (!isObject(state.packs[packId])) state.packs[packId] = emptyPackState()
    return state.packs[packId]
  }

  function activePack() {
    if (!state.settings.pack) state.settings.pack = defaultPack
    return ensurePack(state.settings.pack)
  }

  ensurePack(state.settings.pack)

  function save() {
    memory = state
    persist(state)
  }

  const api = {
    get state() { return state },
    get pack() { return activePack() },
    get persistent() { return persistent },

    save,

    clearProgress() {
      Object.keys(state.packs).forEach((packId) => { delete state.packs[packId] })
      ensurePack(state.settings.pack)
      save()
    },

    resetAll() {
      const blank = emptyState()
      blank.settings.pack = defaultPack
      Object.keys(state).forEach((keyName) => { delete state[keyName] })
      Object.assign(state, blank)
      ensurePack(blank.settings.pack)
      save()
    },

    markSeen(pg) {
      const pack = activePack()
      if (pack.seen[pg] !== 'end') {
        pack.seen[pg] = 'end'
        save()
        return true
      }
      return false
    },

    setLastPg(pg) {
      const pack = activePack()
      if (pack.lastPg !== pg) {
        pack.lastPg = pg
        save()
        return true
      }
      return false
    },

    setBest(topicId, score) {
      const pack = activePack()
      const previous = pack.best[topicId]
      if (previous === undefined || score > previous) {
        pack.best[topicId] = score
        save()
        return true
      }
      return false
    },

    recordQuestion(qid, ok, answered = true) {
      const pack = activePack()
      const previous = pack.q[qid] || { seen: 0, right: 0, wrong: 0, last: null }
      const next = {
        seen: previous.seen + 1,
        right: previous.right + (ok ? 1 : 0),
        wrong: previous.wrong + (answered && !ok ? 1 : 0),
        last: answered ? !!ok : false,
      }
      pack.q[qid] = next
      save()
    },

    weakQuestionIds(questions) {
      const pack = activePack()
      return questions
        .filter((q) => pack.q[q.id]?.last === false)
        .sort((a, b) => (pack.q[b.id]?.wrong || 0) - (pack.q[a.id]?.wrong || 0))
        .map((q) => q.id)
    },

    setTheme(theme) {
      const next = THEMES.includes(theme) ? theme : 'gruvbox'
      state.settings.theme = next
      save()
      return next
    },

    setLanguage(lang) {
      const next = LANGUAGES.includes(lang) ? lang : 'ar'
      state.settings.language = next
      save()
      return next
    },

    setActivePack(packId) {
      const next = typeof packId === 'string' && packId.trim() ? packId.trim() : defaultPack
      state.settings.pack = next
      ensurePack(next)
      save()
      return next
    },

    exportData() {
      return JSON.stringify(state, null, 2)
    },

    importData(raw) {
      let parsed
      try {
        parsed = typeof raw === 'string' ? JSON.parse(raw) : raw
      } catch {
        throw codedError('bad-json', 'صيغة الملف ليست JSON صالحًا.')
      }
      if (!isValidState(parsed) && !isLegacyState(parsed)) {
        throw codedError('incompatible', 'ملف التقدّم غير متوافق مع نبراس.')
      }
      const next = normalizeState(parsed)
      Object.keys(state).forEach((keyName) => { delete state[keyName] })
      Object.assign(state, next)
      ensurePack(state.settings.pack)
      save()
      return true
    },
  }

  return api
}

export const store = createStore()
