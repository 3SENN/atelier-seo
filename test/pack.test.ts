// The pack as a whole: what Atelier checks when someone adds it, and the pack's own consistency.
// The other test files test each area's logic; they're copied into Atelier (npm run atelier), this one isn't:
// Atelier checks its copy with its own tests/featuredSeo.test.ts.
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
// @ts-expect-error: a plain JavaScript script without types
import { codeBytes, packProblems, readPack, REVIEWED_CODE_MAX, validatePack } from '../scripts/validate.mjs'

const PACK = join(__dirname, '..', 'pack')

describe('the SEO pack', () => {
  const files = readPack(PACK) as Map<string, Buffer>

  it('passes every check this repository holds it to', () => {
    expect(packProblems(files)).toEqual([])
  })

  it('keeps its readable code under the 1 MiB Atelier shows in full', () => {
    expect(codeBytes(files)).toBeLessThan(REVIEWED_CODE_MAX)
  })

  it('passes Atelier’s own validator when an Atelier checkout is next to this repository', async () => {
    const result = (await validatePack(PACK)) as { ok: boolean; problems: string[] }
    expect(result.problems).toEqual([])
  }, 60_000)

  it('asks for nothing beyond what it declares, and declares what the review card shows', () => {
    const m = JSON.parse(files.get('atelier-pack.json')?.toString('utf8') ?? '{}')
    // Websites the person names come one at a time, through a prompt; nothing is open by default.
    expect(m.optionalPermissions?.anyHost).toBe(true)
    expect(m.permissions?.sites ?? []).toEqual([])
    expect(m.permissions?.pageScripts).toBeFalsy()
    // It may put a question in the companion's composer (never send it); Atelier's review shows that as a notice.
    expect(m.permissions?.companion).toBe(true)
    // Keys are the person's own, entered in Atelier, sent only to their own service, and never part of the pack.
    const secrets = (m.secrets ?? []) as { id: string; hosts: string[] }[]
    expect(secrets.map((s) => s.id)).toContain('DATAFORSEO_KEY')
    for (const s of secrets) expect(s.hosts.length, s.id).toBe(1)
    for (const p of files.keys()) expect(p).not.toMatch(/(^|\/)\.env/)
  })

  it('credits OpenSEO, which it is adapted from', () => {
    expect(files.get('licenses/open-seo.txt')?.toString('utf8')).toMatch(/MIT License/)
  })
})
