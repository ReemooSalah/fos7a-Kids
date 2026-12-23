/** open[خلية] = الخلايا المجاورة المفتوحة عليها */
export interface Maze { n: number; open: Set<number>[] }

/** متاهة مثالية: كل خلية توصل لكل خلية بطريق واحد بالضبط */
export function makeMaze(n: number, random = Math.random): Maze {
  const open = Array.from({ length: n * n }, () => new Set<number>())
  const seen = new Set([0]), stack = [0]
  while (stack.length) {
    const c = stack[stack.length - 1]
    const free = neighbours(c, n).filter(x => !seen.has(x))
    if (!free.length) { stack.pop(); continue }
    const next = free[Math.floor(random() * free.length)]
    open[c].add(next); open[next].add(c)
    seen.add(next); stack.push(next)
  }
  return { n, open }
}

export function neighbours(c: number, n: number): number[] {
  const x = c % n, y = Math.floor(c / n), r: number[] = []
  if (x > 0) r.push(c - 1)
  if (x < n - 1) r.push(c + 1)
  if (y > 0) r.push(c - n)
  if (y < n - 1) r.push(c + n)
  return r
}

/** يمشي من خلية نحو إصبع الطفل طالما الطريق مفتوح */
export function stepToward(m: Maze, from: number, to: number): number {
  const { n, open } = m
  let c = from
  for (;;) {
    const dx = (to % n) - (c % n), dy = Math.floor(to / n) - Math.floor(c / n)
    const h = dx ? c + Math.sign(dx) : -1, v = dy ? c + Math.sign(dy) * n : -1
    const next = (Math.abs(dx) >= Math.abs(dy) ? [h, v] : [v, h]).find(x => x >= 0 && open[c].has(x))
    if (next === undefined) return c
    c = next
  }
}
