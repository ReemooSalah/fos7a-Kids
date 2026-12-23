'use client'

import { useCallback, useEffect, useState } from 'react'
import { gameItems } from '@/lib/gameItems'
import { sfx } from '@/lib/sfx'
import { speak, speakEn } from '@/lib/speech'
import { GameHeader, pickOne, Prompt, shuffle, starsFor, useLater, WinScreen, type GameProps } from './kit'

// الطفل يحاول لحد ما يصيب: الإجابة الغلط تختفي بدل ما اللعبة تعدّي السؤال
function useTryUntilRight(total: number, onRight?: (i: number) => void) {
  const later = useLater()
  const [qi, setQi] = useState(0)
  const [tried, setTried] = useState<string[]>([])
  const [right, setRight] = useState<string | null>(null)
  const [mistakes, setMistakes] = useState(0)
  const [done, setDone] = useState(false)
  const answer = (value: string, correct: boolean) => {
    if (right || tried.includes(value)) return
    if (!correct) { sfx.bad(); setTried(t => [...t, value]); setMistakes(m => m + 1); return }
    sfx.good(); setRight(value); onRight?.(qi)
    later(() => { if (qi + 1 >= total) setDone(true); else { setQi(qi + 1); setTried([]); setRight(null) } }, 1100)
  }
  const style = (value: string) => (right === value ? 'bg-green-200 ring-4 ring-green-400 scale-105' : tried.includes(value) ? 'bg-gray-100 opacity-30' : 'bg-white shadow-card')
  return { qi, right, mistakes, done, answer, style }
}

// ── اسمع واختار ───────────────────────────────────────────
export function FindGame({ age, onBack, onReplay }: GameProps) {
  const count = age <= 3 ? 2 : age <= 5 ? 4 : 6
  const [rounds] = useState(() => shuffle(gameItems).slice(0, 8).map((answer, i) => ({
    answer,
    // من عمر 6: سؤال بالعربي وسؤال بالإنجليزي
    english: age >= 6 && i % 2 === 1,
    options: shuffle([answer, ...shuffle(gameItems.filter(x => x !== answer)).slice(0, count - 1)]),
  })))
  const q = useTryUntilRight(rounds.length, i => (rounds[i].english ? speakEn(rounds[i].answer.en) : speak(`أحسنت! ${rounds[i].answer.ar}`)))
  const r = rounds[q.qi]
  const text = r.english ? `Where is the ${r.answer.en}?` : `أين ال${r.answer.ar}؟`
  const ask = useCallback(() => { if (r.english) speakEn(text); else speak(text) }, [r, text])
  useEffect(() => { ask() }, [ask])
  return (
    <div>
      <GameHeader title="اسمع واختار" onBack={onBack} right={`${q.qi + 1}/${rounds.length}`} />
      {q.done ? <WinScreen emoji="👂" title="وجدت كل الصور!" sub="أذنك قوية" stars={starsFor(24, q.mistakes)} onReplay={onReplay} /> : (
        <>
          <Prompt text={text} onSpeak={ask} />
          <div className={`grid gap-4 ${count === 2 ? 'grid-cols-1' : 'grid-cols-2'}`}>
            {r.options.map(o => (
              <button key={o.ar} onClick={() => q.answer(o.ar, o === r.answer)} aria-label={r.english ? o.en : o.ar}
                className={`emoji rounded-3xl flex items-center justify-center btn-press transition-all ${count === 2 ? 'h-48 text-8xl' : 'h-32 text-7xl'} ${q.style(o.ar)}`}>{o.emoji}</button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

// ── أكمل النمط ────────────────────────────────────────────
const PATTERN_SETS = [['🔴', '🔵', '🟡'], ['🍎', '🍌', '🍇'], ['🌙', '⭐', '☀️'], ['🐱', '🐶', '🐰'], ['🟩', '🔺', '🟣'], ['🚗', '🚂', '✈️'], ['🌹', '🌻', '🌳']]
const PATTERNS = { easy: ['ABABAB'], mid: ['ABABAB', 'AABAAB', 'ABCABC', 'ABBABB'], hard: ['ABCABCA', 'AABBAAB', 'ABACABA', 'ABBCABB'] }
const NEXT: Record<string, string> = { ABABAB: 'A', AABAAB: 'A', ABCABC: 'A', ABBABB: 'A', ABCABCA: 'B', AABBAAB: 'B', ABACABA: 'C', ABBCABB: 'C' }

export function PatternGame({ age, onBack, onReplay }: GameProps) {
  const [rounds] = useState(() => shuffle(PATTERN_SETS).slice(0, 6).map(set => {
    const symbols = shuffle(set)
    const p = pickOne(age <= 4 ? PATTERNS.easy : age <= 6 ? PATTERNS.mid : PATTERNS.hard)
    const at = (c: string) => symbols['ABC'.indexOf(c)]
    return { seq: p.split('').map(at), answer: at(NEXT[p]), options: shuffle(set) }
  }))
  const q = useTryUntilRight(rounds.length, () => speak('أحسنت!'))
  const r = rounds[q.qi]
  useEffect(() => { speak('ماذا يأتي بعد ذلك؟') }, [])
  return (
    <div>
      <GameHeader title="أكمل النمط" onBack={onBack} right={`${q.qi + 1}/${rounds.length}`} />
      {q.done ? <WinScreen emoji="🧠" title="أكملت كل الأنماط!" sub="تفكيرك ممتاز" stars={starsFor(24, q.mistakes)} onReplay={onReplay} /> : (
        <>
          <Prompt text="ماذا يأتي بعد ذلك؟" />
          <div className="bg-amber-50 rounded-3xl p-4 mb-8 flex flex-wrap justify-center items-center gap-2">
            {r.seq.map((s, i) => <span key={i} className="emoji text-4xl">{s}</span>)}
            <span className={`emoji w-14 h-14 rounded-2xl border-4 border-dashed border-purple-400 flex items-center justify-center text-4xl ${q.right ? 'bounce-in' : ''}`}>{q.right ?? '؟'}</span>
          </div>
          <div className="grid grid-cols-3 gap-4">
            {r.options.map(o => <button key={o} onClick={() => q.answer(o, o === r.answer)} className={`emoji h-28 rounded-3xl text-6xl btn-press transition-all ${q.style(o)}`}>{o}</button>)}
          </div>
        </>
      )}
    </div>
  )
}
