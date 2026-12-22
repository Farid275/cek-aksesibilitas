import { motion } from 'motion/react'
import type { Impact, Report } from '../../shared/types.ts'
import { formatNumber } from '../lib/format.ts'

export const IMPACT: Record<Impact, string> = {
  critical: 'Menghalangi',
  serious: 'Sangat menyulitkan',
  moderate: 'Menyulitkan',
  minor: 'Mengganggu',
}
const LEVEL: Record<Impact, number> = { critical: 4, serious: 3, moderate: 2, minor: 1 }

/** Tingkat keparahan sebagai jumlah batang, supaya terbaca tanpa bergantung pada warna. */
export function Level({ impact }: { impact: Impact }) {
  return (
    <span className="level" aria-hidden="true">
      {[1, 2, 3, 4].map((n) => (
        <i key={n} className={n <= LEVEL[impact] ? 'is-on' : ''} />
      ))}
    </span>
  )
}

const PATHS = {
  baik: 'm5.8 10.4 2.9 2.9 5.6-6.2',
  salah: 'm6.8 6.8 6.4 6.4m0-6.4-6.4 6.4',
  tanya: 'M7.7 8a2.4 2.4 0 1 1 3.4 2.2c-.8.4-1.1.9-1.1 1.6m0 2.4v.1',
}

export function Mark({ kind }: { kind: keyof typeof PATHS }) {
  return (
    <svg className={`mark is-${kind}`} viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
      <circle cx="10" cy="10" r="9" />
      <path d={PATHS[kind]} />
    </svg>
  )
}

/** Penggaris 0 sampai 100; goresannya terisi sampai skor halaman. */
export function ScoreScale({ value }: { value: number }) {
  return (
    <span className="scale" aria-hidden="true">
      <motion.span
        initial={{ clipPath: 'inset(0 100% 0 0)' }}
        whileInView={{ clipPath: `inset(0 ${100 - value}% 0 0)` }}
        viewport={{ once: true }}
        transition={{ duration: 1.3, ease: [0.16, 1, 0.3, 1] }}
      />
    </span>
  )
}

/** Tiga hitungan yang merangkum satu pemeriksaan. */
export function Tally({ report }: { report: Report }) {
  const places = report.issues.reduce((sum, i) => sum + i.count, 0)
  return (
    <ul className="tally">
      <li>
        <Mark kind="salah" />
        {report.issues.length > 0 ? (
          <span>
            <b>{report.issues.length}</b> jenis masalah di {formatNumber(places)} tempat
          </span>
        ) : (
          <span>Tidak ada masalah yang ditemukan mesin</span>
        )}
      </li>
      <li>
        <Mark kind="baik" />
        <span>
          <b>{report.passed}</b> aturan terpenuhi
        </span>
      </li>
      {report.review.length > 0 && (
        <li>
          <Mark kind="tanya" />
          <span>
            <b>{report.review.length}</b> perlu dilihat manusia
          </span>
        </li>
      )}
    </ul>
  )
}
