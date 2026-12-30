import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizeArabic, matchesQuery, topicMatches, firstMatchingPage } from '../js/search.js'

test('normalizeArabic unifies alef, ta marbuta, alef maqsura and strips diacritics', () => {
  assert.equal(normalizeArabic('أَحْمَد'), 'احمد')
  assert.equal(normalizeArabic('إبراهيم'), 'ابراهيم')
  assert.equal(normalizeArabic('آية'), 'ايه')
  assert.equal(normalizeArabic('مُذَاكَرَة'), 'مذاكره')
  assert.equal(normalizeArabic('على'), 'علي')
  assert.equal(normalizeArabic('  مســـاعدة  '), 'مساعده')
})

test('matchesQuery is token AND over normalized fields', () => {
  assert.equal(matchesQuery('احمد', ['أحمد بن']), true)
  assert.equal(matchesQuery('مذاكره', ['مذاكرة', 'دليل']), true)
  assert.equal(matchesQuery('مذاكرة سريعة', ['مذاكرة', 'خطوة سريعة']), true)
  assert.equal(matchesQuery('', ['anything']), true)
  assert.equal(matchesQuery('غير موجود', ['نص']), false)
})

test('topicMatches searches topic metadata and rendered page text', () => {
  const topic = {
    ar: 'أساسيات CSS',
    en: 'CSS Essentials',
    src: 'كتاب',
    pages: [
      { pg: 1, ar: 'المحددات', en: 'Selectors' },
      { pg: 2, ar: 'الصندوق', en: 'Box model' },
    ],
  }
  const texts = new Map([[1, 'المحددات والوراثة'], [2, 'نموذج الصندوق و box-sizing']])
  assert.equal(topicMatches(topic, texts, 'css'), true)
  assert.equal(topicMatches(topic, texts, 'صندوق'), true)
  assert.equal(topicMatches(topic, texts, 'padding'), false)
  assert.equal(topicMatches(topic, texts, ''), true)
})

test('firstMatchingPage returns the first page containing the query', () => {
  const topic = {
    ar: 'موضوع',
    pages: [{ pg: 1, ar: 'أول', en: 'one' }, { pg: 2, ar: 'ثاني', en: 'two' }],
  }
  const texts = new Map([[1, 'abc'], [2, 'xyz needle']])
  assert.equal(firstMatchingPage(topic, texts, 'needle').pg, 2)
  assert.equal(firstMatchingPage(topic, texts, 'nothing').pg, 1)
  assert.equal(firstMatchingPage(topic, texts, '').pg, 1)
})
