'use client'

import { useCallback, useEffect, useState } from 'react'
import { sfx } from '@/lib/sfx'
import { speak } from '@/lib/speech'
import { GameHeader, starsFor, useLater, WinScreen, type GameProps } from './kit'

const PADS = [
  { color: '#EF4444', emoji: '🥁', name: 'طبلة' }, { color: '#3B82F6', emoji: '🔔', name: 'جرس' },
  { color: '#22C55E', emoji: '🐸', name: 'ضفدع' }, { color: '#F5A623', emoji: '🌟', name: 'نجمة' },
]
const randomPad = () => Math.floor(Math.random() * PADS.length)

export default function SimonGame({ age, onBack, onReplay }: GameProps) {
  const later = useLater()
  const goal = age <= 5 ? 4 : age <= 7 ? 5 : 7
  const gap = age <= 5 ? 800 : age <= 7 ? 650 : 520
  const [seq, setSeq] = useState<number[]>(() => [randomPad(), randomPad()])
  const [showing, setShowing] = useState(true)
  const [lit, setLit] = useState<number | null>(null)
  const [pos, setPos] = useState(0)
  const [mistakes, setMistakes] = useState(0)
  const [done, setDone] = useState(false)
  const [started, setStarted] = useState(false)

  const play = useCallback((s: number[]) => {
    setShowing(true); setPos(0)
    s.forEach((p, i) => {
      later(() => { setLit(p); sfx.note(p) }, 500 + i * gap)
      later(() => setLit(null), 500 + i * gap + gap * 0.6)
    })
    later(() => setShowing(false), 500 + s.length * gap)
  }, [gap, later])

  useEffect(() => { speak('شاهد الألوان ثم كررها') }, [])

  const press = (p: number) => {
    if (showing || done) return
    sfx.note(p); setLit(p); later(() => setLit(null), 180)
    if (p !== seq[pos]) {
      setMistakes(m => m + 1); setShowing(true)
      later(() => { sfx.bad(); play(seq) }, 500) // نفس اللحن تاني، بدون خسارة
      return
    }
    if (pos + 1 < seq.length) { setPos(pos + 1); return }
    setShowing(true)
    if (seq.length >= goal) { later(() => setDone(true), 600); return }
    const next = [...seq, randomPad()]
    later(() => { sfx.good(); setSeq(next); play(next) }, 500)
  }

  return (
    <div>
      <GameHeader title="كرّر اللحن" onBack={onBack} right={`${seq.length - 1}/${goal - 1}`} />
      {done ? <WinScreen emoji="🎵" title="حفظت اللحن كله!" sub="ذاكرتك قوية" stars={starsFor(28, mistakes)} onReplay={onReplay} /> : (
        <>
          <p className="text-center font-bold text-lg text-ink mb-5">{!started ? 'شاهد الألوان ثم كررها' : showing ? 'شاهد واسمع 👀' : 'دورك الآن 👆'}</p>
          <div className="grid grid-cols-2 gap-4">
            {PADS.map((p, i) => (
              <button key={p.name} aria-label={p.name} data-lit={lit === i} disabled={!started || showing} onPointerDown={() => press(i)}
                onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') press(i) }}
                className="emoji h-40 rounded-[32px] text-6xl transition-all duration-100"
                style={{ background: p.color, opacity: lit === i ? 1 : 0.45, transform: lit === i ? 'scale(1.06)' : undefined, boxShadow: lit === i ? `0 0 28px ${p.color}` : undefined }}>{p.emoji}</button>
            ))}
          </div>
          {!started && <button onClick={() => { setStarted(true); play(seq) }} className="w-full mt-6 py-4 rounded-2xl text-white font-display text-xl btn-press" style={{ background: '#3A2D63' }}>ابدأ ▶</button>}
        </>
      )}
    </div>
  )
}
