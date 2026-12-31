// Nibras shell: hash router, event delegation, and the glue between the
// content pack, the pure session logic, and the persistent store.

import {
  loadPack,
  loadCatalog,
  paramsPackId,
  catalogInfoFromPack,
  DEFAULT_PACK,
} from './content.js'
import { store } from './store.js'
import { applyTheme, toggleTheme } from './theme.js'
import {
  headerView,
  footerView,
  homeView,
  topicListUpdate,
  readerView,
  readerEndControl,
  trainView,
  finalView,
  settingsView,
} from './views.js'
import { quizView } from './quiz-view.js'
import { t, applyLanguage, localized, runTitle } from './i18n.js'
import {
  createRun,
  topicRunIds,
  finalIds,
  customIds,
  wrongIds,
  recordRunResults,
  answeredCount,
  isComplete,
  isCorrect,
  sanitizeRun,
  shuffle,
} from './session.js'

const ui = {
  find: '',
  topicFilter: 'all',
  custom: { group: 'all', format: 'all', size: 0 },
  reviewFilter: 'all',
  origin: '',
}

let pack = null
let catalog = { default: DEFAULT_PACK, packs: [] }
let currentKey = 'home'
let lastQuizKey = ''
let confirmAction = null
let seenObserver = null
let toastTimer = null
let switchingPack = false
let lastRouteView = ''
let pendingViewReset = false

const $ = (selector, root = document) => root.querySelector(selector)
const langOf = () => store.state.settings.language

function toast(message) {
  const el = $('#toast')
  if (!el) return
  el.textContent = message
  el.classList.add('show')
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600)
}

function navigate(hash, { reset = false } = {}) {
  if (reset) pendingViewReset = true
  if (location.hash === hash) render()
  else location.hash = hash
}

