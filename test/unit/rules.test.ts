import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { test } from 'node:test'
import { RULES } from '../../shared/rules.ts'

const axe = createRequire(import.meta.url)('axe-core')

test('setiap aturan WCAG milik axe-core punya penjelasan', () => {
  const known: { ruleId: string }[] = axe.getRules(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
  assert.deepEqual(known.map((r) => r.ruleId).filter((id) => !RULES[id]), [])
})

test('contoh perbaikan selalu berpasangan dan penjelasannya terisi', () => {
  for (const [id, r] of Object.entries(RULES)) {
    assert.equal(Boolean(r.before), Boolean(r.after), id)
    assert.ok(r.title && r.effect && r.fix && r.who.length, id)
  }
})
