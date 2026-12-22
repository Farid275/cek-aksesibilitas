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

/**
 * Menggerakkan cincin ke elemen yang ditunjuk `getTarget`, dengan pegas.
 *
 * Yang dipegaskan bukan posisinya, melainkan SELISIHNYA terhadap sasaran. Selama sasarannya sama,
 * cincin menempel persis walau halaman digulir; pegas hanya bekerja saat sasarannya berganti.
 */
export function useRing(
  ring: RefObject<HTMLElement | null>,
  getTarget: () => Element | null,
  { gap = 6, within }: { gap?: number; within?: RefObject<HTMLElement | null> } = {},
) {
  const latest = useRef(getTarget)
  latest.current = getTarget

  useEffect(() => {
    const el = ring.current
    if (!el) return
    let target: Element | null = null
    let shown: Shape | null = null
    const offset: Shape = { x: 0, y: 0, w: 0, h: 0, r: 0 }
    const speed: Shape = { x: 0, y: 0, w: 0, h: 0, r: 0 }
    let radius = 0
    let before = performance.now()
    let frame = 0

    const measure = (t: Element): Shape => {
      const b = t.getBoundingClientRect()
      const base = within?.current?.getBoundingClientRect()
      return {
        x: b.left - (base?.left ?? 0) - gap,
        y: b.top - (base?.top ?? 0) - gap,
        w: b.width + gap * 2,
        h: b.height + gap * 2,
        r: radius + gap,
      }
    }

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      // tab yang baru dibuka lagi tidak boleh menghasilkan satu langkah raksasa
      const dt = Math.min((now - before) / 1000, 1 / 30)
      before = now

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
        el.classList.toggle('is-light', !!target?.closest('[data-dark]'))
      }
      if (!target) {
        // muncul lagi langsung di tempat baru, tidak terbang dari tempat lama yang sudah lewat
        if (shown && getComputedStyle(el).opacity === '0') shown = null
        return
      }

      const to = measure(target)
      const at = {} as Shape
      for (const k of KEYS) {
        speed[k] += (-STIFFNESS * offset[k] - DAMPING * speed[k]) * dt
        offset[k] += speed[k] * dt
        if (Math.abs(offset[k]) < 0.05 && Math.abs(speed[k]) < 0.5) offset[k] = speed[k] = 0
        at[k] = to[k] + offset[k]
      }
      shown = at
      el.style.transform = `translate3d(${at.x}px, ${at.y}px, 0)`
      el.style.width = `${Math.max(at.w, 0)}px`
      el.style.height = `${Math.max(at.h, 0)}px`
      el.style.borderRadius = `${Math.max(at.r, 0)}px`
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [ring, gap, within])
}
