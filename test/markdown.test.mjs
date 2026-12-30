import test from 'node:test'
import assert from 'node:assert/strict'
import { escapeHtml, renderMarkdown, plainTextFromHtml } from '../js/markdown.js'

test('escapeHtml escapes the five dangerous characters', () => {
  assert.equal(escapeHtml(`<img src=x onerror="alert('x')">&`), '&lt;img src=x onerror=&quot;alert(&#39;x&#39;)&quot;&gt;&amp;')
})

test('raw HTML in markdown is always escaped', () => {
  const { html } = renderMarkdown('مرحبا <script>alert(1)</script> <img src=x onerror=alert(1)>')
  assert.ok(!html.includes('<script>'))
  assert.ok(!html.includes('<img'))
  assert.ok(html.includes('&lt;script&gt;'))
})

test('renders headings, lists, inline code, bold and italics', () => {
  const { html, text } = renderMarkdown('## عنوان\n\n- أول\n- **ثاني**\n\nنص فيه `const x = 1` و*تركيز*.')
  assert.match(html, /<h2 dir="rtl">عنوان<\/h2>/)
  assert.match(html, /<ul dir="rtl"><li>أول<\/li><li><strong>ثاني<\/strong><\/li><\/ul>/)
  assert.match(html, /<code dir="ltr">const x = 1<\/code>/)
  assert.match(html, /<em>تركيز<\/em>/)
  assert.ok(text.includes('const x = 1'))
})

test('code fences render LTR blocks and preserve content escaped', () => {
  const { html } = renderMarkdown('```html\n<div class="x">hi</div>\n```')
  assert.match(html, /class="codebox" dir="ltr"/)
  assert.match(html, /<pre dir="ltr"><code>&lt;div class=&quot;x&quot;&gt;hi&lt;\/div&gt;<\/code><\/pre>/)
})

test('language containers switch direction and tip becomes aside', () => {
  const { html } = renderMarkdown(':::tip\nنصيحة\n:::\n\n:::en\nEnglish line\n:::')
  assert.match(html, /<aside class="tip" dir="rtl">/)
  assert.match(html, /<div class="md-lang" dir="ltr" lang="en">/)
  const ltr = renderMarkdown('## Hello', 'ltr')
  assert.match(ltr.html, /<h2 dir="ltr">Hello<\/h2>/)
})

test('unclosed containers and stray closing markers do not hang', () => {
  const { html } = renderMarkdown(':::tip\nبدون إغلاق\n\n:::')
  assert.ok(html.includes('بدون إغلاق'))
  assert.ok(plainTextFromHtml(html).includes('بدون إغلاق'))
})

test('plainTextFromHtml strips tags and decodes entities', () => {
  assert.equal(plainTextFromHtml('<p>أ &amp; ب &lt;ج&gt;</p>'), 'أ & ب <ج>')
})
