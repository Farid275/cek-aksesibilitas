import { createRequire } from 'node:module'
import { readFile } from 'node:fs/promises'
import { chromium, type Browser, type LaunchOptions, type Page } from 'playwright'
import sharp from 'sharp'
import { scoreOf } from '../shared/score.ts'
import type { Report, Step, TabStop } from '../shared/types.ts'
import { parseTarget, resolvePublic } from './address.ts'
import { CheckError } from './errors.ts'
import { inspect, keepRevealed, readTabStop, scrollThrough, startReading, transcribe } from './in-page.ts'
import { startGuard, type GuardOptions } from './proxy.ts'
import { AGENT, robotsAllow } from './robots.ts'

const VIEW = { width: 1280, height: 860 }
/** Gambar halaman dipotong di sini; temuan di bawahnya tetap dihitung, hanya tidak ditandai. */
const MAX_SHOT = 5200
const SHOT_WIDTH = 960
const MAX_TABS = 40

const axeSource = await readFile(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8')

export interface CheckResult {
  report: Report
  image: Buffer
}

export interface CheckerOptions {
  guard?: GuardOptions
  /** hanya untuk tes: melewati pemeriksaan alamat supaya halaman contoh di localhost bisa dibuka */
  parse?: (input: string) => URL
  resolve?: (host: string) => Promise<string>
  /** batas waktu satu pemeriksaan */
  timeout?: number
  /** tambahan untuk tempat yang membawa browser sendiri, misalnya fungsi Vercel */
  launchOptions?: () => Promise<LaunchOptions>
  /** tutup browser setiap selesai memeriksa, untuk tempat yang membekukan proses di antara permintaan */
  closeAfterCheck?: boolean
}

export async function createChecker({
  guard,
  parse = parseTarget,
  resolve = resolvePublic,
  timeout = 75_000,
  launchOptions,
  closeAfterCheck = false,
}: CheckerOptions = {}) {
  const proxy = await startGuard({ resolve, ...guard })
  let browser: Promise<Browser> | null = null

  // yang disimpan janjinya, bukan hasilnya: dua pemeriksaan yang mulai bersamaan harus berbagi
  // satu browser, bukan membuka dua dan melupakan salah satunya
  const start = async (): Promise<Browser> => {
    const { args = [], ...extra } = (await launchOptions?.()) ?? {}
    return chromium.launch({
      proxy: { server: proxy.url },
      // Playwright mematikan sandbox secara bawaan, padahal yang dibuka di sini halaman tak dikenal.
      // Di dalam kontainer sandbox sering tidak bisa jalan; di sana kontainernya yang mengurung.
      chromiumSandbox: process.env.CHROMIUM_SANDBOX !== '0',
      ...extra,
      // WebRTC dan QUIC memakai UDP, jadi tidak lewat proxy; keduanya ditutup
      args: ['--force-webrtc-ip-handling-policy=disable_non_proxied_udp', '--disable-quic', ...args],
    })
  }

  const launch = async (): Promise<Browser> => {
    if (browser) {
      const running = await browser.catch(() => null)
      if (running?.isConnected()) return running
    }
    browser = start()
    return browser
  }

  async function check(input: string, onStep: (step: Step) => void = () => {}): Promise<CheckResult> {
    const url = parse(input)
    await resolve(url.hostname)
    const active = await launch()
    const agent = `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${active.version()} Safari/537.36 ${AGENT}/1.0`
    const context = await active.newContext({
      viewport: VIEW,
      locale: 'id-ID',
      timezoneId: 'Asia/Jakarta',
      userAgent: agent,
      // animasi masuk membuat teks tampak pucat sesaat dan salah dinilai
      reducedMotion: 'reduce',
      serviceWorkers: 'block',
      acceptDownloads: false,
    })

    let timer: NodeJS.Timeout | undefined
    const deadline = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new CheckError('terlalu-lama')), timeout)
    })
    const work = (async () => {
      onStep('buka')
      await assertRobots(url)
      const page = await context.newPage()
      page.on('dialog', (dialog) => void dialog.dismiss().catch(() => {}))
      context.on('page', (popup) => void popup.close().catch(() => {}))
      await open(page, url)
      const final = new URL(page.url())
      if (final.hostname !== url.hostname) await assertRobots(final)
      return measure(page, input, onStep)
    })()
    // kalau batas waktu menang, kegagalan susulan dari `work` tidak boleh menjatuhkan server
    work.catch(() => {})

    try {
      return await Promise.race([work, deadline])
    } catch (error) {
      throw explain(error)
    } finally {
      clearTimeout(timer)
      await context.close().catch(() => {})
      if (closeAfterCheck) await active.close().catch(() => {})
    }

    async function assertRobots(target: URL) {
      let text = ''
      try {
        const reply = await context.request.get(new URL('/robots.txt', target).href, { timeout: 10_000 })
        if (reply.ok() && !/html/i.test(reply.headers()['content-type'] ?? '')) text = await reply.text()
      } catch {
        // tanpa robots.txt berarti tidak ada larangan
      }
      if (!robotsAllow(text, target.pathname + target.search)) throw new CheckError('dilarang-robots')
    }
  }

  return {
    check,
    close: async () => {
      await browser?.then((b) => b.close()).catch(() => {})
      await proxy.close()
    },
  }
}

