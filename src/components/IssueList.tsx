import { useId, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import type { Issue } from '../../shared/types.ts'
import { PEOPLE, ruleText } from '../../shared/rules.ts'
import { formatNumber } from '../lib/format.ts'
import { IMPACT, Level } from './Marks.tsx'

export interface Spot {
  issue: number
  node: number
}

export default function IssueList({ issues, spot, onSpot }: { issues: Issue[]; spot: Spot; onSpot: (s: Spot) => void }) {
  return (
    <ol className="issues">
      {issues.map((issue, i) => (
        <Item
          key={issue.rule}
          issue={issue}
          open={spot.issue === i}
          node={spot.issue === i ? spot.node : 0}
          onToggle={() => onSpot({ issue: spot.issue === i ? -1 : i, node: 0 })}
          onNode={(node) => onSpot({ issue: i, node })}
        />
      ))}
    </ol>
  )
}

function Item(props: { issue: Issue; open: boolean; node: number; onToggle: () => void; onNode: (n: number) => void }) {
  const { issue, open, node, onToggle, onNode } = props
  const id = useId()
  const still = useReducedMotion()
  const text = ruleText(issue.rule)
  const current = issue.nodes[node]

  return (
    <li className={open ? 'issue is-open' : 'issue'}>
      <h3>
        <button type="button" aria-expanded={open} aria-controls={id} onClick={onToggle} data-ring>
          <span className="issue-title">{text.title}</span>
          <span className="issue-meta">
            <Level impact={issue.impact} />
            {IMPACT[issue.impact]}, {formatNumber(issue.count)} tempat
          </span>
        </button>
      </h3>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={id}
            className="issue-body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={still ? { duration: 0 } : { type: 'spring', stiffness: 210, damping: 30, opacity: { duration: 0.25 } }}
          >
            <div className="issue-inner">
              <p>{text.effect}</p>
              {text.who.length > 0 && (
                <p className="issue-who">Paling terdampak: {text.who.map((w) => PEOPLE[w].toLowerCase()).join(', ')}.</p>
              )}

              {current && (
                <div className="place">
                  <div className="place-head">
                    <h4>Kode di halaman ini</h4>
                    {issue.nodes.length > 1 && (
                      <div className="pager">
                        <button
                          type="button"
                          onClick={() => onNode((node - 1 + issue.nodes.length) % issue.nodes.length)}
                          aria-label="Tempat sebelumnya"
                          data-ring
                        >
                          <Chevron flip />
                        </button>
                        <span role="status">
                          {node + 1} dari {issue.nodes.length}
                          {issue.count > issue.nodes.length && ' contoh'}
                        </span>
                        <button
                          type="button"
                          onClick={() => onNode((node + 1) % issue.nodes.length)}
                          aria-label="Tempat berikutnya"
                          data-ring
                        >
                          <Chevron />
                        </button>
                      </div>
                    )}
                  </div>
                  <Code>{current.html}</Code>
                </div>
              )}

              <h4>Cara memperbaiki</h4>
              <p>{text.fix}</p>
              {text.before && text.after && (
                <div className="versus">
                  <div>
                    <p>Sebelum</p>
                    <Code>{text.before}</Code>
                  </div>
                  <div>
                    <p>Sesudah</p>
                    <Code copy>{text.after}</Code>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  )
}

function Code({ children, copy = false }: { children: string; copy?: boolean }) {
  const [copied, setCopied] = useState(false)
  return (
    <div className="code">
      <pre>
        <code>{children}</code>
      </pre>
      {copy && (
        <button
          type="button"
          data-ring
          onClick={async () => {
            await navigator.clipboard.writeText(children)
            setCopied(true)
            setTimeout(() => setCopied(false), 1800)
          }}
        >
          <span role="status">{copied ? 'Tersalin' : 'Salin'}</span>
        </button>
      )}
    </div>
  )
}

const Chevron = ({ flip = false }: { flip?: boolean }) => (
  <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <path d={flip ? 'M12.5 4 6.5 10l6 6' : 'm7.5 4 6 6-6 6'} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)
