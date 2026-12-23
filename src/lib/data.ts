import type { CheckEvent, FailCode, Report, SiteIndex } from '../../shared/types.ts'

const API = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')
const DATA = `${import.meta.env.BASE_URL}data/`

/** Laporan dari pemeriksaan barusan; disimpan supaya tidak perlu diambil ulang dari server. */
const recent = new Map<string, Report>()

/**
 * Laporan terakhir juga dititipkan ke tab ini supaya tetap terbuka saat halaman dimuat ulang:
 * server hanya mengingatnya di memori, dan memori itu bisa hilang kapan saja.
 */
const KEPT = 'laporan-terakhir'

function keepReport(report: Report) {
  recent.set(report.id, report)
  try {
    sessionStorage.setItem(KEPT, JSON.stringify(report))
  } catch {
    // penyimpanan penuh atau dimatikan; laporannya tetap ada di memori
  }
}

function keptReport(id: string): Report | null {
  try {
    const report: Report | null = JSON.parse(sessionStorage.getItem(KEPT) ?? 'null')
    return report?.id === id ? report : null
  } catch {
    return null
  }
}

async function getJson<T>(url: string): Promise<T> {
  const reply = await fetch(url)
  // hosting statis bisa menjawab berkas yang tidak ada dengan halaman HTML
  if (!reply.ok || !reply.headers.get('content-type')?.includes('json')) throw new Error(`Tidak ada: ${url}`)
  return reply.json()
}

let index: Promise<SiteIndex> | null = null
export function loadIndex(): Promise<SiteIndex> {
  index ??= getJson<SiteIndex>(`${DATA}situs.json`).catch((error) => {
    index = null
    throw error
  })
  return index
}

export interface ReportData {
  report: Report
  site: SiteIndex['sites'][number] | null
}

export async function loadReport(id: string): Promise<ReportData> {
  const saved = recent.get(id) ?? keptReport(id)
  if (saved) return { report: saved, site: null }
  if (id.startsWith('u-')) return { report: await getJson<Report>(`${API}/api/laporan/${id}`), site: null }
  const [report, { sites }] = await Promise.all([getJson<Report>(`${DATA}laporan/${id}.json`), loadIndex()])
  report.shot.src = import.meta.env.BASE_URL + report.shot.src
  return { report, site: sites.find((s) => s.id === id) ?? null }
}

export interface HomeData {
  index: SiteIndex
  sample: ReportData | null
}

/** Situs yang laporannya diputar di beranda. */
const SAMPLE = 'kai'

export async function loadHome(): Promise<HomeData> {
  const [index, sample] = await Promise.all([loadIndex(), loadReport(SAMPLE).catch(() => null)])
  return { index, sample }
}

export type CheckFailure = FailCode | 'server-mati'

/** Memulai pemeriksaan. Mengembalikan fungsi untuk membatalkannya. */
export function startCheck(
  url: string,
  on: { step: (e: Extract<CheckEvent, { type: 'step' }>) => void; done: (id: string) => void; fail: (code: CheckFailure) => void },
) {
  const source = new EventSource(`${API}/api/periksa?url=${encodeURIComponent(url)}`)
  source.onmessage = (message) => {
    const event: CheckEvent = JSON.parse(message.data)
    if (event.type === 'step') return on.step(event)
    source.close()
    if (event.type === 'fail') return on.fail(event.code)
    keepReport(event.report)
    on.done(event.report.id)
  }
  // EventSource menyambung ulang sendiri; di sini itu berarti memeriksa dua kali, jadi ditutup
  source.onerror = () => {
    source.close()
    on.fail('server-mati')
  }
  return () => source.close()
}
