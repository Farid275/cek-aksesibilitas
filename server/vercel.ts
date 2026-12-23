// Pintu masuk untuk Vercel: server yang sama, tetapi dibungkus sebagai fungsi, bukan proses tetap.
import { getRequestListener } from '@hono/node-server'
import serverless from '@sparticuz/chromium'
import { createApp } from './app.ts'
import { createChecker } from './checker.ts'

// tanpa WebGL, berkas yang dibongkar saat fungsi baru bangun jauh lebih sedikit
serverless.setGraphicsMode = false

const checker = await createChecker({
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
  checker,
  origin: process.env.WEB_ORIGIN ?? '*',
  // diisi Vercel sendiri; kiriman pengunjung ditimpa, jadi tidak bisa dipalsukan
  clientKey: (headers, address) => headers.get('x-real-ip') ?? address,
})

export default getRequestListener(app.fetch)
