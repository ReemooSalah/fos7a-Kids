'use client'

import { useEffect, useState } from 'react'
import { sfx } from '@/lib/sfx'
import { speak } from '@/lib/speech'
import { makeSudoku } from '@/lib/sudoku'
import { GameHeader, Prompt, shuffle, starsFor, useLater, WinScreen, type GameProps } from './kit'

const SETS = [['🍎', '🍌', '🍇', '🍊'], ['🦁', '🐘', '🐰', '🐸'], ['🚗', '🚀', '🚂', '🚲'], ['⭐', '🌙', '🌈', '🌹']]

export default function SudokuGame({ age, onBack, onReplay }: GameProps) {
  const later = useLater()
  const [rounds] = useState(() => shuffle(SETS).slice(0, 3).map((set, i) => ({ set, ...makeSudoku((age <= 7 ? 4 : age <= 8 ? 6 : 8) + i, shuffle) })))
  const [ri, setRi] = useState(0)
  const [grid, setGrid] = useState(rounds[0].puzzle)
  const [picked, setPicked] = useState<number>(() => rounds[0].puzzle.indexOf(-1))
  const [wrong, setWrong] = useState<number | null>(null)
  const [mistakes, setMistakes] = useState(0)
  const [done, setDone] = useState(false)
  const r = rounds[ri]
  const text = 'كل صورة مرة واحدة في كل صف وعمود ومربع'
  useEffect(() => { speak(text) }, [])

  const place = (v: number) => {
    if (picked < 0 || grid[picked] !== -1) return
    if (r.solution[picked] !== v) { sfx.bad(); setMistakes(m => m + 1); setWrong(v); later(() => setWrong(null), 350); return }
    const next = [...grid]; next[picked] = v
    setGrid(next)
    const blank = next.indexOf(-1); setPicked(blank)
    if (blank >= 0) { sfx.pop(); return }
    sfx.good(); speak('أحسنت!')
    later(() => {
      if (ri + 1 >= rounds.length) { setDone(true); return }
      setRi(ri + 1); setGrid(rounds[ri + 1].puzzle); setPicked(rounds[ri + 1].puzzle.indexOf(-1))
    }, 1300)
  }

  return (
    <div>
      <GameHeader title="سودوكو الصور" onBack={onBack} right={`${ri + 1}/${rounds.length}`} />
      {done ? <WinScreen emoji="🧩" title="حللت كل الألغاز!" sub="تفكيرك منطقي ورائع" stars={starsFor(32, mistakes)} onReplay={onReplay} /> : (
        <>
          <Prompt text={text} />
          <div className="grid grid-cols-4 bg-white rounded-3xl p-3 shadow-card mb-6" dir="ltr">
            {grid.map((v, i) => (
              <button key={i} data-cell={i} disabled={r.puzzle[i] !== -1} onClick={() => { if (v === -1) setPicked(i) }} aria-label={v === -1 ? 'خانة فارغة' : r.set[v]}
                className={`emoji aspect-square text-4xl flex items-center justify-center ${r.puzzle[i] !== -1 ? 'bg-amber-50' : picked === i ? 'bg-purple-200' : 'bg-white'}`}
                style={{ border: '1px solid #DDD6FE', borderRightWidth: i % 4 === 1 ? 4 : 1, borderBottomWidth: i >= 4 && i < 8 ? 4 : 1 }}>
                {v >= 0 && <span className={r.puzzle[i] === -1 ? 'bounce-in' : ''}>{r.set[v]}</span>}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-4 gap-3">
            {r.set.map((e, v) => <button key={e} data-pick={v} onClick={() => place(v)} className={`emoji h-20 rounded-2xl text-5xl btn-press shadow-card ${wrong === v ? 'shake bg-red-100' : 'bg-white'}`}>{e}</button>)}
          </div>
        </>
      )}
    </div>
  )
}
