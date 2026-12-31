import { esc, ico, btn, meter } from './ui.js'
import { finalBreakdown, customPool, answeredCount } from './session.js'
import { topicMatches, firstMatchingPage } from './search.js'
import { groupOf, topicCount } from './content.js'
import { t, localized, alternate, runTitle, questionCount, kindLabel } from './i18n.js'

function groupClass(group) {
  return ['accent', 'purple', 'orange', 'blue'].includes(group.color) ? group.color : 'accent'
}

function alternateText(obj, lang) {
  return alternate(obj, lang)
}

export function runPending(store, key) {
  const run = store.pack.runs[key]
  return !!run && !run.finished
}

export function activeRun(store) {
  const pack = store.pack
  if (runPending(store, pack.last)) return pack.last
  return Object.keys(pack.runs).find((key) => runPending(store, key)) || ''
}

function resumeCard(run, key, pack, lang) {
  const answered = answeredCount(run, pack.questionsById)
  return `<section class="resume split"><div><b dir="auto">${esc(runTitle(pack, run, lang))}</b><small>${t(lang, 'home.resumeMeta', { answered, total: run.ids.length })}</small></div>${btn(`go:quiz/${key}`, t(lang, 'common.resume'), 'primary slim')}</section>`
}

function finishControl(topic, store, pack, lang) {
  const missing = topic.pages.find((page) => store.pack.seen[page.pg] !== 'end')
  if (missing) return btn(`go:read/${missing.pg}`, t(lang, 'home.finishSummary', { pg: missing.pg }), 'soft', 'book')
  const key = topic.id
  return btn(`start:${key}`, runPending(store, key) ? t(lang, 'home.resumeQuiz') : t(lang, 'home.chapterQuiz'), 'primary', 'test')
}

export function headerView({ active, theme, pendingCount = 0, lang, packId = '', catalog = null }) {
  const navItems = [
    ['home', 'book', t(lang, 'nav.chapters')],
    ['train', 'sliders', t(lang, 'nav.train')],
    ['final', 'test', t(lang, 'nav.final')],
  ]
  const subjects = catalog?.packs || []
  const picker = subjects.length > 1
    ? `<label class="packpick"><span class="sr-only">${t(lang, 'nav.subject')}</span><select id="packSelect" aria-label="${t(lang, 'nav.subject')}">${subjects.map((info) => `<option value="${esc(info.id)}" ${info.id === packId ? 'selected' : ''}>${esc(localized(info.title, lang) || info.id)}</option>`).join('')}</select></label>`
    : ''
  return `<div class="container hrow">
    <button type="button" data-a="go:home" class="brand" aria-label="${t(lang, 'brand.homeAria')}">
      <span class="brandmark">${ico('code')}</span>
      <span>${t(lang, 'brand.name')}<small>${t(lang, 'brand.sub')}</small></span>
    </button>
    ${picker}
    <nav aria-label="${t(lang, 'nav.main')}">
      ${navItems.map(([key, icon, text]) => `<button type="button" class="${active === key ? 'here' : ''}" data-a="go:${key}" ${active === key ? 'aria-current="page"' : ''}>${ico(icon)}${text}${key === 'final' && pendingCount ? `<span class="nav-dot" aria-label="${t(lang, 'nav.pending')}"></span>` : ''}</button>`).join('')}
    </nav>
    <div class="header-actions">
      <button type="button" class="iconbtn langbtn" data-a="lang-toggle" aria-label="${t(lang, 'nav.lang')}" title="${t(lang, 'nav.lang')}" ${lang === 'ar' ? 'lang="en"' : 'lang="ar"'}><span aria-hidden="true">${lang === 'ar' ? 'EN' : 'ع'}</span></button>
      <button type="button" class="iconbtn" data-a="theme-toggle" aria-label="${t(lang, 'nav.theme')}" title="${t(lang, 'nav.theme')}">${ico(theme === 'gruvbox' ? 'sun' : 'moon')}</button>
      <button type="button" class="iconbtn ${active === 'settings' ? 'here' : ''}" data-a="go:settings" aria-label="${t(lang, 'nav.settings')}" title="${t(lang, 'nav.settings')}">${ico('gear')}</button>
    </div>
  </div>`
}

export function footerView(persistent, lang) {
  return `<div class="footrow">
    <span>${t(lang, persistent ? 'footer.savedPersistent' : 'footer.savedSession')}</span>
    <span class="foot-actions">${btn('go:settings', t(lang, 'footer.settings'), 'slim quiet', 'gear')}</span>
  </div>`
}

