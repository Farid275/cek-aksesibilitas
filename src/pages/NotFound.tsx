import { Link } from 'react-router'
import { usePageTitle } from '../components/Layout.tsx'

export default function NotFound() {
  usePageTitle('Halaman tidak ditemukan')
  return (
    <section className="plain">
      <h1 tabIndex={-1}>Halaman ini tidak ada</h1>
      <p>Laporan dari pemeriksaan sendiri hanya disimpan sementara. Kalau laporanmu sudah hilang, periksa ulang alamatnya.</p>
      <Link className="button" to="/" viewTransition data-ring>
        Kembali ke beranda
      </Link>
    </section>
  )
}
