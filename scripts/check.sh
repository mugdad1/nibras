#!/usr/bin/env bash
# Nibras quality gates. Run from anywhere: bash scripts/check.sh
set -uo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT" || exit 1

fail=0
step() { printf '\n\033[1;33m▸ %s\033[0m\n' "$1"; }
ok() { printf '  \033[1;32m✓ %s\033[0m\n' "$1"; }
bad() { printf '  \033[1;31m✗ %s\033[0m\n' "$1"; fail=1; }

step "1/6 · JavaScript syntax"
syntax_ok=1
for file in js/*.js sw.js scripts/*.mjs test/*.mjs; do
  [ -e "$file" ] || continue
  if ! node --check "$file" >/dev/null 2>&1; then
    bad "syntax error in $file"
    node --check "$file" 2>&1 | sed 's/^/    /'
    syntax_ok=0
  fi
done
[ "$syntax_ok" = 1 ] && ok "all JS modules parse"

step "2/6 · Unit tests"
if node --test test/*.test.mjs; then ok "test suite passed"; else bad "unit tests failed"; fi

step "3/6 · Content pack schema"
pack_ok=1
found_pack=0
for dir in packs/*/; do
  [ -f "${dir}pack.json" ] || continue
  found_pack=1
  if ! node scripts/validate-pack.mjs "$dir"; then pack_ok=0; fi
done
if [ "$found_pack" = 0 ]; then bad "no pack found under packs/"; elif [ "$pack_ok" = 1 ]; then ok "all packs valid"; else bad "pack validation failed"; fi
if ! node scripts/validate-catalog.mjs packs; then bad "catalog validation failed"; pack_ok=0; fi
if [ "$pack_ok" = 1 ] && [ "$found_pack" = 1 ]; then ok "catalog valid"; fi

step "4/6 · Zero external CDN / network dependencies in shell"
cdn_hits=$(grep -rnE 'https?://' index.html sw.js manifest.json css js 2>/dev/null | grep -vE 'w3\.org|example\.com|localhost|127\.0\.0\.1' || true)
if [ -n "$cdn_hits" ]; then
  bad "external URL found in shell files:"
  printf '%s\n' "$cdn_hits" | sed 's/^/    /'
else
  ok "no external assets or CDNs in the app shell"
fi

step "5/6 · Service worker shell + manifest consistency"
if node - <<'NODE'
const fs = require('node:fs')
const path = require('node:path')
const sw = fs.readFileSync('sw.js', 'utf8')
const block = sw.match(/const SHELL = \[([\s\S]*?)\]/)
if (!block) { console.error('SHELL array not found in sw.js'); process.exit(1) }
const entries = [...block[1].matchAll(/['"]([^'"]+)['"]/g)].map((m) => m[1].replace(/^\.\//, ''))
let bad = 0
for (const entry of entries) {
  if (!fs.existsSync(path.resolve(entry))) { console.error(`missing SW shell file: ${entry}`); bad = 1 }
}
const manifest = JSON.parse(fs.readFileSync('manifest.json', 'utf8'))
for (const icon of manifest.icons || []) {
  if (!fs.existsSync(path.resolve(icon.src))) { console.error(`missing manifest icon: ${icon.src}`); bad = 1 }
}
const referenced = new Set(entries)
for (const file of fs.readdirSync('js').filter((f) => f.endsWith('.js'))) {
  const rel = `js/${file}`
  if (!referenced.has(rel) && file !== 'app.js') console.warn(`note: ${rel} not listed in SW SHELL`)
}
function walk(dir) {
  const out = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = `${dir}/${entry.name}`
    if (entry.isDirectory()) out.push(...walk(rel))
    else out.push(rel)
  }
  return out
}
for (const rel of walk('packs')) {
  if (!referenced.has(rel)) { console.error(`pack file missing from SW SHELL: ${rel}`); bad = 1 }
}
if (bad) process.exit(1)
console.log(`  checked ${entries.length} shell entries, ${(manifest.icons || []).length} icons and all pack files`)
NODE
then ok "SW shell and manifest entries exist"; else bad "SW/manifest inconsistency"; fi

step "6/6 · Privacy & repository hygiene"
private_hits=$(grep -rnE '/home/mugdad|gpt-site|web-programming-final|WEB_BANK' index.html sw.js manifest.json css js packs docs README.md 2>/dev/null || true)
if [ -n "$private_hits" ]; then
  bad "personal/course leftovers found:"
  printf '%s\n' "$private_hits" | sed 's/^/    /'
else
  ok "no personal paths or course leftovers"
fi

printf '\n'
if [ "$fail" = 0 ]; then
  printf '\033[1;32mAll gates passed.\033[0m\n'
else
  printf '\033[1;31mOne or more gates failed.\033[0m\n'
fi
exit "$fail"
