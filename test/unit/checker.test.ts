import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createChecker, type Checker } from '../../server/checker.ts'
import { startSite, testAccess } from '../halaman/server.ts'

let site: Awaited<ReturnType<typeof startSite>>
let checker: Checker
before(async () => {
  site = await startSite()
  checker = await createChecker(testAccess)
})
after(async () => {
  await checker.close()
  await site.close()
})

test('halaman rusak: masalah, letak, jalur Tab, dan suaranya terbaca', async () => {
  const steps: string[] = []
  const { report, image } = await checker.check(site.url('/rusak'), (s) => steps.push(s))
  assert.deepEqual(steps, ['buka', 'gambar', 'aturan', 'keyboard', 'suara'])

  const rules = report.issues.map((i) => i.rule)
  for (const rule of ['image-alt', 'button-name', 'link-name', 'color-contrast', 'html-has-lang', 'meta-viewport']) {
    assert.ok(rules.includes(rule), rule)
  }
  assert.ok(report.score < 80)

  const box = report.issues.find((i) => i.rule === 'image-alt')!.nodes[0]!.box!
  assert.equal(Math.round((box.w / 100) * 1280), 200)

  assert.deepEqual(
    report.tabStops.map((s) => [s.role, s.name]),
    [
      ['link', 'Beranda'],
      ['link', ''],
      ['button', ''],
      ['textbox', 'Nama'],
      ['button', 'Kirim'],
    ],
  )
  assert.equal(report.tabCut, false)
  assert.ok(report.spoken.some((s) => s.role === 'heading' && s.name === 'Pendaftaran' && s.level === 1))
  assert.equal(image.subarray(8, 12).toString(), 'WEBP')
})

test('halaman rapi mendapat 100', async () => {
  const { report } = await checker.check(site.url('/rapi'))
  assert.deepEqual(report.issues, [])
  assert.equal(report.score, 100)
})

test('alasan kegagalan dibedakan', async () => {
  for (const [path, code] of [
    ['/tidak-ada', 'tidak-ditemukan'],
    ['/tolak', 'diblokir'],
    ['/rahasia/1', 'dilarang-robots'],
    ['/berkas', 'bukan-halaman'],
  ] as const) {
    await assert.rejects(checker.check(site.url(path)), { code }, path)
  }
})

test('pengalihan ke alamat metadata cloud tidak pernah sampai', async () => {
  await assert.rejects(checker.check(site.url('/ke-dalam')))
})

test('halaman jahat tidak bisa menyentuh layanan di komputer pemeriksa', async () => {
  await checker.check(site.url('/menyusup'))
  assert.deepEqual(site.hits.filter((h) => h === '/bocor'), [])
})

test('pemeriksaan bersamaan berbagi satu browser dan bisa ditutup bersih', async () => {
  const own = await createChecker(testAccess)
  const done = await Promise.all([own.check(site.url('/rapi')), own.check(site.url('/rapi'))])
  assert.equal(done.length, 2)
  await own.close()
})
