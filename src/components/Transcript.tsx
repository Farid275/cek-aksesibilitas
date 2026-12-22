import { useEffect, useRef, useState } from 'react'
import type { Report, Spoken } from '../../shared/types.ts'
import { needsName, roleName } from '../lib/format.ts'
import { prefersStill } from '../lib/ring.ts'

const say = (item: Spoken) => {
  const role = item.level ? `judul tingkat ${item.level}` : roleName(item.role)
  return item.name ? `${item.name}, ${role}` : role
}

export default function Transcript({ report }: { report: Report }) {
  const [at, setAt] = useState(-1)
  const list = useRef<HTMLOListElement>(null)
  const canSpeak = 'speechSynthesis' in window
  const items = report.spoken
  const unnamed = items.filter((s) => !s.name && needsName(s.role)).length

  // setiap baris dibacakan sendiri supaya sorotannya selalu seiring dengan suaranya
  useEffect(() => {
    if (at < 0) return
    const item = items[at]
    if (!item) return setAt(-1)
    const line = new SpeechSynthesisUtterance(say(item))
    line.lang = 'id-ID'
    line.rate = 1.15
    line.onend = () => setAt((n) => (n === at ? n + 1 : n))
    line.onerror = (e) => {
      if (e.error !== 'interrupted' && e.error !== 'canceled') setAt(-1)
    }
    speechSynthesis.speak(line)
    list.current?.children[at]?.scrollIntoView({ block: 'center', behavior: prefersStill() ? 'auto' : 'smooth' })
    return () => {
      line.onend = null
      speechSynthesis.cancel()
    }
  }, [at, items])

  if (items.length === 0) return <p className="lead">Pembaca layar tidak menemukan apa pun untuk diucapkan di halaman ini.</p>

  return (
    <div className="heard">
      <p className="lead">
        Begini kira-kira halaman ini terdengar, dari atas ke bawah.{' '}
        {unnamed > 0
          ? `${unnamed} dari ${items.length} hal pertama hanya disebut jenisnya, tanpa nama.`
          : `Semua dari ${items.length} hal pertama punya nama.`}
      </p>
      {canSpeak && (
        <button type="button" className="button" onClick={() => setAt(at < 0 ? 0 : -1)} data-ring>
          {at < 0 ? 'Dengarkan' : 'Berhenti'}
        </button>
      )}
      <ol ref={list}>
        {items.map((item, i) => (
          <li key={i} className={[i === at && 'is-now', !item.name && needsName(item.role) && 'is-mute'].filter(Boolean).join(' ')}>
            <span>{item.level ? `judul ${item.level}` : roleName(item.role)}</span>
            {item.name || (needsName(item.role) ? 'tanpa nama' : '')}
          </li>
        ))}
      </ol>
      {report.spokenTotal > items.length && (
        <p className="heard-rest">Masih ada {report.spokenTotal - items.length} hal lagi di bawahnya.</p>
      )}
    </div>
  )
}
