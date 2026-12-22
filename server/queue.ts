import { CheckError } from './errors.ts'

/**
 * Antrean dengan jumlah pekerja terbatas. Satu browser yang membuka halaman bisa memakan ratusan MB,
 * jadi permintaan yang datang bersamaan harus bergiliran, bukan dijalankan sekaligus.
 */
export function createQueue(workers: number, maxWaiting: number) {
  let running = 0
  const waiting: { start: () => void; onMove: (position: number) => void }[] = []

  const next = () => {
    if (running >= workers) return
    const job = waiting.shift()
    if (!job) return
    running++
    job.start()
    waiting.forEach((w, i) => w.onMove(i + 1))
  }

  return function run<T>(
    task: () => Promise<T>,
    onMove: (position: number) => void = () => {},
    signal?: AbortSignal,
  ): Promise<T> {
    if (running >= workers && waiting.length >= maxWaiting) return Promise.reject(new CheckError('antrean-penuh'))
    return new Promise<T>((resolve, reject) => {
      const job = {
        onMove,
        start: () => {
          signal?.removeEventListener('abort', leave)
          task()
            .then(resolve, reject)
            .finally(() => {
              running--
              next()
            })
        },
      }
      // pengunjung yang menutup halaman tidak perlu ditunggu lagi
      const leave = () => {
        const at = waiting.indexOf(job)
        if (at < 0) return
        waiting.splice(at, 1)
        waiting.forEach((w, i) => w.onMove(i + 1))
        reject(new CheckError('gagal'))
      }
      if (signal?.aborted) return reject(new CheckError('gagal'))
      signal?.addEventListener('abort', leave)
      waiting.push(job)
      if (running >= workers) onMove(waiting.length)
      next()
    })
  }
}

/** Membatasi jumlah permintaan per alamat dalam satu jendela waktu. */
export function createLimiter(max: number, windowMs: number, now: () => number = Date.now) {
  const hits = new Map<string, number[]>()
  return function allow(key: string): boolean {
    const since = now() - windowMs
    if (hits.size > 5000) {
      for (const [k, times] of hits) if (times.at(-1)! <= since) hits.delete(k)
    }
    const recent = (hits.get(key) ?? []).filter((t) => t > since)
    const ok = recent.length < max
    if (ok) recent.push(now())
    hits.set(key, recent)
    return ok
  }
}
