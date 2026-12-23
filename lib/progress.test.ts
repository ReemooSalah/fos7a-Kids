import { test } from 'node:test'
import assert from 'node:assert/strict'
import { merge, normalize, same } from './progress.ts'

const p = (v: object) => normalize(v)

test('نجوم جهازين بدون إنترنت تُجمع ولا تُحسب مرتين', () => {
  const base = p({ stars: 10 }), a = p({ stars: 15 }), b = p({ stars: 12 })
  const afterA = merge(base, a, base)
  const afterB = merge(base, b, afterA)
  assert.equal(afterB.stars, 17)
  assert.equal(merge(afterB, afterB, afterB).stars, 17)
  assert.equal(merge(afterA, afterA, afterB).stars, 17)
})

test('الحروف تتحد، وحذف المفضلة يصل للجهاز الآخر', () => {
  const base = p({ favorites: ['x', 'y'], letters: { learned: ['alif'], written: [] } })
  const a = p({ favorites: ['y'], letters: { learned: ['alif', 'ba'], written: [] } })
  const b = p({ favorites: ['x', 'y', 'z'], letters: { learned: ['alif', 'ta'], written: ['alif'] } })
  const m = merge(base, a, b)
  assert.deepEqual([...m.favorites].sort(), ['y', 'z'])
  assert.deepEqual([...m.letters.learned].sort(), ['alif', 'ba', 'ta'])
  assert.deepEqual(m.letters.written, ['alif'])
})

test('دقائق اليوم نفسه تُجمع، والسجل لا يزيد عن 30 يوماً', () => {
  const day = (i: number, minutes = 1) => ({ date: `2026-11-${String(i).padStart(2, '0')}`, minutes, items: ['s'] })
  const base = p({ log: [day(1)] })
  const m = merge(base, p({ log: [day(1, 4)] }), p({ log: [day(1, 3)] }))
  assert.equal(m.log[0].minutes, 6)
  const many = merge(p({}), p({ log: Array.from({ length: 20 }, (_, i) => day(i + 1)) }), p({ log: Array.from({ length: 20 }, (_, i) => day(i + 11)) }))
  assert.equal(many.log.length, 30)
  assert.equal(many.log[29].date, '2026-11-30')
})

test('مسائل الحساب لكل مستوى، وتحديات اليوم', () => {
  const math = (solved: number, k: string) => ({ learn: { math: { solved, correct: solved, byLevel: { [k]: { solved, correct: solved } } } } })
  const m = merge(p({}), p({ ...math(2, 'a'), today: { date: '2026-12-23', letter: true, game: false } }), p({ ...math(3, 'b'), today: { date: '2026-12-23', letter: false, game: true } }))
  assert.equal(m.learn.math.solved, 5)
  assert.equal(m.learn.math.byLevel.a.solved, 2)
  assert.equal(m.learn.math.byLevel.b.solved, 3)
  assert.deepEqual(m.today, { date: '2026-12-23', letter: true, game: true })
})

test('المقارنة لا تتأثر بترتيب المفاتيح، والبيانات الناقصة تُكمل', () => {
  assert.ok(same({ a: 1, b: { c: 2, d: 3 } }, { b: { d: 3, c: 2 }, a: 1 }))
  assert.equal(normalize(null).learn.math.solved, 0)
  assert.deepEqual(normalize({ learn: { numbers: ['1'] } }).learn.english.learned, [])
})
