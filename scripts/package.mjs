#!/usr/bin/env node
// Makes the signed file people can install by hand: dist/seo-<version>.atelierapp (Atelier's docs/packs.md › Sharing).
// Most people never need it, since Atelier ships the pack and adds it with one click; it is for trying a version
// before Atelier ships it, and for release assets.
//
// Signing is Atelier's own script (atelier/scripts/packs/pack.mjs): the same hash and Ed25519 signature Atelier checks,
// with trust on first use. Keep the key private and out of every repository.
//
//   npm run package -- --key <key.pem> [--out <file.atelierapp>] [--entry <https address it will be at>]
//   npm run package -- --new-key <key.pem>        make a signing key once
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { PACK, ROOT, atelierDir } from './atelier.mjs'
import { validatePack } from './validate.mjs'

const args = process.argv.slice(2)
const flag = (name) => {
  const at = args.indexOf(name)
  return at >= 0 ? (args[at + 1] ?? null) : null
}
const atelier = atelierDir()
const packer = atelier && join(atelier, 'scripts', 'packs', 'pack.mjs')
if (!packer || !existsSync(packer)) {
  console.error('Signing uses Atelier’s pack script, and there’s no Atelier checkout at ../atelier (set ATELIER_DIR).')
  process.exit(1)
}
const run = (...more) => execFileSync(process.execPath, [packer, ...more], { stdio: 'inherit' })

if (args.includes('--new-key')) {
  run('--new-key', resolve(flag('--new-key') ?? 'seo-key.pem'))
  process.exit(0)
}
const key = flag('--key')
if (!key) {
  console.error('Usage: npm run package -- --key <key.pem> [--out <file.atelierapp>] [--entry <https url>]\n       npm run package -- --new-key <key.pem>')
  process.exit(1)
}

const check = await validatePack(PACK)
if (!check.ok) {
  console.error(`The pack has problems:\n${check.problems.map((p) => `  - ${p}`).join('\n')}`)
  process.exit(1)
}

// Atelier fills in its own name where a featured pack says {brand}; a file installed by hand names it outright.
const stage = join(ROOT, '.build', 'seo')
rmSync(stage, { recursive: true, force: true })
mkdirSync(dirname(stage), { recursive: true })
cpSync(PACK, stage, { recursive: true })
const manifestFile = join(stage, 'atelier-pack.json')
const manifest = JSON.parse(readFileSync(manifestFile, 'utf8'))
writeFileSync(manifestFile, readFileSync(manifestFile, 'utf8').replaceAll('{brand}', 'Atelier'))

const out = resolve(flag('--out') ?? join(ROOT, 'dist', `${manifest.id}-${manifest.version}.atelierapp`))
mkdirSync(dirname(out), { recursive: true })
const entry = flag('--entry')
run(stage, out, '--key', resolve(key), ...(entry ? ['--entry', entry, '--category', 'productivity', '--color', '#7a5bd0'] : []))
