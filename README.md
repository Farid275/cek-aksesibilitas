# Cek Aksesibilitas

Tempel alamat halaman web, lalu lihat siapa yang kesulitan memakainya, di bagian mana, dan cara memperbaikinya. Penjelasannya dalam bahasa Indonesia, tanpa istilah WCAG yang membingungkan.

![Beranda Cek Aksesibilitas](docs/screenshot.png)

Pemeriksa aksesibilitas yang ada umumnya berbahasa Inggris dan menampilkan daftar pelanggaran. Cek Aksesibilitas menunjukkan akibatnya bagi orang yang memakai halaman itu:

- **Masalah.** Setiap temuan ditandai di gambar halamannya, disertai siapa yang terdampak, kode aslinya, dan contoh perbaikan.
- **Keyboard.** Memutar ulang jalur tombol Tab, perhentian demi perhentian, termasuk yang tidak punya nama.
- **Suara.** Menyusun teks menurut urutan yang akan diucapkan pembaca layar, dan bisa didengarkan.

Halaman depan sejumlah kampus dan layanan publik Indonesia juga dipantau tiap minggu sebagai contoh.

![Laporan sebuah halaman, dengan masalah yang ditandai di gambarnya](docs/laporan.png)

## Menjalankan

Butuh Node 22.18 atau lebih baru.

```bash
npm install
npx playwright install --only-shell chromium
npm run dev
```

Buka http://localhost:5177.

| Perintah | Kegunaan |
| --- | --- |
| `npm test` | tes unit dan tes mesin pemeriksa di browser sungguhan |
| `npm run test:e2e` | tes seluruh alur di ukuran desktop dan HP |
| `npm run pantau` | memeriksa ulang semua situs contoh; `npm run pantau -- ugm bps` untuk sebagian |
| `npm run build` | cek tipe lalu membangun web statis ke `dist` |

## Cara kerjanya

```
web (React, statis)  ──SSE──  server (Hono)  ──  Chromium  ──  proxy penyaring  ──  situs
```

Server membuka halaman di Chromium, menggulirnya sampai bawah, memotretnya, menjalankan [axe-core](https://github.com/dequelabs/axe-core), menekan Tab berulang kali, lalu membaca susunan isinya. Setiap tahap dikirim ke web lewat server-sent events.

### Keputusan yang perlu diketahui

**Pengunjung bisa menyuruh server membuka alamat apa pun.** Tanpa penjagaan, orang bisa memakainya untuk membaca jaringan internal. Memeriksa alamat di awal saja tidak cukup, karena halaman bisa mengalihkan ke alamat lain, memuat gambar dari jaringan dalam, atau mengganti catatan DNS-nya. Jadi semua lalu lintas browser lewat [proxy lokal](server/proxy.ts) yang mencari alamat IP, memastikan IP itu publik, lalu menyambung ke IP yang sama. Tesnya memakai halaman yang sengaja mencoba menembus penjagaan ini.

**Situs ini harus lolos ujiannya sendiri.** Tes ujung ke ujung menjalankan axe-core pada halaman beranda, laporan, cara menilai, dan halaman hilang. Satu pelanggaran saja membuat tes gagal.

**Animasi mengikuti isinya.** Cincin di gambar halaman menunjuk elemen yang sedang dibahas, lalu berhenti dihitung begitu sampai. Semua gerakan dikurangi kalau pengunjung memintanya di pengaturan perangkat.

**Laporan pengunjung tidak disimpan permanen.** Hasil hanya ada di memori server dan di tab yang memeriksanya, jadi tautan laporannya bisa berhenti berfungsi untuk orang lain.

## Batasannya

- Mesin otomatis hanya menemukan sebagian masalah. Skor 100 berarti tidak ada temuan otomatis, bukan bukti bahwa halamannya mudah dipakai semua orang.
- Yang diperiksa satu halaman pada layar selebar 1280 piksel, tanpa masuk akun.
- Urutan yang terdengar adalah perkiraan. Tiap pembaca layar bisa mengucapkannya sedikit berbeda.
- Situs yang menolak browser otomatis atau melarang lewat robots.txt tidak diperiksa.

## Menayangkan

Web dan servernya terpisah.

1. **Server.** Impor repositori ini di Vercel (paket Hobby cukup). [`scripts/vercel.ts`](scripts/vercel.ts) membungkus server menjadi satu fungsi beserta Chromium-nya; asal alamat webnya diatur di berkas itu. Untuk penyedia yang menjalankan kontainer, pakai `Dockerfile` atau `render.yaml` dan isi `WEB_ORIGIN`.
2. **Web.** Di GitHub, pilih *GitHub Actions* sebagai sumber Pages, lalu buat variabel repositori `API_URL` berisi alamat server. Alur `tayang.yml` membangun web setiap ada perubahan di `main` dan memantau ulang situs contoh setiap Senin.

| Variabel server | Isi |
| --- | --- |
| `PORT` | port server, bawaan 8787 |
| `WEB_ORIGIN` | asal web yang boleh memanggil server, bawaan semua |
| `WORKERS` | jumlah pemeriksaan bersamaan, bawaan 1 |
| `PROXY_HOPS` | jumlah proxy di depan server, untuk mengenali alamat pengunjung |
| `CHROMIUM_SANDBOX` | isi `0` hanya di dalam kontainer |

Kalau server sedang mati, web tetap bisa dibuka dan laporan situs contoh tetap terbaca.
