// Situs kecil untuk tes, dibuka lewat nama rekaan `situs.test` supaya jalur proxy ikut teruji.
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { parseTarget, resolvePublic } from '../../server/address.ts'
import type { CheckerOptions } from '../../server/checker.ts'

export async function startSite(port = 0) {
  const hits: string[] = []
  const server = createServer(async (req, res) => {
    const path = new URL(req.url!, 'http://x').pathname
    hits.push(path)
    const page = /^\/(rusak|rapi)$/.exec(path)?.[1]
    if (page) {
      res.setHeader('content-type', 'text/html; charset=utf-8')
      return res.end(await readFile(new URL(`${page}.html`, import.meta.url)))
    }
    if (path === '/robots.txt') return res.setHeader('content-type', 'text/plain').end('User-agent: *\nDisallow: /rahasia')
    if (path === '/logo.svg') {
      return res
        .setHeader('content-type', 'image/svg+xml')
        .end('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="80"><rect width="200" height="80" fill="#246"/></svg>')
    }
    if (path === '/ke-dalam') return res.writeHead(302, { location: 'http://169.254.169.254/latest/meta-data/' }).end()
    if (path === '/tolak') return res.writeHead(403, { 'content-type': 'text/html' }).end('<h1>Forbidden</h1>')
    if (path === '/berkas') return res.setHeader('content-type', 'application/pdf').end('%PDF-1.4')
    if (path === '/menyusup') {
      // halaman jahat: mencoba menyentuh layanan di komputer pemeriksa lewat gambar dan fetch
      const self = `http://127.0.0.1:${(server.address() as AddressInfo).port}/bocor`
      return res
        .setHeader('content-type', 'text/html')
        .end(`<html lang="id"><title>x</title><p>isi</p><img alt="" src="${self}?a"><script>fetch("${self}?b",{mode:"no-cors"}).catch(()=>{})</script></html>`)
    }
    res.writeHead(404, { 'content-type': 'text/html' }).end('<h1>404</h1>')
  })
  await new Promise<void>((done) => server.listen(port, '127.0.0.1', done))
  const at = (server.address() as AddressInfo).port
  return {
    hits,
    url: (path: string) => `http://situs.test:${at}${path}`,
    close: () => new Promise((done) => server.close(done)),
  }
}

/** Hanya `situs.test` yang dilonggarkan. Semua alamat lain tetap melewati penjaga yang sebenarnya. */
export const testAccess = {
  parse: (input: string) => (input.startsWith('http://situs.test:') ? new URL(input) : parseTarget(input)),
  resolve: async (host: string) => (host === 'situs.test' ? '127.0.0.1' : resolvePublic(host)),
  guard: { ports: () => true },
} satisfies CheckerOptions
