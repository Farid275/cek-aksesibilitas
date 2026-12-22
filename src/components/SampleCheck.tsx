import { useEffect, useMemo, useRef, useState } from 'react'
import { useInView } from 'motion/react'
import { Link } from 'react-router'
import { ruleText } from '../../shared/rules.ts'
import type { ReportData } from '../lib/data.ts'
import { formatDate, formatNumber } from '../lib/format.ts'
import { prefersStill } from '../lib/ring.ts'
import { IMPACT, Level, ScoreScale, Tally } from './Marks.tsx'
import PageShot, { tagOf } from './PageShot.tsx'

const HOLD = 3600

/** Laporan sungguhan yang diputar di beranda: cincin berpindah dari satu temuan ke temuan lain. */
export default function SampleCheck({ data }: { data: ReportData }) {
  const { report, site } = data
  const box = useRef<HTMLDivElement>(null)
  const inView = useInView(box, { amount: 0.35 })
  const [playing, setPlaying] = useState(() => !prefersStill())

  // yang diputar hanya temuan yang tampak di gambar; sisanya tetap bisa dipilih sendiri
  const spots = useMemo(
    () => report.issues.map((issue) => issue.nodes.find((n) => n.box) ?? issue.nodes[0] ?? null),
    [report],
  )
  const tour = useMemo(() => spots.flatMap((n, i) => (n?.box ? [i] : [])), [spots])
  const [at, setAt] = useState(tour[0] ?? 0)
  const running = playing && inView && tour.length > 1

  useEffect(() => {
    if (!running) return
    const timer = setTimeout(() => setAt(tour[(tour.indexOf(at) + 1) % tour.length]!), HOLD)
    return () => clearTimeout(timer)
  }, [running, at, tour])

  const node = spots[at] ?? null
  const issue = report.issues[at]
  return (
    <div ref={box} className="sample">
      <PageShot
        shot={report.shot}
        box={node?.box ?? null}
        label={node && issue ? { tag: tagOf(node.html), text: ruleText(issue.rule).title } : null}
        note={
          node && !node.box
            ? 'Temuan ini tidak terlihat di layar, tetapi tetap memengaruhi pengguna.'
            : `${report.host}, diperiksa ${formatDate(report.checkedAt)}`
        }
      />
      <div className="sample-side">
        <div className="sample-head">
          <div>
            <p>Contoh hasil</p>
            <h2>{site?.name ?? report.host}</h2>
          </div>
          <p className="sample-score">
            <span className="sr-only">Skor </span>
            {report.score}
            <span className="sr-only"> dari 100</span>
          </p>
        </div>
        <ScoreScale value={report.score} />
        <Tally report={report} />
        <ul className="sample-list">
          {report.issues.map((item, i) => (
            <li key={item.rule}>
              <button
                type="button"
                aria-pressed={i === at}
                data-ring
                onClick={() => {
                  setPlaying(false)
                  setAt(i)
                }}
              >
                <Level impact={item.impact} />
                <span>{ruleText(item.rule).title}</span>
                <span className="sample-count">
                  <span className="sr-only">{IMPACT[item.impact]}, </span>
                  {formatNumber(item.count)}
                  <span className="sr-only"> tempat</span>
                </span>
                {i === at && running && <i key={at} style={{ animationDuration: `${HOLD}ms` }} />}
              </button>
            </li>
          ))}
        </ul>
        <div className="sample-foot">
          {tour.length > 1 && (
            <button type="button" onClick={() => setPlaying(!playing)} data-ring>
              {playing ? 'Jeda' : 'Putar'}
            </button>
          )}
          <Link to={`/laporan/${report.id}`} viewTransition data-ring>
            Buka laporan lengkap
          </Link>
        </div>
      </div>
    </div>
  )
}