function topicListHtml(pack, store, ui, lang) {
  const query = ui.find
  const state = store.pack
  let markup = ''
  for (const group of pack.groups) {
    if (ui.topicFilter !== 'all' && ui.topicFilter !== group.id) continue
    const groupName = localized(group, lang) || group.id
    const allTopics = pack.topics.filter((topic) => topic.group === group.id)
    const rows = allTopics.map((topic) => {
      if (!topicMatches(topic, pack.pageTexts, query)) return ''
      const page = firstMatchingPage(topic, pack.pageTexts, query) || topic.pages[0]
      const count = topicCount(pack, topic.id)
      const best = state.best[topic.id]
      const pending = runPending(store, topic.id)
      const name = localized(topic, lang) || topic.id
      const alt = alternateText(topic, lang)
      const altHtml = alt ? ` <bdi class="muted" dir="auto">· ${esc(alt)}</bdi>` : ''
      const score = best === undefined ? '' : esc(String(best))
      return `<article class="unit">
        <span class="token ${groupClass(group)}"><b>${esc(group.code || group.id)}</b>${esc(topic.num)}</span>
        <div class="fill">
          <h3 dir="auto">${esc(name)}</h3>
          <small>${esc(questionCount(lang, count))}${altHtml}</small>
          ${best !== undefined ? `<span class="pass">${t(lang, 'home.bestScore', { score })}</span>` : ''}
        </div>
        <div class="actions">
          ${btn(`go:read/${page.pg}`, t(lang, 'common.summary'), '', 'book')}
          ${btn(`start:${topic.id}`, pending ? t(lang, 'common.resume') : t(lang, 'common.quiz'), 'primary', 'test')}
        </div>
      </article>`
    }).filter(Boolean)
    if (!rows.length) continue
    const other = alternateText(group, lang) || group.code || group.id
    markup += `<div class="grouphead"><i class="dot ${groupClass(group)}"></i><h2 dir="auto">${esc(groupName)}</h2><small>${t(lang, 'home.groupMeta', { shown: rows.length, total: allTopics.length, other: esc(other) })}</small></div>
      <div class="list panel">${rows.join('')}</div>`
  }
  return markup || `<div class="panel blank">${t(lang, 'home.blank')}</div>`
}

export function homeView(pack, store, ui) {
  const lang = store.state.settings.language
  const state = store.pack
  const active = activeRun(store)
  const resume = active ? resumeCard(state.runs[active], active, pack, lang) : ''
  const completed = pack.topics.filter((topic) => state.best[topic.id] !== undefined).length
  const examInfo = finalBreakdown(pack)
  const examCount = Object.values(examInfo).reduce((sum, n) => sum + n, 0)
  const byKind = Object.fromEntries(['M', 'S', 'C'].map((kind) => [kind, pack.questions.filter((q) => q.k === kind).length]))
  const lastPage = pack.pagesByPg.get(state.lastPg)
  const filters = [['all', t(lang, 'common.all')], ...pack.groups.map((group) => [group.id, localized(group, lang) || group.id])]
  const packTitle = localized(pack.title, lang) || pack.id
  const packAlt = alternateText(pack.title, lang)

  return `<div class="welcome">
      <h1 dir="auto">${esc(packTitle)}</h1>
      <p dir="auto">${esc(localized(pack.description, lang))}</p>
    </div>
    ${resume}
    <div class="grid">
      <div class="fill">
        <div class="filters">
          <div class="tabs" role="group" aria-label="${t(lang, 'home.groupFilterAria')}">
            ${filters.map(([id, text]) => `<button type="button" data-a="filter:${esc(id)}" aria-pressed="${ui.topicFilter === id}" class="${ui.topicFilter === id ? 'on' : ''}">${esc(text)}</button>`).join('')}
          </div>
          <label class="search">${ico('search')}<input id="search" type="search" aria-label="${t(lang, 'home.searchAria')}" placeholder="${t(lang, 'home.searchPlaceholder')}" autocomplete="off" value="${esc(ui.find)}"></label>
        </div>
        <div id="units">${topicListHtml(pack, store, ui, lang)}</div>
        <small>${t(lang, 'home.note')}</small>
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
          <small dir="auto">${esc(packAlt || pack.id)}</small>
          <h2>${t(lang, 'home.finalTitle')}</h2>
          <p>${t(lang, 'home.finalDesc', { count: questionCount(lang, examCount), topics: pack.stats.topics })}</p>
          ${btn('go:final', runPending(store, 'exam') ? t(lang, 'home.resumeFinal') : t(lang, 'home.startFinal'), 'bright', 'test')}
        </section>
        <section class="panel pad shortcuts">
          <h3>${t(lang, 'home.quickTitle')}</h3>
          ${quick('C', 'code', t(lang, 'home.quickC'), t(lang, 'home.quickCNote', { count: byKind.C }), 'purple')}
          ${quick('S', 'chat', t(lang, 'home.quickS'), t(lang, 'home.quickSNote', { count: byKind.S }), '')}
          ${quick('M', 'list', t(lang, 'home.quickM'), t(lang, 'home.quickMNote', { count: byKind.M }), 'sun')}
        </section>
        <section class="panel pad stack">
          <div>
            <div class="split"><h3>${t(lang, 'home.progressTitle')}</h3><b dir="ltr">${completed} / ${pack.stats.topics}</b></div>
            <small>${t(lang, 'home.progressNote')}</small>
          </div>
          ${meter(completed, pack.stats.topics)}
          ${lastPage ? btn(`go:read/${lastPage.pg}`, t(lang, 'home.continueReading', { pg: lastPage.pg }), 'soft', 'book') : ''}
        </section>
      </aside>
    </div>`
}

