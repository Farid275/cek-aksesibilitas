import { useEffect } from 'react'
import { Link, NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router'
import FocusRing from './FocusRing.tsx'

export default function Layout() {
  const { pathname } = useLocation()

  // berpindah halaman tanpa muat ulang tidak diumumkan browser; fokus dipindah ke judul barunya
  useEffect(() => {
    if (!history.state?.idx) return
    document.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true })
  }, [pathname])

  return (
    <>
      <a className="skip" href="#isi">
        Langsung ke isi
      </a>
      <header className="top">
        <Link to="/" className="brand" viewTransition data-ring>
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
            <rect x="1.5" y="1.5" width="21" height="21" rx="7" />
            <path d="m7.4 12.4 3.2 3.2 6.2-7" />
          </svg>
          Cek Akses
        </Link>
        <nav aria-label="Utama">
          <Link to="/#situs" viewTransition data-ring>
            Situs
          </Link>
          <NavLink to="/metode" viewTransition data-ring>
            Cara menilai
          </NavLink>
        </nav>
      </header>
      <main id="isi" tabIndex={-1}>
        <Outlet />
      </main>
      <footer className="bottom">
        <p>
          Dibuat oleh{' '}
          <a href="https://github.com/Farid275" data-ring>
            Farid Akbar
          </a>
        </p>
        <p>Mesin otomatis hanya menemukan sebagian masalah. Skor tinggi bukan jaminan.</p>
      </footer>
      <FocusRing />
      {/* semua kunjungan langsung berkunci `default`; tanpa ini posisi gulirnya tertukar antarhalaman */}
      <ScrollRestoration getKey={({ key, pathname }) => (key === 'default' ? pathname : key)} />
    </>
  )
}

export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = title ? `${title} | Cek Akses` : 'Cek Akses: bisakah semua orang memakai situs ini?'
  }, [title])
}
