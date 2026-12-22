import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createLimiter, createQueue } from '../../server/queue.ts'

const gate = () => {
  let open!: () => void
  const wait = new Promise<void>((done) => (open = done))
  return { wait, open }
}

test('pekerjaan bergiliran dan posisinya dikabarkan', async () => {
  const run = createQueue(1, 5)
  const first = gate()
  const log: string[] = []
  const a = run(async () => (await first.wait, log.push('a')))
  const b = run(async () => log.push('b'), (n) => log.push(`b menunggu ${n}`))
  const c = run(async () => log.push('c'), (n) => log.push(`c menunggu ${n}`))
  first.open()
  await Promise.all([a, b, c])
  assert.deepEqual(log, ['b menunggu 1', 'c menunggu 2', 'a', 'b', 'c menunggu 1', 'c'])
})

test('antrean penuh ditolak, dan kegagalan tidak menyumbat giliran berikutnya', async () => {
  const run = createQueue(1, 1)
  const first = gate()
  const a = run(async () => {
    await first.wait
    throw new Error('rusak')
  })
  const b = run(async () => 'jalan')
  await assert.rejects(run(async () => {}), { code: 'antrean-penuh' })
  first.open()
  await assert.rejects(a, /rusak/)
  assert.equal(await b, 'jalan')
})

test('pengunjung yang pergi keluar dari antrean tanpa sempat dijalankan', async () => {
  const run = createQueue(1, 5)
  const first = gate()
  const a = run(() => first.wait)
  const gone = new AbortController()
  let started = false
  const b = run(async () => void (started = true), undefined, gone.signal)
  gone.abort()
  await assert.rejects(b)
  first.open()
  await a
  assert.equal(started, false)
})

test('jatah per alamat pulih setelah jendelanya lewat', () => {
  let now = 0
  const allow = createLimiter(2, 1000, () => now)
  assert.deepEqual([allow('a'), allow('a'), allow('a'), allow('b')], [true, true, false, true])
  now = 1001
  assert.equal(allow('a'), true)
})
