import { serve } from '@hono/node-server'
import { createApp } from './app.ts'
import { createChecker } from './checker.ts'

const port = Number(process.env.API_PORT ?? process.env.PORT ?? 8787)
const hops = Number(process.env.PROXY_HOPS ?? 0)
const checker = await createChecker()

const app = createApp({
  checker,
  origin: process.env.WEB_ORIGIN ?? '*',
  workers: Number(process.env.WORKERS ?? 1),
  // Di balik penyedia hosting, alamat pengunjung ada di x-forwarded-for. Bagian depannya bisa
  // dipalsukan pengirim, jadi dihitung dari belakang sebanyak proxy yang benar-benar dilewati.
  clientKey: (headers, address) =>
    (hops > 0 && headers.get('x-forwarded-for')?.split(',').at(-hops)?.trim()) || address,
})

const server = serve({ fetch: app.fetch, port }, () => console.log(`Pemeriksa siap di http://localhost:${port}`))

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    server.close()
    void checker.close().finally(() => process.exit(0))
  })
}
