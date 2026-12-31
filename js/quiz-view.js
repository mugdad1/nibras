// Quiz and result views. All grading comes from the pure helpers in
// session.js so the UI never re-implements answer checking.

import { esc, ico, btn } from './ui.js'
import {
  isComplete,
  isCorrect,
  scoreRun,
  kindBreakdown,
  wrongIds,
  answeredCount,
  questionState,
} from './session.js'
import { t, kindLabel, runTitle, questionCount } from './i18n.js'

function formatAnswer(question, answer, lang) {
  if (answer === undefined || answer === null) return '—'
  if (question.k === 'C') {
    const parts = Array.isArray(answer) ? answer : []
    return parts.map((part, index) => t(lang, 'quiz.blankValue', { index: index + 1, value: part || '—' })).join(' · ')
  }
  if (Number.isInteger(answer) && question.opts?.[answer] !== undefined) return question.opts[answer]
  return '—'
}

function modelAnswer(question, lang) {
  if (question.k === 'C') {
    return (question.keys || []).map((keys, index) => t(lang, 'quiz.blankValue', { index: index + 1, value: keys[0] || '' })).join(' · ')
  }
  return question.opts?.[question.answer] ?? '—'
}

function codeWithGaps(question, answer, locked, lang) {
  const parts = String(question.code || question.prompt || '').split('«gap»')
  let html = ''
  parts.forEach((part, index) => {
    html += esc(part)
    if (index < parts.length - 1) {
      const value = esc(answer?.[index] ?? '')
      html += `<input class="gap" dir="ltr" lang="en" autocomplete="off" autocapitalize="off" spellcheck="false" data-gap="${index}" aria-label="${t(lang, 'quiz.blankN', { index: index + 1 })}" value="${value}" ${locked ? 'disabled' : ''}>`
    }
  })
  return html
}

function optionOrder(question, run) {
  const total = question.opts?.length || 0
  const natural = Array.from({ length: total }, (_, index) => index)
  const order = run.orders?.[question.id]
  if (!Array.isArray(order) || order.length !== total) return natural
  const valid = order.every((value) => Number.isInteger(value) && value >= 0 && value < total)
    && new Set(order).size === total
  return valid ? order : natural
}

function optionsHtml(question, run, locked, lang) {
  const selected = run.answers[question.id]
  const order = optionOrder(question, run)
  return `<div class="opts" role="group" aria-label="${t(lang, 'quiz.options')}">${order.map((optIndex, position) => {
    const isPicked = selected === optIndex
    const isRight = optIndex === question.answer
    let state = ''
    if (locked) {
      if (isRight) state = 'right'
      else if (isPicked) state = 'wrong'
    } else if (isPicked) state = 'picked'
    return `<button type="button" class="opt ${state}" data-a="pick:${optIndex}" ${locked ? 'disabled' : ''} aria-pressed="${isPicked}">
      <span class="optkey" dir="ltr">${String.fromCharCode(65 + position)}</span>
      <span class="opttext" dir="auto">${esc(question.opts[optIndex])}</span>
      ${locked && isRight ? `<span class="optmark">${ico('check')}</span>` : ''}
      ${locked && isPicked && !isRight ? `<span class="optmark">${ico('cross')}</span>` : ''}
    </button>`
  }).join('')}</div>`
}

function questionCard(pack, run, question, key, lang) {
  const locked = run.mode === 'exam' ? false : run.checked?.[question.id] === true
  const graded = run.finished || locked
  const answer = run.answers[question.id]
  const complete = isComplete(run, question.id, question)
  const correct = graded && isCorrect(run, question.id, question)
  const lessonPage = question.pg ? pack.pagesByPg.get(question.pg) : null

  const body = question.k === 'C'
    ? `<pre class="gapcode" dir="ltr"><code>${codeWithGaps(question, answer, locked, lang)}</code></pre>
       ${question.ci ? `<small class="hint">${t(lang, 'quiz.ciHint')}</small>` : ''}`
    : optionsHtml(question, run, locked, lang)

  const feedback = graded
    ? `<div class="feedback ${correct ? 'ok' : 'bad'}" role="status">
        <div class="fbhead">${ico(correct ? 'check' : 'cross')}<b>${t(lang, correct ? 'quiz.correct' : 'quiz.wrong')}</b></div>
        ${!correct ? `<p><small>${t(lang, 'quiz.correctAnswer')}</small> <bdi dir="auto">${esc(modelAnswer(question, lang))}</bdi></p>` : ''}
        ${question.why ? `<p dir="auto">${esc(question.why)}</p>` : ''}
        ${question.k === 'S' && run.mode !== 'exam' ? `<small class="hint">${t(lang, 'quiz.shortHint')}</small>` : ''}
      </div>`
    : ''

  const practiceCheck = run.mode === 'exam'
    ? ''
    : !locked
      ? `<div class="checkrow">${btn('check', t(lang, 'quiz.check'), 'soft', 'check', complete ? '' : 'disabled')}</div>`
      : ''

  return `<article class="qcard panel" data-qid="${esc(question.id)}">
    <div class="qmeta">
      <span class="badge">${esc(kindLabel(lang, question.k))}</span>
      ${lessonPage ? btn(`go:read/${lessonPage.pg}`, t(lang, 'quiz.summaryBadge', { pg: lessonPage.pg }), 'slim quiet', 'book') : ''}
    </div>
    <h2 class="qprompt" dir="auto" tabindex="-1">${esc(question.prompt)}</h2>
    ${question.code && question.k !== 'C' ? `<pre class="codebox" dir="ltr"><code>${esc(question.code)}</code></pre>` : ''}
    ${body}
    ${practiceCheck}
    ${feedback}
  </article>`
}

