// Pintu masuk untuk Vercel: server yang sama, tetapi dibungkus sebagai fungsi, bukan proses tetap.
import { getRequestListener } from '@hono/node-server'
import serverless from '@sparticuz/chromium'
import { createApp } from './app.ts'
import { createChecker, type Checker } from './checker.ts'

// tanpa WebGL, berkas yang dibongkar saat fungsi baru bangun jauh lebih sedikit
serverless.setGraphicsMode = false

// disiapkan saat pertama dibutuhkan, supaya fungsi yang baru bangun langsung bisa menjawab
let ready: Promise<Checker> | undefined
const start = () => createChecker({
  // Bawaan paketnya ikut mematikan web security dan site isolation. Yang dibuka di sini halaman
  // tak dikenal, jadi yang dipakai hanya yang benar-benar dibutuhkan supaya Chromium bisa jalan.
  launchOptions: async () => ({
    executablePath: await serverless.executablePath(),
    chromiumSandbox: false,
    args: ['--no-zygote', '--in-process-gpu', '--disable-webgl', '--font-render-hinting=none'],
  }),
  closeAfterCheck: true,
})

const app = createApp({
  checker: {
    check: async (input, onStep) => (await (ready ??= start())).check(input, onStep),
    close: async () => (await ready)?.close(),
  },
  origin: process.env.WEB_ORIGIN ?? '*',
  // diisi Vercel sendiri; kiriman pengunjung ditimpa, jadi tidak bisa dipalsukan
  clientKey: (headers, address) => headers.get('x-real-ip') ?? address,
})

// Request dan Response bawaan Node dibiarkan, karena peluncur Vercel juga memakainya
export default getRequestListener(app.fetch, { overrideGlobalObjects: false })
