import { esc, ico, btn, meter } from './ui.js'
import { KIND_LABEL, finalBreakdown, customPool, answeredCount, wrongIds } from './session.js'
import { topicMatches, firstMatchingPage } from './search.js'
import { groupOf, topicCount } from './content.js'

function groupClass(group) {
  return ['accent', 'purple', 'orange', 'blue'].includes(group.color) ? group.color : 'accent'
}

function label(topic) {
  const group = groupOf({ groupsById: new Map([['__g', { code: 'T' }]]) }, '__g')
  return `<bdi dir="ltr">${esc(group.code)} ${esc(topic.num)}</bdi>`
}

export function runPending(store, key) {
  const run = store.state.runs[key]
  return !!run && !run.finished
}

export function activeRun(store) {
  if (runPending(store, store.state.last)) return store.state.last
  return Object.keys(store.state.runs).find((key) => runPending(store, key)) || ''
}

function resumeCard(run, key, pack) {
  const answered = answeredCount(run, pack.questionsById)
  return `<section class="resume split"><div><b>${esc(run.title)}</b><small>أجبت عن ${answered} من ${run.ids.length} سؤالًا</small></div>${btn(`go:quiz/${key}`, 'متابعة الاختبار', 'primary slim')}</section>`
}

function finishControl(topic, store, pack) {
  const missing = topic.pages.find((page) => store.state.seen[page.pg] !== 'end')
  if (missing) return btn(`go:read/${missing.pg}`, `أكمل الملخص · ص ${missing.pg}`, 'soft', 'book')
  const key = topic.id
  return btn(`start:${key}`, runPending(store, key) ? 'متابعة الاختبار' : 'اختبار الشابتر', 'primary', 'test')
}

export function headerView({ active, theme, pendingCount = 0 }) {
  const navItems = [
    ['home', 'book', 'الشابترات'],
    ['train', 'sliders', 'تدريب مخصص'],
    ['final', 'test', 'الاختبار الشامل'],
  ]
  return `<div class="container hrow">
    <button type="button" data-a="go:home" class="brand" aria-label="نبراس — الصفحة الرئيسية">
      <span class="brandmark">${ico('code')}</span>
      <span>نبراس<small>NIBRAS · STUDY ENGINE</small></span>
    </button>
    <nav aria-label="التنقل الرئيسي">
      ${navItems.map(([key, icon, text]) => `<button type="button" class="${active === key ? 'here' : ''}" data-a="go:${key}" ${active === key ? 'aria-current="page"' : ''}>${ico(icon)}${text}${key === 'final' && pendingCount ? `<span class="nav-dot" aria-label="اختبار غير مكتمل"></span>` : ''}</button>`).join('')}
    </nav>
    <div class="header-actions">
      <button type="button" class="iconbtn" data-a="theme-toggle" aria-label="تبديل المظهر" title="تبديل المظهر">${ico(theme === 'gruvbox' ? 'sun' : 'moon')}</button>
      <button type="button" class="iconbtn ${active === 'settings' ? 'here' : ''}" data-a="go:settings" aria-label="الإعدادات والبيانات" title="الإعدادات والبيانات">${ico('gear')}</button>
    </div>
  </div>`
}

export function footerView(persistent) {
  return `<div class="footrow">
    <span>${persistent ? 'يُحفظ تقدّمك في هذا المتصفح فقط — بلا حساب وبلا تتبّع.' : 'الحفظ الدائم غير متاح هنا؛ يستمر تقدّمك ما دامت الصفحة مفتوحة.'}</span>
    <span class="foot-actions">${btn('go:settings', 'البيانات والإعدادات', 'slim quiet', 'gear')}</span>
  </div>`
}

