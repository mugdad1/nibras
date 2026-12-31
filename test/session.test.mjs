import test from 'node:test'
import assert from 'node:assert/strict'
import {
  shuffle,
  createRun,
  topicRunIds,
  finalIds,
  finalBreakdown,
  customPool,
  customIds,
  matches,
  isComplete,
  isCorrect,
  answeredCount,
  questionState,
  scoreRun,
  kindBreakdown,
  wrongIds,
  sanitizeRun,
  recordRunResults,
} from '../js/session.js'

const questions = [
  { id: 'm1', topic: 't1', k: 'M', opts: ['a', 'b', 'c'], answer: 1 },
  { id: 's1', topic: 't1', k: 'S', opts: ['x', 'y'], answer: 0 },
  { id: 'c1', topic: 't1', k: 'C', keys: [['let'], ['x']], ci: true, code: '«gap» «gap»' },
  { id: 'm2', topic: 't2', k: 'M', opts: ['a', 'b'], answer: 0 },
  { id: 'c2', topic: 't2', k: 'C', keys: [['const']], code: '«gap» y = 1' },
]
const byId = new Map(questions.map((q) => [q.id, q]))
const pack = { topics: [{ id: 't1', group: 'g1' }, { id: 't2', group: 'g2' }], questions, topicsById: new Map([['t1', { id: 't1', group: 'g1' }], ['t2', { id: 't2', group: 'g2' }]]) }

const seq = (values) => {
  let i = 0
  return () => values[i++ % values.length]
}

test('shuffle is deterministic with an injected rng and keeps every item', () => {
  const rng = seq([0.1, 0.7, 0.3, 0.9, 0.2, 0.5])
  const input = [1, 2, 3, 4, 5]
  const out = shuffle(input, rng)
  assert.deepEqual([...out].sort(), input)
  assert.deepEqual(input, [1, 2, 3, 4, 5], 'original array untouched')
  assert.deepEqual(out, shuffle([1, 2, 3, 4, 5], seq([0.1, 0.7, 0.3, 0.9, 0.2, 0.5])))
})

test('createRun builds shuffled option orders and empty state', () => {
  const run = createRun({ title: 'اختبار', mode: 'practice', ids: ['m1', 'c1'], questions })
  assert.equal(run.pos, 0)
  assert.equal(run.finished, false)
  assert.deepEqual(Object.keys(run.orders), ['m1'])
  assert.deepEqual([...run.orders.m1].sort(), [0, 1, 2])
  assert.equal(run.orders.c1, undefined)
})

test('topicRunIds returns only that topic’s questions', () => {
  const ids = topicRunIds('t1', questions, seq([0.3, 0.8, 0.1]))
  assert.deepEqual([...ids].sort(), ['c1', 'm1', 's1'])
})

test('final exam picks one question per kind per topic', () => {
  const ids = finalIds(pack, seq([0.2, 0.8, 0.4]))
  assert.equal(ids.length, finalBreakdown(pack).M + finalBreakdown(pack).S + finalBreakdown(pack).C)
  assert.ok(ids.includes('m1'))
  assert.ok(ids.includes('s1'))
  assert.ok(ids.includes('c1'))
  assert.ok(ids.includes('m2'))
  assert.ok(ids.includes('c2'))
})

test('custom pool and ids respect group, format and size', () => {
  assert.deepEqual(customPool(pack, { group: 'all', format: 'all' }).map((q) => q.id).sort(), ['c1', 'c2', 'm1', 'm2', 's1'])
  assert.deepEqual(customPool(pack, { group: 'g2', format: 'all' }).map((q) => q.id).sort(), ['c2', 'm2'])
  assert.deepEqual(customPool(pack, { group: 'all', format: 'C' }).map((q) => q.id).sort(), ['c1', 'c2'])
  const ids = customIds(pack, { group: 'all', format: 'all', size: 2 }, seq([0.4, 0.9, 0.1]))
  assert.equal(ids.length, 2)
  assert.equal(new Set(ids).size, 2)
})

