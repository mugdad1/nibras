// Loads content packs from packs/<id>/ and normalises them for the views.
// A pack is completely separate from the app shell; the shell ships only two
// small demo packs so the repository stays generic. `packs/catalog.json`
// lists the subjects offered by the subject switcher.

import { renderMarkdown } from './markdown.js'

export const DEFAULT_PACK = 'demo'

function baseHref() {
  return typeof location !== 'undefined' ? location.href : 'http://localhost/'
}

export function paramsPackId() {
  try {
    const value = new URLSearchParams(location.search).get('pack')
    return value && value.trim() ? value.trim() : ''
  } catch {
    return ''
  }
}

function codedError(code, message, extra = {}) {
  const error = new Error(message)
  error.code = code
  Object.assign(error, extra)
  return error
}

const RESERVED_IDS = new Set(['__proto__', 'constructor', 'prototype'])

function safeId(value) {
  return typeof value === 'string' && value.length > 0 && !RESERVED_IDS.has(value)
}

function safePagePath(md) {
  if (typeof md !== 'string' || !md || md.startsWith('/') || md.includes('\\')) return false
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(md)) return false
  try {
    const root = new URL('https' + '://nibras.invalid/packs/pack/')
    const resolved = new URL(md, root)
    return resolved.origin === root.origin
      && resolved.pathname.startsWith(root.pathname)
      && !resolved.search
      && !resolved.hash
  } catch {
    return false
  }
}

async function fetchText(url) {
  const res = await fetch(url, { cache: 'no-store' })
  if (!res.ok) {
    throw codedError(res.status === 404 ? 'not-found' : 'fetch-failed', `تعذّر تحميل ${url} (HTTP ${res.status})`, {
      url: String(url),
      status: res.status,
    })
  }
  return res.text()
}

async function fetchJson(url) {
  const text = await fetchText(url)
  try {
    return JSON.parse(text)
  } catch {
    throw codedError('bad-json', `ملف JSON غير صالح: ${url}`, { url: String(url) })
  }
}

