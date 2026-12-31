import test from 'node:test'
import assert from 'node:assert/strict'
import {
  createStore,
  emptyState,
  isValidState,
  isLegacyState,
  STORAGE_KEY,
  THEMES,
  VERSION,
} from '../js/store.js'

function memoryStorage(initial = {}) {
  const data = { ...initial }
  return {
    data,
    getItem: (key) => (key in data ? data[key] : null),
    setItem: (key, value) => { data[key] = String(value) },
    removeItem: (key) => { delete data[key] },
  }
}

test('fresh store starts empty with version 2, Arabic and demo pack', () => {
  const storage = memoryStorage()
  const store = createStore({ storage })
  assert.equal(store.state.version, VERSION)
  assert.equal(store.state.version, 2)
  assert.equal(store.state.settings.theme, 'gruvbox')
  assert.equal(store.state.settings.language, 'ar')
  assert.equal(store.state.settings.pack, 'demo')
  assert.equal(store.persistent, true)
  assert.equal(isValidState(emptyState()), true)
  assert.deepEqual(store.pack.best, {})
})

test('progress mutations persist and reload from the same key', () => {
  const storage = memoryStorage()
  const a = createStore({ storage })
  assert.equal(a.markSeen(3), true)
  assert.equal(a.markSeen(3), false, 'markSeen is idempotent')
  assert.equal(a.setLastPg(3), true)
  assert.equal(a.setBest('html', 70), true)
  assert.equal(a.setBest('html', 50), false, 'best score only improves')
  a.recordQuestion('q1', true, true)
  a.recordQuestion('q1', false, true)
  assert.equal(a.setTheme('gruvbox-light'), 'gruvbox-light')
  assert.equal(a.setLanguage('en'), 'en')
  assert.equal(a.setTheme('nonsense'), 'gruvbox')
  a.save()

  const b = createStore({ storage })
  assert.equal(b.pack.seen[3], 'end')
  assert.equal(b.pack.lastPg, 3)
  assert.equal(b.pack.best.html, 70)
  assert.deepEqual(b.pack.q.q1, { seen: 2, right: 1, wrong: 1, last: false })
  assert.equal(b.state.settings.theme, 'gruvbox')
  assert.equal(b.state.settings.language, 'en')
  assert.deepEqual(b.weakQuestionIds([{ id: 'q1' }, { id: 'q2' }]), ['q1'])
  b.recordQuestion('q2', false, false)
  assert.deepEqual(b.weakQuestionIds([{ id: 'q1' }, { id: 'q2' }, { id: 'q3' }]), ['q1'], 'skipped/never-attempted questions are not weak')
})

test('subjects keep isolated progress while settings stay global', () => {
  const storage = memoryStorage()
  const a = createStore({ storage })
  a.setBest('html', 80)
  a.recordQuestion('q1', true, true)
  a.markSeen(1)
  a.setLastPg(1)

  a.setActivePack('demo-bigo')
  assert.deepEqual(a.pack.best, {})
  assert.deepEqual(a.pack.q, {})
  assert.deepEqual(a.pack.seen, {})
  assert.equal(a.pack.lastPg, 0)
  a.setBest('big-o', 60)
  a.recordQuestion('q1', false, true)
  a.setTheme('gruvbox-light')
  a.setLanguage('en')

  assert.equal(a.state.settings.theme, 'gruvbox-light')
  assert.equal(a.state.settings.language, 'en')
  assert.equal(a.state.settings.pack, 'demo-bigo')

  const b = createStore({ storage })
  assert.equal(b.state.settings.pack, 'demo-bigo')
  assert.equal(b.pack.best['big-o'], 60)
  assert.equal(b.pack.q.q1.right, 0)
  b.setActivePack('demo')
  assert.equal(b.pack.best.html, 80)
  assert.equal(b.pack.q.q1.right, 1)
  assert.equal(b.pack.lastPg, 1)
  assert.equal(b.state.settings.language, 'en', 'language survives a subject switch')
})

test('corrupt or incompatible stored JSON falls back to empty state', () => {
  assert.equal(createStore({ storage: memoryStorage({ [STORAGE_KEY]: '{broken' }) }).pack.lastPg, 0)
  const future = createStore({ storage: memoryStorage({ [STORAGE_KEY]: JSON.stringify({ version: 999 }) }) })
  assert.equal(future.state.version, 2)
  assert.deepEqual(future.pack.best, {})
  assert.deepEqual(future.pack.runs, {})
})

