/** سودوكو 4×4: كل صف وعمود ومربع 2×2 فيه 0..3 مرة واحدة */
const peersOk = (g: number[], i: number, v: number) => {
  const r = Math.floor(i / 4), c = i % 4
  for (let j = 0; j < 16; j++) {
    if (j === i || g[j] !== v) continue
    const r2 = Math.floor(j / 4), c2 = j % 4
    if (r === r2 || c === c2 || (r >> 1 === r2 >> 1 && c >> 1 === c2 >> 1)) return false
  }
  return true
}

/** عدد الحلول، ويقف عند 2 لأن المهم هل الحل وحيد */
export function countSolutions(g: number[]): number {
  const i = g.indexOf(-1)
  if (i < 0) return 1
  let total = 0
  for (let v = 0; v < 4 && total < 2; v++) if (peersOk(g, i, v)) { const n = [...g]; n[i] = v; total += countSolutions(n) }
  return total
}

export function makeSudoku(blanks: number, shuffle: <T>(a: readonly T[]) => T[]): { puzzle: number[]; solution: number[] } {
  const digits = shuffle([0, 1, 2, 3])
  const lines = () => shuffle([0, 1]).flatMap(b => shuffle([0, 1]).map(k => b * 2 + k))
  const rows = lines(), cols = lines()
  const base = (r: number, c: number) => (r % 2) * 2 + (r >> 1) + c
  const solution = rows.flatMap(r => cols.map(c => digits[base(r, c) % 4]))
  const puzzle = [...solution]
  let removed = 0
  for (const i of shuffle(Array.from({ length: 16 }, (_, k) => k))) {
    if (removed === blanks) break
    const keep = puzzle[i]; puzzle[i] = -1
    if (countSolutions(puzzle) === 1) removed++
    else puzzle[i] = keep
  }
  return { puzzle, solution }
}