export function assertPackShape(pack, questions, id) {
  const invalid = (message) => {
    throw codedError('invalid-pack', message, { pack: id })
  }
  if (!safeId(id)) invalid('معرّف الحزمة غير صالح.')
  if (!pack || typeof pack !== 'object') invalid('ملف الحزمة غير صالح.')
  if (!['rtl', 'ltr'].includes(pack.dir)) invalid('pack.dir يجب أن يكون rtl أو ltr.')
  if (!pack.title?.ar || typeof pack.title.ar !== 'string') invalid('الحزمة تحتاج عنوانًا عربيًا (title.ar).')
  if (!Array.isArray(pack.topics) || !pack.topics.length || !Array.isArray(pack.groups) || !pack.groups.length) {
    invalid('الحزمة تحتاج topics و groups غير فارغتين.')
  }
  if (!Array.isArray(questions)) invalid('ملف الأسئلة يجب أن يكون مصفوفة.')
  const groupIds = new Set()
  for (const group of pack.groups) {
    if (!group || !safeId(group.id)) invalid('مجموعة بلا id صالح.')
    if (groupIds.has(group.id)) invalid(`معرّف مجموعة مكرر: ${group.id}`)
    groupIds.add(group.id)
    if (typeof group.ar !== 'string' || !group.ar) invalid(`المجموعة ${group.id} تحتاج ar.`)
  }
  const topicIds = new Set()
  const pgs = new Map()
  for (const topic of pack.topics) {
    if (!topic || !safeId(topic.id)) invalid('موضوع بلا id صالح.')
    if (topicIds.has(topic.id)) invalid(`معرّف موضوع مكرر أو مفقود: ${topic.id}`)
    topicIds.add(topic.id)
    if (typeof topic.ar !== 'string' || !topic.ar) invalid(`الموضوع ${topic.id} يحتاج ar.`)
    if (!groupIds.has(topic.group)) invalid(`الموضوع ${topic.id} يشير إلى مجموعة غير موجودة: ${topic.group}`)
    if (!Array.isArray(topic.pages) || !topic.pages.length) invalid(`الموضوع ${topic.id} بلا صفحات.`)
    for (const page of topic.pages) {
      if (!Number.isInteger(page?.pg) || page.pg < 1 || pgs.has(page.pg)) invalid(`رقم صفحة مكرر أو غير صالح: ${page?.pg}`)
      pgs.set(page.pg, topic.id)
      if (!page.ar || typeof page.ar !== 'string') invalid(`الصفحة ${page.pg} تحتاج ar.`)
      if (!page.md || typeof page.md !== 'string') invalid(`الصفحة ${page.pg} بلا ملف markdown.`)
      if (!safePagePath(page.md)) invalid(`الصفحة ${page.pg} تشير إلى مسار ملف غير مسموح.`)
    }
  }
  const qids = new Set()
  for (const q of questions) {
    if (!q || !safeId(q.id)) invalid('سؤال بلا id صالح.')
    if (qids.has(q.id)) invalid(`معرّف سؤال مكرر: ${q.id}`)
    qids.add(q.id)
    if (!topicIds.has(q.topic)) invalid(`سؤال بمعرّف/موضوع غير صالح: ${q.id}`)
    if (!pgs.has(q.pg)) invalid(`السؤال ${q.id} يشير إلى صفحة غير موجودة: ${q.pg}`)
    if (pgs.get(q.pg) !== q.topic) invalid(`السؤال ${q.id} يشير إلى صفحة تابعة لموضوع آخر.`)
    if (typeof q.prompt !== 'string' || !q.prompt.trim()) invalid(`السؤال ${q.id} بلا prompt.`)
    if (!['M', 'S', 'C'].includes(q.k)) invalid(`نوع سؤال غير معروف: ${q.k}`)
    if (q.k === 'C') {
      if (!Array.isArray(q.keys) || !q.keys.length) invalid(`السؤال ${q.id} يحتاج keys.`)
      if (typeof q.code !== 'string' || !q.code) invalid(`السؤال ${q.id} يحتاج code.`)
      const gaps = (String(q.code || '').match(/«gap»/g) || []).length
      if (gaps !== q.keys.length) invalid(`عدد الفراغات في السؤال ${q.id} لا يطابق keys.`)
      q.keys.forEach((variants, index) => {
        if (!Array.isArray(variants) || !variants.length) invalid(`السؤال ${q.id}: keys[${index}] فارغة.`)
        if (variants.some((value) => typeof value !== 'string' || !value.trim())) invalid(`السؤال ${q.id}: keys[${index}] تحتوي قيمة فارغة.`)
      })
    } else {
      if (!Array.isArray(q.opts) || q.opts.length < 2) invalid(`السؤال ${q.id} يحتاج خيارين على الأقل.`)
      if (new Set(q.opts).size !== q.opts.length) invalid(`السؤال ${q.id} يحتوي خيارات مكررة.`)
      if (q.opts.some((opt) => typeof opt !== 'string' || !opt.trim())) invalid(`السؤال ${q.id} يحتوي خيارًا فارغًا.`)
      if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.opts.length) {
        invalid(`السؤال ${q.id} يحتاج خيارات وجوابًا صحيحًا.`)
      }
    }
  }
}

function fallbackTitle(id) {
  return { ar: id, en: id }
}

function packInfo(id, manifest) {
  return {
    id,
    title: manifest.title || fallbackTitle(id),
    description: manifest.description || {},
    dir: manifest.dir === 'ltr' ? 'ltr' : 'rtl',
    stats: { topics: Array.isArray(manifest.topics) ? manifest.topics.length : 0 },
  }
}

async function fetchPackInfo(root, id) {
  const manifest = await fetchJson(new URL(`${encodeURIComponent(id)}/pack.json`, root))
  return packInfo(id, manifest)
}