function topicListHtml(pack, store, ui) {
  const query = ui.find
  let markup = ''
  for (const group of pack.groups) {
    if (ui.topicFilter !== 'all' && ui.topicFilter !== group.id) continue
    const allTopics = pack.topics.filter((topic) => topic.group === group.id)
    const rows = allTopics.map((topic) => {
      if (!topicMatches(topic, pack.pageTexts, query)) return ''
      const page = firstMatchingPage(topic, pack.pageTexts, query)
      const count = topicCount(pack, topic.id)
      const best = store.state.best[topic.id]
      const pending = runPending(store, topic.id)
      return `<article class="unit">
        <span class="token ${groupClass(group)}"><b>${esc(group.code || group.id)}</b>${esc(topic.num)}</span>
        <div class="fill">
          <h3>${esc(topic.ar)}</h3>
          <small><bdi dir="ltr">${esc(topic.en)}</bdi> · ${count} ${count === 10 ? 'أسئلة' : 'سؤالًا'}</small>
          ${best !== undefined ? `<span class="pass">أفضل نتيجة ${best}%</span>` : ''}
        </div>
        <div class="actions">
          ${btn(`go:read/${page.pg}`, 'الملخص', '', 'book')}
          ${btn(`start:${topic.id}`, pending ? 'متابعة' : 'اختبار', 'primary', 'test')}
        </div>
      </article>`
    }).filter(Boolean)
    if (!rows.length) continue
    markup += `<div class="grouphead"><i class="dot ${groupClass(group)}"></i><h2>${esc(group.ar)}</h2><small>${rows.length} من ${allTopics.length} · ${esc(group.en)}</small></div>
      <div class="list panel">${rows.join('')}</div>`
  }
  return markup || `<div class="panel blank">ما وجدنا موضوعًا مطابقًا. جرّب كلمة أقصر أو غيّر التصنيف.</div>`
}

export function homeView(pack, store, ui) {
  const active = activeRun(store)
  const resume = active ? resumeCard(store.state.runs[active], active, pack) : ''
  const completed = pack.topics.filter((topic) => store.state.best[topic.id] !== undefined).length
  const examInfo = finalBreakdown(pack)
  const examCount = Object.values(examInfo).reduce((sum, n) => sum + n, 0)
  const byKind = Object.fromEntries(['M', 'S', 'C'].map((kind) => [kind, pack.questions.filter((q) => q.k === kind).length]))
  const lastPage = pack.pagesByPg.get(store.state.lastPg)
  const filters = [['all', 'الكل'], ...pack.groups.map((group) => [group.id, group.ar])]

  return `<div class="welcome">
      <h1>${esc(pack.title.ar)}</h1>
      <p>${esc(pack.description.ar)}</p>
    </div>
    ${resume}
    <div class="grid">
      <div class="fill">
        <div class="filters">
          <div class="tabs" role="group" aria-label="التصنيف">
            ${filters.map(([id, text]) => `<button type="button" data-a="filter:${esc(id)}" aria-pressed="${ui.topicFilter === id}" class="${ui.topicFilter === id ? 'on' : ''}">${esc(text)}</button>`).join('')}
          </div>
          <label class="search">${ico('search')}<input id="search" type="search" aria-label="ابحث عن موضوع أو صفحة" placeholder="ابحث عن موضوع أو كلمة" autocomplete="off" value="${esc(ui.find)}"></label>
        </div>
        <div id="units">${topicListHtml(pack, store, ui)}</div>
        <small>ابدأ بقراءة ملخص قصير، ثم اختبر نفسك. كل شابتر مستقل ويمكنك العودة لتقدّمك في أي وقت.</small>
      </div>
      <aside class="aside">
        <section class="finalcard">
          <svg class="art" viewBox="0 0 125 110" fill="none" aria-hidden="true">
            <g transform="rotate(-12 60 52)">
              <rect x="22" y="26" width="64" height="73" rx="11" fill="#504945" stroke="#665c54"/>
              <rect x="34" y="15" width="64" height="73" rx="11" fill="#ebdbb2"/>
              <path d="M48 36h30M48 47h18M48 58h24M48 69h17" stroke="#98971a" stroke-width="4" stroke-linecap="round"/>
              <rect x="52" y="10" width="28" height="13" rx="4" fill="#fabd2f"/>
            </g>
            <circle cx="88" cy="75" r="19" stroke="#282828" stroke-width="4" fill="#b8bb26"/>
            <path d="m80 75 6 6 10-12" stroke="#282828" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          <small>${esc(pack.title.en)}</small>
          <h2>الاختبار الشامل</h2>
          <p>${examCount} سؤالًا موزّعة على ${pack.stats.topics} شابتر. راجع نتيجتك وشرح كل إجابة بعد التسليم.</p>
          ${btn('go:final', runPending(store, 'exam') ? 'متابعة الاختبار الشامل' : 'ابدأ الاختبار الشامل', 'bright', 'test')}
        </section>
        <section class="panel pad shortcuts">
          <h3>تدريب سريع</h3>
          ${quick('C', 'code', 'إكمال الكود', `${byKind.C} تحديًا كتابيًا`, 'purple')}
          ${quick('S', 'chat', 'الشورت أنسر', `${byKind.S} سؤالًا بالاختيارات`, '')}
          ${quick('M', 'list', 'الاختيار من متعدد', `${byKind.M} سؤالًا مباشرًا`, 'sun')}
        </section>
        <section class="panel pad stack">
          <div>
            <div class="split"><h3>تقدّمك في الشابترات</h3><b dir="ltr">${completed} / ${pack.stats.topics}</b></div>
            <small>الشابترات التي سلّمت اختبارها</small>
          </div>
          ${meter(completed, pack.stats.topics)}
          ${lastPage ? btn(`go:read/${lastPage.pg}`, `متابعة القراءة · ص ${lastPage.pg}`, 'soft', 'book') : ''}
        </section>
      </aside>
    </div>`
}