function parseRoute() {
  const raw = location.hash.replace(/^#\/?/, '')
  const [route, ...rest] = raw.split('/')
  let param = rest.join('/')
  try {
    param = decodeURIComponent(param)
  } catch {
    // Keep the raw segment when percent-encoding is malformed.
  }
  return { route: route || 'home', param }
}

function resetUiState() {
  ui.find = ''
  ui.topicFilter = 'all'
  ui.custom = { group: 'all', format: 'all', size: 0 }
  ui.reviewFilter = 'all'
  ui.origin = ''
  lastQuizKey = ''
}

// ─── Run construction ────────────────────────────────────────────────────────

function startRun(key, { silent = false, force = false } = {}) {
  if (!pack) return
  const lang = langOf()
  const state = store.pack
  if (!force && key !== 'custom') {
    const existing = state.runs[key]
    if (existing && !existing.finished) {
      state.last = key
      store.save()
      if (!silent) navigate(`#/quiz/${key}`, { reset: true })
      return
    }
  }
  let run
  if (key === 'exam') {
    const ids = finalIds(pack)
    if (!ids.length) return toast(t(lang, 'app.toastNoExamQuestions'))
    run = createRun({ title: t(lang, 'run.exam'), mode: 'exam', ids, questions: pack.questions })
    run.scope = 'exam'
  } else if (pack.topicsById.has(key)) {
    const topic = pack.topicsById.get(key)
    run = createRun({
      title: localized(topic, lang) || key,
      mode: 'practice',
      ids: topicRunIds(key, pack.questions),
      questions: pack.questions,
    })
    run.scope = 'topic'
    run.topicId = key
  } else if (key === 'custom') {
    const ids = customIds(pack, ui.custom)
    if (!ids.length) return toast(t(lang, 'app.toastNoCustom'))
    run = createRun({ title: t(lang, 'run.custom'), mode: 'practice', ids, questions: pack.questions })
    run.scope = 'custom'
  } else {
    return
  }
  run.started = Date.now()
  state.runs[key] = run
  state.last = key
  store.save()
  if (!silent) navigate(`#/quiz/${key}`, { reset: true })
}

function startWrongRun(fromKey) {
  const state = store.pack
  const source = state.runs[fromKey]
  if (!source) return
  const ids = wrongIds(source, pack.questionsById)
  if (!ids.length) return toast(t(langOf(), 'app.toastNoWrong'))
  const run = createRun({
    title: t(langOf(), 'run.wrong'),
    mode: 'practice',
    ids: shuffle(ids),
    questions: pack.questions,
  })
  run.scope = 'wrong'
  run.sourceKey = fromKey === 'wrong' ? (source.sourceKey || fromKey) : fromKey
  run.started = Date.now()
  state.runs.wrong = run
  state.last = 'wrong'
  store.save()
  navigate('#/quiz/wrong', { reset: true })
}

function finishRun(key) {
  const state = store.pack
  const run = state.runs[key]
  if (!run || run.finished) return
  run.finished = true
  recordRunResults(run, pack.questionsById, (qid, ok, answered) => {
    store.recordQuestion(qid, ok, answered)
  })
  if (run.scope === 'topic' || run.scope === 'exam') {
    const score = nearScore(run)
    store.setBest(key, score)
  }
  state.last = key
  store.save()
  pendingViewReset = true
  render()
}

function nearScore(run) {
  const total = run.ids.length
  if (!total) return 0
  const points = run.ids.filter((qid) => {
    const q = pack.questionsById.get(qid)
    return q ? isCorrect(run, qid, q) : false
  }).length
  return Math.round((points * 100) / total)
}

// ─── Confirmation dialog ─────────────────────────────────────────────────────

function confirm({ title, text, okLabel = t(langOf(), 'common.confirm'), danger = false }, onOk) {
  const dialog = $('#confirm')
  if (!dialog) return onOk()
  $('#confirmTitle').textContent = title
  $('#confirmText').textContent = text
  const ok = $('#confirmOk')
  ok.textContent = okLabel
  ok.className = `btn ${danger ? 'warn' : 'bright'}`
  const cancel = $('[data-a="dialog-cancel"]', dialog)
  if (cancel) cancel.textContent = t(langOf(), 'common.cancel')
  confirmAction = onOk
  if (typeof dialog.showModal === 'function') dialog.showModal()
  else if (window.confirm(text)) onOk()
}

// ─── Reader seen tracking ────────────────────────────────────────────────────

function observeReaderEnd(pg) {
  if (seenObserver) {
    seenObserver.disconnect()
    seenObserver = null
  }
  const sentinel = $('[data-step]')
  const page = pack.pagesByPg.get(pg)
  const topic = page ? pack.topicsById.get(page.topicId) : null
  const isLast = !!topic && topic.pages[topic.pages.length - 1]?.pg === pg
  const markAndRefresh = () => {
    store.markSeen(pg)
    if (isLast) {
      const host = $('#chapterEnd')
      if (host) host.innerHTML = readerEndControl(pack, store, pg)
    }
  }
  if (!sentinel || !('IntersectionObserver' in window)) {
    markAndRefresh()
    return
  }
  seenObserver = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return
    seenObserver.disconnect()
    seenObserver = null
    markAndRefresh()
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.2 })
  seenObserver.observe(sentinel)
}

// ─── Subject switching ───────────────────────────────────────────────────────

function ensureCatalogEntry(loaded) {
  const info = catalogInfoFromPack(loaded)
  const index = catalog.packs.findIndex((entry) => entry.id === info.id)
  if (index >= 0) catalog.packs[index] = info
  else catalog.packs.push(info)
  if (!catalog.default) catalog.default = info.id
}

