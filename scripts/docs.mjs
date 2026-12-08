#!/usr/bin/env node
// Writes docs/services.md from the pack itself: every service, its methods with what they do and what they cost
// (from their descriptions), and every skill. Run it after changing a service, a methods file or a skill, so the
// reference never drifts from the code; npm run check fails while it's out of date.
//
//   node scripts/docs.mjs [--check]
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { PACK, ROOT } from './atelier.mjs'

const read = (p) => readFileSync(join(PACK, p), 'utf8')
const manifest = JSON.parse(read('atelier-pack.json'))
const oneLine = (s) => String(s ?? '').replace(/\s+/g, ' ').trim()
const cell = (s) => oneLine(s).replaceAll('|', '\\|')

/** What a method costs, from its description: the sentences with prices, Free, or a pointer to the estimate. */
function costOf(description) {
  const priced = description.split(/(?<=\.)\s+/).filter((sentence) => /\$\d/.test(sentence))
  if (priced.length) return `Paid: ${priced.join(' ').replace(/^Paid,\s*/i, '')}`
  if (/\bfree\b/i.test(description)) return 'Free'
  if (/\b(costs?|spends?|estimate|maxCost\w*)\b/i.test(description)) return 'Paid: see its estimate first'
  return 'Free'
}

const out = [
  '# Services and skills',
  '',
  '<!-- Written by scripts/docs.mjs from pack/atelier-pack.json, pack/svc/*.methods.json and pack/skills. Don’t edit it by hand: run npm run docs. -->',
  '',
  'Your companion uses the SEO app through these services. It calls them as tools while it works on what you asked, and the skills tell it how to go about the common jobs. The app’s own pages use the same code, so a result looks the same wherever it was made.',
  '',
  'A method marked **Paid** spends money on your DataForSEO account (or treg balance), and its Cost column says roughly how much. Your companion shows you the price and asks before it spends. Everything else reads what is already on this computer, or your own Google data, and is free.',
  '',
]

const skills = (manifest.contributes?.skills ?? []).map((dir) => {
  const text = read(`${dir}/SKILL.md`)
  const front = /^---\n([\s\S]*?)\n---/.exec(text.replace(/\r\n/g, '\n'))?.[1] ?? ''
  const field = (name) => new RegExp(`^${name}:\\s*(.*)$`, 'm').exec(front)?.[1] ?? ''
  return { name: field('name') || dir.split('/').pop(), description: field('description') }
})
out.push('## Skills', '', 'Type `/` and the skill’s name in the chat, or just ask: your companion picks the skill that fits.', '', '| Skill | What it does |', '|---|---|')
for (const s of skills) out.push(`| \`/${s.name}\` | ${cell(s.description)} |`)
out.push('')

out.push('## Services', '')
for (const svc of manifest.provides ?? []) {
  const methods = typeof svc.methods === 'string' ? JSON.parse(read(svc.methods)) : svc.methods
  out.push(`### \`${svc.service}\``, '', oneLine(svc.description), '', '| Method | What it does | Cost |', '|---|---|---|')
  for (const [name, def] of Object.entries(methods)) {
    const description = oneLine(def.description)
    out.push(`| \`${name}\` | ${cell(description)} | ${cell(costOf(description))} |`)
  }
  out.push('')
}

const text = `${out.join('\n')}`
const file = join(ROOT, 'docs', 'services.md')
let current = ''
try {
  current = readFileSync(file, 'utf8')
} catch {
  // Not written yet.
}
if (process.argv.includes('--check')) {
  if (current !== text) {
    console.error('docs/services.md is out of date: run npm run docs.')
    process.exit(1)
  }
  console.info('docs/services.md matches the pack.')
} else {
  writeFileSync(file, text)
  console.info(`Wrote docs/services.md: ${skills.length} skills, ${(manifest.provides ?? []).length} services.`)
}
