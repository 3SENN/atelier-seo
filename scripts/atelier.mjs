// Where this repository meets Atelier. The pack ships in Atelier as a featured pack (src/firstParty/featured/seo), and
// the tooling here uses an Atelier checkout for three things: its own pack validator (npm run validate), its signing
// script (npm run package), and the featured folder this pack is copied into (npm run atelier).
//
// The checkout is ../atelier next to this repository, or ATELIER_DIR. Without one, validate falls back to this
// repository's own checks, and the other two stop with a message.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

export const ROOT = fileURLToPath(new URL('..', import.meta.url))
/** The pack, exactly as Atelier loads it. */
export const PACK = join(ROOT, 'pack')
/** Where Atelier keeps it, inside a checkout. */
export const FEATURED = join('src', 'firstParty', 'featured', 'seo')

/** The Atelier checkout, or null. */
export function atelierDir() {
  const dir = resolve(process.env.ATELIER_DIR ?? join(ROOT, '..', 'atelier'))
  return existsSync(join(dir, 'src', 'main', 'packs', 'manifest.ts')) ? dir : null
}

/** Its commit and date, for messages. */
export function atelierVersion(dir) {
  try {
    return execFileSync('git', ['-C', dir, 'log', '-1', '--format=%h %cs'], { encoding: 'utf8' }).trim()
  } catch {
    return 'unknown'
  }
}

// Atelier's main-process modules import electron; the parts used here never call into it.
const ELECTRON_STUB = `const handler = { get: (_t, p) => (p === '__esModule' ? false : new Proxy(function () {}, handler)), apply: () => undefined };
const stub = new Proxy(function () {}, handler);
export default stub;
export const app = stub, safeStorage = stub, ipcMain = stub, BrowserWindow = stub, WebContentsView = stub, shell = stub, net = stub, session = stub, webContents = stub, dialog = stub, nativeImage = stub, nativeTheme = stub, Notification = stub, clipboard = stub, protocol = stub, powerMonitor = stub, screen = stub, Menu = stub, utilityProcess = stub;
`

/**
 * Bundles `source`, an ES module that re-exports from Atelier's TypeScript ({atelier} stands for the checkout), into
 * .atelier/<name>.mjs with esbuild, and imports it. Returns null without a checkout.
 */
export async function loadFromAtelier(name, source) {
  const atelier = atelierDir()
  if (!atelier) return null
  const esbuild = await import('esbuild')
  const out = join(ROOT, '.atelier')
  mkdirSync(out, { recursive: true })
  writeFileSync(join(out, 'electron.mjs'), ELECTRON_STUB)
  // The branding a build would get (Atelier's scripts/branding.mjs), for the modules that name the browser.
  const branding = await import(pathToFileURL(join(atelier, 'scripts', 'branding.mjs')).href)
  const file = join(out, `${name}.mjs`)
  await esbuild.build({
    stdin: { contents: source.replaceAll('{atelier}', atelier.replaceAll('\\', '/')), resolveDir: atelier, loader: 'ts' },
    bundle: true,
    platform: 'node',
    format: 'esm',
    target: 'node22',
    outfile: file,
    logLevel: 'error',
    define: branding.brandingDefines(process.env, atelier),
    alias: { '@shared': join(atelier, 'src', 'shared'), '@engines': join(atelier, 'src', 'engines'), electron: join(out, 'electron.mjs'), ...branding.brandingAlias(process.env, atelier) },
    nodePaths: [join(atelier, 'node_modules'), join(ROOT, 'node_modules')],
    banner: { js: "import { createRequire as __atelierRequire } from 'node:module'; const require = __atelierRequire(import.meta.url);" },
    loader: { '.md': 'text' },
    plugins: [
      {
        // Vite's ?raw imports (Atelier's built-in skills) come in as text.
        name: 'raw',
        setup(b) {
          b.onResolve({ filter: /\?raw$/ }, (a) => ({ path: resolve(a.resolveDir, a.path.replace(/\?raw$/, '')), namespace: 'raw' }))
          b.onLoad({ filter: /.*/, namespace: 'raw' }, async (a) => ({ contents: (await import('node:fs')).readFileSync(a.path, 'utf8'), loader: 'text' }))
        },
      },
    ],
  })
  return { module: await import(`${pathToFileURL(file).href}?t=${Date.now()}`), version: atelierVersion(atelier) }
}
