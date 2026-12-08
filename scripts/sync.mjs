#!/usr/bin/env node
// Keeps Atelier's copy of the pack in step with this repository, which is where the pack is made.
// Atelier ships the pack as a featured pack from src/firstParty/featured/seo, and runs the pack's tests in its own CI
// as tests/featuredSeo<Area>.test.ts. This copies both across, with the tests' paths to the pack rewritten.
//
//   node scripts/sync.mjs            copy pack/ and test/ into the Atelier checkout (files Atelier has that the pack
//                                    no longer has are removed there)
//   node scripts/sync.mjs --check    only report differences; exits 1 when there are any
//   node scripts/sync.mjs --from     the other way: bring a change made in Atelier's copy back here
//
// The checkout is ../atelier or ATELIER_DIR. test/pack.test.ts stays here: Atelier checks its copy with its own
// tests/featuredSeo.test.ts.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { FEATURED, PACK, ROOT, atelierDir, atelierVersion } from './atelier.mjs'
import { readPack } from './validate.mjs'

const args = process.argv.slice(2)
const check = args.includes('--check')
const from = args.includes('--from')
const atelier = atelierDir()
if (!atelier) {
  console.error('No Atelier checkout at ../atelier. Set ATELIER_DIR to one.')
  process.exit(1)
}
const featured = join(atelier, FEATURED)

// Test files: test/<area>.test.ts here is tests/featuredSeo<Area>.test.ts in Atelier.
const HERE_ONLY = new Set(['pack.test.ts'])
const toAtelierName = (name) => `featuredSeo${name[0].toUpperCase()}${name.slice(1)}`
const toHereName = (name) => {
  const m = /^featuredSeo([A-Z]\w*\.test\.ts)$/.exec(name)
  return m ? `${m[1][0].toLowerCase()}${m[1].slice(1)}` : null
}
// The only difference between the two copies of a test: where it finds the pack.
const toAtelierText = (s) => s.replaceAll("'../pack", "'../src/firstParty/featured/seo").replaceAll("'..', 'pack'", "'..', 'src', 'firstParty', 'featured', 'seo'")
const toHereText = (s) => s.replaceAll("'../src/firstParty/featured/seo", "'../pack").replaceAll("'..', 'src', 'firstParty', 'featured', 'seo'", "'..', 'pack'")

/** Test files by name, with their text as the side they're copied to would have it. */
function tests(dir, rename, rewrite) {
  const out = new Map()
  if (!existsSync(dir)) return out
  for (const name of readdirSync(dir)) {
    const target = rename(name)
    if (target && name.endsWith('.test.ts')) out.set(target, rewrite(readFileSync(join(dir, name), 'utf8')))
  }
  return out
}

const source = from ? readPack(featured) : readPack(PACK)
const targetDir = from ? PACK : featured
const target = existsSync(targetDir) ? readPack(targetDir) : new Map()
const sourceTests = from
  ? tests(join(atelier, 'tests'), toHereName, toHereText)
  : tests(join(ROOT, 'test'), (n) => (HERE_ONLY.has(n) ? null : `${toAtelierName(n)}`), toAtelierText)
const testDir = from ? join(ROOT, 'test') : join(atelier, 'tests')
const targetTests = from
  ? tests(testDir, (n) => (HERE_ONLY.has(n) ? null : n), (s) => s)
  : tests(testDir, (n) => (toHereName(n) ? n : null), (s) => s)

const changes = []
for (const [p, data] of source) if (!target.get(p)?.equals(data)) changes.push({ kind: target.has(p) ? 'changed' : 'new', file: join(targetDir, p), data })
for (const p of target.keys()) if (!source.has(p)) changes.push({ kind: 'removed', file: join(targetDir, p) })
for (const [name, body] of sourceTests) if (targetTests.get(name) !== body) changes.push({ kind: targetTests.has(name) ? 'changed' : 'new', file: join(testDir, name), data: Buffer.from(body) })
for (const name of targetTests.keys()) if (!sourceTests.has(name)) changes.push({ kind: 'removed', file: join(testDir, name) })

const where = `${from ? 'this repository' : `Atelier (${atelierVersion(atelier)})`}`
if (!changes.length) {
  console.info(`${where} already has the same pack and tests.`)
  process.exit(0)
}
for (const c of changes) console.info(`${c.kind.padEnd(8)} ${c.file}`)
if (check) {
  console.error(`${changes.length} file${changes.length === 1 ? '' : 's'} differ. Run npm run atelier${from ? ' -- --from' : ''} to copy them.`)
  process.exit(1)
}
for (const c of changes) {
  if (c.kind === 'removed') rmSync(c.file)
  else {
    mkdirSync(dirname(c.file), { recursive: true })
    writeFileSync(c.file, c.data)
  }
}
console.info(`Copied ${changes.length} file${changes.length === 1 ? '' : 's'} into ${where}.`)
