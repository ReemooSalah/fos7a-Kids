'use client'

import { useEffect, useState } from 'react'
import { sfx } from '@/lib/sfx'
import { speak } from '@/lib/speech'
import { GameHeader, Prompt, shuffle, starsFor, useLater, WinScreen, type GameProps } from './kit'

type Pt = [number, number]
interface Shape { name: string; emoji: string; color: string; pts: Pt[] }

const star: Pt[] = Array.from({ length: 10 }, (_, i) => {
  const r = i % 2 ? 20 : 43, a = (i * Math.PI) / 5 - Math.PI / 2
  return [50 + r * Math.cos(a), 52 + r * Math.sin(a)]
})
const SHAPES: Shape[] = [
  { name: 'طائرة ورقية', emoji: '🪁', color: '#F97316', pts: [[50, 8], [82, 40], [50, 92], [18, 40]] },
  { name: 'بيت', emoji: '🏠', color: '#EF4444', pts: [[20, 90], [20, 45], [50, 10], [80, 45], [80, 90]] },
  { name: 'قارب', emoji: '⛵', color: '#0EA5E9', pts: [[8, 64], [44, 62], [44, 12], [92, 64], [74, 90], [26, 90]] },
  { name: 'تاج', emoji: '👑', color: '#F5A623', pts: [[12, 88], [8, 30], [30, 54], [50, 12], [70, 54], [92, 30], [88, 88]] },
  { name: 'سمكة', emoji: '🐟', color: '#06B6D4', pts: [[8, 50], [34, 26], [62, 38], [90, 18], [80, 50], [90, 82], [62, 62], [34, 74]] },
  { name: 'قلب', emoji: '❤️', color: '#E11D48', pts: [[50, 92], [16, 58], [10, 32], [30, 12], [50, 32], [70, 12], [90, 32], [84, 58]] },
  { name: 'صاروخ', emoji: '🚀', color: '#7C3AED', pts: [[50, 8], [68, 30], [68, 62], [88, 90], [50, 76], [12, 90], [32, 62], [32, 30]] },
  { name: 'نجمة', emoji: '⭐', color: '#EAB308', pts: star },
]

export default function DotsGame({ age, onBack, onReplay }: GameProps) {
  const later = useLater()
  // الكبار يعدّوا بالقفز: 2، 5، 10
  const [rounds] = useState(() => {
    const pool = SHAPES.filter(s => (age <= 5 ? s.pts.length <= 7 : s.pts.length >= 6))
    const shapes = shuffle(pool).slice(0, 3).sort((a, b) => a.pts.length - b.pts.length)
    return shapes.map((shape, i) => ({ shape, step: age >= 8 ? [2, 5, 10][i] : 1 }))
  })
  const [ri, setRi] = useState(0)
  const [reached, setReached] = useState(0)
  const [wrong, setWrong] = useState<number | null>(null)
  const [mistakes, setMistakes] = useState(0)
  const [done, setDone] = useState(false)
  const { shape, step } = rounds[ri]
  const closed = reached === shape.pts.length
  const text = step === 1 ? 'وصّل الأرقام بالترتيب' : `عُدّ ووصّل: ${step}، ${step * 2}، ${step * 3}...`
  useEffect(() => { speak(text) }, [text])

  const hit = (i: number, dragging: boolean) => {
    if (closed || i < reached) return
    if (i !== reached) {
      if (!dragging) { sfx.bad(); setMistakes(m => m + 1); setWrong(i); later(() => setWrong(null), 350) }
      return
    }
    const next = reached + 1
    setReached(next)
    if (next < shape.pts.length) { sfx.step(); speak(String(next * step)); return }
    sfx.good(); speak(shape.name)
    later(() => { if (ri + 1 >= rounds.length) setDone(true); else { setRi(ri + 1); setReached(0) } }, 1700)
  }
  const move = (e: React.PointerEvent) => {
    if (!e.buttons) return
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-dot]')
    if (el) hit(Number(el.dataset.dot), true)
  }

  const line = shape.pts.slice(0, reached).map(p => p.join(',')).join(' ')
  return (
    <div>
      <GameHeader title="وصّل الأرقام" onBack={onBack} right={`${ri + 1}/${rounds.length}`} />
      {done ? <WinScreen emoji="✨" title="رسمت كل الأشكال!" sub="أنت رسّام أرقام" stars={starsFor(24, mistakes)} onReplay={onReplay} /> : (
        <>
          <Prompt text={text} />
          <div className="relative bg-white rounded-3xl shadow-card p-7 no-select" dir="ltr" onPointerMove={move}>
            <div className="relative w-full aspect-square">
              <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full">
                {closed ? <polygon points={line} fill={shape.color} fillOpacity={0.3} stroke={shape.color} strokeWidth={2.5} strokeLinejoin="round" />
                  : <polyline points={line} fill="none" stroke={shape.color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />}
              </svg>
              {closed ? <div className="absolute inset-0 flex flex-col items-center justify-center bounce-in"><span className="emoji text-8xl">{shape.emoji}</span><b className="text-xl text-ink">{shape.name}</b></div>
                : shape.pts.map(([x, y], i) => (
                  <button key={i} data-dot={i}
                    onPointerDown={e => { if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId); hit(i, false) }}
                    onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') hit(i, false) }}
                    className="absolute w-12 h-12 -ml-6 -mt-6 flex items-center justify-center" style={{ left: `${x}%`, top: `${y}%` }}>
                    <span className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold border-2 ${wrong === i ? 'shake' : ''} ${i === reached && age <= 5 ? 'animate-pulse' : ''}`}
                      style={i < reached ? { background: shape.color, borderColor: shape.color, color: 'white' } : { background: 'white', borderColor: wrong === i ? '#F87171' : '#3A2D63', color: '#3A2D63' }}>{(i + 1) * step}</span>
                  </button>
                ))}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
