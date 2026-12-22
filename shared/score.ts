import type { Impact } from './types.ts'

/** Bobot tiap aturan mengikuti seberapa berat dampaknya bagi pengguna. */
export const WEIGHT: Record<Impact, number> = { critical: 10, serious: 7, moderate: 3, minor: 1 }

/**
 * Skor = bobot aturan yang lolos dibagi bobot semua aturan yang berlaku di halaman itu.
 * Satu aturan dihitung sekali, tidak peduli berapa elemen yang melanggarnya: halaman panjang
 * tidak dihukum hanya karena isinya banyak.
 */
export function scoreOf(passed: Impact[], failed: Impact[]): number {
  const sum = (list: Impact[]) => list.reduce((total, impact) => total + WEIGHT[impact], 0)
  const good = sum(passed)
  const all = good + sum(failed)
  if (all === 0) return 0
  const score = Math.round((good / all) * 100)
  // 100 hanya untuk halaman yang benar-benar tanpa temuan
  return failed.length > 0 ? Math.min(score, 99) : score
}