function quick(kind, icon, title, note, color) {
  return `<button type="button" data-a="quick:${kind}" class="shortcut"><span class="chip ${color}">${ico(icon)}</span><span><b>${esc(title)}</b><small>${esc(note)}</small></span></button>`
}

export function topicListUpdate(pack, store, ui) {
  return topicListHtml(pack, store, ui, store.state.settings.language)
}

export function readerView(pack, store, pg, reviewOrigin = '') {
  const page = pack.pagesByPg.get(pg)
  if (!page) return null
  const lang = store.state.settings.language
  const state = store.pack
  const topic = pack.topicsById.get(page.topicId)
  const pages = topic.pages
  const index = pages.findIndex((item) => item.pg === pg)
  const topicIndex = pack.topics.findIndex((item) => item.id === topic.id)
  const nextTopic = pack.topics[topicIndex + 1]
  const prev = index > 0 ? pages[index - 1] : null
  const next = index < pages.length - 1 ? pages[index + 1] : null
  const last = index === pages.length - 1
  const group = groupOf(pack, topic.group)
  const originRun = reviewOrigin ? state.runs[reviewOrigin] : null
  const backToRun = reviewOrigin && originRun
    ? btn(`go:quiz/${reviewOrigin}`, originRun.finished ? t(lang, 'reader.backToResult') : t(lang, 'reader.backToQuiz'), 'slim', 'test')
    : ''
  const pageName = localized(page, lang) || page.id || String(page.pg)
  const pageAlt = alternateText(page, lang)
  const topicName = localized(topic, lang) || topic.id
  const pageLabel = (item) => localized(item, lang) || String(item.pg)

  return `<div class="toolbar split">
      ${btn('go:home', t(lang, 'reader.chapters'), 'slim', 'list')}
      ${backToRun}
    </div>
    <div class="study">
      <article class="panel" dir="${pack.dir}">
        <div class="studyTitle">
          <div class="split">
            <span class="badge ${groupClass(group) === 'purple' ? 'violet' : ''}"><bdi dir="ltr">${esc(group.code || group.id)} ${esc(topic.num)}</bdi></span>
            <small>${t(lang, 'reader.pageOf', { pg: page.pg, total: pack.stats.pages })}</small>
          </div>
          <h1 dir="auto">${esc(pageName)}</h1>
          ${pageAlt ? `<h2 class="en" dir="auto">${esc(pageAlt)}</h2>` : ''}
          <small dir="auto" class="studySource">${esc(topic.src || topic.en || '')}${page.ref ? ` · ${esc(page.ref)}` : ''}</small>
        </div>
        <div class="lesson">${page.html}</div>
        <div class="pad divide split step row" data-step>
          <div class="actions">
            ${prev ? btn(`go:read/${prev.pg}`, t(lang, 'reader.prev')) : ''}
            ${next ? btn(`go:read/${next.pg}`, t(lang, 'reader.next'), 'soft') : nextTopic ? btn(`go:read/${nextTopic.pages[0].pg}`, t(lang, 'reader.nextChapter'), 'soft') : ''}
          </div>
          ${last ? `<div id="chapterEnd" aria-live="polite">${finishControl(topic, store, pack, lang)}</div>` : ''}
        </div>
      </article>
      <aside class="panel chapterNav">
        <h3 dir="auto">${esc(topicName)}</h3>
        ${pages.map((item) => `<button type="button" class="${item.pg === pg ? 'current' : ''}" data-a="go:read/${item.pg}"><span dir="auto">${esc(pageLabel(item))}</span><small>${t(lang, 'reader.navPageOf', { pg: item.pg, total: pack.stats.pages })}</small></button>`).join('')}
      </aside>
    </div>`
}