test('version 1 data migrates into the demo subject on read', () => {
  const legacy = {
    version: 1,
    runs: { html: { title: 'قديم', finished: true, ids: [] } },
    last: 'html',
    best: { html: 72 },
    seen: { 1: 'end' },
    q: { q1: { seen: 1, right: 1, wrong: 0, last: true } },
    settings: { theme: 'gruvbox-light' },
    lastPg: 4,
  }
  const storage = memoryStorage({ [STORAGE_KEY]: JSON.stringify(legacy) })
  const store = createStore({ storage })
  assert.equal(isLegacyState(legacy), true)
  assert.equal(store.state.version, 2)
  assert.equal(store.state.settings.theme, 'gruvbox-light')
  assert.equal(store.state.settings.language, 'ar')
  assert.equal(store.state.settings.pack, 'demo')
  assert.equal(store.pack.best.html, 72)
  assert.equal(store.pack.seen[1], 'end')
  assert.equal(store.pack.lastPg, 4)
  assert.equal(store.pack.runs.html.title, 'قديم')
})

test('blocked storage degrades to in-memory without throwing', () => {
  const storage = {
    getItem() { throw new Error('blocked') },
    setItem() { throw new Error('blocked') },
  }
  const store = createStore({ storage })
  assert.equal(store.persistent, false)
  store.recordQuestion('q9', true, true)
  assert.equal(store.pack.q.q9.right, 1)
  assert.equal(store.persistent, false)
})

test('export/import round-trips every subject and validates with error codes', () => {
  const a = createStore({ storage: memoryStorage() })
  a.setBest('css', 90)
  a.recordQuestion('q2', true, true)
  a.setActivePack('demo-bigo')
  a.setBest('big-o', 55)
  const raw = a.exportData()
  const parsed = JSON.parse(raw)
  assert.equal(parsed.version, 2)
  assert.equal(parsed.settings.pack, 'demo-bigo')
  assert.equal(parsed.packs.demo.best.css, 90)
  assert.equal(parsed.packs['demo-bigo'].best['big-o'], 55)

  const b = createStore({ storage: memoryStorage() })
  b.importData(raw)
  assert.equal(b.state.settings.pack, 'demo-bigo')
  assert.equal(b.pack.best['big-o'], 55)
  b.setActivePack('demo')
  assert.equal(b.pack.best.css, 90)
  assert.equal(b.pack.q.q2.right, 1)
  assert.throws(
    () => b.importData('{nope'),
    (error) => error.code === 'bad-json' && /JSON/.test(error.message),
  )
  assert.throws(
    () => b.importData(JSON.stringify({ version: 999 })),
    (error) => error.code === 'incompatible' && /متوافق/.test(error.message),
  )
})

test('nested corruption and hostile best values are sanitised on load and import', () => {
  const hostile = {
    version: 2,
    settings: { theme: 'nonsense', language: 'fr', pack: 'demo' },
    packs: {
      demo: {
        runs: {
          html: null,
          css: {
            title: 'x',
            ids: ['q1', 'q1'],
            finished: false,
            pos: 99,
            answers: { q1: 'bad' },
            orders: { q1: [0, 0] },
            checked: { q1: 'yes' },
          },
        },
        best: { css: '<img src=x onerror=alert(1)>', html: 70, js: 150 },
        seen: { 1: 'end', 2: 'bogus' },
        q: { q1: { seen: 'x', right: 2, wrong: null, last: false }, q2: 'bad' },
        lastPg: '3',
      },
    },
  }
  const store = createStore({ storage: memoryStorage({ [STORAGE_KEY]: JSON.stringify(hostile) }) })
  assert.equal(store.state.settings.theme, 'gruvbox')
  assert.equal(store.state.settings.language, 'ar')
  assert.equal(store.pack.runs.html, undefined)
  assert.deepEqual(store.pack.runs.css.ids, ['q1'], 'duplicate ids removed')
  assert.equal(store.pack.runs.css.pos, 0, 'position clamped to valid range')
  assert.deepEqual(store.pack.runs.css.orders, {}, 'duplicate option order dropped')
  assert.equal(store.pack.best.html, 70)
  assert.equal(store.pack.best.css, undefined, 'string best value dropped')
  assert.equal(store.pack.best.js, undefined, 'out-of-range best dropped')
  assert.deepEqual(store.pack.seen, { 1: 'end' })
  assert.deepEqual(store.pack.q.q1, { seen: 0, right: 2, wrong: 0, last: false })
  assert.equal(store.pack.q.q2, undefined)
  assert.equal(store.pack.lastPg, 0)

  const viaImport = createStore({ storage: memoryStorage() })
  viaImport.importData(JSON.stringify(hostile))
  assert.equal(viaImport.pack.best.css, undefined)
  assert.equal(viaImport.pack.runs.css.answers.q1, undefined)
  viaImport.recordQuestion('q9', true, true)
  assert.deepEqual(viaImport.pack.q.q9, { seen: 1, right: 1, wrong: 0, last: true })
})

