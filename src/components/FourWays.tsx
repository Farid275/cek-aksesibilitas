import { useEffect, useRef, useState } from 'react'
import { prefersStill, useRing } from '../lib/ring.ts'

const WAYS = [
  {
    id: 'rendah',
    title: 'Rina melihat samar.',
    text: 'Keterangan biaya yang pucat lenyap paling dulu, padahal itu yang perlu dibaca sebelum mendaftar.',
  },
  {
    id: 'keyboard',
    title: 'Dimas memakai keyboard.',
    text: 'Setiap Tab memindahkan cincinnya. Tombol Daftar terlewat, karena dibuat dari kotak biasa yang tidak dikenal keyboard.',
  },
  {
    id: 'warna',
    title: 'Bayu sulit membedakan merah dan hijau.',
    text: 'Berkas mana yang belum lengkap? Tandanya hanya warna, dan baginya ketiga titik itu tampak sama.',
  },
  {
    id: 'netra',
    title: 'Sari mendengarkan halaman ini.',
    text: 'Pengumuman penting ada di dalam gambar, jadi yang terdengar hanya nama berkasnya. Tombol cari terdengar sebagai "tombol", tanpa penjelasan.',
  },
] as const

type Way = (typeof WAYS)[number]['id']

const HEARD = [
  ['tautan', 'Beranda'],
  ['tautan', 'Biaya'],
  ['tautan', 'Kontak'],
  ['tombol', ''],
  ['gambar', 'IMG_2291.jpg'],
  ['judul', 'Pendaftaran mahasiswa baru'],
  ['teks', 'KTP, Ijazah, Pasfoto'],
  ['teks', 'Daftar'],
] as const

export default function FourWays() {
  const [active, setActive] = useState(0)
  const steps = useRef<HTMLOListElement>(null)

  useEffect(() => {
    const seen = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.step))
      },
      { rootMargin: '-50% 0px -50% 0px' },
    )
    for (const li of steps.current?.children ?? []) seen.observe(li)
    return () => seen.disconnect()
  }, [])

  return (
    <section className="ways" data-dark aria-labelledby="ways-title">
      <h2 id="ways-title">Satu halaman, empat orang yang kesulitan memakainya</h2>
      <div className="ways-grid">
        <div className="ways-stage" aria-hidden="true">
          <Specimen way={WAYS[active]!.id} />
        </div>
        <ol ref={steps} className="ways-steps">
          {WAYS.map((way, i) => (
            <li key={way.id} data-step={i} className={i === active ? 'is-active' : ''}>
              <div>
                <h3>{way.title}</h3>
                <p>{way.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

/** Halaman kampus rekaan, sengaja dibuat dengan kesalahan yang sering ditemukan. */
function Specimen({ way }: { way: Way }) {
  const page = useRef<HTMLDivElement>(null)
  const ring = useRef<HTMLDivElement>(null)
  const [stop, setStop] = useState(-1)

  // satu putaran lalu berhenti: gerakan tanpa akhir justru mengganggu sebagian orang
  useEffect(() => {
    if (way !== 'keyboard') return setStop(-1)
    const last = (page.current?.querySelectorAll('[data-stop]').length ?? 0) - 1
    if (prefersStill()) return setStop(last)
    let at = 0
    setStop(at)
    const timer = setInterval(() => {
      if (at >= last) clearInterval(timer)
      else setStop(++at)
    }, 850)
    return () => clearInterval(timer)
  }, [way])

  useRing(ring, () => page.current?.querySelectorAll('[data-stop]')[stop] ?? null, { gap: 4, within: page })

  return (
    <div ref={page} className={`specimen is-${way}`}>
      <svg width="0" height="0" className="sr-only">
        <filter id="deutan" colorInterpolationFilters="linearRGB">
          <feColorMatrix values=".367 .861 -.228 0 0  .280 .673 .047 0 0  -.012 .043 .969 0 0  0 0 0 1 0" />
        </filter>
      </svg>
      <p className="specimen-address">
        <span>kampus-contoh.ac.id</span>
      </p>
      <div className="specimen-page">
        <div className="specimen-nav">
          <b>Kampus Contoh</b>
          <span data-stop>Beranda</span>
          <span data-stop>Biaya</span>
          <span data-stop>Kontak</span>
          <span className="specimen-search" data-stop>
            <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="8.5" cy="8.5" r="5.5" />
              <path d="m13 13 4.5 4.5" />
            </svg>
          </span>
        </div>
        <div className="specimen-banner">
          <span>Pendaftaran ditutup</span>
          <strong>7 Agustus</strong>
        </div>
        <p className="specimen-title">Pendaftaran mahasiswa baru</p>
        <div className="specimen-files">
          <span className="ok">KTP</span>
          <span className="missing">Ijazah</span>
          <span className="ok">Pasfoto</span>
        </div>
        <p className="specimen-note">Biaya pendaftaran Rp350.000 tidak dapat dikembalikan.</p>
        <span className="specimen-button">Daftar</span>
      </div>
      <ul className="specimen-heard">
        {HEARD.map(([role, name], i) => (
          <li key={i} style={{ transitionDelay: way === 'netra' ? `${250 + i * 90}ms` : '0ms' }}>
            <span>{role}</span> {name || <i>tanpa nama</i>}
          </li>
        ))}
      </ul>
      <div ref={ring} className="ring" />
    </div>
  )
}
