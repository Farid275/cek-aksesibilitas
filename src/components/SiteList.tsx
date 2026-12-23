import { useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Link, useViewTransitionState } from 'react-router'
import type { SiteIndex, SiteSummary } from '../../shared/types.ts'
import { ruleText } from '../../shared/rules.ts'
import { FAILURES } from '../lib/failures.ts'
import { formatDate } from '../lib/format.ts'
import { ScoreScale } from './Marks.tsx'

const KINDS = [
  ['semua', 'Semua'],
  ['kampus', 'Kampus'],
  ['layanan', 'Layanan publik'],
] as const

export default function SiteList({ index }: { index: SiteIndex }) {
  const [kind, setKind] = useState<(typeof KINDS)[number][0]>('semua')
  const still = useReducedMotion()

  const shown = index.sites
    .filter((s) => kind === 'semua' || s.kind === kind)
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, 'id'))

  return (
    <section className="sites" id="situs" aria-labelledby="sites-title">
      <div className="sites-head">
        <h2 id="sites-title">{index.sites.length} situs yang kami pantau</h2>
        <p>
          Halaman depannya diperiksa setiap minggu, terakhir pada {formatDate(index.updatedAt)}. Skornya hanya berlaku
          untuk halaman itu, bukan seluruh situs.
        </p>
        <fieldset className="filter">
          <legend className="sr-only">Jenis situs</legend>
          {KINDS.map(([value, label]) => (
            <label key={value}>
              <input type="radio" name="jenis" checked={kind === value} onChange={() => setKind(value)} />
              {kind === value && <motion.span layoutId="filter" className="filter-mark" transition={SPRING} />}
              <span>{label}</span>
            </label>
          ))}
        </fieldset>
      </div>
      <ul className="rows">
        <AnimatePresence initial={false} mode="popLayout">
          {shown.map((site) => (
            <motion.li
              key={site.id}
              layout={still ? false : 'position'}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={SPRING}
            >
              <Row site={site} />
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      {index.failed.length > 0 && (
        <details className="failed">
          <summary>{index.failed.length} situs lain belum bisa diperiksa</summary>
          <ul>
            {index.failed.map((f) => (
              <li key={f.url}>
                <b>{f.name}</b> {FAILURES[f.code].short}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  )
}

const SPRING = { type: 'spring', stiffness: 260, damping: 32 } as const

function Row({ site }: { site: SiteSummary }) {
  const to = `/laporan/${site.id}`
  // hanya baris yang dibuka yang namanya berubah menjadi judul laporan
  const opening = useViewTransitionState(to)
  return (
    <Link to={to} className="row" viewTransition>
      <span className="row-name" style={opening ? { viewTransitionName: 'site-name' } : undefined}>
        {site.name}
      </span>
      <span className="row-host">{new URL(site.url).host.replace(/^www\./, '')}</span>
      <span className="row-top">
        {site.topRule ? ruleText(site.topRule).title : 'Tidak ada temuan'}
        {site.issueCount > 1 && ` dan ${site.issueCount - 1} lainnya`}
      </span>
      <ScoreScale value={site.score} />
      <span className="row-score" style={opening ? { viewTransitionName: 'site-score' } : undefined}>
        <span className="sr-only">Skor </span>
        {site.score}
      </span>
    </Link>
  )
}
