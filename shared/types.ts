// Bentuk data yang dipakai bersama oleh server, skrip pemantau, dan tampilan.

export type Impact = 'critical' | 'serious' | 'moderate' | 'minor'

/** Posisi elemen dalam persen terhadap gambar halaman, supaya tetap pas di ukuran layar apa pun. */
export interface Box {
  x: number
  y: number
  w: number
  h: number
}

export interface IssueNode {
  html: string
  selector: string
  /** null kalau elemennya tidak terlihat atau berada di bawah batas gambar */
  box: Box | null
}

export interface Issue {
  rule: string
  impact: Impact
  /** jumlah semua elemen yang bermasalah; `nodes` hanya memuat beberapa di antaranya */
  count: number
  nodes: IssueNode[]
}

/** Satu perhentian saat menekan Tab berulang kali. */
export interface TabStop {
  role: string
  name: string
  box: Box | null
}

/** Satu hal yang diucapkan pembaca layar, sesuai urutan di halaman. */
export interface Spoken {
  role: string
  name: string
  level?: number
}

export interface Shot {
  src: string
  width: number
  height: number
  /** benar kalau halaman lebih panjang daripada gambarnya */
  cut: boolean
}

export interface Report {
  id: string
  url: string
  host: string
  title: string
  checkedAt: string
  engine: string
  score: number
  passed: number
  issues: Issue[]
  /** aturan yang tidak bisa diputuskan mesin dan perlu dilihat manusia */
  review: { rule: string; count: number }[]
  tabStops: TabStop[]
  /** benar kalau halaman masih punya elemen lain setelah batas penelusuran */
  tabCut: boolean
  spoken: Spoken[]
  spokenTotal: number
  shot: Shot
}

/** Ringkasan satu situs contoh di beranda. */
export interface SiteSummary {
  id: string
  name: string
  kind: 'kampus' | 'layanan'
  url: string
  score: number
  checkedAt: string
  issueCount: number
  topRule: string | null
  /** satu titik per pemeriksaan mingguan, terlama lebih dulu */
  history: { at: string; score: number }[]
}

export interface SiteIndex {
  updatedAt: string
  sites: SiteSummary[]
  /** situs dalam daftar yang tidak bisa diperiksa, beserta alasannya */
  failed: { name: string; url: string; code: FailCode }[]
  /** aturan yang paling banyak dilanggar, dihitung per situs */
  common: { rule: string; sites: number }[]
}

export type FailCode =
  | 'alamat-salah'
  | 'alamat-internal'
  | 'tidak-ditemukan'
  | 'dilarang-robots'
  | 'diblokir'
  | 'bukan-halaman'
  | 'terlalu-lama'
  | 'terlalu-sering'
  | 'antrean-penuh'
  | 'gagal'

export type Step = 'antre' | 'buka' | 'gambar' | 'aturan' | 'keyboard' | 'suara'

export type CheckEvent =
  | { type: 'step'; step: Step; position?: number }
  | { type: 'done'; report: Report }
  | { type: 'fail'; code: FailCode }