function syncUrlPack(id) {
  try {
    const url = new URL(location.href)
    if (url.searchParams.get('pack') !== id) {
      url.searchParams.set('pack', id)
      history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`)
    }
  } catch {
    // History updates are best-effort; the in-memory subject still switched.
  }
}

function reconcileRuns() {
  if (!pack) return
  const state = store.pack
  let changed = false
  for (const [key, run] of Object.entries(state.runs)) {
    const before = JSON.stringify(run)
    sanitizeRun(run, pack.questionsById)
    if (!run.ids.length && run.finished !== true) {
      delete state.runs[key]
      if (state.last === key) state.last = ''
      changed = true
      continue
    }
    if (JSON.stringify(run) !== before) changed = true
  }
  if (changed) store.save()
}

async function switchPack(id) {
  if (!id || switchingPack) return
  if (pack && id === pack.id) return
  switchingPack = true
  const select = $('#packSelect')
  if (select) select.disabled = true
  try {
    const nextPack = await loadPack(id)
    pack = nextPack
    store.setActivePack(pack.id)
    reconcileRuns()
    ensureCatalogEntry(pack)
    resetUiState()
    syncUrlPack(pack.id)
    navigate('#/home', { reset: true })
  } catch {
    toast(t(langOf(), 'app.toastPackFailed'))
    render()
  } finally {
    switchingPack = false
    const current = $('#packSelect')
    if (current) current.disabled = false
  }
}

// ─── Rendering ───────────────────────────────────────────────────────────────

function pendingNav() {
  const pending = { home: false, train: false, final: false }
  for (const [key, run] of Object.entries(store.pack.runs)) {
    if (!run || run.finished) continue
    const scope = run.scope || (key === 'exam'
      ? 'exam'
      : key === 'custom' || key === 'wrong'
        ? 'custom'
        : pack?.topicsById?.has(key) ? 'topic' : '')
    if (scope === 'topic') pending.home = true
    else if (scope === 'exam') pending.final = true
    else if (scope === 'custom') pending.train = true
  }
  return pending
}

function currentHeader(active) {
  return headerView({
    active,
    theme: store.state.settings.theme,
    pending: pendingNav(),
    lang: langOf(),
    packId: pack?.id || '',
    catalog,
  })
}

function render() {
  if (!pack) return
  if (seenObserver) {
    seenObserver.disconnect()
    seenObserver = null
  }
  const lang = langOf()
  const { route, param } = parseRoute()
  const main = $('#main')
  const routeView = `${route}/${param}`

  if (route !== 'read' && ui.origin) ui.origin = ''
  currentKey = route === 'quiz' ? param : route

  const activeMap = { home: 'home', train: 'train', final: 'final', settings: 'settings' }
  $('#topbar').innerHTML = currentHeader(activeMap[route] || '')
  $('#sitefoot').innerHTML = footerView(store.persistent, lang)

  let html = ''
  let mapActive = activeMap[route] || ''

  if (route === 'home') {
    html = `<div class="container">${homeView(pack, store, ui)}</div>`
  } else if (route === 'read') {
    const pg = Number(param)
    const page = pack.pagesByPg.get(pg)
    if (!page) {
      html = `<div class="narrow stack"><div class="panel blank">${t(lang, 'app.notFoundReader')}</div><button type="button" class="btn primary" data-a="go:home">${t(lang, 'common.home')}</button></div>`
    } else {
      store.setLastPg(pg)
      html = readerView(pack, store, pg, ui.origin)
    }
  } else if (route === 'quiz') {
    if (param !== lastQuizKey) {
      ui.reviewFilter = 'all'
      lastQuizKey = param
    }
    html = quizView(pack, store, param, ui)
    const run = store.pack.runs[param]
    mapActive = run?.scope === 'topic' ? 'home' : run?.scope === 'exam' ? 'final' : 'train'
    $('#topbar').innerHTML = currentHeader(mapActive)
  } else if (route === 'train') {
    html = trainView(pack, store, ui.custom)
  } else if (route === 'final') {
    html = finalView(pack, store)
  } else if (route === 'settings') {
    html = settingsView(pack, store, catalog)
  } else {
    html = `<div class="narrow stack"><div class="panel blank">${t(lang, 'app.notFoundPage')}</div><button type="button" class="btn primary" data-a="go:home">${t(lang, 'common.home')}</button></div>`
  }

  main.innerHTML = html
  main.dataset.route = route

  if (route === 'read') {
    const pg = Number(param)
    if (pack.pagesByPg.has(pg)) observeReaderEnd(pg)
  }
  if (route === 'home') {
    const input = $('#search')
    if (input && ui.find) {
      input.focus()
      input.setSelectionRange(input.value.length, input.value.length)
    }
  }
  document.title = pageTitle(route, param)
  const shouldReset = pendingViewReset || (lastRouteView && routeView !== lastRouteView)
  pendingViewReset = false
  if (shouldReset) {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
    main.focus({ preventScroll: true })
  }
  lastRouteView = routeView
}

function pageTitle(route, param) {
  const lang = langOf()
  if (route === 'read') {
    const page = pack.pagesByPg.get(Number(param))
    if (page) return t(lang, 'app.pageTitle', { title: localized(page, lang) || String(page.pg) })
  }
  if (route === 'quiz') {
    const run = store.pack.runs[param]
    if (run) return t(lang, 'app.pageTitle', { title: runTitle(pack, run, lang) })
  }
  return t(lang, 'app.defaultTitle')
}

// ─── Actions ─────────────────────────────────────────────────────────────────

function readCurrentQuestion(key) {
  const run = store.pack.runs[key]
  if (!run) return null
  const qid = run.ids[run.pos]
  return { run, qid, question: pack.questionsById.get(qid) }
}

function setAnswerFromGap(input) {
  const card = input.closest('[data-qid]')
  if (!card) return
  const { run, qid, question } = readCurrentQuestion(currentKey)
  if (!run || qid !== card.dataset.qid || !question) return
  const gap = Number(input.dataset.gap)
  const answer = Array.isArray(run.answers[qid]) ? [...run.answers[qid]] : []
  answer[gap] = input.value
  run.answers[qid] = answer
  store.save()
  const check = $('.checkrow .btn', card)
  if (check) {
    const complete = (question.keys || []).every((_, index) => String(answer[index] || '').trim())
    check.disabled = !complete
  }
}

function changeLanguage(next) {
  const applied = store.setLanguage(next)
  applyLanguage(applied)
  syncChromeLanguage(applied)
  render()
}

function handleAction(action) {
  const lang = langOf()
  if (action === 'reload') {
    location.reload()
    return
  }

  if (action === 'use-default-pack') {
    const fallback = catalog.default || DEFAULT_PACK
    try {
      const url = new URL(location.href)
      url.searchParams.set('pack', fallback)
      url.hash = '#/home'
      history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`)
    } catch {
      // Fall through to reload; boot still falls back when no explicit pack is valid.
    }
    location.reload()
    return
  }

  if (action === 'home' || action.startsWith('go:')) {
    const target = action === 'home' ? 'home' : action.slice(3)
    if (target.startsWith('read/')) {
      // Remember where we came from when opening a lesson from a result page.
      const { route, param } = parseRoute()
      if (route === 'quiz') ui.origin = param
    }
    navigate(`#/${target}`)
    return
  }

  if (action.startsWith('filter:')) {
    ui.topicFilter = action.slice(7)
    render()
    return
  }

  if (action.startsWith('setting:')) {
    const [, key, rawValue] = action.split(':')
    const value = key === 'size' ? Number(rawValue) : rawValue
    ui.custom = { ...ui.custom, [key]: value }
    render()
    return
  }

  if (action.startsWith('quick:')) {
    const kind = action.slice(6)
    ui.custom = { group: 'all', format: kind, size: 0 }
    startRun('custom')
    return
  }

  if (action === 'newcustom') {
    startRun('custom')
    return
  }

  if (action.startsWith('start:')) {
    startRun(action.slice(6))
    return
  }

  if (action.startsWith('restart:')) {
    const key = action.slice(8)
    confirm({
      title: t(lang, 'dialog.restart.title'),
      text: t(lang, 'dialog.restart.text'),
      okLabel: t(lang, 'dialog.restart.ok'),
    }, () => {
      if (key === 'custom') startRun('custom', { force: true })
      else if (key === 'wrong') {
        const sourceKey = store.pack.runs.wrong?.sourceKey
        if (sourceKey && store.pack.runs[sourceKey]) startWrongRun(sourceKey)
        else navigate('#/train')
      } else startRun(key, { force: true })
    })
    return
  }

  if (action.startsWith('jump:')) {
    const { run } = readCurrentQuestion(currentKey)
    if (!run) return
    run.pos = Number(action.slice(5))
    store.save()
    render()
    const heading = $('.qprompt')
    if (heading) heading.focus({ preventScroll: true })
    return
  }

  if (action.startsWith('pick:')) {
    const optIndex = Number(action.slice(5))
    const { run, qid, question } = readCurrentQuestion(currentKey)
    if (!run || !question || run.checked?.[qid]) return
    if (run.mode === 'exam' && run.finished) return
    run.answers[qid] = optIndex
    store.save()
    render()
    const picked = $(`[data-a="${action}"]`)
    if (picked) picked.focus()
    return
  }

  if (action === 'check') {
    const { run, qid, question } = readCurrentQuestion(currentKey)
    if (!run || !question) return
    if (!isComplete(run, qid, question)) return
    run.checked = run.checked || {}
    run.checked[qid] = true
    store.save()
    render()
    return
  }

  if (action === 'prev' || action === 'next') {
    const { run } = readCurrentQuestion(currentKey)
    if (!run) return
    const nextPos = run.pos + (action === 'next' ? 1 : -1)
    if (nextPos < 0 || nextPos >= run.ids.length) return
    run.pos = nextPos
    store.save()
    render()
    const heading = $('.qprompt')
    if (heading) heading.focus({ preventScroll: true })
    window.scrollTo({ top: 0, behavior: 'smooth' })
    return
  }

  if (action.startsWith('finish:')) {
    const key = action.slice(7)
    const run = store.pack.runs[key]
    if (!run) return
    const answered = answeredCount(run, pack.questionsById)
    if (run.mode === 'exam' || answered < run.ids.length) {
      const isExam = run.mode === 'exam'
      confirm({
        title: t(lang, isExam ? 'dialog.finishExam.title' : 'dialog.finishPractice.title'),
        text: t(lang, isExam ? 'dialog.finishExam.text' : 'dialog.finishPractice.text', {
          answered,
          total: run.ids.length,
        }),
        okLabel: t(lang, isExam ? 'dialog.submit' : 'dialog.finish'),
      }, () => {
        finishRun(key)
        navigate(`#/quiz/${key}`)
      })
    } else {
      finishRun(key)
    }
    return
  }

  if (action === 'retry-wrong') {
    startWrongRun(currentKey)
    return
  }

  if (action === 'review:all' || action === 'review:wrong') {
    ui.reviewFilter = action.slice(7)
    render()
    return
  }

  if (action === 'theme-toggle') {
    const next = toggleTheme(store.state.settings.theme)
    store.setTheme(next)
    applyTheme(next)
    render()
    return
  }

  if (action.startsWith('theme:')) {
    const next = action.slice(6)
    applyTheme(store.setTheme(next))
    render()
    return
  }

  if (action === 'lang-toggle') {
    changeLanguage(lang === 'ar' ? 'en' : 'ar')
    return
  }

  if (action.startsWith('lang:')) {
    changeLanguage(action.slice(5))
    return
  }

  if (action.startsWith('pack:')) {
    switchPack(action.slice(5))
    return
  }

  if (action === 'export') {
    const blob = new Blob([store.exportData()], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'nibras-progress.json'
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    toast(t(lang, 'app.toastExported'))
    return
  }

  if (action === 'import') {
    const input = $('#importFile')
    if (input) {
      input.value = ''
      input.click()
    }
    return
  }

  if (action === 'reset-progress') {
    confirm({
      title: t(lang, 'dialog.reset.title'),
      text: t(lang, 'dialog.reset.text'),
      okLabel: t(lang, 'dialog.reset.ok'),
      danger: true,
    }, () => {
      store.clearProgress()
      resetUiState()
      applyTheme(store.state.settings.theme)
      navigate('#/home')
      toast(t(langOf(), 'app.toastCleared'))
    })
    return
  }

  if (action === 'dialog-cancel') {
    closeDialog()
    return
  }

  if (action === 'dialog-ok') {
    const cb = confirmAction
    closeDialog()
    if (cb) cb()
  }
}

