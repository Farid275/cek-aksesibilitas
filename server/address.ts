import { lookup } from 'node:dns/promises'
import { BlockList, isIP } from 'node:net'
import { CheckError } from './errors.ts'

// Jaringan yang tidak boleh disentuh pemeriksa: komputer sendiri, jaringan lokal, metadata cloud,
// dan rentang khusus lain yang tidak pernah dipakai situs publik.
const blocked = new BlockList()
for (const [net, bits] of [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.0.2.0', 24],
  ['192.88.99.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['198.51.100.0', 24],
  ['203.0.113.0', 24],
  ['224.0.0.0', 4],
  ['240.0.0.0', 4],
] as const) {
  blocked.addSubnet(net, bits, 'ipv4')
}

// IPv6 dibalik: hanya alamat unicast global (2000::/3) yang boleh, kecuali terowongan ke IPv4.
const globalV6 = new BlockList()
globalV6.addSubnet('2000::', 3, 'ipv6')
const tunnelV6 = new BlockList()
tunnelV6.addSubnet('2001::', 23, 'ipv6')
tunnelV6.addSubnet('2001:db8::', 32, 'ipv6')
tunnelV6.addSubnet('2002::', 16, 'ipv6')

export function isPublicIp(ip: string): boolean {
  const family = isIP(ip)
  if (family === 4) return !blocked.check(ip, 'ipv4')
  if (family === 6) return globalV6.check(ip, 'ipv6') && !tunnelV6.check(ip, 'ipv6')
  return false
}

/** Merapikan ketikan pengguna menjadi alamat lengkap, atau melempar galat yang bisa dijelaskan. */
export function parseTarget(input: string): URL {
  const text = input.trim()
  if (!text || text.length > 2000 || /\s/.test(text)) throw new CheckError('alamat-salah')
  let url: URL
  try {
    url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(text) ? text : `https://${text}`)
  } catch {
    throw new CheckError('alamat-salah')
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new CheckError('alamat-salah')
  if (url.username || url.password) throw new CheckError('alamat-salah')
  const host = url.hostname.replace(/^\[|\]$/g, '')
  if (isIP(host) ? !isPublicIp(host) : /(^|\.)(localhost|local|internal|lan)\.?$/i.test(host)) {
    throw new CheckError('alamat-internal')
  }
  if (!isIP(host) && !host.includes('.')) throw new CheckError('alamat-salah')
  if (url.port) throw new CheckError('alamat-salah')
  url.hash = ''
  return url
}

/**
 * Mencari IP sebuah host dan memastikan SEMUA jawabannya publik. Pemanggil harus menyambung ke IP
 * yang dikembalikan, bukan ke nama host-nya; kalau tidak, DNS bisa memberi jawaban lain.
 */
export async function resolvePublic(host: string): Promise<string> {
  const name = host.replace(/^\[|\]$/g, '')
  let ips: string[]
  if (isIP(name)) ips = [name]
  else {
    try {
      ips = (await lookup(name, { all: true })).map((a) => a.address)
    } catch {
      throw new CheckError('tidak-ditemukan')
    }
  }
  if (ips.length === 0) throw new CheckError('tidak-ditemukan')
  if (!ips.every(isPublicIp)) throw new CheckError('alamat-internal')
  return ips.find((ip) => isIP(ip) === 4) ?? ips[0]!
}
