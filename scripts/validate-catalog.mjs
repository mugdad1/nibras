#!/usr/bin/env node
// Validates packs/catalog.json: unique ids, existing pack directories, and a
// default that points to a listed pack. No external dependencies.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

function isObject(value) {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

export function validateCatalog(packsRoot) {
  const errors = []
  const root = path.resolve(packsRoot)
  const catalogFile = path.join(root, 'catalog.json')
  if (!fs.existsSync(catalogFile)) {
    return { errors: ['catalog.json مفقود'], stats: null }
  }

  let catalog
  try {
    catalog = JSON.parse(fs.readFileSync(catalogFile, 'utf8'))
  } catch (error) {
    return { errors: [`JSON غير صالح في catalog.json: ${error.message}`], stats: null }
  }

  if (!isObject(catalog)) return { errors: ['catalog.json يجب أن يكون كائنًا'], stats: null }
  if (!Array.isArray(catalog.packs) || !catalog.packs.length) {
    errors.push('catalog.packs يجب أن تكون مصفوفة غير فارغة')
    return { errors, stats: null }
  }

  const ids = []
  const seen = new Set()
  for (const entry of catalog.packs) {
    const id = typeof entry === 'string' ? entry : entry?.id
    if (typeof id !== 'string' || !id.trim()) {
      errors.push('مدخل في catalog.packs بلا id')
      continue
    }
    const clean = id.trim()
    if (seen.has(clean)) {
      errors.push(`معرّف مادة مكرر في الكتالوج: ${clean}`)
      continue
    }
    seen.add(clean)
    ids.push(clean)
    const dir = path.join(root, clean)
    if (!fs.existsSync(path.join(dir, 'pack.json'))) errors.push(`المادة ${clean} غير موجودة في packs/${clean}/`)
    if (!fs.existsSync(path.join(dir, 'questions.json'))) errors.push(`المادة ${clean} بلا questions.json`)
  }

  if (typeof catalog.default !== 'string' || !seen.has(catalog.default)) {
    errors.push('catalog.default يجب أن يطابق id مادة موجودة في packs')
  }

  return {
    errors,
    stats: { default: catalog.default, packs: ids },
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isMain) {
  const target = process.argv[2] || 'packs'
  const result = validateCatalog(target)
  if (result.errors.length) {
    for (const error of result.errors) console.error(`✗ ${error}`)
    process.exit(1)
  }
  console.log(`✓ catalog: default ${result.stats.default} · ${result.stats.packs.length} packs (${result.stats.packs.join(', ')})`)
}
