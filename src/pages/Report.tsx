import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { animate, motion } from 'motion/react'
import { Link, useLoaderData } from 'react-router'
import { ruleText } from '../../shared/rules.ts'
import IssueList, { type Spot } from '../components/IssueList.tsx'
import { usePageTitle } from '../components/Layout.tsx'
import { ScoreScale, Tally } from '../components/Marks.tsx'
import PageShot, { tagOf } from '../components/PageShot.tsx'
import TabPath from '../components/TabPath.tsx'
import Transcript from '../components/Transcript.tsx'
import type { ReportData } from '../lib/data.ts'
import { formatDate, formatNumber, roleName } from '../lib/format.ts'
import { prefersStill } from '../lib/ring.ts'

const TABS = [
  ['masalah', 'Masalah'],
  ['keyboard', 'Keyboard'],
  ['suara', 'Suara'],
] as const
type Tab = (typeof TABS)[number][0]

export default function ReportPage() {
  const { report } = useLoaderData<ReportData>()
  // laporan lain berarti keadaan baru: masalah terbuka, perhentian Tab, dan suara dimulai lagi
  return <Content key={report.id} />
}

function Content() {
  const { report, site } = useLoaderData<ReportData>()
  const [tab, setTab] = useState<Tab>('masalah')
  const [spot, setSpot] = useState<Spot>({ issue: 0, node: 0 })
  const [stop, setStop] = useState(0)
  const name = site?.name ?? report.host
  usePageTitle(`${name}, skor ${report.score}`)

  const moveStop = useCallback((n: number) => setStop(n), [])
  const issue = report.issues[spot.issue]
  const node = issue?.nodes[spot.node]
  const box = tab === 'masalah' ? (node?.box ?? null) : tab === 'keyboard' ? (report.tabStops[stop]?.box ?? null) : null
  const note =
    tab === 'suara'
      ? 'Halaman yang sama, seperti yang dilihat mata.'
      : tab === 'masalah' && issue && node && !node.box
        ? report.shot.cut
          ? 'Bagian ini tidak terlihat, atau berada di bawah batas gambar.'
          : 'Bagian ini tidak terlihat di layar, tetapi tetap memengaruhi pengguna.'
        : `Gambar diambil ${formatDate(report.checkedAt)} di layar selebar 1280 piksel.`

  const stopped = report.tabStops[stop]
  const label =
    tab === 'masalah' && issue && node
      ? { tag: tagOf(node.html), text: ruleText(issue.rule).title }
      : tab === 'keyboard' && stopped
        ? { tag: String(stop + 1), text: stopped.name || `${roleName(stopped.role)} tanpa nama` }
        : null
  const address = report.url.replace(/^https?:\/\//, '').replace(/\/?#?$/, '')
  return (
    <article className="report">
      <header className="report-head">
        <div>
          <h1 tabIndex={-1} style={{ viewTransitionName: 'site-name' }}>
            {name}
          </h1>
          <p>
            <a href={report.url} rel="noreferrer">
              {address}
            </a>{' '}
            diperiksa {formatDate(report.checkedAt)}
          </p>
        </div>
        <div className="report-score">
          <Score value={report.score} />
          <ScoreScale value={report.score} />
        </div>
        <Tally report={report} />
      </header>

      <Tabs tab={tab} onTab={setTab} />
      <div className="report-grid">
        <div role="tabpanel" id="panel" aria-labelledby={`tab-${tab}`} className="report-panel">
          <h2 className="sr-only">{TABS.find(([id]) => id === tab)![1]}</h2>
          {tab === 'masalah' &&
            (report.issues.length > 0 ? (
              <IssueList issues={report.issues} spot={spot} onSpot={setSpot} />
            ) : (
              <p className="lead">Semua aturan otomatis terpenuhi. Langkah berikutnya: minta orang sungguhan mencobanya.</p>
            ))}
          {tab === 'keyboard' && <TabPath report={report} at={stop} onMove={moveStop} />}
          {tab === 'suara' && <Transcript report={report} />}
        </div>
        <PageShot shot={report.shot} box={box} note={note} label={label} address={address} />
      </div>

      <section className="after" aria-labelledby="after-title">
        <h2 id="after-title">Yang belum bisa dipastikan mesin</h2>
        {report.review.length > 0 ? (
          <>
            <p>Bagian ini perlu dilihat langsung oleh manusia, jadi tidak ikut menurunkan skor.</p>
            <ul>
              {report.review.map((r) => (
                <li key={r.rule}>
                  {ruleText(r.rule).title} <span>di {formatNumber(r.count)} tempat</span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p>
            Apakah teks penggantinya masuk akal, urutannya logis, dan bahasanya mudah dipahami tetap harus dinilai manusia.
          </p>
        )}
        {site && <History points={site.history} />}
        <p>
          <Link to="/metode" viewTransition>
            Lihat cara skor dihitung
          </Link>
        </p>
      </section>
    </article>
  )
}

function Score({ value }: { value: number }) {
  const digits = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (prefersStill()) return
    const count = animate(0, value, {
      duration: 1.5,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (n) => {
        if (digits.current) digits.current.textContent = String(Math.round(n))
      },
    })
    return () => count.stop()
  }, [value])
  return (
    <p className="score" style={{ viewTransitionName: 'site-score' }}>
      <span className="sr-only">Skor {value} dari 100</span>
      <span ref={digits} aria-hidden="true">
        {value}
      </span>
      <small aria-hidden="true"> dari 100</small>
    </p>
  )
}

function Tabs({ tab, onTab }: { tab: Tab; onTab: (t: Tab) => void }) {
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const now = TABS.findIndex(([id]) => id === tab)
    const next = { ArrowRight: now + 1, ArrowLeft: now - 1, Home: 0, End: TABS.length - 1 }[e.key]
    if (next === undefined) return
    e.preventDefault()
    const [id] = TABS[(next + TABS.length) % TABS.length]!
    onTab(id)
    document.getElementById(`tab-${id}`)?.focus()
  }
  return (
    <div className="tabs" role="tablist" aria-label="Isi laporan" onKeyDown={onKey}>
      {TABS.map(([id, label]) => (
        <button
          key={id}
          id={`tab-${id}`}
          type="button"
          role="tab"
          aria-selected={tab === id}
          aria-controls="panel"
          tabIndex={tab === id ? 0 : -1}
          onClick={() => onTab(id)}
        >
          {label}
          {tab === id && <motion.i layoutId="tab-line" transition={{ type: 'spring', stiffness: 300, damping: 32 }} />}
        </button>
      ))}
    </div>
  )
}

function History({ points }: { points: { at: string; score: number }[] }) {
  if (points.length < 2) {
    return <p>Riwayat skor mulai dicatat {formatDate(points[0]?.at ?? new Date().toISOString())} dan bertambah setiap kali situsnya diperiksa ulang.</p>
  }
  const low = Math.max(0, Math.min(...points.map((p) => p.score)) - 5)
  const xy = points.map((p, i) => [(i / (points.length - 1)) * 600, 100 - ((p.score - low) / (100 - low)) * 100] as const)
  const first = points[0]!
  const last = points.at(-1)!
  return (
    <figure className="history">
      <svg viewBox="-6 -6 612 112" role="img" aria-label={`Skor dari ${first.score} menjadi ${last.score}`}>
        <motion.polyline
          points={xy.map((p) => p.join(',')).join(' ')}
          initial={{ pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
        />
        <circle cx={xy.at(-1)![0]} cy={xy.at(-1)![1]} r="5" />
      </svg>
      <figcaption>
        {first.score} pada {formatDate(first.at)}, {last.score} pada {formatDate(last.at)}
      </figcaption>
    </figure>
  )
}
