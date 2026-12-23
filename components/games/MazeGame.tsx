'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { makeMaze, stepToward } from '@/lib/maze'
import { sfx } from '@/lib/sfx'
import { speak } from '@/lib/speech'
import { GameHeader, Prompt, shuffle, useLater, WinScreen, type GameProps } from './kit'

const HEROES = [
  { hero: '🐰', goal: '🥕', text: 'وصّل الأرنب إلى الجزرة' }, { hero: '🐝', goal: '🌸', text: 'وصّل النحلة إلى الزهرة' },
  { hero: '🐪', goal: '💧', text: 'وصّل الجمل إلى الماء' }, { hero: '🐵', goal: '🍌', text: 'وصّل القرد إلى الموزة' },
  { hero: '🐱', goal: '🐟', text: 'وصّل القطة إلى السمكة' },
]
const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }

export default function MazeGame({ age, onBack, onReplay }: GameProps) {
  const later = useLater()
  const base = age <= 6 ? 4 : age <= 8 ? 6 : 8
  const [rounds] = useState(() => shuffle(HEROES).slice(0, 3).map((h, i) => ({ ...h, maze: makeMaze(base + i) })))
  const [ri, setRi] = useState(0)
  const [cell, setCell] = useState(0)
  const [trail, setTrail] = useState<number[]>([0])
  const [done, setDone] = useState(false)
  const board = useRef<HTMLDivElement>(null)
  const pos = useRef(0)
  const r = rounds[ri]
  const { n, open } = r.maze
  const goal = n * n - 1
  useEffect(() => { speak(r.text) }, [r])

  const go = (to: number) => {
    if (pos.current === goal) return
    const next = stepToward(r.maze, pos.current, to)
    if (next === pos.current) return
    pos.current = next; setCell(next); setTrail(t => (t.includes(next) ? t : [...t, next]))
    if (next !== goal) { sfx.step(); return }
    sfx.good(); speak('أحسنت!')
    later(() => { if (ri + 1 >= rounds.length) setDone(true); else { pos.current = 0; setCell(0); setTrail([0]); setRi(ri + 1) } }, 1100)
  }
  const goRef = useRef(go); goRef.current = go

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const a = ARROWS[e.key]
      if (!a) return
      e.preventDefault()
      const x = (pos.current % n) + a[0], y = Math.floor(pos.current / n) + a[1]
      if (x >= 0 && y >= 0 && x < n && y < n) goRef.current(y * n + x)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [n])

  const pointer = (e: React.PointerEvent) => {
    if (!e.buttons || !board.current) return
    const b = board.current.getBoundingClientRect()
    const clamp = (v: number) => Math.max(0, Math.min(n - 1, Math.floor(v * n)))
    go(clamp((e.clientY - b.top) / b.height) * n + clamp((e.clientX - b.left) / b.width))
  }

  const walls = useMemo(() => {
    let d = ''
    for (let c = 0; c < n * n; c++) {
      const x = c % n, y = Math.floor(c / n)
      if (x < n - 1 && !open[c].has(c + 1)) d += `M${x + 1} ${y}v1`
      if (y < n - 1 && !open[c].has(c + n)) d += `M${x} ${y + 1}h1`
    }
    return d
  }, [n, open])
  const at = (c: number) => ({ width: `${100 / n}%`, height: `${100 / n}%`, transform: `translate(${(c % n) * 100}%, ${Math.floor(c / n) * 100}%)`, fontSize: `${230 / n}px` })

  return (
    <div>
      <GameHeader title="المتاهة" onBack={onBack} right={`${ri + 1}/${rounds.length}`} />
      {done ? <WinScreen emoji="🧭" title="خرجت من كل المتاهات!" sub="أنت مستكشف ذكي" stars={28} onReplay={onReplay} /> : (
        <>
          <Prompt text={r.text} />
          <div className="bg-white rounded-3xl shadow-card p-3">
            <div ref={board} data-maze dir="ltr" className="relative w-full aspect-square no-select cursor-pointer" onPointerDown={pointer} onPointerMove={pointer}>
              <svg viewBox={`-0.05 -0.05 ${n + 0.1} ${n + 0.1}`} className="absolute inset-0 w-full h-full">
                {trail.map(c => <circle key={c} cx={(c % n) + 0.5} cy={Math.floor(c / n) + 0.5} r={0.12} fill="#F5A623" />)}
                <path d={`M0 0h${n}v${n}h-${n}z${walls}`} fill="none" stroke="#3A2D63" strokeWidth={0.09} strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="absolute top-0 left-0 flex items-center justify-center emoji" style={at(goal)}>{r.goal}</span>
              <span className="absolute top-0 left-0 flex items-center justify-center emoji transition-transform duration-100" style={at(cell)}>{r.hero}</span>
            </div>
          </div>
          <p className="text-center text-muted text-sm mt-4">حرّك إصبعك داخل الطريق</p>
        </>
      )}
    </div>
  )
}
