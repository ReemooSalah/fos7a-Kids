'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import TracingCanvas from '@/components/TracingCanvas'
import { arabicLetters, spellingWords } from '@/lib/letters'
import { speak } from '@/lib/speech'
import { markLetterWritten } from '@/lib/store'
import { GameHeader, pickOne, shuffle, useLater, WinScreen, type GameProps } from './kit'

// ── 1) ترتيب الحروف ──────────────────────────────────────
export function OrderGame({ onBack, onReplay }: GameProps) {
  const later = useLater()
  const [round, setRound] = useState(0)
  const [pool, setPool] = useState<string[]>([])
  const [placed, setPlaced] = useState<string[]>([])
  const [target, setTarget] = useState<string[]>([])
  const [wrong, setWrong] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const [score, setScore] = useState(0)
  const ROUNDS = 5

  const newRound = useCallback((r: number) => {
    const len = Math.min(4 + Math.floor(r / 2), 6)
    const start = Math.floor(Math.random() * (arabicLetters.length - len + 1))
    const seq = arabicLetters.slice(start, start + len).map(l => l.char)
    setTarget(seq); setPool(shuffle(seq)); setPlaced([]); setWrong(null)
  }, [])

  useEffect(() => { newRound(0) }, [newRound])

  const pick = (ch: string, i: number) => {
    const expected = target[placed.length]
    if (ch === expected) {
      const next = [...placed, ch]; setPlaced(next)
      setPool(p => p.filter((_, idx) => idx !== i))
      speak(arabicLetters.find(l => l.char === ch)?.name || ch)
      if (next.length === target.length) {
        setScore(s => s + 1)
        later(() => { if (round + 1 >= ROUNDS) setDone(true); else { setRound(round + 1); newRound(round + 1) } }, 900)
      }
    } else { setWrong(ch); later(() => setWrong(null), 400) }
  }

  return (
    <div>
      <GameHeader title="ترتيب الحروف" onBack={onBack} right={`${round + 1}/${ROUNDS}`} />
      {done ? <WinScreen emoji="🏆" title="رتّبت كل الحروف!" sub={`${score} جولات صحيحة`} stars={25} onReplay={onReplay} /> : (
        <>
          <p className="text-center text-gray-500 text-sm mb-4">اضغط على الحروف بترتيبها في الهجاء من <b>{target[0]}</b> إلى <b>{target[target.length - 1]}</b></p>
          <div className="flex justify-center gap-2 mb-8 flex-wrap" dir="rtl">
            {target.map((_, i) => (
              <div key={i} className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl font-black border-2 border-dashed transition-all"
                style={{ borderColor: placed[i] ? '#5C35BF' : '#D1D5DB', background: placed[i] ? '#5C35BF' : 'white', color: 'white' }}>
                {placed[i] || ''}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-3">
            {pool.map((ch, i) => (
              <button key={ch + i} onClick={() => pick(ch, i)}
                className={`h-20 rounded-2xl text-4xl font-black btn-press shadow-sm ${wrong === ch ? 'shake bg-red-100 text-red-500' : 'bg-white text-gray-800'}`}>
                {ch}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

// ── 2) كوّن الكلمة ───────────────────────────────────────
export function SpellGame({ onBack, onReplay }: GameProps) {
  const later = useLater()
  const [words] = useState(() => shuffle(spellingWords).slice(0, 6))
  const [qi, setQi] = useState(0)
  const [pool, setPool] = useState<{ ch: string; id: number }[]>([])
  const [placed, setPlaced] = useState<string[]>([])
  const [wrong, setWrong] = useState<number | null>(null)
  const [done, setDone] = useState(false)
  const w = words[qi]

  useEffect(() => {
    if (!w) return
    setPool(shuffle(w.letters.map((ch, id) => ({ ch, id })))); setPlaced([])
    speak(w.word)
  }, [qi, w])

  const pick = (p: { ch: string; id: number }) => {
    if (p.ch === w.letters[placed.length]) {
      const next = [...placed, p.ch]; setPlaced(next); setPool(pl => pl.filter(x => x.id !== p.id))
      if (next.length === w.letters.length) {
        speak(`أحسنت! ${w.word}`)
        later(() => (qi + 1 >= words.length ? setDone(true) : setQi(qi + 1)), 1100)
      }
    } else { setWrong(p.id); later(() => setWrong(null), 400) }
  }

  return (
    <div>
      <GameHeader title="كوّن الكلمة" onBack={onBack} right={`${qi + 1}/${words.length}`} />
      {done ? <WinScreen emoji="🧩" title="كوّنت كل الكلمات!" sub="أنت قارئ ممتاز" stars={30} onReplay={onReplay} /> : (
        <>
          <button onClick={() => speak(w.word)} className="mx-auto block bg-amber-50 rounded-3xl p-5 mb-5 text-center btn-press w-full">
            <div className="text-7xl mb-2">{w.emoji}</div>
            <p className="text-gray-500 text-sm">🔊 اضغط لسماع الكلمة ثم رتّب حروفها</p>
          </button>
          <div className="flex justify-center gap-2 mb-8" dir="rtl">
            {w.letters.map((_, i) => (
              <div key={i} className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl font-black border-2 border-dashed"
                style={{ borderColor: placed[i] ? '#16a34a' : '#D1D5DB', background: placed[i] ? '#16a34a' : 'white', color: 'white' }}>
                {placed[i] || ''}
              </div>
            ))}
          </div>
          <div className="flex justify-center gap-3 flex-wrap">
            {pool.map(p => (
              <button key={p.id} onClick={() => pick(p)} className={`w-16 h-16 rounded-2xl text-3xl font-black btn-press shadow-sm ${wrong === p.id ? 'shake bg-red-100 text-red-500' : 'bg-white text-gray-800'}`}>{p.ch}</button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

// ── 3) اكتب الحرف ────────────────────────────────────────
export function TraceGame({ onBack, onReplay }: GameProps) {
  const later = useLater()
  const [set] = useState(() => shuffle(arabicLetters).slice(0, 5))
  const [i, setI] = useState(0)
  const [done, setDone] = useState(false)
  const l = set[i]
  useEffect(() => { if (l) speak(`اكتب حرف ${l.name}`) }, [l])
  return (
    <div>
      <GameHeader title="اكتب الحرف" onBack={onBack} right={`${i + 1}/${set.length}`} />
      {done ? <WinScreen emoji="✏️" title="كتبت 5 حروف!" sub="خطك جميل جداً" stars={30} onReplay={onReplay} /> : (
        <div className="flex flex-col items-center">
          <p className="text-gray-500 text-sm mb-3">تتبّع حرف <b className="text-lg" style={{ color: '#5C35BF' }}>{l.name}</b> بإصبعك</p>
          <TracingCanvas char={l.char} onComplete={() => { markLetterWritten(l.id); later(() => (i + 1 >= set.length ? setDone(true) : setI(i + 1)), 1200) }} />
        </div>
      )}
    </div>
  )
}

// ── 4) أي حرف تسمع؟ ──────────────────────────────────────
export function ListenGame({ onBack, onReplay }: GameProps) {
  const later = useLater()
  const [qi, setQi] = useState(0)
  const [score, setScore] = useState(0)
  const [chosen, setChosen] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const rounds = useMemo(() => Array.from({ length: 6 }, () => {
    const opts = shuffle(arabicLetters).slice(0, 4)
    return { answer: pickOne(opts), opts }
  }), [])
  const r = rounds[qi]
  useEffect(() => { if (r) later(() => speak(r.answer.name), 300) }, [r])
  const pick = (id: string) => {
    if (chosen) return
    setChosen(id)
    if (id === r.answer.id) setScore(s => s + 1)
    later(() => { if (qi + 1 >= rounds.length) setDone(true); else { setQi(qi + 1); setChosen(null) } }, 900)
  }
  return (
    <div>
      <GameHeader title="أي حرف تسمع؟" onBack={onBack} right={`${qi + 1}/${rounds.length}`} />
      {done ? <WinScreen emoji="👂" title={`${score}/${rounds.length} صحيحة`} sub="أذنك قوية!" stars={score * 4} onReplay={onReplay} /> : (
        <>
          <button onClick={() => speak(r.answer.name)} className="mx-auto block w-28 h-28 rounded-full text-5xl btn-press shadow-lg mb-8 text-white" style={{ background: '#5C35BF' }}>🔊</button>
          <div className="grid grid-cols-2 gap-3">
            {r.opts.map(o => (
              <button key={o.id} onClick={() => pick(o.id)} className={`h-24 rounded-2xl text-5xl font-black btn-press transition-colors ${
                chosen === null ? 'bg-white text-gray-800 shadow-sm' : o.id === r.answer.id ? 'bg-green-400 text-white' : chosen === o.id ? 'bg-red-300 text-white' : 'bg-gray-100 text-gray-300'}`}>
                {o.char}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

// ── 5) بطاقات الذاكرة ────────────────────────────────────
const PAIRS = [
  { emoji: '🦁' }, { emoji: '🐘' }, { emoji: '🐬' }, { emoji: '🦊' }, { emoji: '🐸' }, { emoji: '🌸' }, { emoji: '⭐' }, { emoji: '🌙' },
]
export function MemoryGame({ age, onBack, onReplay }: GameProps) {
  const make = () => {
    const pairs = shuffle(PAIRS).slice(0, age <= 3 ? 3 : age <= 5 ? 6 : 8)
    return shuffle([...pairs, ...pairs].map((p, i) => ({ ...p, id: i, flipped: false, matched: false })))
  }
  const [cards, setCards] = useState(make)
  const [sel, setSel] = useState<number[]>([])
  const [moves, setMoves] = useState(0)
  const [won, setWon] = useState(false)

  useEffect(() => {
    if (sel.length === 2) {
      setMoves(m => m + 1)
      const [a, b] = sel
      if (cards[a].emoji === cards[b].emoji) { setCards(cs => cs.map((c, i) => (i === a || i === b ? { ...c, matched: true } : c))); setSel([]) }
      else { const t = setTimeout(() => { setCards(cs => cs.map((c, i) => (i === a || i === b ? { ...c, flipped: false } : c))); setSel([]) }, 800); return () => clearTimeout(t) }
    }
  }, [sel, cards])
  useEffect(() => { if (cards.every(c => c.matched)) setWon(true) }, [cards])

  const flip = (i: number) => {
    if (sel.length === 2 || cards[i].flipped || cards[i].matched) return
    setCards(cs => cs.map((c, idx) => (idx === i ? { ...c, flipped: true } : c))); setSel(s => [...s, i])
  }
  return (
    <div>
      <GameHeader title="بطاقات الذاكرة" onBack={onBack} right={`${moves} خطوة`} />
      {won ? <WinScreen emoji="🏆" title="أحسنت!" sub={`${moves} خطوة`} stars={20} onReplay={onReplay} /> : (
        <div className={`grid gap-2 ${cards.length <= 6 ? 'grid-cols-2' : cards.length <= 12 ? 'grid-cols-3' : 'grid-cols-4'}`}>
          {cards.map((c, i) => (
            <button key={c.id} onClick={() => flip(i)} className={`aspect-square rounded-xl text-3xl flex items-center justify-center transition-all ${c.matched ? 'bg-green-100' : c.flipped ? 'bg-purple-100' : 'text-white'}`}
              style={{ background: c.matched || c.flipped ? undefined : '#5C35BF' }}>
              {c.flipped || c.matched ? c.emoji : '❓'}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// ── 6) عدّ واختر ─────────────────────────────────────────
const COUNT_EMOJIS = ['🌟', '🍎', '🐝', '🌸', '🚀', '🐟', '🎈', '🍓']
export function CountGame({ age, onBack, onReplay }: GameProps) {
  const later = useLater()
  const [qi, setQi] = useState(0)
  const [score, setScore] = useState(0)
  const [chosen, setChosen] = useState<number | null>(null)
  const [done, setDone] = useState(false)
  const max = age <= 3 ? 4 : 8
  const [questions] = useState(() => {
    const counts = shuffle(Array.from({ length: max }, (_, i) => i + 1))
    return shuffle(COUNT_EMOJIS).slice(0, 5).map((emoji, i) => ({ emoji, count: counts[i % max] }))
  })
  const q = questions[qi]
  const pick = (n: number) => {
    if (chosen !== null) return
    setChosen(n); if (n === q.count) setScore(s => s + 1)
    later(() => { if (qi + 1 >= questions.length) setDone(true); else { setQi(qi + 1); setChosen(null) } }, 900)
  }
  return (
    <div>
      <GameHeader title="عدّ واختر" onBack={onBack} right={`${qi + 1}/${questions.length}`} />
      {done ? <WinScreen emoji="🎉" title={`${score}/${questions.length} صحيح`} sub="أنت بطل الأرقام" stars={score * 4} onReplay={onReplay} /> : (
        <>
          <div className="bg-amber-50 rounded-3xl p-6 mb-6 text-center">
            <div className="flex flex-wrap justify-center gap-2">{Array.from({ length: q.count }).map((_, i) => <span key={i} className="text-4xl">{q.emoji}</span>)}</div>
            <p className="text-gray-500 text-sm mt-3">كم عدد {q.emoji}؟</p>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {Array.from({ length: max }, (_, i) => i + 1).map(n => (
              <button key={n} onClick={() => pick(n)} className={`py-4 rounded-2xl font-bold text-xl transition-colors ${chosen === null ? 'bg-white text-gray-700 shadow-sm' : n === q.count ? 'bg-green-400 text-white' : chosen === n ? 'bg-red-300 text-white' : 'bg-gray-100 text-gray-300'}`}>{n}</button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
