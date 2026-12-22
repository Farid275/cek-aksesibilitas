import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import type { Step } from '../../shared/types.ts'
import AddressForm from '../components/AddressForm.tsx'
import { usePageTitle } from '../components/Layout.tsx'
import { startCheck, type CheckFailure } from '../lib/data.ts'
import { FAILURES } from '../lib/failures.ts'
import { useRing } from '../lib/ring.ts'

const STEPS: { id: Exclude<Step, 'antre'>; label: string }[] = [
  { id: 'buka', label: 'Membuka halamannya' },
  { id: 'gambar', label: 'Mengambil gambar halaman' },
  { id: 'aturan', label: 'Mencocokkan dengan aturan WCAG' },
  { id: 'keyboard', label: 'Menekan Tab dari atas ke bawah' },
  { id: 'suara', label: 'Menyusun urutan yang terdengar' },
]

export default function Check() {
  const [params] = useSearchParams()
  const url = params.get('url') ?? ''
  const [attempt, setAttempt] = useState(0)
  // kunci baru membuang seluruh keadaan lama saat alamatnya berganti atau dicoba ulang
  return <Progress key={`${url}#${attempt}`} url={url} onRetry={() => setAttempt((n) => n + 1)} />
}

function Progress({ url, onRetry }: { url: string; onRetry: () => void }) {
  const navigate = useNavigate()
  const [step, setStep] = useState<Step | null>(null)
  const [position, setPosition] = useState(0)
  const [failure, setFailure] = useState<CheckFailure | null>(null)
  const [slow, setSlow] = useState(false)
  const host = url.replace(/^https?:\/\//i, '').replace(/\/$/, '')
  usePageTitle(failure ? FAILURES[failure].title : `Memeriksa ${host}`)

  useEffect(() => {
    // server gratis tidur saat sepi; tanpa penjelasan, jeda bangunnya terasa seperti rusak
    const timer = setTimeout(() => setSlow(true), 4000)
    const stop = startCheck(url, {
      step: (e) => {
        setStep(e.step)
        setPosition(e.position ?? 0)
      },
      done: (id) => navigate(`/laporan/${id}`, { replace: true, viewTransition: true }),
      fail: setFailure,
    })
    return () => {
      clearTimeout(timer)
      stop()
    }
  }, [url, navigate])

  if (failure) {
    const { title, text, retry } = FAILURES[failure]
    return (
      <section className="plain">
        <p className="plain-host">{host}</p>
        <h1 tabIndex={-1} ref={(el) => el?.focus({ preventScroll: true })}>
          {title}
        </h1>
        <p>{text}</p>
        {retry && (
          <button type="button" className="button" onClick={onRetry} data-ring>
            Coba lagi
          </button>
        )}
        <h2>Periksa alamat lain</h2>
        <AddressForm />
        <p>
          Atau <Link to="/#situs">buka laporan situs yang sudah diperiksa</Link>.
        </p>
      </section>
    )
  }

  const at = STEPS.findIndex((s) => s.id === step)
  const status =
    step === 'antre'
      ? `Menunggu giliran, ada ${position} di antrean`
      : step === null
        ? slow
          ? 'Server pemeriksa sedang bangun. Biasanya kurang dari satu menit.'
          : 'Menghubungi pemeriksa'
        : STEPS[at]!.label

  return (
    <section className="checking">
      <div>
        <p className="checking-label">Memeriksa</p>
        <h1 tabIndex={-1} style={{ viewTransitionName: 'site-name' }}>
          {host}
        </h1>
        <div className="checking-bar" aria-hidden="true">
          <motion.i initial={{ scaleX: 0 }} animate={{ scaleX: Math.max(at + 0.5, 0.06) / STEPS.length }} transition={{ type: 'spring', stiffness: 60, damping: 20 }} />
        </div>
        <ol className="checking-steps">
          {STEPS.map((item, i) => (
            <li key={item.id} className={i < at ? 'is-done' : i === at ? 'is-now' : ''}>
              <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
                <circle cx="10" cy="10" r="8.5" />
                <motion.path
                  d="m5.8 10.4 2.9 2.9 5.6-6.2"
                  initial={false}
                  animate={{ pathLength: i < at ? 1 : 0, opacity: i < at ? 1 : 0 }}
                  transition={{ duration: 0.4 }}
                />
              </svg>
              {item.label}
              {i < at && <span className="sr-only">, selesai</span>}
            </li>
          ))}
        </ol>
        <p className={at < 0 ? 'checking-status' : 'checking-status sr-only'} role="status">
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={status}
              initial={{ opacity: 0, filter: 'blur(6px)' }}
              animate={{ opacity: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, filter: 'blur(6px)' }}
              transition={{ duration: 0.28 }}
            >
              {status}
            </motion.span>
          </AnimatePresence>
        </p>
      </div>
      <Sketch host={host} />
    </section>
  )
}

/** Kerangka halaman kosong yang dijelajahi cincin selama menunggu. */
function Sketch({ host }: { host: string }) {
  const page = useRef<HTMLDivElement>(null)
  const ring = useRef<HTMLDivElement>(null)
  const at = useRef(0)
  useEffect(() => {
    const timer = setInterval(() => at.current++, 900)
    return () => clearInterval(timer)
  }, [])
  useRing(
    ring,
    () => {
      const parts = page.current?.querySelectorAll('i')
      return parts?.[at.current % parts.length] ?? null
    },
    { within: page },
  )
  return (
    <div ref={page} className="sketch" aria-hidden="true">
      <p className="shot-address">
        <span>{host}</span>
      </p>
      <i className="s-brand" />
      <i className="s-link" />
      <i className="s-link" />
      <i className="s-round" />
      <i className="s-title" />
      <i className="s-text" />
      <i className="s-button" />
      <i className="s-image" />
      <i className="s-card" />
      <i className="s-card" />
      <i className="s-card" />
      <div ref={ring} className="ring is-local" />
    </div>
  )
}