export function readerEndControl(pack, store, pg) {
  const page = pack.pagesByPg.get(pg)
  if (!page) return ''
  const topic = pack.topicsById.get(page.topicId)
  return finishControl(topic, store, pack, store.state.settings.language)
}

export function trainView(pack, store, setting) {
  const lang = store.state.settings.language
  const pool = customPool(pack, setting)
  const n = pool.length
  const size = setting.size ? Math.min(setting.size, n) : n
  const groups = [['all', t(lang, 'train.allGroups')], ...pack.groups.map((group) => [group.id, localized(group, lang) || group.id])]
  const formats = [['all', t(lang, 'train.mixed')], ...['M', 'S', 'C'].map((kind) => [kind, kindLabel(lang, kind)])]
  const sizes = [...[5, 10, 20].filter((value) => value < n).map((value) => [value, String(value)]), [0, t(lang, 'train.allN', { count: n })]]
  const choices = (key, values) => `<div class="options">${values.map(([value, text]) => btn(`setting:${key}:${value}`, esc(text), '', '', `aria-pressed="${String(setting[key]) === String(value)}"`)).join('')}</div>`
  const resumeCustom = runPending(store, 'custom') ? resumeCard(store.pack.runs.custom, 'custom', pack, lang) : ''
  const resumeWrong = runPending(store, 'wrong') ? resumeCard(store.pack.runs.wrong, 'wrong', pack, lang) : ''

  return `<div class="narrow stack">
    <div>
      <h1>${t(lang, 'train.title')}</h1>
      <p class="muted">${t(lang, 'train.subtitle')}</p>
    </div>
    ${resumeCustom}${resumeWrong}
    <section class="panel config stack">
      <div><h3>${t(lang, 'train.content')}</h3>${choices('group', groups)}</div>
      <div><h3>${t(lang, 'train.questions')}</h3>${choices('format', formats)}</div>
      <div><h3>${t(lang, 'train.count')}</h3>${choices('size', sizes)}</div>
      <small>${t(lang, 'train.note')}</small>
      <div class="actions">
        ${btn('newcustom', t(lang, 'train.start', { size }), 'primary', 'test', n ? '' : 'disabled')}
        ${store.pack.runs.custom?.finished ? btn('go:quiz/custom', t(lang, 'train.lastResult')) : ''}
      </div>
    </section>
  </div>`
}

export function finalView(pack, store) {
  const lang = store.state.settings.language
  const state = store.pack
  const info = finalBreakdown(pack)
  const total = Object.values(info).reduce((sum, value) => sum + value, 0)
  const descriptions = {
    M: t(lang, 'final.descM'),
    S: t(lang, 'final.descS'),
    C: t(lang, 'final.descC'),
  }
  const icons = { M: 'list', S: 'chat', C: 'code' }
  return `<div class="narrow stack">
    <div>
      <h1>${t(lang, 'final.title')}</h1>
      <p class="muted">${t(lang, 'final.subtitle', { topics: pack.stats.topics })}</p>
    </div>
    ${runPending(store, 'exam') ? resumeCard(state.runs.exam, 'exam', pack, lang) : ''}
    <div class="panel config stack">
      <div class="split"><h2>${questionCount(lang, total)}</h2><span class="badge">${t(lang, 'final.chapters', { count: pack.stats.topics })}</span></div>
      ${Object.entries(info).filter(([, count]) => count > 0).map(([kind, count]) => `<div class="shortcut static"><span class="chip">${ico(icons[kind])}</span><div><b>${esc(kindLabel(lang, kind))}</b><small>${esc(questionCount(lang, count))} · ${descriptions[kind]}</small></div></div>`).join('')}
      <p>${t(lang, 'final.rules')}</p>
      <small>${t(lang, 'final.note')}</small>
      <div class="actions">
        ${btn('start:exam', runPending(store, 'exam') ? t(lang, 'final.resume') : t(lang, 'final.start'), 'primary', 'test', total ? '' : 'disabled')}
        ${state.runs.exam?.finished ? btn('go:quiz/exam', t(lang, 'final.lastResult')) : ''}
        ${runPending(store, 'exam') ? btn('restart:exam', t(lang, 'final.restart'), '', 'reset') : ''}
      </div>
    </div>
  </div>`
}

