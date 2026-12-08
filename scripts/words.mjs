#!/usr/bin/env node
// Lists the English text the pack shows without a Dutch translation. The pack's words are keyed by their English
// text (pack/app/core/i18n.js): each area keeps its Dutch in an nl.json next to its modules, which load it with
// await wordsFor(import.meta.url), and core/nl.json has the words every area shares. An area's words load only when
// one of its modules does, so a text counts as translated only in its own folder's nl.json or core's, and every
// module that shows text has to load its folder's words itself. This finds every literal passed to t() or plural()
// and every data-t text. Text built at run time isn't seen; it's rare in the pack.
//
// It also lists English text that two areas translate differently: the words share one list, so the last area to
// load would decide.
//
//   node scripts/words.mjs [pack folder] [--strict]     --strict exits 1 when something is missing or clashes
import { resolve } from 'node:path'
import { PACK } from './atelier.mjs'
import { readPack } from './validate.mjs'

const files = readPack(resolve(process.argv.slice(2).find((a) => !a.startsWith('--')) ?? PACK))
const folderOf = (p) => p.slice(0, p.lastIndexOf('/') + 1)
const CORE = 'app/core/'
// folder → the English keys of its nl.json (and of addWords({ ... }) calls in its modules).
const dutch = new Map()
const known = (folder) => dutch.get(folder) ?? dutch.set(folder, new Set()).get(folder)
const used = new Map()
const unloaded = []
const literal = String.raw`'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"`
const unquote = (single, double) => (single ?? double ?? '').replace(/\\(.)/g, '$1')

for (const [p, data] of files) {
  const s = data.toString('utf8')
  if (p.endsWith('/nl.json')) {
    for (const key of Object.keys(JSON.parse(s))) known(folderOf(p)).add(key)
    continue
  }
  if (!/\.(m?js|html)$/.test(p)) continue
  // addWords({ 'English': 'Nederlands', ... }): the keys of the object.
  for (const block of s.matchAll(/addWords\(\{([\s\S]*?)\}\)/g)) for (const m of block[1].matchAll(new RegExp(`(?:${literal})\\s*:`, 'g'))) known(folderOf(p)).add(unquote(m[1], m[2]))
  let shows = false
  const note = (text) => {
    if (!text.trim() || !/[A-Za-z]/.test(text)) return
    shows = true
    if (!used.has(text)) used.set(text, new Set())
    used.get(text).add(p)
  }
  for (const m of s.matchAll(new RegExp(`\\bt\\(\\s*(?:${literal})`, 'g'))) note(unquote(m[1], m[2]))
  for (const m of s.matchAll(new RegExp(`\\bplural\\([^,]+,\\s*(?:${literal})\\s*,\\s*(?:${literal})`, 'g'))) {
    note(unquote(m[1], m[2]))
    note(unquote(m[3], m[4]))
  }
  if (p.endsWith('.html')) for (const m of s.matchAll(/<[^>]*\sdata-t(?=[\s>])[^>]*>([^<]+)</g)) note(m[1].trim())
  // A feature module that shows text loads its folder's words itself: it may be imported without the area's page.
  if (shows && p.startsWith('app/features/') && p.endsWith('.js') && files.has(`${folderOf(p)}nl.json`) && !s.includes('wordsFor(import.meta.url)')) unloaded.push(p)
}

// Translated where it's shown: in the module's own folder's words, or core's.
const covered = (text, p) => known(folderOf(p)).has(text) || known(CORE).has(text) || (p.endsWith('.html') && [...dutch.values()].some((k) => k.has(text)))
const missing = [...used].flatMap(([text, where]) => {
  const gaps = [...where].filter((p) => !covered(text, p))
  return gaps.length ? [[text, gaps]] : []
})
for (const [text, where] of missing) console.info(`${JSON.stringify(text)}  (${where.join(', ')})`)
for (const p of unloaded) console.info(`${p} shows text but doesn't load its words: add await wordsFor(import.meta.url)`)

// Every area's words go in one list as it loads, so one English text with two Dutch translations shows whichever
// area loaded last: the same text must say the same thing everywhere.
const meanings = new Map()
for (const [p, data] of files) {
  if (!p.endsWith('/nl.json')) continue
  for (const [en, nl] of Object.entries(JSON.parse(data.toString('utf8')))) {
    if (!meanings.has(en)) meanings.set(en, new Map())
    meanings.get(en).set(nl, [...(meanings.get(en).get(nl) ?? []), p])
  }
}
const clashes = [...meanings].filter(([, nl]) => nl.size > 1)
for (const [en, nl] of clashes) console.info(`${JSON.stringify(en)} has ${nl.size} translations: ${[...nl].map(([text, where]) => `${JSON.stringify(text)} (${where.join(', ')})`).join('; ')}`)

console.info(`${used.size} texts, ${missing.length} without Dutch where they're shown, ${unloaded.length} modules not loading their words, ${clashes.length} translated differently in different areas.`)
if (process.argv.includes('--strict') && (missing.length || unloaded.length || clashes.length)) process.exit(1)