test('matches handles exact, trimmed, case-insensitive and multi-variant keys', () => {
  const q = { keys: [['let', 'var']], ci: true }
  assert.equal(matches(q, 0, ' let '), true)
  assert.equal(matches(q, 0, 'LET'), true)
  assert.equal(matches(q, 0, 'var'), true)
  assert.equal(matches(q, 0, 'const'), false)
  assert.equal(matches(q, 0, '   '), false)
  const strict = { keys: [['let']], ci: false }
  assert.equal(matches(strict, 0, 'LET'), false)
  assert.equal(matches(strict, 0, 'let'), true)
  assert.equal(matches(q, 5, 'let'), false)
})

test('isComplete and isCorrect grade MCQ and code gaps', () => {
  const run = createRun({ title: 't', mode: 'practice', ids: ['m1', 'c1'], questions })
  run.answers.m1 = 1
  run.answers.c1 = ['LET', 'X']
  assert.equal(isComplete(run, 'm1', byId.get('m1')), true)
  assert.equal(isCorrect(run, 'm1', byId.get('m1')), true)
  assert.equal(isComplete(run, 'c1', byId.get('c1')), true)
  assert.equal(isCorrect(run, 'c1', byId.get('c1')), true)
  run.answers.c1 = ['let', '']
  assert.equal(isComplete(run, 'c1', byId.get('c1')), false)
  assert.equal(isCorrect(run, 'c1', byId.get('c1')), false)
  assert.equal(questionState(run, 'c1', byId.get('c1')), 'part')
})

test('scoreRun, kindBreakdown and wrongIds agree', () => {
  const run = createRun({ title: 't', mode: 'practice', ids: ['m1', 's1', 'c1', 'm2'], questions })
  run.answers.m1 = 0 // wrong
  run.answers.s1 = 0 // right
  run.answers.c1 = ['let', 'x'] // right
  run.answers.m2 = 0 // right
  const score = scoreRun(run, byId)
  assert.deepEqual(score, { total: 4, points: 3, answered: 4, wrong: 1, percent: 75 })
  assert.deepEqual(kindBreakdown(run, byId), { M: { points: 1, total: 2 }, S: { points: 1, total: 1 }, C: { points: 1, total: 1 } })
  assert.deepEqual(wrongIds(run, byId), ['m1'])
})

test('wrongIds skips question IDs that no longer exist in the pack', () => {
  const run = createRun({ title: 't', mode: 'practice', ids: ['m1', 'gone', 's1'], questions })
  run.answers.m1 = 0
  run.answers.s1 = 0
  assert.deepEqual(wrongIds(run, byId), ['m1'])
  assert.equal(scoreRun(run, byId).points, 1)
})

test('sanitizeRun drops stale/duplicate ids and repairs answers and orders', () => {
  const run = createRun({ title: 't', mode: 'practice', ids: ['m1', 'm1', 'gone', 'c1', 's1'], questions })
  run.pos = 99
  run.answers.m1 = 99
  run.answers.gone = 0
  run.answers.c1 = 'bad'
  run.answers.s1 = 0
  run.orders = { m1: [0, 0], c1: [1], s1: [1, 0] }
  run.checked = { gone: true, m1: true, s1: 'yes' }

  sanitizeRun(run, byId)
  assert.deepEqual(run.ids, ['m1', 'c1', 's1'])
  assert.equal(run.pos, 2)
  assert.deepEqual(run.answers, { s1: 0 })
  assert.deepEqual(run.orders, { s1: [1, 0] })
  assert.deepEqual(run.checked, { m1: true })

  run.answers.m1 = 1
  run.orders.m1 = [2, 0, 1]
  sanitizeRun(run, byId)
  assert.equal(run.answers.m1, 1)
  assert.deepEqual(run.orders.m1, [2, 0, 1])
})

test('recordRunResults reports every question and unanswered counts as wrong', () => {
  const run = createRun({ title: 't', mode: 'exam', ids: ['m1', 's1'], questions })
  run.answers.m1 = 1
  const calls = []
  recordRunResults(run, byId, (qid, ok, answered) => calls.push([qid, ok, answered]))
  assert.deepEqual(calls, [['m1', true, true], ['s1', false, false]])
  assert.equal(answeredCount(run, byId), 1)
})