function quick(kind, icon, title, note, color) {
  return `<button type="button" data-a="quick:${kind}" class="shortcut"><span class="chip ${color}">${ico(icon)}</span><span><b>${title}</b><small>${note}</small></span></button>`
}

export function topicListUpdate(pack, store, ui) {
  return topicListHtml(pack, store, ui)
}

export function readerView(pack, store, pg, reviewOrigin = '') {
  const page = pack.pagesByPg.get(pg)
  if (!page) return null
  const topic = pack.topicsById.get(page.topicId)
  const pages = topic.pages
  const index = pages.findIndex((item) => item.pg === pg)
  const topicIndex = pack.topics.findIndex((item) => item.id === topic.id)
  const nextTopic = pack.topics[topicIndex + 1]
  const prev = index > 0 ? pages[index - 1] : null
  const next = index < pages.length - 1 ? pages[index + 1] : null
  const last = index === pages.length - 1
  const group = groupOf(pack, topic.group)
  const originRun = reviewOrigin ? store.state.runs[reviewOrigin] : null
  const backToRun = reviewOrigin && originRun
    ? btn(`go:quiz/${reviewOrigin}`, originRun.finished ? 'العودة للنتيجة' : 'العودة للاختبار', 'slim', 'test')
    : ''

  return `<div class="toolbar split">
      ${btn('go:home', 'الشابترات', 'slim', 'list')}
      ${backToRun}
    </div>
    <div class="study">
      <article class="panel">
        <div class="studyTitle">
          <div class="split">
            <span class="badge ${groupClass(group) === 'purple' ? 'violet' : ''}"><bdi dir="ltr">${esc(group.code || group.id)} ${esc(topic.num)}</bdi></span>
            <small>الملخص ص ${page.pg} من ${pack.stats.pages}</small>
          </div>
          <h1>${esc(page.ar)}</h1>
          <h2 class="en" lang="en" dir="ltr">${esc(page.en)}</h2>
          <small dir="ltr" class="studySource">${esc(topic.src || topic.en)}${page.ref ? ` · ${esc(page.ref)}` : ''}</small>
        </div>
        <div class="lesson">${page.html}</div>
        <div class="pad divide split step row" data-step>
          <div class="actions">
            ${prev ? btn(`go:read/${prev.pg}`, 'السابق') : ''}
            ${next ? btn(`go:read/${next.pg}`, 'الصفحة التالية', 'soft') : nextTopic ? btn(`go:read/${nextTopic.pages[0].pg}`, 'الشابتر التالي', 'soft') : ''}
          </div>
          ${last ? `<div id="chapterEnd" aria-live="polite">${finishControl(topic, store, pack)}</div>` : ''}
        </div>
      </article>
      <aside class="panel chapterNav">
        <h3>${esc(topic.ar)}</h3>
        ${pages.map((item) => `<button type="button" class="${item.pg === pg ? 'current' : ''}" data-a="go:read/${item.pg}">${esc(item.ar)}<small>ص ${item.pg} من ${pack.stats.pages}</small></button>`).join('')}
      </aside>
    </div>`
}

