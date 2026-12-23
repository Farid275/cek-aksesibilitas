import { createServer, request as httpRequest } from 'node:http'
import { connect, createServer as createDoor, type AddressInfo, type Socket } from 'node:net'
import type { Readable } from 'node:stream'
import { resolvePublic } from './address.ts'

/**
 * Proxy kecil yang menjadi satu-satunya jalan keluar browser pemeriksa.
 *
 * Memeriksa alamat yang diketik pengguna saja tidak cukup: halaman bisa mengalihkan ke jaringan
 * internal, memuat gambar dari sana, atau mengganti jawaban DNS setelah diperiksa. Karena semua
 * sambungan lewat sini dan proxy menyambung ke IP yang baru saja diperiksa, ketiganya tertutup.
 */
export interface GuardOptions {
  resolve?: (host: string) => Promise<string>
  ports?: (port: number) => boolean
  /** batas data per sambungan, supaya berkas raksasa tidak menghabiskan memori */
  maxBytes?: number
}

export async function startGuard({
  resolve = resolvePublic,
  ports = (port) => port === 80 || port === 443,
  maxBytes = 40 * 1024 * 1024,
}: GuardOptions = {}) {
  const sockets = new Set<Socket>()

  const limit = (stream: Readable) => {
    let seen = 0
    stream.on('data', (chunk: Buffer) => {
      seen += chunk.length
      if (seen > maxBytes) stream.destroy()
    })
  }

  // http:// biasa
  const server = createServer(async (req, res) => {
    const deny = () => {
      if (!res.headersSent) res.writeHead(403)
      res.end()
    }
    try {
      const url = new URL(req.url ?? '')
      const port = Number(url.port || 80)
      if (url.protocol !== 'http:' || !ports(port)) return deny()
      const ip = await resolve(url.hostname)
      const headers = { ...req.headers }
      delete headers['proxy-connection']
      const upstream = httpRequest(
        { host: ip, port, method: req.method, path: url.pathname + url.search, headers },
        (reply) => {
          limit(reply)
          res.writeHead(reply.statusCode ?? 502, reply.headers)
          reply.pipe(res)
          reply.on('error', () => res.destroy())
        },
      )
      upstream.on('error', deny)
      res.on('close', () => upstream.destroy())
      req.pipe(upstream)
    } catch {
      deny()
    }
  })

  // https:// lewat CONNECT
  server.on('connect', async (req, client: Socket, head) => {
    client.on('error', () => client.destroy())
    try {
      const target = new URL(`http://${req.url}`)
      // URL membuang port 80, jadi port dibaca dari teks aslinya
      const port = Number(/:(\d+)$/.exec(req.url ?? '')?.[1])
      if (!ports(port)) throw new Error('port')
      const ip = await resolve(target.hostname)
      const upstream = connect(port, ip)
      sockets.add(upstream)
      limit(upstream)
      upstream.on('connect', () => {
        client.write('HTTP/1.1 200 Connection Established\r\n\r\n')
        upstream.write(head)
        upstream.pipe(client)
        client.pipe(upstream)
      })
      upstream.on('error', () => client.destroy())
      upstream.on('close', () => {
        sockets.delete(upstream)
        client.destroy()
      })
      client.on('close', () => upstream.destroy())
    } catch {
      client.end('HTTP/1.1 403 Forbidden\r\n\r\n')
    }
  })

  server.on('connection', (socket) => {
    sockets.add(socket)
    socket.on('close', () => sockets.delete(socket))
  })

  // Pintunya soket biasa, bukan server.listen: Vercel mengambil alih http.Server.listen untuk
  // mencari server utama, sehingga proxy ini akan menunggu selamanya di sana.
  const door = createDoor((socket) => void server.emit('connection', socket))
  await new Promise<void>((done) => door.listen(0, '127.0.0.1', done))
  return {
    url: `http://127.0.0.1:${(door.address() as AddressInfo).port}`,
    close: () =>
      new Promise<void>((done) => {
        for (const socket of sockets) socket.destroy()
        door.close(() => done())
      }),
  }
}
