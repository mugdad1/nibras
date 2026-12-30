import test from 'node:test'
import assert from 'node:assert/strict'
import { createStore, emptyState, isValidState, STORAGE_KEY, THEMES } from '../js/store.js'

function memoryStorage(initial = {}) {
  const data = { ...initial }
  return {
    data,
    getItem: (key) => (key in data ? data[key] : null),
    setItem: (key, value) => { data[key] = String(value) },
    removeItem: (key) => { delete data[key] },
  }
}

test('fresh store starts empty with version and default theme', () => {
  const storage = memoryStorage()
  const store = createStore({ storage })
  assert.equal(store.state.version, 1)
  assert.equal(store.state.settings.theme, 'gruvbox')
  assert.equal(store.persistent, true)
  assert.equal(isValidState(emptyState()), true)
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
  assert.equal(a.setTheme('nonsense'), 'gruvbox')
  a.save()

  const b = createStore({ storage })
  assert.equal(b.state.seen[3], 'end')
  assert.equal(b.state.lastPg, 3)
  assert.equal(b.state.best.html, 70)
  assert.deepEqual(b.state.q.q1, { seen: 2, right: 1, wrong: 1, last: false })
  assert.equal(b.state.settings.theme, 'gruvbox')
  assert.deepEqual(b.weakQuestionIds([{ id: 'q1' }, { id: 'q2' }]), ['q1'])
})

test('corrupt or incompatible stored JSON falls back to empty state', () => {
  assert.equal(createStore({ storage: memoryStorage({ [STORAGE_KEY]: '{broken' }) }).state.lastPg, 0)
  const future = createStore({ storage: memoryStorage({ [STORAGE_KEY]: JSON.stringify({ version: 999 }) }) })
  assert.equal(future.state.version, 1)
  assert.deepEqual(future.state.runs, {})
})

test('blocked storage degrades to in-memory without throwing', () => {
  const storage = {
    getItem() { throw new Error('blocked') },
    setItem() { throw new Error('blocked') },
  }
  const store = createStore({ storage })
  assert.equal(store.persistent, false)
  store.recordQuestion('q9', true, true)
  assert.equal(store.state.q.q9.right, 1)
  assert.equal(store.persistent, false)
})

test('export/import round-trips and validates', () => {
  const a = createStore({ storage: memoryStorage() })
  a.setBest('css', 90)
  a.recordQuestion('q2', true, true)
  const raw = a.exportData()

  const b = createStore({ storage: memoryStorage() })
  b.importData(raw)
  assert.equal(b.state.best.css, 90)
  assert.equal(b.state.q.q2.right, 1)
  assert.throws(() => b.importData('{nope'), /JSON/)
  assert.throws(() => b.importData(JSON.stringify({ version: 2 })), /متوافق/)
})

test('clearProgress keeps the theme and wipes learning data', () => {
  const store = createStore({ storage: memoryStorage() })
  store.setTheme(THEMES[1])
  store.setBest('html', 80)
  store.recordQuestion('q1', true, true)
  store.markSeen(1)
  store.clearProgress()
  assert.deepEqual(store.state.best, {})
  assert.deepEqual(store.state.q, {})
  assert.deepEqual(store.state.seen, {})
  assert.equal(store.state.settings.theme, 'gruvbox-light')
})