test('reserved object keys cannot pollute prototypes or become active packs', () => {
  const raw = `{
    "version": 2,
    "settings": { "theme": "gruvbox", "language": "en", "pack": "__proto__" },
    "packs": {
      "__proto__": { "runs": { "__proto__": { "ids": ["q1"] } }, "best": { "__proto__": 90 }, "seen": {}, "q": {} },
      "constructor": { "runs": {}, "best": {}, "seen": {}, "q": {} },
      "demo": {
        "runs": {},
        "best": {},
        "seen": {},
        "q": { "__proto__": { "seen": 5 }, "q1": { "seen": 1, "right": 1, "wrong": 0, "last": true } }
      }
    }
  }`
  const expectedProto = Object.getPrototypeOf({})
  const store = createStore({ storage: memoryStorage({ [STORAGE_KEY]: raw }) })
  assert.equal(store.state.settings.pack, 'demo')
  assert.equal(Object.getPrototypeOf(store.state.packs), expectedProto)
  assert.deepEqual(Object.keys(store.state.packs), ['demo'])
  assert.equal(Object.getPrototypeOf(store.pack.runs), expectedProto)
  assert.equal(typeof {}.seen, 'undefined')
  assert.deepEqual(Object.keys(store.pack.q), ['q1'])
  assert.equal(store.setActivePack('__proto__'), 'demo')
  store.setBest('__proto__', 90)
  store.recordQuestion('__proto__', true, true)
  assert.equal(Object.getPrototypeOf(store.pack.best), expectedProto)
  assert.deepEqual(store.pack.best, {})
  assert.deepEqual(Object.keys(store.pack.q), ['q1'])
  assert.equal(typeof {}.seen, 'undefined')
})

test('importing a version 1 export migrates it under demo and keeps the UI language', () => {
  const store = createStore({ storage: memoryStorage() })
  store.setLanguage('en')
  store.importData(JSON.stringify({
    version: 1,
    runs: {},
    last: '',
    best: { css: 64 },
    seen: {},
    q: {},
    settings: { theme: 'gruvbox' },
    lastPg: 2,
  }))
  assert.equal(store.state.version, 2)
  assert.equal(store.state.settings.language, 'en')
  assert.equal(store.pack.best.css, 64)
  assert.equal(store.pack.lastPg, 2)
})

test('clearProgress keeps theme, language and active subject but wipes every subject', () => {
  const store = createStore({ storage: memoryStorage() })
  store.setTheme(THEMES[1])
  store.setLanguage('en')
  store.setBest('html', 80)
  store.recordQuestion('q1', true, true)
  store.markSeen(1)
  store.setActivePack('demo-bigo')
  store.setBest('big-o', 70)
  store.setActivePack('demo')
  store.clearProgress()
  assert.equal(store.state.settings.theme, 'gruvbox-light')
  assert.equal(store.state.settings.language, 'en')
  assert.equal(store.state.settings.pack, 'demo')
  assert.deepEqual(store.pack.best, {})
  assert.deepEqual(store.pack.q, {})
  assert.deepEqual(store.pack.seen, {})
  assert.deepEqual(Object.keys(store.state.packs), ['demo'])
  store.setActivePack('demo-bigo')
  assert.deepEqual(store.pack.best, {})
})
