import { test } from 'node:test'
import assert from 'node:assert/strict'
import { gridFromMask, scoreTrace, type GlyphGrid, type Point } from './tracing.ts'

// لوحة 280px بخلايا 4px مثل التطبيق
const SIZE = 280, CELL = 4, N = SIZE / CELL

function makeGrid(inShape: (x: number, y: number) => boolean): GlyphGrid {
  const mask = new Uint8Array(N * N)
  for (let cy = 0; cy < N; cy++) for (let cx = 0; cx < N; cx++) {
    if (inShape(cx * CELL + CELL / 2, cy * CELL + CELL / 2)) mask[cy * N + cx] = 1
  }
  return gridFromMask(mask, N, N, CELL)
}

// "١" / "ا": عمود عريض في المنتصف
const bar = makeGrid((x, y) => Math.abs(x - 140) <= 12 && y >= 50 && y <= 230)
// "٠" / "o": حلقة
const ring = makeGrid((x, y) => { const d = Math.hypot(x - 140, y - 140); return d >= 70 && d <= 92 })
// "ب" تقريبي: خط أفقي + نقطة تحته
const baa = makeGrid((x, y) => (Math.abs(y - 150) <= 11 && x >= 50 && x <= 230) || Math.hypot(x - 140, y - 200) <= 12)

const line = (a: Point, b: Point, n = 40): Point[] =>
  Array.from({ length: n + 1 }, (_, i) => ({ x: a.x + ((b.x - a.x) * i) / n, y: a.y + ((b.y - a.y) * i) / n }))
const arc = (from: number, to: number, r = 81, n = 120): Point[] =>
  Array.from({ length: n + 1 }, (_, i) => { const t = from + ((to - from) * i) / n; return { x: 140 + r * Math.cos(t), y: 140 + r * Math.sin(t) } })

// مولد أرقام عشوائية ثابت لتكرار النتائج
function rng(seed: number) { return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32) }

function scribble(seed: number, strokes = 6, pts = 15): Point[][] {
  const r = rng(seed)
  return Array.from({ length: strokes }, () => Array.from({ length: pts }, () => ({ x: r() * SIZE, y: r() * SIZE })))
}

test('correct trace of a straight letter passes', () => {
  const s = scoreTrace(bar, [line({ x: 140, y: 52 }, { x: 140, y: 228 })])
  assert.equal(s.verdict, 'pass', JSON.stringify(s))
})

test('wobbly but honest trace still passes (forgiving for small hands)', () => {
  const r = rng(7)
  const wobbly = line({ x: 140, y: 52 }, { x: 140, y: 228 }, 60).map(p => ({ x: p.x + (r() - 0.5) * 20, y: p.y }))
  assert.equal(scoreTrace(bar, [wobbly]).verdict, 'pass')
})

test('correct trace of a ring passes, even in two strokes', () => {
  const s = scoreTrace(ring, [arc(0, Math.PI), arc(Math.PI, 2 * Math.PI)])
  assert.equal(s.verdict, 'pass', JSON.stringify(s))
})

test('letter with a dot passes when both parts are traced', () => {
  const dot = Array.from({ length: 12 }, (_, i) => ({ x: 136 + (i % 3) * 4, y: 196 + Math.floor(i / 3) * 3 }))
  const s = scoreTrace(baa, [line({ x: 230, y: 150 }, { x: 50, y: 150 }), dot])
  assert.equal(s.verdict, 'pass', JSON.stringify(s))
})

test('random scribbles all over the canvas do not pass', () => {
  for (const shape of [bar, ring, baa]) for (let seed = 1; seed <= 20; seed++) {
    const s = scoreTrace(shape, scribble(seed))
    assert.notEqual(s.verdict, 'pass', `seed ${seed}: ${JSON.stringify(s)}`)
    assert.equal(s.verdict, 'off-track', `seed ${seed}: ${JSON.stringify(s)}`)
  }
})

test('heavy scribble that blankets the whole canvas does not pass (the original bug)', () => {
  // خطوط متعرجة تغطي اللوحة كلها: كانت تعطي "أحسنت" في النسخة القديمة
  const zigzag: Point[][] = []
  for (let y = 10; y < SIZE; y += 20) zigzag.push(line({ x: 0, y }, { x: SIZE, y: y + 10 }))
  for (const shape of [bar, ring, baa]) {
    const s = scoreTrace(shape, zigzag)
    assert.ok(s.coverage > 0.6, 'scribble does touch most of the letter')
    assert.equal(s.verdict, 'off-track', JSON.stringify(s))
  }
})

test('a shape drawn somewhere else on the canvas does not pass', () => {
  const corner = arc(0, 2 * Math.PI, 30).map(p => ({ x: p.x - 90, y: p.y - 90 }))
  assert.equal(scoreTrace(bar, [corner]).verdict, 'off-track')
})

test('partial trace keeps going and does not pass', () => {
  const s = scoreTrace(bar, [line({ x: 140, y: 52 }, { x: 140, y: 110 })])
  assert.equal(s.verdict, 'keep-going', JSON.stringify(s))
  assert.ok(s.coverage < 0.6)
  const half = scoreTrace(ring, [arc(0, Math.PI)])
  assert.equal(half.verdict, 'keep-going', JSON.stringify(half))
  const noDot = scoreTrace(baa, [line({ x: 230, y: 150 }, { x: 140, y: 150 })])
  assert.equal(noDot.verdict, 'keep-going', JSON.stringify(noDot))
})

test('a tiny slip at the start is not judged yet', () => {
  assert.equal(scoreTrace(bar, [line({ x: 20, y: 20 }, { x: 40, y: 25 }, 5)]).verdict, 'keep-going')
  assert.equal(scoreTrace(bar, []).verdict, 'empty')
})
