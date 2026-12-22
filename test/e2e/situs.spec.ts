import { createRequire } from 'node:module'
import { expect, test, type Page } from '@playwright/test'

const axePath = createRequire(import.meta.url).resolve('axe-core/axe.min.js')

/** Situs ini harus lolos ujiannya sendiri, termasuk saran praktik baik yang tidak ikut skor. */
async function expectClean(page: Page) {
  await page.addScriptTag({ path: axePath })
  const found = await page.evaluate(async () => {
    // @ts-expect-error axe dipasang lewat skrip di atas
    const { violations } = await axe.run(document, { rules: { 'target-size': { enabled: true } } })
    return violations.map((v: any) => `${v.id}: ${v.nodes.map((n: any) => n.target).join(' | ')}`)
  })
  expect(found).toEqual([])
}

const settle = (page: Page) => page.waitForTimeout(1900)

test.describe('lolos ujiannya sendiri', () => {
  for (const [name, path] of [
    ['beranda', '/'],
    ['laporan', '/laporan/ugm'],
    ['cara menilai', '/metode'],
    ['halaman hilang', '/entah'],
  ] as const) {
    test(name, async ({ page }) => {
      await page.goto(path)
      await expect(page.locator('h1')).toBeVisible()
      await settle(page)
      await expectClean(page)
    })
  }

  test('semua isi laporan', async ({ page }) => {
    await page.goto('/laporan/ugm')
    for (const tab of ['Keyboard', 'Suara']) {
      await page.getByRole('tab', { name: tab }).click()
      await settle(page)
      await expectClean(page)
    }
  })
})

test('tidak ada halaman yang bergeser ke samping', async ({ page }) => {
  for (const path of ['/', '/laporan/ugm', '/metode', '/periksa?url=http%3A%2F%2F10.0.0.1']) {
    await page.goto(path)
    await expect(page.locator('h1')).toBeVisible()
    const extra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    expect(extra, path).toBeLessThanOrEqual(0)
  }
})

test('memeriksa sebuah halaman dari awal sampai laporan', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Alamat halaman yang mau diperiksa').fill('http://situs.test:4901/rusak')
  await page.getByRole('button', { name: 'Periksa', exact: true }).click()
  await expect(page).toHaveURL(/\/laporan\/u-/, { timeout: 40_000 })
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('situs.test')
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
  await expect(page.getByRole('button', { name: /Gambar tanpa teks pengganti/ })).toBeVisible()

  // cincin penanda berada tepat di elemen yang dibahas
  await page.getByRole('button', { name: /Gambar tanpa teks pengganti/ }).press('Enter')
  const open = await page.getByRole('button', { name: /Gambar tanpa teks pengganti/ }).getAttribute('aria-expanded')
  if (open === 'false') await page.getByRole('button', { name: /Gambar tanpa teks pengganti/ }).press('Enter')
  await page.waitForTimeout(1800)
  const spot = (await page.locator('.shot-film > i').boundingBox())!
  const ring = (await page.locator('.ring.is-marker').boundingBox())!
  expect(Math.abs(ring.x + ring.width / 2 - spot.x - spot.width / 2)).toBeLessThan(2)
  expect(Math.abs(ring.y + ring.height / 2 - spot.y - spot.height / 2)).toBeLessThan(2)

  // laporan yang sama masih bisa dibuka dari tautannya
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('situs.test')
})

test('alasan kegagalan dijelaskan', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Periksa', exact: true }).click()
  await expect(page.getByRole('alert')).toHaveText('Isi alamat halamannya dulu.')
  await expect(page.getByLabel('Alamat halaman yang mau diperiksa')).toBeFocused()

  await page.goto('/periksa?url=http%3A%2F%2F169.254.169.254%2F')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Alamat ini bukan situs publik')
  await page.goto('/periksa?url=http%3A%2F%2Fsitus.test%3A4901%2Frahasia')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('tidak mengizinkan')
})

test('saat server mati, laporan contoh tetap ditawarkan', async ({ page }) => {
  await page.route('**/api/**', (route) => route.abort())
  await page.goto('/periksa?url=kampus.ac.id')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Pemeriksanya sedang tidak aktif')
  await page.getByRole('link', { name: 'buka laporan situs yang sudah diperiksa' }).click()
  await expect(page.getByRole('heading', { name: /situs yang kami pantau/ })).toBeInViewport()
})

