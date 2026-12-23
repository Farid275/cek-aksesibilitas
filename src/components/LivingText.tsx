import { useEffect, useRef } from 'react'
import { prefersStill } from '../lib/ring.ts'

const REST = 330
const NEAR = 720

/**
 * Judul yang hurufnya menebal di dekat kursor. Saat pertama tampil, tiap huruf berubah dari tipis
 * dan sulit dibaca menjadi jelas, sesuai isi situs ini. Pembaca layar menerima satu kalimat utuh.
 */
export default function LivingText({ lines, spoken }: { lines: string[]; spoken: string }) {
  const box = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const el = box.current
    if (!el || prefersStill()) return
    const letters = [...el.querySelectorAll<HTMLElement>('.letter')].map((node) => ({ node, w: 200 }))
    const pointer = { x: -9999, y: -9999 }
    const started = performance.now()
    let frame = 0

    const tick = (now: number) => {
      const size = parseFloat(getComputedStyle(el).fontSize)
      const reach = size * 1.7
      // baca semua posisi dulu, baru tulis, supaya browser tidak menghitung tata letak berulang kali
      const goals = letters.map(({ node }, i) => {
        if (now - started < 120 + i * 26) return 200
        const b = node.getBoundingClientRect()
        const d = Math.hypot(pointer.x - (b.left + b.width / 2), (pointer.y - (b.top + b.height / 2)) * 1.15)
        return REST + (NEAR - REST) * Math.exp(-((d / reach) ** 2))
      })
      let moving = now - started < 2600
      letters.forEach((letter, i) => {
        const gap = goals[i]! - letter.w
        if (Math.abs(gap) < 0.6) return
        moving = true
        letter.w += gap * 0.11
        letter.node.style.fontWeight = letter.w.toFixed(1)
      })
      frame = moving ? requestAnimationFrame(tick) : 0
    }
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(tick)
    }
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      // kursor yang jauh dari judul tidak perlu menghitung apa pun
      const b = el.getBoundingClientRect()
      const far = 160
      const near = e.clientX > b.left - far && e.clientX < b.right + far && e.clientY > b.top - far && e.clientY < b.bottom + far
      if (!near) {
        if (pointer.x !== -9999) onLeave()
        return
      }
      pointer.x = e.clientX
      pointer.y = e.clientY
      wake()
    }
    const onLeave = () => {
      pointer.x = pointer.y = -9999
      wake()
    }
    wake()
    addEventListener('pointermove', onMove, { passive: true })
    document.documentElement.addEventListener('pointerleave', onLeave)
    return () => {
      cancelAnimationFrame(frame)
      removeEventListener('pointermove', onMove)
      document.documentElement.removeEventListener('pointerleave', onLeave)
    }
  }, [])

  return (
    <>
      <span className="sr-only">{spoken}</span>
      <span ref={box} aria-hidden="true">
        {lines.map((line) => (
          <span className="line" key={line}>
            {[...line].map((char, i) =>
              char === ' ' ? ' ' : (
                <span className="letter" key={i}>
                  {char}
                </span>
              ),
            )}
          </span>
        ))}
      </span>
    </>
  )
}
