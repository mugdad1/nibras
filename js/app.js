// Nibras shell: hash router, event delegation, and the glue between the
// content pack, the pure session logic, and the persistent store.

import { loadPack, DEFAULT_PACK, topicCount } from './content.js'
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
  activeRun,
} from './views.js'
import { quizView } from './quiz-view.js'
import {
  createRun,
  topicRunIds,
  finalIds,
  customIds,
  customPool,
  wrongIds,
  recordRunResults,
  answeredCount,
  isComplete,
  isCorrect,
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
let currentKey = 'home'
let lastQuizKey = ''
let confirmAction = null
let seenObserver = null
let toastTimer = null

const $ = (selector, root = document) => root.querySelector(selector)

function toast(message) {
  const el = $('#toast')
  if (!el) return
  el.textContent = message
  el.classList.add('show')
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600)
}

function navigate(hash) {
  if (location.hash === hash) render()
  else location.hash = hash
}

function parseRoute() {
  const raw = location.hash.replace(/^#\/?/, '')
  const [route, ...rest] = raw.split('/')
  const param = decodeURIComponent(rest.join('/') || '')
  return { route: route || 'home', param }
}

// ─── Run construction ────────────────────────────────────────────────────────

function startRun(key, { silent = false } = {}) {
  if (!pack) return
  let run
  if (key === 'exam') {
    const ids = finalIds(pack)
    if (!ids.length) return toast('لا توجد أسئلة كافية للاختبار الشامل.')
    run = createRun({ title: 'الاختبار الشامل', mode: 'exam', ids, questions: pack.questions })
    run.scope = 'exam'
  } else if (pack.topicsById.has(key)) {
    run = createRun({
      title: pack.topicsById.get(key).ar,
      mode: 'practice',
      ids: topicRunIds(key, pack.questions),
      questions: pack.questions,
    })
    run.scope = 'topic'
  } else if (key === 'custom') {
    const pool = customPool(pack, ui.custom)
    const ids = customIds(pack, ui.custom)
    if (!ids.length) return toast('لا توجد أسئلة مطابقة لهذا الاختيار.')
    run = createRun({ title: 'تدريب مخصص', mode: 'practice', ids, questions: pack.questions })
    run.scope = 'custom'
  } else {
    return
  }
  run.started = Date.now()
  store.state.runs[key] = run
  store.state.last = key
  store.save()
  if (!silent) navigate(`#/quiz/${key}`)
}

function startWrongRun(fromKey) {
  const source = store.state.runs[fromKey]
  if (!source) return
  const ids = wrongIds(source, pack.questionsById)
  if (!ids.length) return toast('لا توجد أخطاء لمراجعتها.')
  const run = createRun({
    title: 'مراجعة الأخطاء',
    mode: 'practice',
    ids: shuffle(ids),
    questions: pack.questions,
  })
  run.scope = 'wrong'
  run.started = Date.now()
  store.state.runs.wrong = run
  store.state.last = 'wrong'
  store.save()
  navigate('#/quiz/wrong')
}

function finishRun(key) {
  const run = store.state.runs[key]
  if (!run || run.finished) return
  run.finished = true
  recordRunResults(run, pack.questionsById, (qid, ok, answered) => {
    store.recordQuestion(qid, ok, answered)
  })
  if (run.scope === 'topic' || run.scope === 'exam') {
    const score = nearScore(run)
    store.setBest(key, score)
  }
  store.state.last = key
  store.save()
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

function confirm({ title, text, okLabel = 'تأكيد', danger = false }, onOk) {
  const dialog = $('#confirm')
  if (!dialog) return onOk()
  $('#confirmTitle').textContent = title
  $('#confirmText').textContent = text
  const ok = $('#confirmOk')
  ok.textContent = okLabel
  ok.className = `btn ${danger ? 'warn' : 'bright'}`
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
  if (!sentinel || !('IntersectionObserver' in window)) {
    store.markSeen(pg)
    return
  }
  const page = pack.pagesByPg.get(pg)
  const topic = page ? pack.topicsById.get(page.topicId) : null
  const isLast = topic && topic.pages[topic.pages.length - 1]?.pg === pg
  seenObserver = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return
    seenObserver.disconnect()
    seenObserver = null
    const changed = store.markSeen(pg)
    if (isLast) {
      const host = $('#chapterEnd')
      if (host) host.innerHTML = readerEndControl(pack, store, pg)
    }
    if (changed && !isLast) {
      // Refresh the end control when a page's state changes elsewhere.
    }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.2 })
  seenObserver.observe(sentinel)
}

// ─── Rendering ───────────────────────────────────────────────────────────────

function currentHeader(active) {
  const pending = Object.keys(store.state.runs).filter((key) => !store.state.runs[key].finished).length
  return headerView({ active, theme: store.state.settings.theme, pendingCount: pending })
}

