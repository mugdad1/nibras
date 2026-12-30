#!/usr/bin/env node
// Validates a content pack directory against the Nibras schema. Used both by
// `scripts/check.sh` and by unit tests; no external dependencies.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const KINDS = new Set(['M', 'S', 'C'])

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch (error) {
    throw new Error(`JSON غير صالح في ${file}: ${error.message}`)
  }
}

export function validatePack(packDir) {
  const errors = []
  const warnings = []
  const fail = (message) => errors.push(message)

  const dir = path.resolve(packDir)
  const packFile = path.join(dir, 'pack.json')
  const questionsFile = path.join(dir, 'questions.json')
  if (!fs.existsSync(packFile)) fail('pack.json مفقود')
  if (!fs.existsSync(questionsFile)) fail('questions.json مفقود')
  if (errors.length) return { dir, errors, warnings, stats: null }

  let pack
  let questions
  try {
    pack = readJson(packFile)
    questions = readJson(questionsFile)
  } catch (error) {
    fail(error.message)
    return { dir, errors, warnings, stats: null }
  }

  if (!pack.dir || !['rtl', 'ltr'].includes(pack.dir)) fail('pack.dir يجب أن يكون rtl أو ltr')
  if (!pack.title?.ar) fail('pack.title.ar مطلوب')
  if (!Array.isArray(pack.groups) || !pack.groups.length) fail('pack.groups يجب أن تكون مصفوفة غير فارغة')
  if (!Array.isArray(pack.topics) || !pack.topics.length) fail('pack.topics يجب أن تكون مصفوفة غير فارغة')
  if (!Array.isArray(questions)) fail('questions.json يجب أن يكون مصفوفة')
  if (errors.length) return { dir, errors, warnings, stats: null }

  const groupIds = new Set()
  for (const group of pack.groups) {
    if (!group.id) fail('مجموعة بلا id')
    else if (groupIds.has(group.id)) fail(`مجموعة مكررة: ${group.id}`)
    else groupIds.add(group.id)
    if (!group.ar) fail(`المجموعة ${group.id} تحتاج ar`)
  }

  const topicIds = new Set()
  const pages = new Map()
  let pageCount = 0

  for (const topic of pack.topics) {
    if (!topic.id) { fail('موضوع بلا id'); continue }
    if (topicIds.has(topic.id)) fail(`موضوع مكرر: ${topic.id}`)
    topicIds.add(topic.id)
    if (!topic.ar) fail(`الموضوع ${topic.id} يحتاج ar`)
    if (!topic.group || !groupIds.has(topic.group)) fail(`الموضوع ${topic.id} يشير إلى مجموعة غير موجودة: ${topic.group}`)
    if (!Array.isArray(topic.pages) || !topic.pages.length) { fail(`الموضوع ${topic.id} بلا صفحات`); continue }
    for (const page of topic.pages) {
      if (!Number.isInteger(page.pg) || page.pg < 1) fail(`الموضوع ${topic.id}: رقم صفحة غير صالح (${page.pg})`)
      else if (pages.has(page.pg)) fail(`رقم صفحة مكرر: ${page.pg}`)
      else pages.set(page.pg, { topicId: topic.id, page })
      if (!page.ar) fail(`الصفحة ${page.pg} تحتاج ar`)
      if (!page.md) { fail(`الصفحة ${page.pg} تحتاج اسم ملف md`); continue }
      const mdPath = path.join(dir, page.md)
      if (!fs.existsSync(mdPath)) fail(`ملف الصفحة مفقود: ${page.md}`)
      else {
        const source = fs.readFileSync(mdPath, 'utf8')
        if (!source.trim()) fail(`ملف الصفحة فارغ: ${page.md}`)
        pageCount += 1
      }
    }
  }

  const qIds = new Set()
  const perTopic = new Map()
  const perKind = { M: 0, S: 0, C: 0 }

  for (const q of questions) {
    const label = q.id || '(بلا id)'
    if (!q.id) fail('سؤال بلا id')
    else if (qIds.has(q.id)) fail(`معرّف سؤال مكرر: ${q.id}`)
    else qIds.add(q.id)
    if (!q.topic || !topicIds.has(q.topic)) fail(`السؤال ${label} يشير إلى موضوع غير موجود: ${q.topic}`)
    if (!Number.isInteger(q.pg) || !pages.has(q.pg)) fail(`السؤال ${label} يشير إلى صفحة غير موجودة: ${q.pg}`)
    else if (pages.get(q.pg).topicId !== q.topic) fail(`السؤال ${label} يشير إلى صفحة ${q.pg} تابعة لموضوع آخر`)
    if (!q.prompt) fail(`السؤال ${label} بلا prompt`)
    if (!KINDS.has(q.k)) { fail(`السؤال ${label}: نوع غير معروف (${q.k})`); continue }
    perKind[q.k] += 1
    perTopic.set(q.topic, (perTopic.get(q.topic) || 0) + 1)

    if (q.k === 'C') {
      if (!Array.isArray(q.keys) || !q.keys.length) {
        fail(`السؤال ${label}: keys مطلوبة لأسئلة إكمال الكود`)
      } else {
        const gaps = (String(q.code || '').match(/«gap»/g) || []).length
        if (!q.code) fail(`السؤال ${label}: code مطلوب لأسئلة إكمال الكود`)
        if (gaps !== q.keys.length) fail(`السؤال ${label}: عدد الفراغات (${gaps}) لا يطابق عدد keys (${q.keys.length})`)
        q.keys.forEach((variants, index) => {
          if (!Array.isArray(variants) || !variants.length) fail(`السؤال ${label}: keys[${index}] فارغة`)
          else if (variants.some((value) => typeof value !== 'string' || !value.trim())) fail(`السؤال ${label}: keys[${index}] تحتوي قيمة فارغة`)
        })
      }
    } else {
      if (!Array.isArray(q.opts) || q.opts.length < 2) fail(`السؤال ${label}: يحتاج خيارين على الأقل`)
      else {
        if (new Set(q.opts).size !== q.opts.length) fail(`السؤال ${label}: خيارات مكررة`)
        if (q.opts.some((opt) => typeof opt !== 'string' || !opt.trim())) fail(`السؤال ${label}: خيار فارغ`)
      }
      if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= (q.opts?.length || 0)) {
        fail(`السؤال ${label}: answer يجب أن يكون فهرس خيار صالح`)
      }
    }
  }

  for (const topic of pack.topics) {
    const ids = questions.filter((q) => q.topic === topic.id)
    if (!ids.length) warnings.push(`الموضوع ${topic.id} بلا أسئلة`)
    else {
      const missing = ['M', 'S', 'C'].filter((kind) => !ids.some((q) => q.k === kind))
      if (missing.length) warnings.push(`الموضوع ${topic.id} لا يحتوي أنواعًا: ${missing.join(', ')}`)
    }
  }

  return {
    dir,
    errors,
    warnings,
    stats: {
      pack: pack.id || path.basename(dir),
      topics: pack.topics.length,
      pages: pageCount,
      questions: questions.length,
      byKind: perKind,
    },
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isMain) {
  const target = process.argv[2]
  if (!target) {
    console.error('Usage: node scripts/validate-pack.mjs <pack-dir>')
    process.exit(2)
  }
  const result = validatePack(target)
  for (const warning of result.warnings) console.warn(`⚠ ${warning}`)
  if (result.errors.length) {
    for (const error of result.errors) console.error(`✗ ${error}`)
    process.exit(1)
  }
  const s = result.stats
  console.log(`✓ pack ${s.pack}: ${s.topics} topics · ${s.pages} pages · ${s.questions} questions (M:${s.byKind.M} S:${s.byKind.S} C:${s.byKind.C})`)
}
