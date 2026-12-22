import { useEffect, useRef } from 'react'
import { useRing } from '../lib/ring.ts'

/**
 * Cincin fokus yang meluncur dari satu elemen ke elemen berikutnya.
 *
 * Untuk pengguna keyboard ini penanda fokus yang sebenarnya, jadi fokus selalu menang atas kursor.
 * Untuk pengguna mouse, cincin mengikuti elemen `data-ring` yang disorot dan pulang ke
 * `data-ring-home` kalau tidak ada yang disorot.
 */
export default function FocusRing() {
  const ring = useRef<HTMLDivElement>(null)
  const hovered = useRef<Element | null>(null)
  const byKeyboard = useRef(false)

  useEffect(() => {
    const root = document.documentElement
    root.classList.add('has-ring')
    const onKey = (e: KeyboardEvent) => {
      if (!e.metaKey && !e.ctrlKey && !e.altKey) byKeyboard.current = true
    }
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      byKeyboard.current = false
      hovered.current = e.target instanceof Element ? e.target.closest('[data-ring]') : null
    }
    const onDown = () => (byKeyboard.current = false)
    const onLeave = () => (hovered.current = null)
    addEventListener('keydown', onKey, true)
    addEventListener('pointermove', onMove, { passive: true })
    addEventListener('pointerdown', onDown, true)
    root.addEventListener('pointerleave', onLeave)
    return () => {
      root.classList.remove('has-ring')
      removeEventListener('keydown', onKey, true)
      removeEventListener('pointermove', onMove)
      removeEventListener('pointerdown', onDown, true)
      root.removeEventListener('pointerleave', onLeave)
    }
  }, [])

  useRing(ring, () => {
    const focused = document.activeElement
    // sebagian kontrol, misalnya kolom alamat, minta cincin mengelilingi bungkusnya
    const wrap = (el: Element) => el.closest('[data-ring-wrap]') ?? el
    if (focused && focused !== document.body && focused.matches(':focus-visible')) {
      if (byKeyboard.current || !hovered.current) return wrap(focused)
    }
    if (hovered.current?.isConnected) return hovered.current
    const home = document.querySelector('[data-ring-home]')
    const box = home?.getBoundingClientRect()
    return box && box.bottom > 0 && box.top < innerHeight ? home : null
  })

  return <div ref={ring} className="ring" aria-hidden="true" />
}