function render() {
  if (!pack) return
  if (seenObserver) {
    seenObserver.disconnect()
    seenObserver = null
  }
  const { route, param } = parseRoute()
  const main = $('#main')

  if (route !== 'read' && ui.origin) ui.origin = ''
  currentKey = route === 'quiz' ? param : route

  const activeMap = { home: 'home', train: 'train', final: 'final', settings: 'settings' }
  $('#topbar').innerHTML = currentHeader(activeMap[route] || '')
  $('#sitefoot').innerHTML = footerView(store.persistent)

  let html = ''
  let mapActive = activeMap[route] || ''

  if (route === 'home') {
    html = `<div class="container">${homeView(pack, store, ui)}</div>`
  } else if (route === 'read') {
    const pg = Number(param)
    const page = pack.pagesByPg.get(pg)
    if (!page) {
      html = `<div class="narrow stack"><div class="panel blank">هذه الصفحة غير موجودة في الحزمة.</div><button type="button" class="btn primary" data-a="go:home">العودة للرئيسية</button></div>`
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
    const run = store.state.runs[param]
    mapActive = run?.scope === 'topic' ? 'home' : run?.scope === 'exam' ? 'final' : 'train'
    $('#topbar').innerHTML = currentHeader(mapActive)
  } else if (route === 'train') {
    html = trainView(pack, store, ui.custom)
  } else if (route === 'final') {
    html = finalView(pack, store)
  } else if (route === 'settings') {
    html = settingsView(pack, store)
  } else {
    html = `<div class="narrow stack"><div class="panel blank">الصفحة غير موجودة.</div><button type="button" class="btn primary" data-a="go:home">الرئيسية</button></div>`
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
}

function pageTitle(route, param) {
  if (route === 'read') {
    const page = pack.pagesByPg.get(Number(param))
    if (page) return `${page.ar} — نبراس`
  }
  if (route === 'quiz') {
    const run = store.state.runs[param]
    if (run) return `${run.title} — نبراس`
  }
  return 'نبراس — مذاكرة أذكى، خطوة بخطوة'
}

// ─── Actions ─────────────────────────────────────────────────────────────────

function readCurrentQuestion(key) {
  const run = store.state.runs[key]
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

function handleAction(action) {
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
    const key = action.slice(6)
    startRun(key)
    return
  }

  if (action.startsWith('restart:')) {
    const key = action.slice(8)
    confirm({
      title: 'إعادة البدء؟',
      text: 'ستُستبدل المحاولة الحالية بمحاولة جديدة من أول سؤال.',
      okLabel: 'إعادة البدء',
    }, () => {
      if (key === 'custom') startRun('custom')
      else if (key === 'wrong') navigate('#/train')
      else startRun(key)
    })
    return
  }

  if (action.startsWith('jump:')) {
    const { run } = readCurrentQuestion(currentKey)
    if (!run) return
    run.pos = Number(action.slice(5))
    store.save()
    render()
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
    window.scrollTo({ top: 0, behavior: 'smooth' })
    return
  }

  if (action.startsWith('finish:')) {
    const key = action.slice(7)
    const run = store.state.runs[key]
    if (!run) return
    const answered = answeredCount(run, pack.questionsById)
    if (run.mode === 'exam' || answered < run.ids.length) {
      confirm({
        title: run.mode === 'exam' ? 'تسليم الاختبار؟' : 'إنهاء المحاولة؟',
        text: run.mode === 'exam'
          ? `أجبت عن ${answered} من ${run.ids.length}. بعد التسليم تظهر النتيجة وشرح كل إجابة.`
          : `أجبت عن ${answered} من ${run.ids.length}. ستظهر النتيجة الآن ويمكنك مراجعة الأخطاء.`,
        okLabel: run.mode === 'exam' ? 'تسليم' : 'إنهاء',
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
    toast('تم تصدير ملف التقدّم.')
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
      title: 'مسح كل التقدّم؟',
      text: 'ستُحذف كل المحاولات والنتائج وعلامات القراءة من هذا المتصفح. لا يمكن التراجع.',
      okLabel: 'مسح التقدّم',
      danger: true,
    }, () => {
      store.clearProgress()
      ui.topicFilter = 'all'
      ui.find = ''
      applyTheme(store.state.settings.theme)
      navigate('#/home')
      toast('تم مسح التقدّم.')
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

document.addEventListener('keydown', (event) => {
  if (event.target.id !== 'search') return
  // Keep focus in the search box while the unit list re-renders beneath it.
})

$('#importFile')?.addEventListener('change', async (event) => {
  const file = event.target.files?.[0]
  if (!file) return
  try {
    const text = await file.text()
    store.importData(text)
    applyTheme(store.state.settings.theme)
    toast('تم استيراد التقدّم بنجاح.')
    render()
  } catch (error) {
    toast(error.message || 'تعذّر استيراد الملف.')
  }
})

$('#confirm')?.addEventListener('close', () => {
  confirmAction = null
})

window.addEventListener('hashchange', render)

// ─── Boot ────────────────────────────────────────────────────────────────────

async function boot() {
  applyTheme(store.state.settings.theme)
  try {
    pack = await loadPack()
  } catch (error) {
    $('#app').innerHTML = `<div class="panel pad stack"><h1>تعذّر تحميل الحزمة</h1>
      <p>${escapeText(error.message || 'خطأ غير معروف')}</p>
      <p class="muted">تأكد أنك تشغّل الموقع عبر خادم محلي (وليس <code dir="ltr">file://</code>) وأن مجلد <code dir="ltr">packs/</code> موجود.</p>
      <button type="button" class="btn primary" onclick="location.reload()">إعادة المحاولة</button></div>`
    return
  }
  if (!location.hash || location.hash === '#/' || location.hash === '#') {
    history.replaceState(null, '', `${location.pathname}${location.search}#/home`)
  }
  render()
  registerServiceWorker()
}

function escapeText(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]))
}

function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return
  if (!/^https?:$/.test(location.protocol)) return
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // Offline support is a progressive enhancement; ignore registration errors.
    })
  })
}

boot()
