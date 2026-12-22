import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isPublicIp, parseTarget, resolvePublic } from '../../server/address.ts'

const code = (expected: string) => (error: { code?: string }) => error.code === expected

test('alamat tanpa protokol dianggap https dan tanda pagar dibuang', () => {
  assert.equal(parseTarget('  kampus.ac.id/daftar#syarat ').href, 'https://kampus.ac.id/daftar')
  assert.equal(parseTarget('http://kampus.ac.id').href, 'http://kampus.ac.id/')
})

test('ketikan yang bukan alamat ditolak', () => {
  for (const bad of ['', 'halo', 'dua kata.id', 'ftp://kampus.ac.id', 'file:///etc/passwd', 'javascript:alert(1)', 'https://a:b@kampus.ac.id', 'kampus.ac.id:8080']) {
    assert.throws(() => parseTarget(bad), code('alamat-salah'), bad)
  }
})

test('alamat internal ditolak dalam segala bentuk penulisannya', () => {
  for (const bad of [
    'localhost', 'app.localhost', 'printer.local', 'http://127.0.0.1', 'http://2130706433', 'http://0x7f.1', 'http://0177.0.0.1',
    'http://10.1.2.3', 'http://172.20.0.1', 'http://192.168.1.1', 'http://169.254.169.254/latest', 'http://[::1]', 'http://[::ffff:127.0.0.1]',
    'http://[fd00::1]', 'http://[fe80::1]', 'http://[2002:7f00:1::]',
  ]) {
    assert.throws(() => parseTarget(bad), code('alamat-internal'), bad)
  }
})

test('alamat IP publik boleh', () => {
  for (const ip of ['8.8.8.8', '172.32.0.1', '2606:4700::1111']) assert.equal(isPublicIp(ip), true, ip)
  for (const ip of ['100.64.0.1', '198.18.0.1', '::', '2001:db8::1', 'bukan-ip']) assert.equal(isPublicIp(ip), false, ip)
})

test('nama yang mengarah ke komputer sendiri ditolak setelah DNS dijawab', async () => {
  await assert.rejects(resolvePublic('localhost'), code('alamat-internal'))
})
