// Versioned progress storage. Works with localStorage in the browser and with
// any tiny storage adapter in tests; falls back to memory if storage is blocked.

export const STORAGE_KEY = 'nibras.progress.v1'
export const VERSION = 1
export const THEMES = ['gruvbox', 'gruvbox-light']

export function emptyState() {
  return {
    version: VERSION,
    runs: {},
    last: '',
    best: {},
    seen: {},
    q: {},
    settings: { theme: 'gruvbox' },
    lastPg: 0,
  }
}

function isObject(value) {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

export function isValidState(value) {
  return isObject(value)
    && value.version === VERSION
    && isObject(value.runs)
    && isObject(value.best)
    && isObject(value.seen)
    && isObject(value.q)
    && isObject(value.settings)
}

function normalizeState(input) {
  const base = emptyState()
  const state = {
    version: VERSION,
    runs: isObject(input.runs) ? input.runs : {},
    last: typeof input.last === 'string' ? input.last : '',
    best: isObject(input.best) ? input.best : {},
    seen: isObject(input.seen) ? input.seen : {},
    q: isObject(input.q) ? input.q : {},
    settings: {
      theme: THEMES.includes(input.settings?.theme) ? input.settings.theme : 'gruvbox',
    },
    lastPg: Number.isFinite(input.lastPg) ? input.lastPg : 0,
  }
  return state
}

function defaultStorage() {
  try {
    if (typeof globalThis.localStorage !== 'undefined') return globalThis.localStorage
  } catch {
    // Accessing localStorage can throw in sandboxed/private contexts.
  }
  return null
}

export function createStore({ storage = defaultStorage(), key = STORAGE_KEY } = {}) {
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
      if (!isValidState(parsed)) return emptyState()
      return normalizeState(parsed)
    } catch {
      persistent = false
      return memory ? normalizeState(memory) : emptyState()
    }
  }

  const state = read()
  memory = state

  function save() {
    memory = state
    persist(state)
  }

  const api = {
    get state() { return state },
    get persistent() { return persistent },

    save,

    clearProgress() {
      const theme = state.settings.theme
      const blank = emptyState()
      blank.settings.theme = theme
      Object.keys(state).forEach((keyName) => { delete state[keyName] })
      Object.assign(state, blank)
      save()
    },

    resetAll() {
      const blank = emptyState()
      Object.keys(state).forEach((keyName) => { delete state[keyName] })
      Object.assign(state, blank)
      save()
    },

    markSeen(pg) {
      if (state.seen[pg] !== 'end') {
        state.seen[pg] = 'end'
        save()
        return true
      }
      return false
    },

    setLastPg(pg) {
      if (state.lastPg !== pg) {
        state.lastPg = pg
        save()
        return true
      }
      return false
    },

    setBest(topicId, score) {
      const previous = state.best[topicId]
      if (previous === undefined || score > previous) {
        state.best[topicId] = score
        save()
        return true
      }
      return false
    },

    recordQuestion(qid, ok, answered = true) {
      const previous = state.q[qid] || { seen: 0, right: 0, wrong: 0, last: null }
      const next = {
        seen: previous.seen + 1,
        right: previous.right + (ok ? 1 : 0),
        wrong: previous.wrong + (answered && !ok ? 1 : 0),
        last: answered ? !!ok : false,
      }
      state.q[qid] = next
      save()
    },

    weakQuestionIds(questions) {
      return questions
        .filter((q) => state.q[q.id]?.last === false)
        .sort((a, b) => (state.q[b.id]?.wrong || 0) - (state.q[a.id]?.wrong || 0))
        .map((q) => q.id)
    },

    setTheme(theme) {
      const next = THEMES.includes(theme) ? theme : 'gruvbox'
      state.settings.theme = next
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
        throw new Error('صيغة الملف ليست JSON صالحًا.')
      }
      if (!isValidState(parsed)) throw new Error('ملف التقدّم غير متوافق مع نبراس.')
      const next = normalizeState(parsed)
      Object.keys(state).forEach((keyName) => { delete state[keyName] })
      Object.assign(state, next)
      save()
      return true
    },
  }

  return api
}

export const store = createStore()
