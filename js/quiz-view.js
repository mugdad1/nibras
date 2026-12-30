// Quiz and result views. All grading comes from the pure helpers in
// session.js so the UI never re-implements answer checking.

import { esc, ico, btn } from './ui.js'
import {
  KIND_LABEL,
  isComplete,
  isCorrect,
  scoreRun,
  kindBreakdown,
  wrongIds,
  answeredCount,
  questionState,
} from './session.js'

function runTitle(pack, run) {
  return run.title || 'اختبار'
}

function formatAnswer(question, answer) {
  if (answer === undefined || answer === null) return '—'
  if (question.k === 'C') {
    return (answer || []).map((part, index) => `فراغ ${index + 1}: ${part || '—'}`).join(' · ')
  }
  if (Number.isInteger(answer) && question.opts?.[answer] !== undefined) return question.opts[answer]
  return '—'
}

function modelAnswer(question) {
  if (question.k === 'C') {
    return (question.keys || []).map((keys, index) => `فراغ ${index + 1}: ${keys[0] || ''}`).join(' · ')
  }
  return question.opts?.[question.answer] ?? '—'
}

function codeWithGaps(question, answer, locked) {
  const parts = String(question.code || question.prompt || '').split('«gap»')
  let html = ''
  parts.forEach((part, index) => {
    html += esc(part)
    if (index < parts.length - 1) {
      const value = esc(answer?.[index] ?? '')
      html += `<input class="gap" dir="ltr" lang="en" autocomplete="off" autocapitalize="off" spellcheck="false" data-gap="${index}" aria-label="فراغ ${index + 1}" value="${value}" ${locked ? 'disabled' : ''}>`
    }
  })
  return html
}

function optionsHtml(question, run, locked) {
  const selected = run.answers[question.id]
  const order = run.orders[question.id] || question.opts.map((_, index) => index)
  return `<div class="opts" role="group" aria-label="الخيارات">${order.map((optIndex, position) => {
    const isPicked = selected === optIndex
    const isRight = optIndex === question.answer
    let state = ''
    if (locked) {
      if (isRight) state = 'right'
      else if (isPicked) state = 'wrong'
    } else if (isPicked) state = 'picked'
    return `<button type="button" class="opt ${state}" data-a="pick:${optIndex}" ${locked ? 'disabled' : ''} aria-pressed="${isPicked}">
      <span class="optkey" dir="ltr">${String.fromCharCode(65 + position)}</span>
      <span class="opttext">${esc(question.opts[optIndex])}</span>
      ${locked && isRight ? `<span class="optmark">${ico('check')}</span>` : ''}
      ${locked && isPicked && !isRight ? `<span class="optmark">${ico('cross')}</span>` : ''}
    </button>`
  }).join('')}</div>`
}

function questionCard(pack, run, question, key) {
  const locked = run.mode === 'exam' ? false : run.checked?.[question.id] === true
  const graded = run.finished || locked
  const answer = run.answers[question.id]
  const complete = isComplete(run, question.id, question)
  const correct = graded && isCorrect(run, question.id, question)
  const kind = KIND_LABEL[question.k] || { ar: question.k, short: question.k }
  const lessonPage = question.pg ? pack.pagesByPg.get(question.pg) : null

  const body = question.k === 'C'
    ? `<pre class="gapcode" dir="ltr"><code>${codeWithGaps(question, answer, locked)}</code></pre>
       ${question.ci ? '<small class="hint">لا يهمّ حجم الأحرف في الإجابة.</small>' : ''}`
    : optionsHtml(question, run, locked)

  const feedback = graded
    ? `<div class="feedback ${correct ? 'ok' : 'bad'}" role="status">
        <div class="fbhead">${ico(correct ? 'check' : 'cross')}<b>${correct ? 'إجابة صحيحة' : 'إجابة غير صحيحة'}</b></div>
        ${!correct ? `<p><small>الإجابة الصحيحة:</small> <bdi dir="auto">${esc(modelAnswer(question))}</bdi></p>` : ''}
        ${question.why ? `<p>${esc(question.why)}</p>` : ''}
        ${question.k === 'S' && run.mode !== 'exam' ? '<small class="hint">الشورت أنسر يُصحَّح آليًا بمطابقة الخيار الصحيح.</small>' : ''}
      </div>`
    : ''

  const practiceCheck = run.mode === 'exam'
    ? ''
    : !locked
      ? `<div class="checkrow">${btn('check', 'تحقّق من الإجابة', 'soft', 'check', complete ? '' : 'disabled')}</div>`
      : ''

  return `<article class="qcard panel" data-qid="${esc(question.id)}">
    <div class="qmeta">
      <span class="badge">${esc(kind.ar)}</span>
      ${lessonPage ? btn(`go:read/${lessonPage.pg}`, `الملخص · ص ${lessonPage.pg}`, 'slim quiet', 'book') : ''}
    </div>
    <h2 class="qprompt">${esc(question.prompt)}</h2>
    ${question.code && question.k !== 'C' ? `<pre class="codebox" dir="ltr"><code>${esc(question.code)}</code></pre>` : ''}
    ${body}
    ${practiceCheck}
    ${feedback}
  </article>`
}