export function settingsView(pack, store, catalog = null) {
  const lang = store.state.settings.language
  const state = store.state
  const active = store.pack
  const themes = [
    ['gruvbox', t(lang, 'theme.dark'), t(lang, 'theme.darkNote'), 'moon'],
    ['gruvbox-light', t(lang, 'theme.light'), t(lang, 'theme.lightNote'), 'sun'],
  ]
  const languages = [
    ['ar', t(lang, 'lang.arLabel'), t(lang, 'lang.arNote')],
    ['en', t(lang, 'lang.enLabel'), t(lang, 'lang.enNote')],
  ]
  const runs = Object.keys(active.runs).length
  const seen = Object.keys(active.seen).length
  const tracked = Object.keys(active.q).length
  const best = pack.topics.filter((topic) => active.best[topic.id] !== undefined).length
  const subjects = catalog?.packs || []
  const subjectList = subjects.length > 1
    ? `<div><h3>${t(lang, 'settings.subjects')}</h3><div class="options">${subjects.map((info) => `<button type="button" class="btn theme-option ${info.id === pack.id ? 'selected' : ''}" data-a="pack:${esc(info.id)}" aria-pressed="${info.id === pack.id}"><span><b dir="auto">${esc(localized(info.title, lang) || info.id)}</b><small dir="ltr">${esc(info.id)}</small></span></button>`).join('')}</div></div>`
    : ''
  return `<div class="narrow stack">
    <div>
      <h1>${t(lang, 'settings.title')}</h1>
      <p class="muted">${t(lang, 'settings.subtitle')}</p>
    </div>
    <section class="panel config stack">
      <div><h3>${t(lang, 'settings.appearance')}</h3><div class="options">${themes.map(([id, title, note, icon]) => `<button type="button" class="btn theme-option ${state.settings.theme === id ? 'selected' : ''}" data-a="theme:${id}" aria-pressed="${state.settings.theme === id}">${ico(icon)}<span><b>${title}</b><small>${note}</small></span></button>`).join('')}</div></div>
      <div><h3>${t(lang, 'settings.language')}</h3><div class="options">${languages.map(([id, title, note]) => `<button type="button" class="btn theme-option ${state.settings.language === id ? 'selected' : ''}" data-a="lang:${id}" aria-pressed="${state.settings.language === id}" ${id === 'ar' ? 'lang="ar"' : 'lang="en"'}><span><b>${title}</b><small>${note}</small></span></button>`).join('')}</div></div>
    </section>
    <section class="panel config stack">
      <div><h3>${t(lang, 'settings.progress')}</h3><div class="breakdown">
        <div><small>${t(lang, 'settings.attempts')}</small><b dir="ltr">${runs}</b></div>
        <div><small>${t(lang, 'settings.pagesRead')}</small><b dir="ltr">${seen} / ${pack.stats.pages}</b></div>
        <div><small>${t(lang, 'settings.tracked')}</small><b dir="ltr">${tracked} / ${pack.stats.questions}</b></div>
        <div><small>${t(lang, 'settings.completed')}</small><b dir="ltr">${best} / ${pack.stats.topics}</b></div>
      </div></div>
      <small>${t(lang, store.persistent ? 'settings.storageOn' : 'settings.storageOff')}</small>
      <div class="actions">
        ${btn('export', t(lang, 'settings.export'), 'primary', 'download')}
        ${btn('import', t(lang, 'settings.import'), '', 'upload')}
        ${btn('reset-progress', t(lang, 'settings.clear'), 'warn', 'trash')}
      </div>
    </section>
    <section class="panel config stack">
      <div><h3>${t(lang, 'settings.pack')}</h3><p dir="auto">${esc(localized(pack.title, lang) || pack.id)} <small><bdi dir="ltr">${esc(pack.id)}</bdi></small></p><small>${t(lang, 'settings.packStats', { topics: pack.stats.topics, pages: pack.stats.pages, questions: esc(questionCount(lang, pack.stats.questions)) })}. ${t(lang, 'settings.packLoads', { id: esc(pack.id) })}</small></div>
      ${subjectList}
    </section>
  </div>`
}