export type Checker = Awaited<ReturnType<typeof createChecker>>

async function open(page: Page, url: URL) {
  const reply = await page.goto(url.href, { waitUntil: 'domcontentloaded', timeout: 30_000 })
  const status = reply?.status() ?? 0
  if (status === 404 || status === 410) throw new CheckError('tidak-ditemukan')
  if ([401, 403, 405, 429, 503].includes(status)) throw new CheckError('diblokir')
  if (status >= 400) throw new CheckError('gagal')
  if (!/html/i.test(reply?.headers()['content-type'] ?? 'html')) throw new CheckError('bukan-halaman')

  await page.waitForLoadState('load', { timeout: 12_000 }).catch(() => {})
  await page.waitForLoadState('networkidle', { timeout: 5_000 }).catch(() => {})
  await page.evaluate(scrollThrough, MAX_SHOT)
  // guliran tadi memicu permintaan baru; tanpa jeda ini yang terpotret hanya kerangka kosongnya
  await page.waitForTimeout(600)
  await page.waitForLoadState('networkidle', { timeout: 7_000 }).catch(() => {})
  await page.waitForTimeout(900)
  await page.evaluate(keepRevealed)

  // jendela sambutan menutupi halamannya, jadi yang dinilai hanya jendela itu; Escape menutupnya
  // seperti yang akan dilakukan pengguna
  if (await page.locator('dialog[open], [aria-modal="true"]').filter({ visible: true }).count()) {
    await page.keyboard.press('Escape')
    await page.waitForTimeout(700)
  }

  const title = await page.title()
  const empty = await page.evaluate(() => !document.body?.innerText.trim() && !document.images.length)
  if (empty || /just a moment|attention required|access denied|request rejected/i.test(title)) {
    throw new CheckError('diblokir')
  }
}

async function measure(page: Page, input: string, onStep: (step: Step) => void): Promise<CheckResult> {
  onStep('gambar')
  const full = await page.evaluate(() => document.documentElement.scrollHeight)
  const height = Math.min(Math.max(full, VIEW.height), MAX_SHOT)
  const raw = await page.screenshot({
    fullPage: true,
    clip: { x: 0, y: 0, width: VIEW.width, height },
    animations: 'disabled',
    timeout: 25_000,
  })
  const image = await sharp(raw).resize({ width: SHOT_WIDTH }).webp({ quality: 62 }).toBuffer()
  const size = await sharp(image).metadata()

  onStep('aturan')
  const frame = { width: VIEW.width, height }
  await page.evaluate(axeSource)
  const found = await page.evaluate(inspect, frame)

  onStep('keyboard')
  await page.evaluate(startReading)
  const tabStops: TabStop[] = []
  let tabCut = true
  for (let i = 0; i < MAX_TABS; i++) {
    await page.keyboard.press('Tab')
    const stop = await page.evaluate(readTabStop, frame)
    if (stop === 'same') continue
    if (stop === 'end') {
      tabCut = false
      break
    }
    tabStops.push(stop)
  }

  onStep('suara')
  const { spoken, total } = await page.evaluate(transcribe, 90)

  const url = page.url()
  return {
    image,
    report: {
      id: '',
      url,
      host: new URL(url).hostname.replace(/^www\./, ''),
      title: (await page.title()).trim().slice(0, 160) || input,
      checkedAt: new Date().toISOString(),
      engine: `axe-core ${found.version}`,
      score: scoreOf(found.passed, found.issues.map((issue) => issue.impact)),
      passed: found.passed.length,
      issues: found.issues,
      review: found.review,
      tabStops,
      tabCut,
      spoken,
      spokenTotal: total,
      shot: { src: '', width: size.width, height: size.height, cut: full > MAX_SHOT },
    },
  }
}

/** Menerjemahkan galat Playwright menjadi alasan yang bisa dipahami pengguna. */
function explain(error: unknown): CheckError {
  if (error instanceof CheckError) return error
  const text = error instanceof Error ? error.message : String(error)
  if (/Timeout|timed out/i.test(text)) return new CheckError('terlalu-lama')
  if (/ERR_NAME_NOT_RESOLVED/.test(text)) return new CheckError('tidak-ditemukan')
  if (/Download is starting|ERR_ABORTED/.test(text)) return new CheckError('bukan-halaman')
  console.error('[pemeriksa]', text.split('\n')[0])
  return new CheckError('gagal')
}