export function readerEndControl(pack, store, pg) {
  const page = pack.pagesByPg.get(pg)
  if (!page) return ''
  const topic = pack.topicsById.get(page.topicId)
  return finishControl(topic, store, pack)
}

export function trainView(pack, store, setting) {
  const pool = customPool(pack, setting)
  const n = pool.length
  const size = setting.size ? Math.min(setting.size, n) : n
  const groups = [['all', 'كل التصنيفات'], ...pack.groups.map((group) => [group.id, group.ar])]
  const formats = [['all', 'مزيج'], ['M', KIND_LABEL.M.ar], ['S', KIND_LABEL.S.ar], ['C', KIND_LABEL.C.ar]]
  const sizes = [...[5, 10, 20].filter((value) => value < n).map((value) => [value, String(value)]), [0, `الكل (${n})`]]
  const choices = (key, values) => `<div class="options">${values.map(([value, text]) => btn(`setting:${key}:${value}`, esc(text), '', '', `aria-pressed="${String(setting[key]) === String(value)}"`)).join('')}</div>`
  const resumeCustom = runPending(store, 'custom') ? resumeCard(store.state.runs.custom, 'custom', pack) : ''
  const resumeWrong = runPending(store, 'wrong') ? resumeCard(store.state.runs.wrong, 'wrong', pack) : ''

  return `<div class="narrow stack">
    <div>
      <h1>تدريب مخصص</h1>
      <p class="muted">حدّد التصنيف ونوع السؤال وحجم المحاولة. تقدر تتحقق من الإجابة بعد كل سؤال.</p>
    </div>
    ${resumeCustom}${resumeWrong}
    <section class="panel config stack">
      <div><h3>المحتوى</h3>${choices('group', groups)}</div>
      <div><h3>الأسئلة</h3>${choices('format', formats)}</div>
      <div><h3>عدد الأسئلة</h3>${choices('size', sizes)}</div>
      <small>تكتب فقط الأجزاء الناقصة من الكود. الشورت أنسر له أربعة خيارات ويظهر نموذج الإجابة عند التصحيح.</small>
      <div class="actions">
        ${btn('newcustom', `ابدأ التدريب · ${size}`, 'primary', 'test', n ? '' : 'disabled')}
        ${store.state.runs.custom?.finished ? btn('go:quiz/custom', 'آخر نتيجة') : ''}
      </div>
    </section>
  </div>`
}