function closeDialog() {
  const dialog = $('#confirm')
  confirmAction = null
  if (dialog?.open) dialog.close()
}

// ─── Events ──────────────────────────────────────────────────────────────────

document.addEventListener('click', (event) => {
  if (event.target.closest('#skipLink')) {
    event.preventDefault()
    $('#main')?.focus()
    return
  }
  const target = event.target.closest('[data-a]')
  if (!target) return
  if (target.disabled) return
  if (target.tagName === 'A' && target.getAttribute('href')) return
  event.preventDefault()
  handleAction(target.dataset.a)
})

document.addEventListener('input', (event) => {
  const target = event.target
  if (target.id === 'search') {
    ui.find = target.value
    const host = $('#units')
    if (host && pack) host.innerHTML = topicListUpdate(pack, store, ui)
    return
  }
  if (target.classList?.contains('gap')) {
    setAnswerFromGap(target)
  }
})

document.addEventListener('change', (event) => {
  if (event.target?.id === 'packSelect') switchPack(event.target.value)
})

$('#importFile')?.addEventListener('change', async (event) => {
  const file = event.target.files?.[0]
  if (!file) return
  try {
    const text = await file.text()
    store.importData(text)
    applyTheme(store.state.settings.theme)
    applyLanguage(store.state.settings.language)
    syncChromeLanguage(store.state.settings.language)
    const storedPack = store.state.settings.pack
    let missingPack = false
    if (storedPack !== pack?.id) {
      let nextPack = null
      try {
        nextPack = await loadPack(storedPack)
      } catch {
        nextPack = null
      }
      if (nextPack) {
        pack = nextPack
        ensureCatalogEntry(nextPack)
      } else {
        missingPack = Boolean(storedPack)
      }
      store.setActivePack(pack.id)
    }
    reconcileRuns()
    syncUrlPack(pack.id)
    resetUiState()
    toast(t(langOf(), missingPack ? 'app.toastImportPackMissing' : 'app.toastImported'))
    render()
  } catch (error) {
    const lang = langOf()
    const message = error?.code === 'bad-json'
      ? t(lang, 'store.badJson')
      : error?.code === 'incompatible'
        ? t(lang, 'store.incompatible')
        : (error?.message || t(lang, 'app.toastImportFailed'))
    toast(message)
  }
})

