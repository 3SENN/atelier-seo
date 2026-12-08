#!/usr/bin/env node
// Checks the pack the way Atelier does when someone adds it. With an Atelier checkout at hand (../atelier or
// ATELIER_DIR) it runs Atelier's own validatePack (src/main/packs/manifest.ts). It always runs this repository's
// checks as well: the rules Atelier holds every pack to that this pack lives close to (the 1 MiB of readable code,
// no minified lines), and the pack's own consistency (every page, service method, job and skill reference exists).
//
//   node scripts/validate.mjs [pack folder]
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PACK, loadFromAtelier } from './atelier.mjs'

/** What Atelier never reads into a pack (atelier/scripts/packs/pack.mjs › IGNORED). */
const IGNORED = new Set(['.DS_Store', 'Thumbs.db', '__MACOSX', '.git', '__atelier', '.npmrc'])
/** Atelier's limits (src/shared/packs.ts PACK_LIMITS, src/main/packs/manifest.ts). */
export const REVIEWED_CODE_MAX = 1024 * 1024
const MINIFIED_LINE = 2000
const SEGMENT = /^[A-Za-z0-9._-]{1,100}$/
const ASSET_SEGMENT = /^[A-Za-z0-9._\-+=,!@&'()[\]~ ]{1,120}$/

/** Scripts, pages and SVG documents: what the review shows in full, and what counts toward the 1 MiB. */
export const isReviewedCode = (p) => /\.(m?js|html?|svg)$/i.test(p)

/** Every file of a pack folder: its /-separated path and bytes. */
export function readPack(dir) {
  const files = new Map()
  const walk = (at, prefix) => {
    for (const entry of readdirSync(at, { withFileTypes: true })) {
      if (IGNORED.has(entry.name)) continue
      const rel = prefix ? `${prefix}/${entry.name}` : entry.name
      if (entry.isDirectory()) walk(join(at, entry.name), rel)
      else if (entry.isFile()) files.set(rel, readFileSync(join(at, entry.name)))
    }
  }
  walk(dir, '')
  return files
}

/** Bytes of readable code in all. */
export function codeBytes(files) {
  let n = 0
  for (const [p, data] of files) if (isReviewedCode(p)) n += data.length
  return n
}

const text = (files, p) => files.get(p)?.toString('utf8') ?? null
/** The names a module exports as functions or constants (how services and jobs are looked up). */
const exportsOf = (source) => new Set([...source.matchAll(/^export (?:(?:async )?function (\w+)\(|const (\w+) = )/gm)].map((m) => m[1] ?? m[2]))

/** This repository's checks; a list of problems, empty when the pack is fine. */
export function packProblems(files) {
  const problems = []
  const raw = text(files, 'atelier-pack.json')
  if (raw === null) return ['atelier-pack.json: missing']
  let m
  try {
    m = JSON.parse(raw)
  } catch (err) {
    return [`atelier-pack.json: not valid JSON (${err.message})`]
  }
  if (m.format !== 'atelier-pack' || m.manifestVersion !== 2) problems.push('atelier-pack.json: needs "format": "atelier-pack" and "manifestVersion": 2')
  if (m.id !== 'seo') problems.push('id: this pack is "seo", the id Atelier features it under')
  if (!/^\d+\.\d+\.\d+$/.test(m.version ?? '')) problems.push('version: major.minor.patch')
  if (!m.description || m.description.length > 500) problems.push('description: 1 to 500 characters')

  const appRoots = (m.contributes?.apps ?? []).map((a) => a.root)
  for (const [p, data] of files) {
    const inApp = appRoots.some((r) => p.startsWith(`${r}/`))
    if (!p.split('/').every((seg) => (inApp ? ASSET_SEGMENT : SEGMENT).test(seg))) problems.push(`${p}: a file name Atelier refuses`)
    if (/(^|\/)\.env(\..*)?$/i.test(p)) problems.push(`${p}: a .env file has no place in a pack`)
    if (/\.m?js$/i.test(p) && data.toString('utf8').split('\n').some((line) => line.length > MINIFIED_LINE)) problems.push(`${p}: a line over ${MINIFIED_LINE} characters reads as minified, which Atelier refuses`)
    if (/\.json$/i.test(p)) {
      try {
        JSON.parse(data.toString('utf8'))
      } catch (err) {
        problems.push(`${p}: not valid JSON (${err.message})`)
      }
    }
  }
  const code = codeBytes(files)
  if (code >= REVIEWED_CODE_MAX) problems.push(`readable code comes to ${(code / 1024).toFixed(1)} KiB; Atelier refuses a pack at ${REVIEWED_CODE_MAX / 1024} KiB or more`)

  // Every page the app's sidebar lists is in the pack.
  const registry = text(files, 'app/features/index.js') ?? ''
  for (const [, page] of registry.matchAll(/import\('\.\/([^']+)'\)/g)) if (!files.has(`app/features/${page}`)) problems.push(`app/features/index.js: lists ${page}, which isn't in the pack`)

  // Every service method has a function of that name in its module; every job module exports run.
  const methods = new Map()
  for (const svc of m.provides ?? []) {
    const source = text(files, svc.module)
    if (source === null) {
      problems.push(`provides ${svc.service}: ${svc.module} isn't in the pack`)
      continue
    }
    let list = svc.methods
    if (typeof list === 'string') {
      try {
        list = JSON.parse(text(files, list) ?? 'null')
      } catch {
        list = null
      }
    }
    if (!list || typeof list !== 'object') {
      problems.push(`provides ${svc.service}: its methods can't be read`)
      continue
    }
    const exported = exportsOf(source)
    methods.set(svc.service, new Set(Object.keys(list)))
    for (const method of Object.keys(list)) if (!exported.has(method)) problems.push(`${svc.service}.${method}: ${svc.module} exports no function of that name`)
  }
  for (const job of m.contributes?.jobs ?? []) if (!/^export async function run\(/m.test(text(files, job.module) ?? '')) problems.push(`job ${job.id}: ${job.module} doesn't export run`)

  // Skills name only services and methods the pack has.
  for (const dir of m.contributes?.skills ?? []) {
    const skill = text(files, `${dir}/SKILL.md`)
    if (skill === null) {
      problems.push(`${dir}: no SKILL.md`)
      continue
    }
    for (const [, service, method] of skill.matchAll(/service `(seo-[a-z-]+)`, method `(\w+)`/g)) if (!methods.get(service)?.has(method)) problems.push(`${dir}: names ${service}.${method}, which the pack doesn't have`)
  }

  if (!/MIT License/.test(text(files, 'licenses/open-seo.txt') ?? '')) problems.push('licenses/open-seo.txt: OpenSEO is credited under its MIT licence')
  return problems
}

/** Atelier's validatePack, bundled from the checkout; null without one. */
async function atelierValidator() {
  const loaded = await loadFromAtelier('validate-pack', "export { validatePack } from '{atelier}/src/main/packs/manifest.ts';")
  return loaded ? { validatePack: loaded.module.validatePack, version: loaded.version } : null
}

/** { ok, problems, atelier: version or null, notes } for the pack in `dir`. */
export async function validatePack(dir = PACK) {
  const files = readPack(dir)
  const notes = []
  const problems = packProblems(files)
  const atelier = await atelierValidator().catch((err) => {
    notes.push(`Atelier's validatePack couldn't be loaded (${String(err.message).split('\n')[0]}): only this repository's checks ran.`)
    return null
  })
  if (atelier) {
    const result = atelier.validatePack(files)
    if (!result.ok) problems.push(...(result.problems ?? []).map((p) => `Atelier: ${p}`))
  } else if (!notes.length) notes.push('No Atelier checkout at ../atelier (or ATELIER_DIR): only this repository’s checks ran, not Atelier’s own.')
  return { ok: problems.length === 0, problems, atelier: atelier?.version ?? null, notes, code: codeBytes(files) }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dir = resolve(process.argv[2] ?? PACK)
  if (!existsSync(join(dir, 'atelier-pack.json'))) {
    console.error(`No pack at ${dir}.`)
    process.exit(1)
  }
  const result = await validatePack(dir)
  for (const note of result.notes) console.info(note)
  if (!result.ok) {
    console.error(`The pack has problems:\n${result.problems.map((p) => `  - ${p}`).join('\n')}`)
    process.exit(1)
  }
  const left = (REVIEWED_CODE_MAX - result.code) / 1024
  console.info(`The pack passes ${result.atelier ? `Atelier's validatePack (atelier ${result.atelier}) and ` : ''}this repository's checks. Readable code: ${(result.code / 1024).toFixed(1)} KiB of ${REVIEWED_CODE_MAX / 1024} KiB (${left.toFixed(1)} KiB left).`)
}
