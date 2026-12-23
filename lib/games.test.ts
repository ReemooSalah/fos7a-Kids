import { test } from 'node:test'
import assert from 'node:assert/strict'
import { gameItems } from './gameItems.ts'
import { makeMaze, stepToward } from './maze.ts'
import { countSolutions, makeSudoku } from './sudoku.ts'

const shuffle = <T,>(a: readonly T[]): T[] => a.map(v => [Math.random(), v] as const).sort((x, y) => x[0] - y[0]).map(x => x[1])

test('كل متاهة لها طريق من البداية للنهاية', () => {
  for (const n of [4, 6, 8, 10]) for (let k = 0; k < 30; k++) {
    const m = makeMaze(n), seen = new Set([0]), q = [0]
    while (q.length) for (const x of Array.from(m.open[q.pop()!])) if (!seen.has(x)) { seen.add(x); q.push(x) }
    assert.equal(seen.size, n * n)
  }
})

test('الحركة لا تخترق الجدران وتقف عند الهدف', () => {
  const open = Array.from({ length: 4 }, () => new Set<number>())
  open[0].add(1); open[1].add(0); open[1].add(3); open[3].add(1)
  const m = { n: 2, open }
  assert.equal(stepToward(m, 0, 2), 0)
  assert.equal(stepToward(m, 0, 3), 3)
  assert.equal(stepToward(m, 0, 0), 0)
})

test('كل سودوكو له حل واحد فقط ويطابق الحل المخزّن', () => {
  for (const blanks of [4, 8, 10]) for (let k = 0; k < 100; k++) {
    const { puzzle, solution } = makeSudoku(blanks, shuffle)
    assert.equal(countSolutions(puzzle), 1)
    assert.equal(countSolutions(solution.map((v, i) => (i ? v : -1))), 1)
    assert.equal(puzzle.filter(v => v === -1).length, blanks)
    puzzle.forEach((v, i) => { if (v !== -1) assert.equal(v, solution[i]) })
  }
})

test('عناصر الألعاب بدون تكرار', () => {
  for (const k of ['ar', 'en', 'emoji'] as const) assert.equal(new Set(gameItems.map(i => i[k])).size, gameItems.length)
  assert.equal(gameItems.length, 40)
})