function indexGrid(run, pack, currentPos, lang) {
  const byId = pack.questionsById
  return `<div class="qindex" role="list" aria-label="${t(lang, 'quiz.questionMap')}">${run.ids.map((qid, index) => {
    const question = byId.get(qid)
    if (!question) return ''
    let state = ''
    if (run.finished) state = isCorrect(run, qid, question) ? 'good' : 'bad'
    else state = questionState(run, qid, question)
    return `<button type="button" role="listitem" class="qnum ${state} ${index === currentPos ? 'current' : ''}" data-a="jump:${index}" aria-label="${t(lang, 'quiz.questionN', { index: index + 1 })}" ${index === currentPos ? 'aria-current="true"' : ''}>${index + 1}</button>`
  }).join('')}</div>`
}

function progressBar(run, pack, lang) {
  const answered = answeredCount(run, pack.questionsById)
  const total = run.ids.length
  const pct = total ? Math.round((answered * 100) / total) : 0
  return `<div class="qprogress">
    <div class="split"><small dir="auto">${esc(runTitle(pack, run, lang))}</small><small dir="ltr">${answered} / ${total}</small></div>
    <div class="meter" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${answered}"><i style="width:${pct}%"></i></div>
  </div>`
}

function activeQuizView(pack, store, key, run) {
  const lang = store.state.settings.language
  const total = run.ids.length
  if (!total) return `<div class="narrow"><div class="panel blank">${t(lang, 'quiz.noQuestions')}</div></div>`
  const pos = Math.max(0, Math.min(run.pos || 0, total - 1))
  const qid = run.ids[pos]
  const question = pack.questionsById.get(qid)
  if (!question) return `<div class="narrow"><div class="panel blank">${t(lang, 'quiz.questionMissing')}</div></div>`

  const answered = answeredCount(run, pack.questionsById)
  const isExam = run.mode === 'exam'
  const finishLabel = t(lang, isExam ? 'quiz.submitExam' : 'quiz.finishPractice')
  const last = pos === total - 1
  const confirmAttr = isExam ? ' data-confirm="finish"' : ''

  return `<div class="w90 stack quizwrap">
    ${progressBar(run, pack, lang)}
    <div class="quizgrid">
      <div class="fill stack">
        ${questionCard(pack, run, question, key, lang)}
        <div class="qnav panel">
          ${btn('prev', t(lang, 'common.prev'), 'slim', '', pos === 0 ? 'disabled' : '')}
          <span class="qcount" dir="ltr">${pos + 1} / ${total}</span>
          ${!last ? btn('next', t(lang, 'common.next'), 'primary slim') : ''}
          ${isExam || last || answered === total ? btn(`finish:${esc(key)}`, finishLabel, isExam ? 'bright' : 'primary', 'check', confirmAttr) : ''}
        </div>
        ${!isExam && !last ? `<div class="actions endrow">${btn(`finish:${esc(key)}`, finishLabel, 'quiet slim', 'check', answered ? '' : 'disabled')}</div>` : ''}
      </div>
      <aside class="panel qside">
        <h3>${t(lang, 'quiz.questions')}</h3>
        ${indexGrid(run, pack, pos, lang)}
        <small class="legend"><i class="qnum good"></i> ${t(lang, 'quiz.legendCorrect')} <i class="qnum bad"></i> ${t(lang, 'quiz.legendWrong')} <i class="qnum part"></i> ${t(lang, 'quiz.legendPartial')}</small>
        <hr>
        <div class="stack tight">
          ${btn(`go:quiz/${esc(key)}`, t(lang, 'quiz.backToResult'), 'quiet slim', 'test', run.finished ? '' : 'disabled')}
          ${btn(`restart:${esc(key)}`, t(lang, 'common.restart'), 'quiet slim', 'reset', 'data-confirm="restart"')}
        </div>
      </aside>
    </div>
  </div>`
}

