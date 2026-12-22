/// <reference lib="dom" />
// Fungsi di berkas ini dikirim ke halaman yang diperiksa dan jalan di sana, jadi masing-masing
// harus berdiri sendiri: tidak boleh memakai apa pun dari luar badan fungsinya.

import type { Box, Impact, Issue, Spoken, TabStop } from '../shared/types.ts'

interface Frame {
  width: number
  height: number
}

/* eslint-disable @typescript-eslint/no-explicit-any */
declare const axe: any

/**
 * Menggulir sampai bawah lalu kembali, supaya gambar yang dimuat belakangan ikut terambil. Sambil
 * lewat, elemen yang terlihat dicatat untuk `keepRevealed`.
 */
export async function scrollThrough(limit: number) {
  const seen = new Set<Element>()
  ;(window as any).__cekAksesSeen = seen
  for (let y = 0; y < Math.min(document.documentElement.scrollHeight, limit); y += 450) {
    window.scrollTo({ top: y, behavior: 'instant' })
    await new Promise((done) => setTimeout(done, 170))
    for (const el of document.querySelectorAll('body *')) {
      const r = el.getBoundingClientRect()
      if (r.height > 30 && r.bottom > 0 && r.top < innerHeight && getComputedStyle(el).opacity !== '0') seen.add(el)
    }
  }
  window.scrollTo({ top: 0, behavior: 'instant' })
}

/**
 * Sebagian situs menyembunyikan lagi isinya begitu pengunjung kembali ke atas. Yang tadi terlihat
 * dibuat tetap terlihat; korsel dikecualikan karena salindianya memang bergantian.
 */
export function keepRevealed() {
  for (const el of (window as any).__cekAksesSeen as Set<HTMLElement>) {
    if (!el.isConnected || getComputedStyle(el).opacity !== '0') continue
    if (el.closest('[class*="slide" i], [class*="swiper" i], [class*="carousel" i]')) continue
    el.style.setProperty('opacity', '1', 'important')
    el.style.setProperty('transform', 'none', 'important')
    el.style.setProperty('transition', 'none', 'important')
  }
}

/** Menjalankan axe-core dan meringkas hasilnya. */
export async function inspect(frame: Frame) {
  const boxOf = (el: Element | undefined): Box | null => {
    if (!el?.getBoundingClientRect) return null
    const r = el.getBoundingClientRect()
    const x = r.left + scrollX
    const y = r.top + scrollY
    if (r.width < 1 || r.height < 1 || y >= frame.height || x >= frame.width || x + r.width <= 0 || y + r.height <= 0) {
      return null
    }
    const left = Math.max(x, 0)
    const top = Math.max(y, 0)
    const pct = (value: number, of: number) => Math.round((value / of) * 10000) / 100
    return {
      x: pct(left, frame.width),
      y: pct(top, frame.height),
      w: pct(Math.min(x + r.width, frame.width) - left, frame.width),
      h: pct(Math.min(y + r.height, frame.height) - top, frame.height),
    }
  }

  const impactOf = new Map<string, Impact>(axe._audit.rules.map((r: any) => [r.id, r.impact ?? 'moderate']))
  const result = await axe.run(document, {
    // hanya aturan WCAG tingkat A dan AA; saran "praktik baik" tidak ikut menurunkan skor
    runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
    rules: { 'target-size': { enabled: true } },
    resultTypes: ['violations', 'incomplete', 'passes'],
    elementRef: true,
    iframes: false,
  })

  const order: Impact[] = ['critical', 'serious', 'moderate', 'minor']
  const issues: Issue[] = result.violations
    .map((v: any) => ({
      rule: v.id,
      impact: impactOf.get(v.id) ?? v.impact,
      count: v.nodes.length,
      nodes: v.nodes
        .map((n: any) => ({
          html: n.html.replace(/\s+/g, ' ').slice(0, 260),
          selector: [n.target].flat(3).join(' '),
          box: boxOf(n.element),
        }))
        // yang terlihat di gambar didahulukan
        .sort((a: any, b: any) => Number(!a.box) - Number(!b.box))
        .slice(0, 6),
    }))
    .sort((a: Issue, b: Issue) => order.indexOf(a.impact) - order.indexOf(b.impact) || b.count - a.count)

  return {
    version: axe.version as string,
    issues,
    passed: result.passes.map((p: any) => impactOf.get(p.id) ?? 'moderate') as Impact[],
    review: result.incomplete.map((p: any) => ({ rule: p.id as string, count: p.nodes.length as number })),
  }
}

