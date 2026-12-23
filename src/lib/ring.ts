import { useEffect, useRef, type RefObject } from 'react'

const STIFFNESS = 190
const DAMPING = 24

interface Shape {
  x: number
  y: number
  w: number
  h: number
  r: number
}
const KEYS = ['x', 'y', 'w', 'h', 'r'] as const

export const prefersStill = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Lama loop tetap menyala setelah semuanya diam, untuk menangkap transisi CSS yang menyusul. */
const LINGER = 60

/**
 * Loop animasi yang tidur sendiri. `step` mengembalikan true selama masih ada yang bergerak;
 * setelah diam, tidak ada satu frame pun yang dihitung sampai `wake` dipanggil lagi.
 */
export function createLoop(step: (dt: number) => boolean) {
  let frame = 0
  let before = 0
  let idle = 0
  const tick = (now: number) => {
    // tab yang baru dibuka lagi tidak boleh menghasilkan satu langkah raksasa
    const dt = Math.min(Math.max(now - before, 0) / 1000, 1 / 30)
    before = now
    idle = step(dt) ? 0 : idle + 1
    frame = idle < LINGER ? requestAnimationFrame(tick) : 0
  }
  return {
    wake() {
      idle = 0
      if (frame) return
      before = performance.now()
      frame = requestAnimationFrame(tick)
    },
    stop() {
      cancelAnimationFrame(frame)
      frame = 0
    },
  }
}

/**
 * Menggerakkan cincin di dalam `within` ke elemen yang ditunjuk `getTarget`, dengan pegas.
 * Sasaran dibaca ulang setiap komponennya dirender atau ukurannya berubah.
 *
 * Yang dipegaskan bukan posisinya, melainkan SELISIHNYA terhadap sasaran. Selama sasarannya sama,
 * cincin menempel persis walau halaman digulir; pegas hanya bekerja saat sasarannya berganti.
 */
export function useRing(
  ring: RefObject<HTMLElement | null>,
  getTarget: () => Element | null,
  { gap = 6, within }: { gap?: number; within: RefObject<HTMLElement | null> },
) {
  const latest = useRef(getTarget)
  latest.current = getTarget
  const wake = useRef(() => {})

  useEffect(() => {
    const el = ring.current
    if (!el) return
    let target: Element | null = null
    let shown: Shape | null = null
    const offset: Shape = { x: 0, y: 0, w: 0, h: 0, r: 0 }
    const speed: Shape = { x: 0, y: 0, w: 0, h: 0, r: 0 }
    let radius = 0
    let last: Shape | null = null

    const measure = (t: Element): Shape => {
      const b = t.getBoundingClientRect()
      const base = within.current?.getBoundingClientRect()
      return {
        x: b.left - (base?.left ?? 0) - gap,
        y: b.top - (base?.top ?? 0) - gap,
        w: b.width + gap * 2,
        h: b.height + gap * 2,
        r: radius + gap,
      }
    }

    const loop = createLoop((dt) => {
      let next = latest.current()
      if (next && !next.isConnected) next = null
      if (next !== target) {
        const from = shown
        target = next
        if (target) {
          const { borderTopLeftRadius, height } = getComputedStyle(target)
          radius = Math.min(parseFloat(borderTopLeftRadius) || 4, (parseFloat(height) || 999) / 2 || 999)
          const to = measure(target)
          for (const k of KEYS) {
            offset[k] = from && !prefersStill() ? from[k] - to[k] : 0
            if (!from || prefersStill()) speed[k] = 0
          }
        }
        el.classList.toggle('is-shown', target !== null)
      }
      if (!target) {
        // muncul lagi langsung di tempat baru, tidak terbang dari tempat lama yang sudah lewat
        if (shown && getComputedStyle(el).opacity === '0') shown = null
        return false
      }

      const to = measure(target)
      const at = {} as Shape
      let moving = false
      for (const k of KEYS) {
        speed[k] += (-STIFFNESS * offset[k] - DAMPING * speed[k]) * dt
        offset[k] += speed[k] * dt
        if (Math.abs(offset[k]) < 0.05 && Math.abs(speed[k]) < 0.5) offset[k] = speed[k] = 0
        at[k] = to[k] + offset[k]
        if (offset[k] !== 0 || last?.[k] !== to[k]) moving = true
      }
      last = to
      shown = at
      if (!moving) return false
      el.style.transform = `translate3d(${at.x}px, ${at.y}px, 0)`
      el.style.width = `${Math.max(at.w, 0)}px`
      el.style.height = `${Math.max(at.h, 0)}px`
      el.style.borderRadius = `${Math.max(at.r, 0)}px`
      return true
    })
    wake.current = loop.wake
    const watch = new ResizeObserver(loop.wake)
    if (within.current) watch.observe(within.current)
    return () => {
      watch.disconnect()
      loop.stop()
    }
  }, [ring, gap, within])

  useEffect(() => wake.current())
}
