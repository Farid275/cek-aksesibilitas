// Memeriksa semua situs di shared/sites.ts dan menyimpan hasilnya di public/data.
// Pemakaian: npm run pantau            semua situs
//            npm run pantau -- ugm ui  situs tertentu saja
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createChecker } from '../server/checker.ts'
import { CheckError } from '../server/errors.ts'
import { SITES } from '../shared/sites.ts'
import type { FailCode, SiteIndex, SiteSummary } from '../shared/types.ts'

const DATA = new URL('../public/data/', import.meta.url)
const PARALLEL = 2
const MAX_HISTORY = 104

await mkdir(new URL('laporan/', DATA), { recursive: true })
await mkdir(new URL('gambar/', DATA), { recursive: true })

const previous: SiteIndex | null = await readFile(new URL('situs.json', DATA), 'utf8')
  .then(JSON.parse)
  .catch(() => null)
const only = process.argv.slice(2)
const targets = SITES.filter((site) => only.length === 0 || only.includes(site.id))

const checker = await createChecker({ timeout: 150_000 })
const fresh = new Map<string, SiteSummary>()
const failed = new Map<string, FailCode>()

const queue = [...targets]
await Promise.all(
  Array.from({ length: PARALLEL }, async () => {
    for (let site = queue.shift(); site; site = queue.shift()) {
      const started = Date.now()
      try {
        const { report, image } = await checker.check(site.url)
        report.id = site.id
        report.shot.src = `data/gambar/${site.id}.webp`
        await writeFile(new URL(report.shot.src.replace('data/', ''), DATA), image)
        await writeFile(new URL(`laporan/${site.id}.json`, DATA), JSON.stringify(report))

        const past = previous?.sites.find((s) => s.id === site.id)?.history ?? []
        const day = report.checkedAt.slice(0, 10)
        fresh.set(site.id, {
          ...site,
          score: report.score,
          checkedAt: report.checkedAt,
          issueCount: report.issues.length,
          topRule: report.issues[0]?.rule ?? null,
          // dijalankan dua kali di hari yang sama tidak menambah titik baru
          history: [...past.filter((h) => h.at.slice(0, 10) !== day), { at: report.checkedAt, score: report.score }].slice(
            -MAX_HISTORY,
          ),
        })
        console.log(`${String(report.score).padStart(3)}  ${site.name}  (${Math.round((Date.now() - started) / 1000)} dtk)`)
      } catch (error) {
        const code = error instanceof CheckError ? error.code : 'gagal'
        failed.set(site.id, code)
        console.log(`  -  ${site.name}: ${code}`)
      }
    }
  }),
)
await checker.close()

// situs yang gagal minggu ini tetap memakai hasil terakhirnya; tanggalnya menunjukkan umurnya
const sites = SITES.flatMap((site) => {
  const kept = fresh.get(site.id) ?? previous?.sites.find((s) => s.id === site.id)
  return kept ? [{ ...kept, ...site }] : []
})
const known = new Set(sites.map((s) => s.id))

const tally = new Map<string, number>()
for (const site of sites) {
  const report = JSON.parse(await readFile(new URL(`laporan/${site.id}.json`, DATA), 'utf8'))
  for (const issue of report.issues) tally.set(issue.rule, (tally.get(issue.rule) ?? 0) + 1)
}

const index: SiteIndex = {
  updatedAt: new Date().toISOString(),
  sites,
  failed: SITES.filter((s) => !known.has(s.id)).map(({ id, name, url }) => ({
    name,
    url,
    code: failed.get(id) ?? previous?.failed.find((f) => f.url === url)?.code ?? 'gagal',
  })),
  common: [...tally]
    .map(([rule, count]) => ({ rule, sites: count }))
    .sort((a, b) => b.sites - a.sites)
    .slice(0, 6),
}
await writeFile(new URL('situs.json', DATA), JSON.stringify(index, null, 1))
console.log(`Selesai: ${fresh.size} berhasil, ${failed.size} gagal`)
if (fresh.size === 0) process.exitCode = 1
