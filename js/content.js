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

function assertPackShape(pack, questions, id) {
  const invalid = (message) => {
    throw codedError('invalid-pack', message, { pack: id })
  }
  if (!pack || typeof pack !== 'object') invalid('ملف الحزمة غير صالح.')
  if (!Array.isArray(pack.topics) || !Array.isArray(pack.groups)) invalid('الحزمة تحتاج topics و groups.')
  if (!Array.isArray(questions)) invalid('ملف الأسئلة يجب أن يكون مصفوفة.')
  const topicIds = new Set()
  const pgs = new Set()
  for (const topic of pack.topics) {
    if (!topic.id || topicIds.has(topic.id)) invalid(`معرّف موضوع مكرر أو مفقود: ${topic.id}`)
    topicIds.add(topic.id)
    if (!Array.isArray(topic.pages) || !topic.pages.length) invalid(`الموضوع ${topic.id} بلا صفحات.`)
    for (const page of topic.pages) {
      if (!Number.isInteger(page.pg) || pgs.has(page.pg)) invalid(`رقم صفحة مكرر أو غير صالح: ${page.pg}`)
      pgs.add(page.pg)
      if (!page.md) invalid(`الصفحة ${page.pg} بلا ملف markdown.`)
    }
  }
  for (const q of questions) {
    if (!q.id || !topicIds.has(q.topic)) invalid(`سؤال بمعرّف/موضوع غير صالح: ${q.id}`)
    if (!pgs.has(q.pg)) invalid(`السؤال ${q.id} يشير إلى صفحة غير موجودة: ${q.pg}`)
    if (!['M', 'S', 'C'].includes(q.k)) invalid(`نوع سؤال غير معروف: ${q.k}`)
    if (q.k === 'C') {
      if (!Array.isArray(q.keys) || !q.keys.length) invalid(`السؤال ${q.id} يحتاج keys.`)
    } else if (!Array.isArray(q.opts) || !Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.opts.length) {
      invalid(`السؤال ${q.id} يحتاج خيارات وجوابًا صحيحًا.`)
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
    id: pack.id || packId,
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
