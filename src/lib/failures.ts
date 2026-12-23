import type { CheckFailure } from './data.ts'

/** Alasan sebuah halaman tidak bisa diperiksa, beserta langkah berikutnya. */
export const FAILURES: Record<CheckFailure, { title: string; text: string; short: string; retry: boolean }> = {
  'alamat-salah': {
    title: 'Alamatnya belum benar',
    text: 'Tulis alamat lengkap sebuah halaman, misalnya kampus.ac.id/pendaftaran, tanpa nomor port atau kata sandi.',
    short: 'alamatnya tidak benar',
    retry: false,
  },
  'alamat-internal': {
    title: 'Alamat ini bukan situs publik',
    text: 'Alamat jaringan lokal seperti localhost atau 192.168.x.x ditolak demi keamanan.',
    short: 'bukan situs publik',
    retry: false,
  },
  'tidak-ditemukan': {
    title: 'Halamannya tidak ditemukan',
    text: 'Periksa lagi ejaan alamatnya, lalu coba buka di browser.',
    short: 'halamannya tidak ditemukan',
    retry: false,
  },
  'dilarang-robots': {
    title: 'Pemilik situs tidak mengizinkan pemeriksaan otomatis',
    text: 'Larangan itu tertulis di robots.txt situsnya, dan kami mengikutinya.',
    short: 'melarang pemeriksaan otomatis',
    retry: false,
  },
  diblokir: {
    title: 'Situs ini menolak pemeriksa otomatis',
    text: 'Halamannya mungkin terbuka normal di browsermu, tetapi sistem keamanannya memblokir pengunjung otomatis. Kami tidak mencoba mengakalinya.',
    short: 'memblokir pengunjung otomatis',
    retry: false,
  },
  'bukan-halaman': {
    title: 'Alamat ini bukan halaman web',
    text: 'Isinya berkas seperti PDF atau gambar. Masukkan alamat halaman yang memuatnya.',
    short: 'isinya bukan halaman web',
    retry: false,
  },
  'terlalu-lama': {
    title: 'Halamannya terlalu lama dibuka',
    text: 'Setelah lebih dari satu menit, halamannya belum selesai diperiksa. Situsnya mungkin sedang sibuk.',
    short: 'terlalu lama dibuka',
    retry: true,
  },
  'terlalu-sering': {
    title: 'Jatah pemeriksaanmu habis untuk jam ini',
    text: 'Setiap orang dibatasi 20 pemeriksaan per jam supaya semua kebagian. Coba lagi nanti.',
    short: 'jatah pemeriksaan habis',
    retry: false,
  },
  'antrean-penuh': {
    title: 'Antreannya penuh',
    text: 'Banyak orang sedang memeriksa bersamaan. Tunggu sekitar satu menit, lalu coba lagi.',
    short: 'antrean penuh',
    retry: true,
  },
  gagal: {
    title: 'Halamannya gagal dibuka',
    text: 'Sambungan ke situsnya terputus. Pastikan situsnya bisa dibuka di browser, lalu coba lagi.',
    short: 'sambungannya terputus',
    retry: true,
  },
  'server-mati': {
    title: 'Pemeriksanya sedang tidak aktif',
    text: 'Server pemeriksa tidak menjawab. Laporan situs yang sudah dicek tetap bisa dibuka.',
    short: 'server tidak menjawab',
    retry: true,
  },
}
