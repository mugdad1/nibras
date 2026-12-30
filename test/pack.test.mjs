import test from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { validatePack } from '../scripts/validate-pack.mjs'
import { validateCatalog } from '../scripts/validate-catalog.mjs'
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

test('Arabic normalization handles demo search terms', () => {
  assert.equal(normalizeArabic('أساسيات'), normalizeArabic('اساسيات'))
  assert.equal(normalizeArabic('مذاكرة'), normalizeArabic('مذاكره'))
})