function indexGrid(run, pack, currentPos) {
  const byId = pack.questionsById
  return `<div class="qindex" role="list" aria-label="خريطة الأسئلة">${run.ids.map((qid, index) => {
    const question = byId.get(qid)
    if (!question) return ''
    let state = ''
    if (run.finished) state = isCorrect(run, qid, question) ? 'good' : 'bad'
    else state = questionState(run, qid, question)
    return `<button type="button" role="listitem" class="qnum ${state} ${index === currentPos ? 'current' : ''}" data-a="jump:${index}" aria-label="سؤال ${index + 1}" ${index === currentPos ? 'aria-current="true"' : ''}>${index + 1}</button>`
  }).join('')}</div>`
}

function progressBar(run, pack) {
  const answered = answeredCount(run, pack.questionsById)
  const total = run.ids.length
  const pct = total ? Math.round((answered * 100) / total) : 0
  return `<div class="qprogress">
    <div class="split"><small>${esc(run.title || '')}</small><small dir="ltr">${answered} / ${total}</small></div>
    <div class="meter" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${answered}"><i style="width:${pct}%"></i></div>
  </div>`
}

function activeQuizView(pack, store, key, run) {
  const total = run.ids.length
  if (!total) return `<div class="narrow"><div class="panel blank">لا توجد أسئلة في هذه المحاولة.</div></div>`
  const pos = Math.max(0, Math.min(run.pos || 0, total - 1))
  const qid = run.ids[pos]
  const question = pack.questionsById.get(qid)
  if (!question) return `<div class="narrow"><div class="panel blank">السؤال غير موجود في الحزمة الحالية.</div></div>`

  const locked = run.mode === 'exam' ? false : run.checked?.[qid] === true
  const answered = answeredCount(run, pack.questionsById)
  const isExam = run.mode === 'exam'
  const finishLabel = isExam ? 'تسليم الاختبار' : 'إنهاء وعرض النتيجة'
  const last = pos === total - 1
  const confirmAttr = isExam ? ` data-confirm="finish"` : ''

  return `<div class="w90 stack quizwrap">
    ${progressBar(run, pack)}
    <div class="quizgrid">
      <div class="fill stack">
        ${questionCard(pack, run, question, key)}
        <div class="qnav panel">
          ${btn('prev', 'السابق', 'slim', '', pos === 0 ? 'disabled' : '')}
          <span class="qcount" dir="ltr">${pos + 1} / ${total}</span>
          ${!last ? btn('next', 'التالي', 'primary slim') : ''}
          ${isExam || last || answered === total ? btn(`finish:${esc(key)}`, finishLabel, isExam ? 'bright' : 'primary', 'check', confirmAttr) : ''}
        </div>
        ${!isExam && !last ? `<div class="actions endrow">${btn(`finish:${esc(key)}`, finishLabel, 'quiet slim', 'check', answered ? '' : 'disabled')}</div>` : ''}
      </div>
      <aside class="panel qside">
        <h3>الأسئلة</h3>
        ${indexGrid(run, pack, pos)}
        <small class="legend"><i class="qnum good"></i> صحيح <i class="qnum bad"></i> خطأ <i class="qnum part"></i> جزئي</small>
        <hr>
        <div class="stack tight">
          ${btn(`go:quiz/${esc(key)}`, 'العودة للنتيجة', 'quiet slim', 'test', run.finished ? '' : 'disabled')}
          ${btn(`restart:${esc(key)}`, 'إعادة البدء', 'quiet slim', 'reset', 'data-confirm="restart"')}
        </div>
      </aside>
    </div>
  </div>`
}

