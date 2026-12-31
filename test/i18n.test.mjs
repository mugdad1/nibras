import test from 'node:test'
import assert from 'node:assert/strict'
import {
  normalizeLang,
  translate,
  applyLanguage,
  localized,
  alternate,
  runTitle,
  questionCount,
  kindLabel,
} from '../js/i18n.js'

test('normalizeLang defaults to Arabic and accepts English', () => {
  assert.equal(normalizeLang('ar'), 'ar')
  assert.equal(normalizeLang('en'), 'en')
  assert.equal(normalizeLang('fr'), 'ar')
  assert.equal(normalizeLang(undefined), 'ar')
})

test('translate switches strings, interpolates values and falls back', () => {
  assert.match(translate('ar', 'common.home'), /الرئيسية/)
  assert.equal(translate('en', 'common.home'), 'Home')
  assert.equal(translate('en', 'home.resumeMeta', { answered: 2, total: 5 }), 'Answered 2 of 5 questions')
  assert.equal(translate('ar', 'home.resumeMeta', { answered: 2, total: 5 }), 'أجبت عن 2 من 5 سؤالًا')
  assert.equal(translate('en', 'brand.sub'), 'NIBRAS · STUDY ENGINE')
  assert.equal(translate('en', 'missing.key'), 'missing.key')
})

test('applyLanguage updates document language and direction', () => {
  const previous = globalThis.document
  const root = { lang: '', dir: '' }
  globalThis.document = { documentElement: root }
  try {
    assert.equal(applyLanguage('en'), 'en')
    assert.deepEqual(root, { lang: 'en', dir: 'ltr' })
    assert.equal(applyLanguage('ar'), 'ar')
    assert.deepEqual(root, { lang: 'ar', dir: 'rtl' })
    assert.equal(applyLanguage('unknown'), 'ar')
  } finally {
    if (previous === undefined) delete globalThis.document
    else globalThis.document = previous
  }
})

test('localized and alternate prefer the interface language with Arabic fallback', () => {
  const topic = { ar: 'أساسيات HTML', en: 'HTML Essentials' }
  assert.equal(localized(topic, 'ar'), 'أساسيات HTML')
  assert.equal(localized(topic, 'en'), 'HTML Essentials')
  assert.equal(localized({ ar: 'عربي فقط' }, 'en'), 'عربي فقط')
  assert.equal(alternate(topic, 'ar'), 'HTML Essentials')
  assert.equal(alternate(topic, 'en'), 'أساسيات HTML')
  assert.equal(alternate({ ar: 'عربي فقط' }, 'ar'), '')
})

test('runTitle localizes built-in run scopes and topic names', () => {
  const pack = { topicsById: new Map([['html', { id: 'html', ar: 'أساسيات HTML', en: 'HTML Essentials' }]]) }
  assert.equal(runTitle(pack, { scope: 'topic', topicId: 'html' }, 'ar'), 'أساسيات HTML')
  assert.equal(runTitle(pack, { scope: 'topic', topicId: 'html' }, 'en'), 'HTML Essentials')
  assert.equal(runTitle(pack, { scope: 'exam' }, 'en'), 'Final Exam')
  assert.equal(runTitle(pack, { scope: 'custom' }, 'en'), 'Custom Practice')
  assert.equal(runTitle(pack, { scope: 'wrong' }, 'ar'), 'مراجعة الأخطاء')
  assert.equal(runTitle(pack, null, 'en'), 'Quiz')
})

test('runTitle falls back to matching a legacy topic run title', () => {
  const pack = { topics: [{ id: 'html', ar: 'أساسيات HTML', en: 'HTML Essentials' }], topicsById: new Map() }
  assert.equal(runTitle(pack, { scope: 'topic', title: 'أساسيات HTML' }, 'en'), 'HTML Essentials')
})

test('questionCount handles Arabic and English plural forms', () => {
  assert.equal(questionCount('en', 1), '1 question')
  assert.equal(questionCount('en', 10), '10 questions')
  assert.equal(questionCount('ar', 0), '0 سؤال')
  assert.equal(questionCount('ar', 1), 'سؤال واحد')
  assert.equal(questionCount('ar', 2), 'سؤالان')
  assert.equal(questionCount('ar', 6), '6 أسئلة')
  assert.equal(questionCount('ar', 18), '18 سؤالًا')
})

test('kindLabel is localized for long and short badges', () => {
  assert.equal(kindLabel('en', 'M'), 'Multiple choice')
  assert.equal(kindLabel('en', 'C', true), 'Code')
  assert.match(kindLabel('ar', 'S'), /شورت/)
})