export function catalogInfoFromPack(pack) {
  return {
    id: pack.id,
    title: pack.title || fallbackTitle(pack.id),
    description: pack.description || {},
    dir: pack.dir,
    stats: { ...pack.stats },
  }
}

export async function loadCatalog() {
  const root = new URL('packs/', baseHref())
  let ids = [DEFAULT_PACK]
  let defaultId = DEFAULT_PACK
  try {
    const catalog = await fetchJson(new URL('catalog.json', root))
    const listed = Array.isArray(catalog?.packs) ? catalog.packs : []
    const unique = [...new Set(listed
      .map((entry) => (typeof entry === 'string' ? entry : entry?.id))
      .filter((id) => typeof id === 'string' && id.trim())
      .map((id) => id.trim()))]
    if (unique.length) ids = unique
    if (typeof catalog?.default === 'string' && ids.includes(catalog.default)) defaultId = catalog.default
    else defaultId = ids[0]
  } catch {
    // No catalog: keep the standalone default pack working.
  }

  const settled = await Promise.all(ids.map(async (id) => {
    try {
      return await fetchPackInfo(root, id)
    } catch {
      return null
    }
  }))
  const packs = settled.filter(Boolean)
  if (!packs.length) {
    return { default: defaultId, packs: [packInfo(DEFAULT_PACK, { title: fallbackTitle(DEFAULT_PACK) })] }
  }
  if (!packs.some((entry) => entry.id === defaultId)) defaultId = packs[0].id
  return { default: defaultId, packs }
}

export async function loadPack(id = paramsPackId() || DEFAULT_PACK) {
  const packId = typeof id === 'string' && id.trim() ? id.trim() : DEFAULT_PACK
  const root = new URL(`packs/${encodeURIComponent(packId)}/`, baseHref())
  const [pack, questions] = await Promise.all([
    fetchJson(new URL('pack.json', root)),
    fetchJson(new URL('questions.json', root)),
  ])
  assertPackShape(pack, questions, packId)

  const pageTexts = new Map()
  const pageLoads = []
  for (const topic of pack.topics) {
    for (const page of topic.pages) {
      pageLoads.push((async () => {
        const source = await fetchText(new URL(page.md, root))
        const rendered = renderMarkdown(source, pack.dir === 'ltr' ? 'ltr' : 'rtl')
        page.html = rendered.html
        page.text = rendered.text
        page.topicId = topic.id
        pageTexts.set(page.pg, rendered.text)
      })())
    }
  }
  await Promise.all(pageLoads)

  const topicsById = new Map(pack.topics.map((topic) => [topic.id, topic]))
  const pagesByPg = new Map()
  const pagesInOrder = []
  for (const topic of pack.topics) {
    for (const page of topic.pages) {
      pagesByPg.set(page.pg, page)
      pagesInOrder.push(page)
    }
  }
  const questionsById = new Map(questions.map((q) => [q.id, q]))
  const questionsByTopic = new Map()
  for (const topic of pack.topics) questionsByTopic.set(topic.id, [])
  for (const q of questions) questionsByTopic.get(q.topic)?.push(q)
  const groupsById = new Map(pack.groups.map((group) => [group.id, group]))

  return {
    ...pack,
    id: packId,
    dir: pack.dir === 'ltr' ? 'ltr' : 'rtl',
    root,
    questions,
    questionsById,
    questionsByTopic,
    topicsById,
    pagesByPg,
    pagesInOrder,
    pageTexts,
    groupsById,
    stats: {
      topics: pack.topics.length,
      pages: pagesInOrder.length,
      questions: questions.length,
      nearest: questions.length,
    },
  }
}

export function groupOf(pack, id) {
  return pack.groupsById.get(id) || { id, ar: id, en: id, color: 'accent' }
}

export function topicCount(pack, topicId) {
  return pack.questionsByTopic.get(topicId)?.length || 0
}