export function finalView(pack, store) {
  const info = finalBreakdown(pack)
  const total = Object.values(info).reduce((sum, value) => sum + value, 0)
  const descriptions = {
    M: 'أسئلة مفاهيم وقراءة كود مباشرة',
    S: 'اختر الجملة الأدق لكل سؤال',
    C: 'أكمل فراغات الكود كتابةً',
  }
  const icons = { M: 'list', S: 'chat', C: 'code' }
  return `<div class="narrow stack">
    <div>
      <h1>الاختبار الشامل</h1>
      <p class="muted">اختبار موزّع على ${pack.stats.topics} شابتر. تظهر النتيجة وشرح كل إجابة بعد التسليم.</p>
    </div>
    ${runPending(store, 'exam') ? resumeCard(store.state.runs.exam, 'exam', pack) : ''}
    <div class="panel config stack">
      <div class="split"><h2>${total} سؤالًا</h2><span class="badge">${pack.stats.topics} شابتر</span></div>
      ${Object.entries(info).filter(([, count]) => count > 0).map(([kind, count]) => `<div class="shortcut static"><span class="chip">${ico(icons[kind])}</span><div><b>${KIND_LABEL[kind].ar}</b><small>${count} سؤالًا · ${descriptions[kind]}</small></div></div>`).join('')}
      <p>لكل سؤال نقطة واحدة. أكمل كل فراغات الكود لتحصل على نقطته. تقدر ترجع للسابق وتغيّر إجاباتك قبل التسليم أو تعيد المحاولة في أي وقت.</p>
      <small>يتكوّن الاختبار تلقائيًا من الأسئلة المتاحة في الحزمة؛ لا توجد أعداد ثابتة مكتوبة في الكود.</small>
      <div class="actions">
        ${btn('start:exam', runPending(store, 'exam') ? 'متابعة الاختبار' : 'ابدأ الاختبار', 'primary', 'test', total ? '' : 'disabled')}
        ${store.state.runs.exam?.finished ? btn('go:quiz/exam', 'النتيجة السابقة') : ''}
        ${runPending(store, 'exam') ? btn('restart:exam', 'إعادة الاختبار', '', 'reset') : ''}
      </div>
    </div>
  </div>`
}

export function settingsView(pack, store) {
  const state = store.state
  const themes = [
    ['gruvbox', 'Gruvbox داكن', 'مريح للعين في الإضاءة المنخفضة', 'moon'],
    ['gruvbox-light', 'Gruvbox فاتح', 'واضح للاستخدام النهاري', 'sun'],
  ]
  const runs = Object.keys(state.runs).length
  const seen = Object.keys(state.seen).length
  const tracked = Object.keys(state.q).length
  const best = Object.keys(state.best).length
  return `<div class="narrow stack">
    <div>
      <h1>البيانات والإعدادات</h1>
      <p class="muted">كل شيء محلي في هذا المتصفح. صدّر تقدّمك كملف JSON إذا أردت نقله أو الاحتفاظ بنسخة.</p>
    </div>
    <section class="panel config stack">
      <div><h3>المظهر</h3><div class="options">${themes.map(([id, title, note, icon]) => `<button type="button" class="btn theme-option ${state.settings.theme === id ? 'selected' : ''}" data-a="theme:${id}" aria-pressed="${state.settings.theme === id}">${ico(icon)}<span><b>${title}</b><small>${note}</small></span></button>`).join('')}</div></div>
    </section>
    <section class="panel config stack">
      <div><h3>تقدّمك</h3><div class="breakdown">
        <div><small>محاولات محفوظة</small><b dir="ltr">${runs}</b></div>
        <div><small>صفحات مقروءة</small><b dir="ltr">${seen} / ${pack.stats.pages}</b></div>
        <div><small>أسئلة متتبَّعة</small><b dir="ltr">${tracked} / ${pack.stats.questions}</b></div>
        <div><small>شابترات مكتملة</small><b dir="ltr">${best} / ${pack.stats.topics}</b></div>
      </div></div>
      <small>${store.persistent ? 'الحفظ المحلي مفعّل في هذا المتصفح.' : 'الحفظ الدائم غير متاح؛ التقدّم مؤقت في هذه الجلسة.'}</small>
      <div class="actions">
        ${btn('export', 'تصدير التقدّم', 'primary', 'download')}
        ${btn('import', 'استيراد التقدّم', '', 'upload')}
        ${btn('reset-progress', 'مسح التقدّم', 'warn', 'trash')}
      </div>
    </section>
    <section class="panel config stack">
      <div><h3>الحزمة الحالية</h3><p>${esc(pack.title.ar)} <small><bdi dir="ltr">${esc(pack.id)}</bdi></small></p><small>${pack.stats.topics} شابتر · ${pack.stats.pages} صفحة · ${pack.stats.questions} سؤالًا. تُحمَّل الحزم من مجلد <code dir="ltr">packs/${esc(pack.id)}/</code>.</small></div>
    </section>
  </div>`
}

export function resetReviewFilter() {
  // placeholders kept for callers that share UI state
}
