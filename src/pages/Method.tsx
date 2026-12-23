import { WEIGHT } from '../../shared/score.ts'
import { usePageTitle } from '../components/Layout.tsx'

const WEIGHTS = [
  ['Menghalangi', WEIGHT.critical, 'Tombol tanpa nama, gambar tanpa teks pengganti'],
  ['Sangat menyulitkan', WEIGHT.serious, 'Teks pucat, tautan tanpa nama'],
  ['Menyulitkan', WEIGHT.moderate, 'Halaman yang tidak bisa diperbesar'],
  ['Mengganggu', WEIGHT.minor, 'Peran ARIA yang sudah usang'],
] as const

export default function Method() {
  usePageTitle('Cara menilai')
  return (
    <article className="method">
      <h1 tabIndex={-1}>Cara menilai, dan batasnya</h1>

      <section>
        <h2>Yang diperiksa</h2>
        <p>
          Halaman dibuka di browser sungguhan selebar 1280 piksel, lalu dicocokkan dengan aturan WCAG 2.2 tingkat A dan AA
          memakai axe-core. Setelah itu pemeriksa menekan Tab dari atas ke bawah dan mencatat setiap perhentian, lalu
          menyusun nama elemen menurut urutan yang akan diucapkan pembaca layar. Jendela sambutan ditutup dulu dengan Escape.
        </p>
      </section>

      <section>
        <h2>Dari mana skornya</h2>
        <p>
          Setiap aturan yang berlaku di halaman itu punya bobot sesuai dampaknya. Skor adalah bobot aturan yang terpenuhi,
          dibagi bobot semua aturan yang berlaku. Satu aturan dihitung sekali, berapa pun tempat pelanggarannya, supaya
          halaman panjang tidak dihukum karena isinya banyak.
        </p>
        <table>
          <thead>
            <tr>
              <th scope="col">Dampak</th>
              <th scope="col">Bobot</th>
              <th scope="col">Contoh</th>
            </tr>
          </thead>
          <tbody>
            {WEIGHTS.map(([name, weight, example]) => (
              <tr key={name}>
                <th scope="row">{name}</th>
                <td>{weight}</td>
                <td>{example}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section>
        <h2>Yang tidak bisa dinilai mesin</h2>
        <p>
          Mesin tahu sebuah gambar punya teks pengganti, tetapi tidak tahu apakah teksnya benar. Mesin tidak bisa menilai
          apakah formulirnya membingungkan atau bahasanya sulit. Isi di dalam bingkai sematan, halaman yang butuh login, dan
          tampilan HP juga belum diperiksa. Karena itu skor 100 berarti "tidak ada kesalahan yang terdeteksi", bukan
          "aksesibel".
        </p>
        <p>Urutan suara di laporan adalah perkiraan. NVDA, TalkBack, dan VoiceOver punya cara membaca yang sedikit berbeda.</p>
      </section>

      <section>
        <h2>Untuk pemilik situs</h2>
        <p>
          Pemeriksa hanya membuka halaman publik, mengikuti robots.txt, dan tidak mengakali pemblokiran. Untuk menolaknya,
          tambahkan dua baris ini di robots.txt situsmu.
        </p>
        <pre>
          <code>{'User-agent: CekAksesibilitas\nDisallow: /'}</code>
        </pre>
      </section>

      <section>
        <h2>Data pengunjung</h2>
        <p>
          Laporan dari alamat yang kamu masukkan hanya disimpan sementara di memori server, lalu hilang. Tidak ada akun,
          cookie, atau pelacak. Siapa pun yang punya tautan laporannya bisa membukanya selama masih tersimpan.
        </p>
      </section>
    </article>
  )
}
