// Arabic-aware search helpers shared by the browser and tests.

export function normalizeArabic(value) {
  return String(value ?? '')
    .toLowerCase()
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/\u0640/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export function matchesQuery(query, fields) {
  const needle = normalizeArabic(query)
  if (!needle) return true
  const haystack = normalizeArabic((fields || []).filter(Boolean).join(' '))
  return needle.split(' ').every((token) => haystack.includes(token))
}

export function topicMatches(topic, pageTexts, query) {
  if (!normalizeArabic(query)) return true
  const fields = [topic.ar, topic.en, topic.src, ...(topic.pages || []).flatMap((page) => [page.ar, page.en, pageTexts?.get(page.pg) || ''])]
  return matchesQuery(query, fields)
}

export function firstMatchingPage(topic, pageTexts, query) {
  if (!normalizeArabic(query)) return topic.pages?.[0] || null
  return (topic.pages || []).find((page) => matchesQuery(query, [page.ar, page.en, pageTexts?.get(page.pg) || ''])) || topic.pages?.[0] || null
}