$('#confirm')?.addEventListener('close', () => {
  confirmAction = null
})

window.addEventListener('hashchange', render)

// ─── Boot ────────────────────────────────────────────────────────────────────

function syncChromeLanguage(lang) {
  const skip = $('#skipLink')
  if (skip) skip.textContent = t(lang, 'a11y.skip')
  const loading = $('#appLoading')
  if (loading) loading.textContent = t(lang, 'app.loading')
  const noscript = $('#noscriptMsg')
  if (noscript) noscript.textContent = t(lang, 'app.noscript')
  const cancel = $('#confirmCancel')
  if (cancel) cancel.textContent = t(lang, 'common.cancel')
}

function escapeText(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]))
}

function packErrorMessage(error, lang) {
  if (!error) return t(lang, 'app.unknownError')
  if (error.code === 'not-found') return t(lang, 'app.packNotFound', { url: error.url || '' })
  if (error.code === 'fetch-failed') return t(lang, 'app.packFetchFailed', { url: error.url || '', status: error.status ?? '?' })
  if (error.code === 'bad-json') return t(lang, 'app.packBadJson', { url: error.url || '' })
  if (error.code === 'invalid-pack') return t(lang, 'app.packInvalid')
  return error.message || t(lang, 'app.unknownError')
}

function showPackError(error) {
  const lang = langOf()
  $('#app').innerHTML = `<div class="panel pad stack"><h1>${t(lang, 'app.packErrorTitle')}</h1>
    <p>${escapeText(packErrorMessage(error, lang))}</p>
    <p class="muted">${t(lang, 'app.packErrorBody')}</p>
    <div class="actions">
      <button type="button" class="btn primary" data-a="reload">${t(lang, 'app.retry')}</button>
      <button type="button" class="btn soft" data-a="use-default-pack">${t(lang, 'app.useDefaultPack')}</button>
    </div></div>`
}

