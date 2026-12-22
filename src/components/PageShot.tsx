import { useEffect, useLayoutEffect, useRef } from 'react'
import type { Box, Shot } from '../../shared/types.ts'
import { prefersStill, useRing } from '../lib/ring.ts'

export interface SpotLabel {
  tag: string
  text: string
}

export const tagOf = (html: string) => /^<([\w-]+)/.exec(html)?.[1] ?? 'elemen'

/**
 * Gambar halaman di balik jendela tetap. Kamera bergeser ke elemen yang sedang dibahas, lalu
 * cincin meluncur dan membentuk diri mengelilinginya.
 */
export default function PageShot(props: {
  shot: Shot
  box: Box | null
  note: string
  label?: SpotLabel | null
  /** alamat halaman, ditulis di bilah atas gambar */
  address?: string
}) {
  const { shot, box, note, label, address } = props
  const view = useRef<HTMLDivElement>(null)
  const film = useRef<HTMLDivElement>(null)
  const spot = useRef<HTMLElement>(null)
  const ring = useRef<HTMLDivElement>(null)
  const tip = useRef<HTMLDivElement>(null)
  const camera = useRef({ y: 0, speed: 0, goal: 0 })

  useLayoutEffect(() => {
    const move = () => {
      if (!box || !view.current || !film.current) return
      const height = film.current.offsetHeight
      const window = view.current.offsetHeight
      const middle = ((box.y + box.h / 2) / 100) * height
      camera.current.goal = Math.max(0, Math.min(middle - window * 0.45, height - window))
    }
    move()
    const watch = new ResizeObserver(move)
    if (film.current) watch.observe(film.current)
    if (view.current) watch.observe(view.current)
    return () => watch.disconnect()
  }, [box])

  useEffect(() => {
    let frame = 0
    let before = performance.now()
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      const dt = Math.min((now - before) / 1000, 1 / 30)
      before = now
      const c = camera.current
      if (prefersStill()) c.y = c.goal
      else {
        // peredam kritis: kamera berhenti tanpa memantul, hanya cincinnya yang lentur
        c.speed += ((c.goal - c.y) * 90 - c.speed * 19) * dt
        c.y += c.speed * dt
      }
      if (film.current) film.current.style.transform = `translate3d(0, ${-c.y}px, 0)`
      if (tip.current && ring.current && view.current) {
        // label ikut cincin, pindah ke atasnya kalau di bawah tidak muat, dan tidak keluar dari gambar
        const r = ring.current.getBoundingClientRect()
        const v = view.current.getBoundingClientRect()
        const { offsetWidth: w, offsetHeight: h } = tip.current
        const below = r.bottom - v.top + 10
        const x = Math.max(10, Math.min(r.left - v.left, v.width - w - 10))
        const y = below + h > v.height - 10 ? Math.max(10, r.top - v.top - h - 10) : below
        tip.current.style.transform = `translate3d(${x}px, ${y}px, 0)`
      }
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [])

  useRing(ring, () => (box ? spot.current : null), { gap: 5, within: view })

  return (
    <figure className="shot">
      {address && (
        <p className="shot-address" aria-hidden="true">
          <span>{address}</span>
        </p>
      )}
      <div ref={view} className="shot-view">
        <div ref={film} className="shot-film">
          <img src={shot.src} width={shot.width} height={shot.height} alt="" decoding="async" />
          {box && (
            <i
              ref={spot}
              key={`${box.x},${box.y},${box.w},${box.h}`}
              style={{ left: `${box.x}%`, top: `${box.y}%`, width: `${box.w}%`, height: `${box.h}%` }}
            />
          )}
        </div>
        <div ref={ring} className="ring is-local is-marker" />
        {box && label && (
          <div ref={tip} className="shot-tip" aria-hidden="true">
            <code>{label.tag}</code> {label.text}
          </div>
        )}
      </div>
      <figcaption>{note}</figcaption>
    </figure>
  )
}