test('contoh pemeriksaan di beranda: berputar, bisa dijeda, dan bisa dipilih', async ({ page, isMobile }) => {
  await page.goto('/')
  const items = page.locator('.sample-list button')
  await expect(items.first()).toHaveAttribute('aria-pressed', 'true')
  if (!isMobile) {
    await page.setViewportSize({ width: 1440, height: 900 })
    const bench = (await page.locator('.bench').boundingBox())!
    expect(bench.y + bench.height).toBeLessThanOrEqual(900)
  }
  await page.locator('.sample').scrollIntoViewIfNeeded()
  await expect(items.first()).toHaveAttribute('aria-pressed', 'false', { timeout: 8000 })

  await page.getByRole('button', { name: 'Jeda' }).click()
  const chosen = await page.locator('.sample-list [aria-pressed="true"]').innerText()
  await page.waitForTimeout(4200)
  expect(await page.locator('.sample-list [aria-pressed="true"]').innerText()).toBe(chosen)

  await items.last().click()
  await expect(items.last()).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('link', { name: 'Buka laporan lengkap' }).click()
  await expect(page).toHaveURL(/laporan\/kai/)
})

test('demo empat orang: teksnya terbaca selama langkahnya aktif', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.ways h3').first()).toBeAttached()
  for (const i of [0, 1, 2, 3]) {
    await page.locator('.ways-steps li').nth(i).evaluate((li) => {
      const box = li.getBoundingClientRect()
      scrollBy({ top: box.top + box.height / 2 - innerHeight / 2, behavior: 'instant' })
    })
    await expect(page.locator('.ways-steps li').nth(i)).toHaveClass('is-active')
    const text = (await page.locator('.ways-steps li > div').nth(i).boundingBox())!
    const stage = (await page.locator('.specimen').boundingBox())!
    const apart = text.y >= stage.y + stage.height || text.x >= stage.x + stage.width
    expect(apart, `langkah ${i + 1} tertutup gambar`).toBe(true)
    await expect(page.locator('.ways-steps li h3').nth(i)).toBeInViewport({ ratio: 1 })
    await expect(page.locator('.ways-steps li p').nth(i)).toBeInViewport({ ratio: 1 })
  }
})

test('daftar situs bisa disaring dan dibuka', async ({ page }) => {
  await page.goto('/')
  const rows = page.locator('.row')
  await expect(rows.first()).toBeVisible()
  const all = await rows.count()
  await page.getByRole('radio', { name: 'Kampus' }).check({ force: true })
  await expect.poll(() => rows.count()).toBeLessThan(all)
  await page.getByRole('link', { name: /Universitas Gadjah Mada/ }).click()
  await expect(page).toHaveURL(/laporan\/ugm/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Universitas Gadjah Mada')
})

test.describe('keyboard', () => {
  test.skip(({ isMobile }) => isMobile, 'HP tidak punya tombol Tab')

  test('tautan pintas pertama, lalu cincin mengikuti fokus', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('h1')).toBeVisible()
    await page.keyboard.press('Tab')
    await expect(page.getByRole('link', { name: 'Langsung ke isi' })).toBeFocused()
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    const link = page.getByRole('link', { name: 'Situs', exact: true })
    await expect(link).toBeFocused()
    await page.waitForTimeout(1300)
    const a = (await link.boundingBox())!
    const b = (await page.locator('.ring:not(.is-local)').boundingBox())!
    expect(Math.abs(a.x - 6 - b.x)).toBeLessThan(2)
    expect(Math.abs(a.width + 12 - b.width)).toBeLessThan(2)
  })

  test('tab laporan digerakkan dengan panah', async ({ page }) => {
    await page.goto('/laporan/ugm')
    await page.getByRole('tab', { name: 'Masalah' }).focus()
    await page.keyboard.press('ArrowRight')
    await expect(page.getByRole('tab', { name: 'Keyboard' })).toBeFocused()
    await expect(page.getByRole('slider', { name: 'Perhentian Tab' })).toBeVisible()
  })
})

test('gerakan dikurangi: isi langsung tampil, cincin tidak meluncur', async ({ browser }) => {
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.locator('h1')).toBeVisible()
  expect(await page.locator('.letter').first().evaluate((el) => getComputedStyle(el).fontWeight)).toBe('330')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await page.waitForTimeout(120)
  const a = (await page.getByRole('link', { name: 'Cek Akses' }).boundingBox())!
  const b = (await page.locator('.ring:not(.is-local)').boundingBox())!
  expect(Math.abs(a.x - 6 - b.x)).toBeLessThan(2)
  await page.close()
})