/** Menyiapkan penghitung nama aksesibel, lalu mengembalikan fokus ke awal halaman. */
export function startReading() {
  const w = window as any
  axe.setup(document.documentElement)
  w.__cekAkses = {
    last: null,
    seen: new Set(),
    describe(el: Element) {
      let name = ''
      let role = ''
      try {
        name = axe.commons.text.accessibleText(el)
        role = axe.commons.aria.getRole(el) ?? ''
      } catch {
        // elemen yang baru muncul belum dikenal axe
        name = el.getAttribute('aria-label') ?? el.textContent ?? ''
      }
      return { name: name.replace(/\s+/g, ' ').trim().slice(0, 120), role: role || el.tagName.toLowerCase() }
    },
  }
  ;(document.activeElement as HTMLElement | null)?.blur?.()
  window.scrollTo({ top: 0, behavior: 'instant' })
}

/** Membaca elemen yang sedang mendapat fokus setelah Tab ditekan. */
export function readTabStop(frame: Frame): TabStop | 'same' | 'end' {
  const state = (window as any).__cekAkses
  let el = document.activeElement
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement
  if (!el || el === document.body || el === document.documentElement) return 'end'
  if (el === state.last) return 'same'
  if (state.seen.has(el)) return 'end'
  state.last = el
  state.seen.add(el)

  // elemen yang menempel di layar tidak ikut bergeser saat halaman digulir
  let fixed = false
  for (let p: Element | null = el; p; p = p.parentElement) {
    if (getComputedStyle(p).position === 'fixed') fixed = true
  }
  const r = el.getBoundingClientRect()
  const x = Math.max(r.left + (fixed ? 0 : scrollX), 0)
  const y = Math.max(r.top + (fixed ? 0 : scrollY), 0)
  const pct = (value: number, of: number) => Math.round((value / of) * 10000) / 100
  const visible = r.width > 1 && r.height > 1 && y < frame.height && x < frame.width && r.right > 0
  return {
    ...state.describe(el),
    box: visible
      ? {
          x: pct(x, frame.width),
          y: pct(y, frame.height),
          w: pct(Math.min(r.width, frame.width - x), frame.width),
          h: pct(Math.min(r.height, frame.height - y), frame.height),
        }
      : null,
  }
}

/** Menyusun apa yang akan diucapkan pembaca layar, dari atas ke bawah. */
export function transcribe(max: number): { spoken: Spoken[]; total: number } {
  const { describe } = (window as any).__cekAkses
  const spokenRoles = new Set([
    'heading', 'link', 'button', 'img', 'image', 'textbox', 'searchbox', 'combobox', 'listbox', 'checkbox', 'radio',
    'switch', 'slider', 'tab', 'menuitem', 'navigation', 'main', 'search', 'form',
  ]) // prettier-ignore
  // isi elemen ini sudah ikut terucap sebagai namanya
  const closed = new Set(['link', 'button', 'tab', 'menuitem', 'img', 'image'])
  const spoken: Spoken[] = []
  let total = 0

  const walk = (el: Element) => {
    let hidden = false
    try {
      hidden = !axe.commons.dom.isVisibleToScreenReaders(el)
    } catch {
      return
    }
    if (hidden) {
      // display:none menutup seluruh isinya, visibility:hidden belum tentu
      if (el.getAttribute('aria-hidden') === 'true' || getComputedStyle(el).display === 'none') return
    } else {
      const { role, name } = describe(el)
      if (spokenRoles.has(role)) {
        total++
        if (spoken.length < max) {
          const level = role === 'heading' ? Number(el.getAttribute('aria-level') ?? el.tagName[1]) || 2 : undefined
          // penanda wilayah hanya menyebut nama buatannya, bukan seluruh isinya
          const region = ['navigation', 'main', 'search', 'form'].includes(role)
          spoken.push({ role, name: region ? (el.getAttribute('aria-label') ?? '') : name, ...(level && { level }) })
        }
        if (closed.has(role)) return
      }
    }
    for (const child of (el.shadowRoot ?? el).children) walk(child)
  }
  walk(document.body)
  axe.teardown()
  return { spoken, total }
}
