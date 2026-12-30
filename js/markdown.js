// Small, dependency-free markdown renderer for Nibras lesson pages.
// The renderer escapes all raw HTML first, then allows a deliberately small
// set of formatting constructs. It works in both the browser and Node tests.

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[ch])
}

function inline(text) {
  let out = escapeHtml(text)
  out = out.replace(/`([^`]+)`/g, (_, code) => `<code dir="ltr">${code}</code>`)
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  out = out.replace(/(^|[^\w*])\*([^*\n]+)\*/g, '$1<em>$2</em>')
  return out
}

const CONTAINERS = new Set(['ar', 'en', 'tip'])

function isBlockStart(line) {
  return line.startsWith(':::') || line.startsWith('```') || /^#{2,4}\s+/.test(line) || line.startsWith('- ')
}

function parseBlocks(lines, dir) {
  let html = ''
  let i = 0

  while (i < lines.length) {
    const line = lines[i]
    if (!line.trim()) { i += 1; continue }

    if (line.startsWith(':::')) {
      const kind = line.slice(3).trim()
      if (CONTAINERS.has(kind)) {
        let depth = 1
        let j = i + 1
        while (j < lines.length) {
          const current = lines[j].trim()
          if (current.startsWith(':::')) {
            const closeKind = current.slice(3).trim()
            if (closeKind === '') {
              depth -= 1
              if (depth === 0) break
            } else if (CONTAINERS.has(closeKind)) {
              depth += 1
            }
          }
          j += 1
        }
        const inner = parseBlocks(lines.slice(i + 1, j), kind === 'en' ? 'ltr' : kind === 'ar' ? 'rtl' : dir)
        if (kind === 'tip') {
          html += `<aside class="tip" dir="${dir}">${inner}</aside>`
        } else {
          html += `<div class="md-lang" dir="${kind === 'en' ? 'ltr' : 'rtl'}" lang="${kind}">${inner}</div>`
        }
        i = j + 1
        continue
      }
      // Ignore stray closing/unknown markers instead of looping forever.
      i += 1
      continue
    }

    if (line.startsWith('```')) {
      const lang = line.slice(3).trim()
      const buffer = []
      let j = i + 1
      while (j < lines.length && !lines[j].startsWith('```')) {
        buffer.push(lines[j])
        j += 1
      }
      html += `<div class="codebox" dir="ltr"><div class="codetop">${escapeHtml(lang || 'code')}</div><pre dir="ltr"><code>${escapeHtml(buffer.join('\n'))}</code></pre></div>`
      i = j + 1
      continue
    }

    const heading = line.match(/^(#{2,4})\s+(.*)$/)
    if (heading) {
      const level = heading[1].length
      html += `<h${level} dir="${dir}">${inline(heading[2])}</h${level}>`
      i += 1
      continue
    }

    if (line.startsWith('- ')) {
      const items = []
      while (i < lines.length && lines[i].startsWith('- ')) {
        items.push(`<li>${inline(lines[i].slice(2))}</li>`)
        i += 1
      }
      html += `<ul dir="${dir}">${items.join('')}</ul>`
      continue
    }

    const paragraph = []
    while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i])) {
      paragraph.push(lines[i].trim())
      i += 1
    }
    if (paragraph.length) {
      html += `<p dir="${dir}">${inline(paragraph.join(' '))}</p>`
    } else {
      i += 1
    }
  }

  return html
}

function decodeEntities(text) {
  return text
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
}

export function plainTextFromHtml(html) {
  return decodeEntities(String(html).replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim()
}

/**
 * Render a lesson markdown string to safe HTML plus a plain-text search copy.
 * @param {string} source
 * @param {'rtl'|'ltr'} [defaultDir]
 */
export function renderMarkdown(source, defaultDir = 'rtl') {
  const lines = String(source ?? '').replace(/\r\n?/g, '\n').split('\n')
  const html = parseBlocks(lines, defaultDir === 'ltr' ? 'ltr' : 'rtl')
  return { html, text: plainTextFromHtml(html) }
}
