'use client'

import { useEffect, useState } from 'react'
import { gameItems, itemsIn, type GameItem, type ItemGroup } from '@/lib/gameItems'
import { sfx } from '@/lib/sfx'
import { speak } from '@/lib/speech'
import { GameHeader, Prompt, shuffle, starsFor, useDragDrop, useLater, WinScreen, type GameProps } from './kit'

const itemClass = (selected: boolean, wrong: boolean) =>
  `emoji touch-none select-none relative w-[76px] h-[76px] rounded-2xl text-5xl flex items-center justify-center bg-white shadow-card transition-transform ${selected ? 'ring-4 ring-purple-400 scale-110' : ''} ${wrong ? 'shake bg-red-50' : ''}`

// ── طابق الظل ─────────────────────────────────────────────
export function ShadowGame({ age, onBack, onReplay }: GameProps) {
  const later = useLater()
  const size = age <= 3 ? 3 : age <= 5 ? 4 : 6
  const [rounds] = useState(() => {
    const pool = shuffle(gameItems.filter(i => i.group !== 'nature'))
    return [0, 1, 2].map(r => { const items = pool.slice(r * size, r * size + size); return { items, shadows: shuffle(items) } })
  })
  const [ri, setRi] = useState(0)
  const [matched, setMatched] = useState<string[]>([])
  const [wrong, setWrong] = useState<string | null>(null)
  const [mistakes, setMistakes] = useState(0)
  const [done, setDone] = useState(false)
  const r = rounds[ri]
  useEffect(() => { speak('ضع كل صورة على ظلها') }, [])

  const { selected, itemProps, zoneProps } = useDragDrop((item, zone) => {
    if (matched.includes(zone)) return
    if (item !== zone) { sfx.bad(); setMistakes(m => m + 1); setWrong(item); later(() => setWrong(null), 350); return }
    sfx.good(); speak(item)
    const next = [...matched, item]; setMatched(next)
    if (next.length === r.items.length) later(() => { if (ri + 1 >= rounds.length) setDone(true); else { setRi(ri + 1); setMatched([]) } }, 1000)
  })

  return (
    <div>
      <GameHeader title="طابق الظل" onBack={onBack} right={`${ri + 1}/${rounds.length}`} />
      {done ? <WinScreen emoji="🌗" title="وجدت كل الظلال!" sub="عينك قوية" stars={starsFor(24, mistakes)} onReplay={onReplay} /> : (
        <>
          <Prompt text="ضع كل صورة على ظلها" />
          <div className="grid grid-cols-3 gap-3 justify-items-center bg-amber-50 rounded-3xl p-4 mb-6">
            {r.shadows.map(s => {
              const ok = matched.includes(s.ar)
              return (
                <button key={s.ar} {...zoneProps(s.ar)} aria-label={ok ? s.ar : 'ظل'} className={`emoji w-[88px] h-[88px] rounded-2xl text-6xl flex items-center justify-center ${ok ? 'bg-green-100 bounce-in' : 'bg-white/60'}`}>
                  <span style={ok ? undefined : { filter: 'brightness(0)', opacity: 0.35 }}>{s.emoji}</span>
                </button>
              )
            })}
          </div>
          <div className="flex flex-wrap justify-center gap-4 min-h-[76px]">
            {r.items.filter(i => !matched.includes(i.ar)).map(i => (
              <button key={i.ar} {...itemProps(i.ar)} aria-label={i.ar} className={itemClass(selected === i.ar, wrong === i.ar)}>{i.emoji}</button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

// ── رتّب السلال ───────────────────────────────────────────
interface Basket { group: ItemGroup; label: string; emoji: string; color: string }
const B: Record<string, Basket> = {
  animals: { group: 'animals', label: 'حيوانات', emoji: '🐾', color: '#FDE68A' },
  food: { group: 'food', label: 'طعام', emoji: '🧺', color: '#FECACA' },
  sea: { group: 'sea', label: 'في البحر', emoji: '🌊', color: '#BAE6FD' },
  vehicles: { group: 'vehicles', label: 'مواصلات', emoji: '🛣️', color: '#DDD6FE' },
}
const BASKET_ROUNDS: Basket[][] = [[B.animals, B.food], [B.vehicles, B.sea], [B.food, B.vehicles, B.sea]]

export function BasketGame({ age, onBack, onReplay }: GameProps) {
  const later = useLater()
  const [rounds] = useState(() => BASKET_ROUNDS.map(bs => {
    const baskets = age <= 3 ? bs.slice(0, 2) : bs
    const each = age <= 3 ? 2 : 3
    return { baskets, items: shuffle(baskets.flatMap(b => shuffle(itemsIn(b.group)).slice(0, each))) }
  }))
  const [ri, setRi] = useState(0)
  const [placed, setPlaced] = useState<GameItem[]>([])
  const [wrong, setWrong] = useState<string | null>(null)
  const [mistakes, setMistakes] = useState(0)
  const [done, setDone] = useState(false)
  const r = rounds[ri]
  useEffect(() => { speak('ضع كل شيء في سلته') }, [])

  const { selected, itemProps, zoneProps } = useDragDrop((name, zone) => {
    const item = r.items.find(i => i.ar === name)
    if (!item || placed.includes(item)) return
    if (item.group !== zone) { sfx.bad(); setMistakes(m => m + 1); setWrong(name); later(() => setWrong(null), 350); return }
    sfx.good(); speak(name)
    const next = [...placed, item]; setPlaced(next)
    if (next.length === r.items.length) later(() => { if (ri + 1 >= rounds.length) setDone(true); else { setRi(ri + 1); setPlaced([]) } }, 1000)
  })

  return (
    <div>
      <GameHeader title="رتّب السلال" onBack={onBack} right={`${ri + 1}/${rounds.length}`} />
      {done ? <WinScreen emoji="🧺" title="كل شيء في مكانه!" sub="أنت منظّم رائع" stars={starsFor(24, mistakes)} onReplay={onReplay} /> : (
        <>
          <Prompt text="ضع كل شيء في سلته" />
          <div className="flex gap-3 mb-6">
            {r.baskets.map(b => (
              <button key={b.group} {...zoneProps(b.group)} className="flex-1 min-h-[150px] rounded-3xl p-3 flex flex-col items-center" style={{ background: b.color }}>
                <span className="emoji text-3xl">{b.emoji}</span>
                <span className="font-display text-sm mb-1">{b.label}</span>
                <span className="flex flex-wrap justify-center gap-1 emoji text-3xl">{placed.filter(p => p.group === b.group).map(p => <span key={p.ar} className="bounce-in">{p.emoji}</span>)}</span>
              </button>
            ))}
          </div>
          <div className="flex flex-wrap justify-center gap-4 min-h-[76px]">
            {r.items.filter(i => !placed.includes(i)).map(i => (
              <button key={i.ar} {...itemProps(i.ar)} aria-label={i.ar} className={itemClass(selected === i.ar, wrong === i.ar)}>{i.emoji}</button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