async function initialPack() {
  const requested = paramsPackId()
  if (requested) {
    try {
      return await loadPack(requested)
    } catch (error) {
      initialPack.error = error
      return null
    }
  }
  const candidates = [...new Set([
    store.state.settings.pack,
    catalog.default,
    ...catalog.packs.map((entry) => entry.id),
    DEFAULT_PACK,
  ].filter(Boolean))]
  let lastError = null
  for (const id of candidates) {
    try {
      return await loadPack(id)
    } catch (error) {
      lastError = error
    }
  }
  initialPack.error = lastError
  return null
}

async function boot() {
  registerServiceWorker()
  applyTheme(store.state.settings.theme)
  const language = applyLanguage(store.state.settings.language)
  syncChromeLanguage(language)
  catalog = await loadCatalog()
  const loaded = await initialPack()
  if (!loaded) {
    showPackError(initialPack.error)
    return
  }
  pack = loaded
  store.setActivePack(pack.id)
  reconcileRuns()
  ensureCatalogEntry(pack)
  if (!location.hash || location.hash === '#/' || location.hash === '#') {
    history.replaceState(null, '', `${location.pathname}${location.search}#/home`)
  }
  render()
}

function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return
  if (!/^https?:$/.test(location.protocol)) return
  const register = () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // Offline support is a progressive enhancement; ignore registration errors.
    })
  }
  if (document.readyState === 'complete') register()
  else window.addEventListener('load', register, { once: true })
}

boot()
