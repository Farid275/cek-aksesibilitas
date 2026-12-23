import assert from 'node:assert/strict'
import { test } from 'node:test'
import { robotsAllow } from '../../server/robots.ts'

test('tanpa aturan berarti boleh', () => {
  assert.equal(robotsAllow('', '/'), true)
  assert.equal(robotsAllow('User-agent: *\nDisallow:', '/apa'), true)
})

test('aturan khusus CekAksesibilitas mengalahkan aturan umum', () => {
  const text = 'User-agent: *\nDisallow: /\n\nUser-agent: cekaksesibilitas\nDisallow: /admin'
  assert.equal(robotsAllow(text, '/'), true)
  assert.equal(robotsAllow(text, '/admin/x'), false)
})

test('aturan terpanjang menang, dan allow menang kalau seri', () => {
  const text = 'User-agent: *\nDisallow: /berita\nAllow: /berita/umum\nDisallow: /a\nAllow: /a'
  assert.equal(robotsAllow(text, '/berita/dalam'), false)
  assert.equal(robotsAllow(text, '/berita/umum/1'), true)
  assert.equal(robotsAllow(text, '/a'), true)
})

test('tanda bintang dan penutup dolar', () => {
  const text = 'User-agent: *\nDisallow: /*.pdf$\nDisallow: /*?cetak='
  assert.equal(robotsAllow(text, '/berkas/a.pdf'), false)
  assert.equal(robotsAllow(text, '/berkas/a.pdf?x=1'), true)
  assert.equal(robotsAllow(text, '/hal?cetak=1'), false)
})

test('beberapa user-agent berurutan berbagi aturan, komentar diabaikan', () => {
  const text = 'User-agent: Lain\nUser-agent: CekAksesibilitas # kami\nDisallow: / # semua'
  assert.equal(robotsAllow(text, '/'), false)
})
