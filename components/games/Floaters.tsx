'use client'

import { useCallback, useEffect, useState } from 'react'
import { SpeakerIcon } from '@/components/ui/icons'
import { arabicLetters } from '@/lib/letters'
import { sfx } from '@/lib/sfx'
import { speak } from '@/lib/speech'
import { GameHeader, pickOne, shuffle, starsFor, useLater, WinScreen, type GameProps } from './kit'

interface Choice { id: string; name: string; label: string; color: string }
interface Floater { key: number; choice: Choice; delay: number; state: 'up' | 'popped' | 'wrong' }

const COLORS: Choice[] = [
  { id: 'red', name: 'الأحمر', label: '', color: '#EF4444' }, { id: 'blue', name: 'الأزرق', label: '', color: '#3B82F6' },
  { id: 'green', name: 'الأخضر', label: '', color: '#22C55E' }, { id: 'yellow', name: 'الأصفر', label: '', color: '#FACC15' },
  { id: 'purple', name: 'البنفسجي', label: '', color: '#A855F7' }, { id: 'orange', name: 'البرتقالي', label: '', color: '#F97316' },
]
const PALETTE = ['#3A2D63', '#DB2777', '#0891B2', '#16A34A', '#EA580C']
const LETTERS: Choice[] = arabicLetters.map((l, i) => ({ id: l.id, name: l.name, label: l.char, color: PALETTE[i % PALETTE.length] }))

const PER_STAGE = 4
const HEIGHT = 500
let nextKey = 1

/** بالونات تطلع لفوق والطفل يفرقعها: ألوان أو حروف. */
function FloatGame({ age, onBack, onReplay, kind }: GameProps & { kind: 'balloons' | 'letters' }) {
  const later = useLater()
  const all = kind === 'balloons' ? COLORS : LETTERS
  // أصغر عمر: أي بالون يتفرقع، بدون إجابة غلط
  const free = kind === 'balloons' && age <= 3
  const lanes = age <= 4 ? 4 : 5
  const secs = age <= 3 ? 11 : age <= 5 ? 9 : age <= 7 ? 7.5 : 6
  const [targets] = useState(() => shuffle(all).slice(0, 3))
  const [hits, setHits] = useState(0)
  const [mistakes, setMistakes] = useState(0)
  const stage = Math.min(Math.floor(hits / PER_STAGE), targets.length - 1)
  const target = targets[stage]
  const total = PER_STAGE * targets.length
  const done = hits >= total

  const make = useCallback((t: Choice, isTarget: boolean, delay: number): Floater => ({
    key: nextKey++, delay, state: 'up', choice: isTarget ? t : pickOne(all.filter(c => c.id !== t.id)),
  }), [all])
  const fill = useCallback((t: Choice) => {
    const order = shuffle(Array.from({ length: lanes }, (_, i) => i))
    return order.map((n, i) => make(t, i < 2, -((n + 0.4) / lanes) * secs * 0.8))
  }, [lanes, make, secs])
  const [items, setItems] = useState<Floater[]>([])

  const ask = useCallback(() => speak(free ? 'فرقع البالونات!' : kind === 'balloons' ? `فرقع البالون ${target.name}` : `اصطد حرف ${target.name}`), [free, kind, target])
  useEffect(() => { setItems(fill(target).sort(() => Math.random() - 0.5)); ask() }, [target, fill, ask])

  const tap = (i: number) => {
    const f = items[i]
    if (f.state !== 'up' || done) return
    const ok = free || f.choice.id === target.id
    const set = (key: number, fn: (x: Floater) => Floater) => setItems(xs => xs.map(x => (x.key === key ? fn(x) : x)))
    if (!ok) {
      sfx.bad(); setMistakes(m => m + 1)
      set(f.key, x => ({ ...x, state: 'wrong' }))
      later(() => set(f.key, x => ({ ...x, state: 'up' })), 350)
      return
    }
    sfx.pop()
    if (free) speak(f.choice.name)
    set(f.key, x => ({ ...x, state: 'popped' }))
    later(() => setItems(xs => {
      const j = xs.findIndex(x => x.key === f.key)
      if (j < 0) return xs
      const left = xs.filter(x => x.key !== f.key && x.state !== 'popped' && x.choice.id === target.id).length
      return xs.map((x, k) => (k === j ? make(target, left < 2 || Math.random() < 0.3, 0) : x))
    }), 260)
    // مهلة صغيرة عشان الطفل يشوف الفرقعة قبل المرحلة التالية
    if ((hits + 1) % PER_STAGE === 0) later(() => setHits(h => h + 1), 300)
    else setHits(h => h + 1)
  }

  const title = kind === 'balloons' ? 'فرقع البالونات' : 'صيد الحروف'
  return (
    <div>
      <GameHeader title={title} onBack={onBack} right={`${Math.min(hits, total)}/${total}`} />
      {done ? <WinScreen emoji={kind === 'balloons' ? '🎈' : '🎣'} title={kind === 'balloons' ? 'فرقعت كل البالونات!' : 'اصطدت كل الحروف!'} sub="يدك سريعة وعينك قوية" stars={starsFor(25, mistakes)} onReplay={onReplay} /> : (
        <>
          <button onClick={ask} className="w-full bg-white rounded-3xl py-3 px-5 mb-3 shadow-card font-display text-lg btn-press flex items-center justify-center gap-3">
            <SpeakerIcon /> {free ? 'فرقع البالونات!' : kind === 'balloons' ? <>فرقع البالون {target.name} <span className="w-8 h-8 rounded-full inline-block" style={{ background: target.color }} /></>
              : <>اصطد حرف {target.name} <span className="text-4xl leading-none" style={{ color: '#3A2D63' }}>{target.label}</span></>}
          </button>
          <div className="relative overflow-hidden rounded-3xl no-select" dir="ltr" style={{ height: HEIGHT, background: 'linear-gradient(#BAE6FD, #F0F9FF)' }}>
            {items.map((f, i) => (
              <div key={f.key} className="floater" style={{ left: `${(i * 100) / lanes}%`, width: `${100 / lanes}%`, ['--secs' as string]: `${secs}s`, animationDelay: `${f.delay}s`, ['--rise' as string]: `-${HEIGHT + 110}px` }}>
                <button onPointerDown={() => tap(i)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') tap(i) }} aria-label={f.choice.name} data-choice={f.choice.id}
                  className={`balloon ${f.state === 'popped' ? 'balloon-pop' : ''} ${f.state === 'wrong' ? 'shake' : ''}`} style={{ background: f.choice.color }}>
                  {f.choice.label}
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

export const BalloonGame = (p: GameProps) => <FloatGame {...p} kind="balloons" />
export const LetterHuntGame = (p: GameProps) => <FloatGame {...p} kind="letters" />
