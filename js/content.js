// Loads a content pack from packs/<id>/ and normalises it for the views.
// A pack is completely separate from the app shell; the shell ships only a
// small demo pack so the repository stays generic.

import { renderMarkdown } from './markdown.js'

export const DEFAULT_PACK = 'demo'

function paramsPackId() {
  try {
    return new URLSearchParams(location.search).get('pack') || DEFAULT_PACK
  } catch {
    return DEFAULT_PACK
  }
}

async function fetchText(url) {
  const res = await fetch(url, { cache: 'no-store' })
  if (!res.ok) throw new Error(`تعذّر تحميل ${url} (HTTP ${res.status})`)
  return res.text()
}

async function fetchJson(url) {
  const text = await fetchText(url)
  try {
    return JSON.parse(text)
  } catch {
    throw new Error(`ملف JSON غير صالح: ${url}`)
  }
}

function assertPackShape(pack, questions, id) {
  if (!pack || typeof pack !== 'object') throw new Error('ملف الحزمة غير صالح.')
  if (!Array.isArray(pack.topics) || !Array.isArray(pack.groups)) throw new Error('الحزمة تحتاج topics و groups.')
  if (!Array.isArray(questions)) throw new Error('ملف الأسئلة يجب أن يكون مصفوفة.')
  const topicIds = new Set()
  const pgs = new Set()
  for (const topic of pack.topics) {
    if (!topic.id || topicIds.has(topic.id)) throw new Error(`معرّف موضوع مكرر أو مفقود: ${topic.id}`)
    topicIds.add(topic.id)
    if (!Array.isArray(topic.pages) || !topic.pages.length) throw new Error(`الموضوع ${topic.id} بلا صفحات.`)
    for (const page of topic.pages) {
      if (!Number.isInteger(page.pg) || pgs.has(page.pg)) throw new Error(`رقم صفحة مكرر أو غير صالح: ${page.pg}`)
      pgs.add(page.pg)
      if (!page.md) throw new Error(`الصفحة ${page.pg} بلا ملف markdown.`)
    }
  }
  for (const q of questions) {
    if (!q.id || !topicIds.has(q.topic)) throw new Error(`سؤال بمعرّف/موضوع غير صالح: ${q.id}`)
    if (!pgs.has(q.pg)) throw new Error(`السؤال ${q.id} يشير إلى صفحة غير موجودة: ${q.pg}`)
    if (!['M', 'S', 'C'].includes(q.k)) throw new Error(`نوع سؤال غير معروف: ${q.k}`)
    if (q.k === 'C') {
      if (!Array.isArray(q.keys) || !q.keys.length) throw new Error(`السؤال ${q.id} يحتاج keys.`)
    } else if (!Array.isArray(q.opts) || !Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.opts.length) {
      throw new Error(`السؤال ${q.id} يحتاج خيارات وجوابًا صحيحًا.`)
    }
  }
}

export async function loadPack(id = paramsPackId()) {
  const root = new URL(`packs/${encodeURIComponent(id)}/`, location.href)
  const [pack, questions] = await Promise.all([
    fetchJson(new URL('pack.json', root)),
    fetchJson(new URL('questions.json', root)),
  ])
  assertPackShape(pack, questions, id)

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
    id: pack.id || id,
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
