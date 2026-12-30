import test from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { validatePack } from '../scripts/validate-pack.mjs'
import { normalizeArabic } from '../js/search.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const demoDir = path.join(root, 'packs', 'demo')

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

test('Arabic normalization handles demo search terms', () => {
  assert.equal(normalizeArabic('أساسيات'), normalizeArabic('اساسيات'))
  assert.equal(normalizeArabic('مذاكرة'), normalizeArabic('مذاكره'))
})