function breakdownHtml(run, pack) {
  const info = kindBreakdown(run, pack.questionsById)
  const rows = Object.entries(info).map(([kind, value]) => {
    const label = KIND_LABEL[kind]?.ar || kind
    const pct = value.total ? Math.round((value.points * 100) / value.total) : 0
    return `<div class="bdrow"><span>${esc(label)}</span><span class="bdbar"><i style="width:${pct}%"></i></span><b dir="ltr">${value.points} / ${value.total}</b></div>`
  }).join('')
  return `<div class="breakdownList">${rows}</div>`
}

function reviewItem(question, run, pack) {
  const answer = run.answers[question.id]
  const ok = isCorrect(run, question.id, question)
  const page = question.pg ? pack.pagesByPg.get(question.pg) : null
  return `<article class="reviewItem panel ${ok ? 'ok' : 'bad'}">
    <div class="qmeta">
      <span class="badge ${ok ? 'good' : 'bad'}">${ico(ok ? 'check' : 'cross')}${ok ? 'صحيحة' : 'خاطئة'}</span>
      <span class="badge">${esc(KIND_LABEL[question.k]?.short || question.k)}</span>
      ${page ? btn(`go:read/${page.pg}`, `الدرس · ص ${page.pg}`, 'slim quiet', 'book') : ''}
    </div>
    <h3>${esc(question.prompt)}</h3>
    ${question.code ? `<pre class="codebox" dir="ltr"><code>${esc(question.code)}</code></pre>` : ''}
    <div class="ansline"><small>إجابتك:</small> <bdi dir="auto">${esc(formatAnswer(question, answer))}</bdi></div>
    ${!ok ? `<div class="ansline rightans"><small>الإجابة الصحيحة:</small> <bdi dir="auto">${esc(modelAnswer(question))}</bdi></div>` : ''}
    ${question.why ? `<p class="why">${esc(question.why)}</p>` : ''}
  </article>`
}

function summaryView(pack, store, key, run, ui) {
  const score = scoreRun(run, pack.questionsById)
  const wrong = wrongIds(run, pack.questionsById)
  const filter = ui.reviewFilter === 'wrong' ? 'wrong' : 'all'
  const shownIds = filter === 'wrong' ? wrong : run.ids
  const items = shownIds.map((qid) => pack.questionsById.get(qid)).filter(Boolean)
  const retry = wrong.length
    ? btn('retry-wrong', `تدرّب على الأخطاء (${wrong.length})`, 'primary', 'reset')
    : ''

  return `<div class="w90 stack">
    <section class="panel summaryHead">
      <div class="ring" style="--pct:${score.percent}">
        <div><b dir="ltr">${score.percent}%</b><small dir="ltr">${score.points} / ${score.total}</small></div>
      </div>
      <div class="fill stack tight">
        <h1>${esc(runTitle(pack, run))}</h1>
        <p class="muted">أجبت عن ${score.answered} من ${score.total} · ${score.points} صحيحة · ${score.wrong} خاطئة</p>
        ${breakdownHtml(run, pack)}
        <div class="actions">
          ${retry}
          ${btn(`restart:${esc(key)}`, 'إعادة المحاولة', 'soft', 'reset')}
          ${btn('go:home', 'الرئيسية', '', 'book')}
        </div>
      </div>
    </section>
    <div class="filters">
      <div class="tabs" role="group" aria-label="تصفية المراجعة">
        <button type="button" data-a="review:all" class="${filter === 'all' ? 'on' : ''}" aria-pressed="${filter === 'all'}">كل الأسئلة (${run.ids.length})</button>
        <button type="button" data-a="review:wrong" class="${filter === 'wrong' ? 'on' : ''}" aria-pressed="${filter === 'wrong'}">الأخطاء (${wrong.length})</button>
      </div>
    </div>
    <div class="stack">
      ${items.length ? items.map((question) => reviewItem(question, run, pack)).join('') : '<div class="panel blank">لا توجد أخطاء في هذه المحاولة — عمل ممتاز!</div>'}
    </div>
  </div>`
}

export function quizView(pack, store, key, ui) {
  const run = store.state.runs[key]
  if (!run) {
    return `<div class="narrow stack"><div class="panel blank">لم نجد هذه المحاولة. ابدأ اختبارًا جديدًا من الصفحة الرئيسية.</div>${btn('go:home', 'الرئيسية', 'primary', 'book')}</div>`
  }
  return run.finished ? summaryView(pack, store, key, run, ui) : activeQuizView(pack, store, key, run)
}

export function gapCount(question) {
  return (String(question.code || '').match(/«gap»/g) || []).length
}
