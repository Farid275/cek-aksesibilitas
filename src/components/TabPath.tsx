import { useEffect, useState } from 'react'
import type { Report } from '../../shared/types.ts'
import { needsName, roleName } from '../lib/format.ts'

export default function TabPath({ report, at, onMove }: { report: Report; at: number; onMove: (n: number) => void }) {
  const [playing, setPlaying] = useState(false)
  const stops = report.tabStops
  const last = stops.length - 1

  useEffect(() => {
    if (!playing) return
    if (at >= last) return setPlaying(false)
    const timer = setTimeout(() => onMove(at + 1), 780)
    return () => clearTimeout(timer)
  }, [playing, at, last, onMove])

  if (stops.length === 0) {
    return (
      <p className="lead">
        Tab ditekan, tetapi tidak ada satu pun elemen yang mendapat fokus. Halaman ini tidak bisa dipakai dengan keyboard.
      </p>
    )
  }

  const stop = stops[at]!
  const unnamed = stops.filter((s) => !s.name && needsName(s.role)).length
  return (
    <div className="path">
      <p className="lead">
        {report.tabCut ? `${stops.length} perhentian pertama` : `Seluruh ${stops.length} perhentian`} saat Tab ditekan
        berulang kali.{' '}
        {unnamed > 0 ? `${unnamed} di antaranya tidak punya nama.` : 'Semuanya punya nama.'}
      </p>
      <p className="path-now" role="status">
        <span>{roleName(stop.role)}</span>
        {stop.name || <em>tanpa nama</em>}
      </p>
      <div className="path-controls">
        <button
          type="button"
          className="button"
          data-ring
          onClick={() => {
            if (at >= last) onMove(0)
            setPlaying(!playing)
          }}
        >
          {playing ? 'Jeda' : at >= last ? 'Ulangi' : 'Jalankan'}
        </button>
        <label>
          <span className="sr-only">Perhentian Tab</span>
          <input
            type="range"
            min={1}
            max={stops.length}
            value={at + 1}
            aria-valuetext={`${at + 1} dari ${stops.length}: ${roleName(stop.role)}, ${stop.name || 'tanpa nama'}`}
            style={{ '--fill': last ? at / last : 1 } as React.CSSProperties}
            onChange={(e) => {
              setPlaying(false)
              onMove(Number(e.target.value) - 1)
            }}
          />
        </label>
        <span className="path-count" aria-hidden="true">
          {at + 1}/{stops.length}
        </span>
      </div>
      {!stop.box && <p className="path-hidden">Perhentian ini tidak terlihat di gambar. Fokusnya ada, tetapi mata tidak bisa mengikutinya.</p>}
    </div>
  )
}