function breakdownHtml(run, pack, lang) {
  const info = kindBreakdown(run, pack.questionsById)
  const rows = Object.entries(info).map(([kind, value]) => {
    const pct = value.total ? Math.round((value.points * 100) / value.total) : 0
    return `<div class="bdrow"><span>${esc(kindLabel(lang, kind))}</span><span class="bdbar"><i style="width:${pct}%"></i></span><b dir="ltr">${value.points} / ${value.total}</b></div>`
  }).join('')
  return `<div class="breakdownList">${rows}</div>`
}

function reviewItem(question, run, pack, lang) {
  const answer = run.answers[question.id]
  const ok = isCorrect(run, question.id, question)
  const page = question.pg ? pack.pagesByPg.get(question.pg) : null
  return `<article class="reviewItem panel ${ok ? 'ok' : 'bad'}">
    <div class="qmeta">
      <span class="badge ${ok ? 'good' : 'bad'}">${ico(ok ? 'check' : 'cross')}${t(lang, ok ? 'quiz.badgeCorrect' : 'quiz.badgeWrong')}</span>
      <span class="badge">${esc(kindLabel(lang, question.k, true))}</span>
      ${page ? btn(`go:read/${page.pg}`, t(lang, 'quiz.lessonBadge', { pg: page.pg }), 'slim quiet', 'book') : ''}
    </div>
    <h3 dir="auto">${esc(question.prompt)}</h3>
    ${question.code ? `<pre class="codebox" dir="ltr"><code>${esc(question.code)}</code></pre>` : ''}
    <div class="ansline"><small>${t(lang, 'quiz.yourAnswer')}</small> <bdi dir="auto">${esc(formatAnswer(question, answer, lang))}</bdi></div>
    ${!ok ? `<div class="ansline rightans"><small>${t(lang, 'quiz.correctAnswer')}</small> <bdi dir="auto">${esc(modelAnswer(question, lang))}</bdi></div>` : ''}
    ${question.why ? `<p class="why" dir="auto">${esc(question.why)}</p>` : ''}
  </article>`
}

function summaryView(pack, store, key, run, ui) {
  const lang = store.state.settings.language
  const score = scoreRun(run, pack.questionsById)
  const wrong = wrongIds(run, pack.questionsById)
  const filter = ui.reviewFilter === 'wrong' ? 'wrong' : 'all'
  const shownIds = filter === 'wrong' ? wrong : run.ids
  const items = shownIds.map((qid) => pack.questionsById.get(qid)).filter(Boolean)
  const retry = wrong.length
    ? btn('retry-wrong', t(lang, 'quiz.retryWrong', { count: wrong.length }), 'primary', 'reset')
    : ''

  return `<div class="w90 stack">
    <section class="panel summaryHead">
      <div class="ring" style="--pct:${score.percent}">
        <div><b dir="ltr">${score.percent}%</b><small dir="ltr">${score.points} / ${score.total}</small></div>
      </div>
      <div class="fill stack tight">
        <h1 dir="auto">${esc(runTitle(pack, run, lang))}</h1>
        <p class="muted">${t(lang, 'quiz.meta', { answered: score.answered, total: score.total, points: score.points, wrong: score.wrong })}</p>
        ${breakdownHtml(run, pack, lang)}
        <div class="actions">
          ${retry}
          ${btn(`restart:${esc(key)}`, t(lang, 'quiz.tryAgain'), 'soft', 'reset')}
          ${btn('go:home', t(lang, 'common.home'), '', 'book')}
        </div>
      </div>
    </section>
    <div class="filters">
      <div class="tabs" role="group" aria-label="${t(lang, 'quiz.reviewFilterAria')}">
        <button type="button" data-a="review:all" class="${filter === 'all' ? 'on' : ''}" aria-pressed="${filter === 'all'}">${t(lang, 'quiz.reviewAll', { count: run.ids.length })}</button>
        <button type="button" data-a="review:wrong" class="${filter === 'wrong' ? 'on' : ''}" aria-pressed="${filter === 'wrong'}">${t(lang, 'quiz.reviewWrong', { count: wrong.length })}</button>
      </div>
    </div>
    <div class="stack">
      ${items.length ? items.map((question) => reviewItem(question, run, pack, lang)).join('') : `<div class="panel blank">${t(lang, 'quiz.noMistakes')}</div>`}
    </div>
  </div>`
}

export function quizView(pack, store, key, ui) {
  const lang = store.state.settings.language
  const run = store.pack.runs[key]
  if (!run) {
    return `<div class="narrow stack"><div class="panel blank">${t(lang, 'quiz.notFoundRun')}</div>${btn('go:home', t(lang, 'common.home'), 'primary', 'book')}</div>`
  }
  return run.finished ? summaryView(pack, store, key, run, ui) : activeQuizView(pack, store, key, run)
}

export function gapCount(question) {
  return (String(question.code || '').match(/«gap»/g) || []).length
}
