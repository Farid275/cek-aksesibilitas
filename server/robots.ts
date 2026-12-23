/** Nama pemeriksa di robots.txt. Pemilik situs bisa menolaknya dengan `User-agent: CekAksesibilitas`. */
export const AGENT = 'CekAksesibilitas'

interface Rule {
  allow: boolean
  path: string
}

function matches(pattern: string, path: string): boolean {
  const end = pattern.endsWith('$')
  const parts = (end ? pattern.slice(0, -1) : pattern).split('*')
  let at = 0
  for (const [i, part] of parts.entries()) {
    const last = i === parts.length - 1
    // bagian terakhir dengan `$` harus menempel di ujung alamat
    const found = end && last && i > 0 ? path.length - part.length : path.indexOf(part, at)
    if (i === 0 && found !== 0) return false
    if (found < at || !path.startsWith(part, found)) return false
    at = found + part.length
  }
  return !end || at === path.length
}

/** Membaca robots.txt menurut RFC 9309: kelompok paling khusus, lalu aturan terpanjang yang menang. */
export function robotsAllow(text: string, path: string, agent = AGENT): boolean {
  const groups = new Map<string, Rule[]>()
  let current: string[] = []
  let readingAgents = false

  for (const line of text.split(/\r?\n/)) {
    const m = /^\s*([a-z-]+)\s*:\s*(.*?)\s*$/i.exec(line.replace(/#.*/, ''))
    if (!m) continue
    const key = m[1]!.toLowerCase()
    const value = m[2]!
    if (key === 'user-agent') {
      if (!readingAgents) current = []
      readingAgents = true
      const name = value.toLowerCase()
      current.push(name)
      if (!groups.has(name)) groups.set(name, [])
    } else if (key === 'allow' || key === 'disallow') {
      readingAgents = false
      if (value) for (const name of current) groups.get(name)!.push({ allow: key === 'allow', path: value })
    }
  }

  const rules = groups.get(agent.toLowerCase()) ?? groups.get('*') ?? []
  let best: Rule | null = null
  for (const rule of rules) {
    if (!matches(rule.path, path)) continue
    if (!best || rule.path.length > best.path.length || (rule.path.length === best.path.length && rule.allow)) {
      best = rule
    }
  }
  return best?.allow ?? true
}
