// Pure study-session logic. Nothing in this file touches the DOM or storage,
// which keeps grading, shuffling and exam assembly unit-testable in Node.

export const KIND_LABEL = {
  M: { ar: 'اختيار من متعدد', short: 'اختيار' },
  S: { ar: 'شورت أنسر · اختياري', short: 'شورت' },
  C: { ar: 'إكمال الكود · كتابة', short: 'كود' },
}

export const FORMATS = ['M', 'S', 'C']

export function shuffle(list, rng = Math.random) {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

export function questionsOfTopic(questions, topicId) {
  return questions.filter((q) => q.topic === topicId)
}

export function topicRunIds(topicId, questions, rng = Math.random) {
  return shuffle(questionsOfTopic(questions, topicId).map((q) => q.id), rng)
}

export function createRun({ id, title, mode, ids, questions, rng = Math.random }) {
  const byId = questions instanceof Map ? questions : new Map(questions.map((q) => [q.id, q]))
  const run = {
    title,
    mode,
    ids: [...ids],
    pos: 0,
    answers: {},
    orders: {},
    checked: {},
    finished: false,
  }
  for (const qid of run.ids) {
    const q = byId.get(qid)
    if (q?.opts) run.orders[qid] = shuffle(q.opts.map((_, index) => index), rng)
  }
  return run
}

export function finalIds(pack, rng = Math.random) {
  const ids = []
  for (const topic of pack.topics) {
    for (const kind of FORMATS) {
      const candidates = questionsOfTopic(pack.questions, topic.id).filter((q) => q.k === kind)
      if (candidates.length) ids.push(shuffle(candidates, rng)[0].id)
    }
  }
  return shuffle(ids, rng)
}

export function finalBreakdown(pack) {
  const result = {}
  for (const kind of FORMATS) result[kind] = 0
  for (const topic of pack.topics) {
    for (const kind of FORMATS) {
      if (questionsOfTopic(pack.questions, topic.id).some((q) => q.k === kind)) result[kind] += 1
    }
  }
  return result
}

export function customPool(pack, setting) {
  return pack.questions.filter((q) => {
    const topic = pack.topicsById.get(q.topic)
    if (setting.group !== 'all' && topic?.group !== setting.group) return false
    if (setting.format !== 'all' && q.k !== setting.format) return false
    return true
  })
}

export function customIds(pack, setting, rng = Math.random) {
  const pool = customPool(pack, setting)
  const size = setting.size ? Math.min(setting.size, pool.length) : pool.length
  return shuffle(pool.map((q) => q.id), rng).slice(0, size)
}

function clean(value) {
  return String(value ?? '').trim()
}

export function matches(question, gapIndex, raw) {
  const accepted = question.keys?.[gapIndex] || []
  const value = clean(raw)
  if (!value) return false
  const ignoreCase = question.ci === true
  return accepted.some((candidate) => ignoreCase
    ? clean(candidate).toLowerCase() === value.toLowerCase()
    : clean(candidate) === value)
}

export function isComplete(run, qid, question) {
  const answer = run.answers[qid]
  if (question.k === 'C') {
    return (question.keys || []).every((_, index) => clean(answer?.[index]).length > 0)
  }
  return Number.isInteger(answer)
}

export function isCorrect(run, qid, question) {
  const answer = run.answers[qid]
  if (question.k === 'C') {
    return (question.keys || []).every((_, index) => matches(question, index, answer?.[index]))
  }
  return answer === question.answer
}

export function answeredCount(run, byId) {
  return run.ids.filter((qid) => {
    const q = byId.get(qid)
    return q ? isComplete(run, qid, q) : false
  }).length
}

export function questionState(run, qid, question) {
  if (isComplete(run, qid, question)) return 'done'
  const answer = run.answers[qid]
  if (Array.isArray(answer) && answer.some((part) => clean(part))) return 'part'
  return ''
}

export function scoreRun(run, byId) {
  const total = run.ids.length
  const points = run.ids.filter((qid) => {
    const q = byId.get(qid)
    return q ? isCorrect(run, qid, q) : false
  }).length
  const answered = answeredCount(run, byId)
  return {
    total,
    points,
    answered,
    wrong: total - points,
    percent: total ? Math.round((points * 100) / total) : 0,
  }
}

export function kindBreakdown(run, byId) {
  const result = {}
  for (const kind of FORMATS) {
    const ids = run.ids.filter((qid) => byId.get(qid)?.k === kind)
    if (!ids.length) continue
    const points = ids.filter((qid) => isCorrect(run, qid, byId.get(qid))).length
    result[kind] = { points, total: ids.length }
  }
  return result
}

export function wrongIds(run, byId) {
  return run.ids.filter((qid) => {
    const question = byId.get(qid)
    return question ? !isCorrect(run, qid, question) : false
  })
}

function validOrder(order, total) {
  return Array.isArray(order)
    && order.length === total
    && order.every((value) => Number.isInteger(value) && value >= 0 && value < total)
    && new Set(order).size === total
}

// Drops references to removed questions and repairs answers/option orders that
// no longer match the loaded pack. Mutates and returns the run for convenience.
export function sanitizeRun(run, byId) {
  if (!run || typeof run !== 'object') return run
  const ids = []
  const idSet = new Set()
  for (const qid of Array.isArray(run.ids) ? run.ids : []) {
    if (typeof qid !== 'string' || idSet.has(qid) || !byId.has(qid)) continue
    idSet.add(qid)
    ids.push(qid)
  }
  run.ids = ids
  const rawPos = Number.isInteger(run.pos) ? run.pos : 0
  run.pos = Math.max(0, Math.min(rawPos, Math.max(ids.length - 1, 0)))
  if (!run.answers || typeof run.answers !== 'object' || Array.isArray(run.answers)) run.answers = {}
  if (!run.orders || typeof run.orders !== 'object' || Array.isArray(run.orders)) run.orders = {}
  if (!run.checked || typeof run.checked !== 'object' || Array.isArray(run.checked)) run.checked = {}

  for (const qid of Object.keys(run.answers)) {
    const question = idSet.has(qid) ? byId.get(qid) : null
    if (!question) {
      delete run.answers[qid]
      continue
    }
    const answer = run.answers[qid]
    if (question.k === 'C') {
      if (!Array.isArray(answer)) delete run.answers[qid]
      else run.answers[qid] = answer.map((part) => (typeof part === 'string' ? part : ''))
    } else if (!Number.isInteger(answer) || answer < 0 || answer >= (question.opts?.length || 0)) {
      delete run.answers[qid]
    }
  }
  for (const qid of Object.keys(run.orders)) {
    const question = idSet.has(qid) ? byId.get(qid) : null
    if (!question || question.k === 'C' || !validOrder(run.orders[qid], question.opts?.length || 0)) {
      delete run.orders[qid]
    }
  }
  for (const qid of Object.keys(run.checked)) {
    if (!idSet.has(qid) || run.checked[qid] !== true) delete run.checked[qid]
  }
  return run
}

export function recordRunResults(run, byId, record) {
  for (const qid of run.ids) {
    const q = byId.get(qid)
    if (!q) continue
    const answered = isComplete(run, qid, q)
    record(qid, answered ? isCorrect(run, qid, q) : false, answered)
  }
}
