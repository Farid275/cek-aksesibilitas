import assert from 'node:assert/strict'
import { test } from 'node:test'
import { scoreOf } from '../../shared/score.ts'

test('halaman tanpa temuan mendapat 100', () => {
  assert.equal(scoreOf(['critical', 'minor'], []), 100)
})

test('masalah berat menurunkan skor lebih banyak', () => {
  const passed = ['critical', 'serious', 'serious', 'moderate'] as const
  assert.equal(scoreOf([...passed], ['critical']), 73)
  assert.equal(scoreOf([...passed], ['minor']), 96)
})

test('pembulatan tidak pernah memberi 100 pada halaman yang masih bermasalah', () => {
  assert.equal(scoreOf(Array(60).fill('critical'), ['minor']), 99)
})

test('halaman tanpa aturan yang berlaku tidak dianggap sempurna', () => {
  assert.equal(scoreOf([], []), 0)
})
