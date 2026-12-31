import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { validatePack } from '../scripts/validate-pack.mjs'
import { validateCatalog } from '../scripts/validate-catalog.mjs'
import { assertPackShape } from '../js/content.js'
import { normalizeArabic } from '../js/search.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const packsRoot = path.join(root, 'packs')
const demoDir = path.join(packsRoot, 'demo')

test('the bundled demo pack passes schema validation', () => {
  const result = validatePack(demoDir)
  assert.deepEqual(result.errors, [])
  assert.equal(result.stats.topics, 3)
  assert.equal(result.stats.pages, 6)
  assert.equal(result.stats.questions, 18)
  assert.deepEqual(result.stats.byKind, { M: 6, S: 6, C: 6 })
})

test('demo pack questions cover every topic and every kind', () => {
  const result = validatePack(demoDir)
  assert.equal(result.warnings.length, 0)
})

test('the bundled English LTR demo pack passes schema validation', () => {
  const result = validatePack(path.join(packsRoot, 'demo-bigo'))
  assert.deepEqual(result.errors, [])
  assert.equal(result.stats.topics, 1)
  assert.equal(result.stats.pages, 2)
  assert.equal(result.stats.questions, 6)
  assert.deepEqual(result.stats.byKind, { M: 2, S: 2, C: 2 })
  assert.deepEqual(result.warnings, [])
})

test('catalog lists every demo subject and a valid default', () => {
  const result = validateCatalog(packsRoot)
  assert.deepEqual(result.errors, [])
  assert.equal(result.stats.default, 'demo')
  assert.deepEqual(result.stats.packs, ['demo', 'demo-bigo'])
})

test('runtime pack shape check matches the schema for good and bad packs', () => {
  const read = (dir) => ({
    pack: JSON.parse(fs.readFileSync(path.join(dir, 'pack.json'), 'utf8')),
    questions: JSON.parse(fs.readFileSync(path.join(dir, 'questions.json'), 'utf8')),
  })
  for (const id of ['demo', 'demo-bigo']) {
    const { pack, questions } = read(path.join(packsRoot, id))
    assert.doesNotThrow(() => assertPackShape(pack, questions, id))
  }
  const code = (mutate) => {
    const { pack, questions } = read(path.join(packsRoot, 'demo'))
    const copy = structuredClone({ pack, questions })
    mutate(copy.pack, copy.questions)
    assert.throws(() => assertPackShape(copy.pack, copy.questions, 'demo'), (error) => error.code === 'invalid-pack')
  }
  code((pack) => { pack.dir = 'up' })
  code((pack) => { pack.title.ar = '' })
  code((pack) => { pack.topics[0].pages[0].md = '../../index.html' })
  code((pack) => { pack.topics[0].pages[0].md = 'https://example.com/page.md' })
  code((pack) => { pack.topics[0].pages[0].md = '/etc/passwd' })
  code((pack, questions) => { questions[0].id = '__proto__' })
  code((pack, questions) => { questions[0].id = questions[1].id })
  code((pack, questions) => {
    const target = questions.find((q) => q.k === 'C')
    target.keys.push(['extra'])
  })
  code((pack, questions) => {
    const target = questions.find((q) => q.k !== 'C')
    target.answer = 99
  })
  code((pack, questions) => {
    const target = questions.find((q) => q.k !== 'C')
    target.topic = questions.find((q) => q.topic !== target.topic)?.topic || 'other'
  })
  code((pack, questions) => {
    const q = questions.find((item) => item.k !== 'C')
    const otherPage = pack.topics.filter((topic) => topic.id !== q.topic).flatMap((topic) => topic.pages)[0]
    q.pg = otherPage.pg
  })
})

test('Arabic normalization handles demo search terms', () => {
  assert.equal(normalizeArabic('أساسيات'), normalizeArabic('اساسيات'))
  assert.equal(normalizeArabic('مذاكرة'), normalizeArabic('مذاكره'))
})
