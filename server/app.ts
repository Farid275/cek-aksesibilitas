import { randomBytes } from 'node:crypto'
import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { streamSSE } from 'hono/streaming'
import type { CheckEvent, Report } from '../shared/types.ts'
import { parseTarget } from './address.ts'
import type { Checker } from './checker.ts'
import { CheckError } from './errors.ts'
import { createLimiter, createQueue } from './queue.ts'

const KEEP = 80
const FRESH_MS = 15 * 60_000

export interface AppOptions {
  checker: Checker
  origin?: string
  clientKey?: (headers: Headers, socketAddress: string) => string
  parse?: (input: string) => URL
  perHour?: number
  workers?: number
}

export function createApp({
  checker,
  origin = '*',
  clientKey = (_, address) => address,
  parse = parseTarget,
  perHour = 20,
  workers = 1,
}: AppOptions) {
  const app = new Hono<{ Bindings: { incoming?: { socket?: { remoteAddress?: string } } } }>()
  const run = createQueue(workers, 8)
  const allow = createLimiter(perHour, 3600_000)
  // laporan hanya disimpan di memori: tidak ada catatan jangka panjang tentang siapa memeriksa apa
  const reports = new Map<string, Report>()
  const latest = new Map<string, { id: string; at: number }>()

  const keep = (key: string, report: Report) => {
    reports.set(report.id, report)
    latest.set(key, { id: report.id, at: Date.now() })
    while (reports.size > KEEP) reports.delete(reports.keys().next().value!)
    while (latest.size > KEEP) latest.delete(latest.keys().next().value!)
  }

  app.use('/api/*', cors({ origin }))
  app.get('/api/siap', (c) => c.json({ ok: true }))

  app.get('/api/laporan/:id', (c) => {
    const report = reports.get(c.req.param('id'))
    return report ? c.json(report) : c.json({ code: 'tidak-ditemukan' }, 404)
  })

  app.get('/api/periksa', (c) =>
    streamSSE(c, async (stream) => {
      const send = (event: CheckEvent) => stream.writeSSE({ data: JSON.stringify(event) })
      const gone = new AbortController()
      stream.onAbort(() => gone.abort())
      try {
        const input = c.req.query('url') ?? ''
        const key = parse(input).href
        const recent = latest.get(key)
        const saved = recent && Date.now() - recent.at < FRESH_MS && reports.get(recent.id)
        if (saved) return await send({ type: 'done', report: saved })

        if (!allow(clientKey(c.req.raw.headers, c.env?.incoming?.socket?.remoteAddress ?? ''))) {
          throw new CheckError('terlalu-sering')
        }
        const { report, image } = await run(
          () => checker.check(input, (step) => void send({ type: 'step', step })),
          (position) => void send({ type: 'step', step: 'antre', position }),
          gone.signal,
        )
        report.id = `u-${randomBytes(6).toString('base64url')}`
        report.shot.src = `data:image/webp;base64,${image.toString('base64')}`
        keep(key, report)
        await send({ type: 'done', report })
      } catch (error) {
        await send({ type: 'fail', code: error instanceof CheckError ? error.code : 'gagal' })
      }
    }),
  )

  return app
}
