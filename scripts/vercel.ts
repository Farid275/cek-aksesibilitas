// Menyusun fungsi Vercel di .vercel/output (Build Output API): kode server apa adanya beserta
// paket yang benar-benar dipakainya. Webnya tetap di GitHub Pages.
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { join } from 'node:path'

const WEB = 'https://farid275.github.io'
const OUT = '.vercel/output'
const FUNC = `${OUT}/functions/api.func`
const ROOTS = ['@hono/node-server', '@sparticuz/chromium', 'axe-core', 'hono', 'playwright', 'sharp']

const json = async (path: string) => JSON.parse(await readFile(path, 'utf8'))
const save = (path: string, value: unknown) => writeFile(path, JSON.stringify(value, null, 2))

/** Mengumpulkan paket dan turunannya, dengan urutan pencarian folder yang sama seperti Node. */
async function collect(name: string, from: string, found: Set<string>) {
  let base = from
  while (!existsSync(join(base, 'node_modules', name))) {
    const up = base.lastIndexOf('node_modules')
    if (up < 0) return // paket opsional untuk sistem operasi lain
    base = base.slice(0, up) || '.'
  }
  const path = join(base, 'node_modules', name)
  if (found.has(path)) return
  found.add(path)
  const { dependencies, optionalDependencies } = await json(join(path, 'package.json'))
  for (const next of Object.keys({ ...dependencies, ...optionalDependencies })) await collect(next, path, found)
}

const packages = new Set<string>()
for (const name of ROOTS) {
  await collect(name, '.', packages)
  if (!packages.has(join('node_modules', name))) throw new Error(`Paket ${name} belum terpasang`)
}

await rm(OUT, { recursive: true, force: true })
await mkdir(FUNC, { recursive: true })
await Promise.all([
  ...['server', 'shared'].map((dir) => cp(dir, join(FUNC, dir), { recursive: true })),
  ...[...packages].map((path) => cp(path, join(FUNC, path), { recursive: true })),
])

await save(`${FUNC}/package.json`, { type: 'module' })
await writeFile(`${FUNC}/index.js`, "export { default } from './server/vercel.ts'\n")
await save(`${FUNC}/.vc-config.json`, {
  runtime: 'nodejs24.x',
  handler: 'index.js',
  launcherType: 'Nodejs',
  shouldAddHelpers: false,
  supportsResponseStreaming: true,
  memory: 2048,
  maxDuration: 300,
  regions: ['sin1'],
  environment: { WEB_ORIGIN: WEB },
})
await save(`${OUT}/config.json`, {
  version: 3,
  routes: [
    { src: '^/api(?:/.*)?$', dest: '/api' },
    { src: '^/.*$', status: 307, headers: { Location: `${WEB}/cek-aksesibilitas/` } },
  ],
})
console.log(`Fungsi siap di ${OUT} (${packages.size} paket)`)
