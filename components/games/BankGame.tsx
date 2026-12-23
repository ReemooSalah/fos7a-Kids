'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { sfx } from '@/lib/sfx'
import { speak, stopSpeaking } from '@/lib/speech'
import { GameHeader, Prompt, shuffle, starsFor, useLater, WinScreen, type GameProps } from './kit'

/** سؤال من بنك الأسئلة في الداشبورد (نفس شكل GameQuestion) */
export interface BankQuestion {
  id: string
  question: string
  emoji: string
  imageUrl?: string
  audioUrl?: string
  choices: { text: string; emoji?: string }[]
  /** رقم الإجابة الصحيحة داخل choices */
  answer: number
}

const ROUNDS = 8

export default function BankGame({ onBack, onReplay, questions }: GameProps & { questions: BankQuestion[] }) {
  const later = useLater()
  const [rounds] = useState(() => shuffle(questions.filter(q => q.choices[q.answer])).slice(0, ROUNDS)
    .map(q => ({ q, options: shuffle(q.choices.map((c, i) => ({ ...c, i }))) })))
  const [qi, setQi] = useState(0)
  const [tried, setTried] = useState<number[]>([])
  const [right, setRight] = useState(false)
  const [mistakes, setMistakes] = useState(0)
  const [done, setDone] = useState(false)
  const [badImage, setBadImage] = useState<string | null>(null)
  const audio = useRef<HTMLAudioElement | null>(null)
  const r = rounds[qi]

  const ask = useCallback(() => {
    if (!r) return
    audio.current?.pause()
    if (!r.q.audioUrl) { speak(r.q.question); return }
    stopSpeaking()
    const a = new Audio(r.q.audioUrl)
    audio.current = a
    // لو الملف ما اشتغل نقرأ السؤال. AbortError معناها الطفل طلع أو السؤال اتغيّر.
    a.play().catch(e => { if (e?.name !== 'AbortError' && audio.current === a) speak(r.q.question) })
  }, [r])
  useEffect(() => { ask(); return () => { audio.current?.pause(); audio.current = null } }, [ask])

  const pick = (i: number) => {
    if (right || tried.includes(i)) return
    if (i !== r.q.answer) { sfx.bad(); setTried(t => [...t, i]); setMistakes(m => m + 1); return }
    sfx.good(); setRight(true)
    later(() => { if (qi + 1 >= rounds.length) setDone(true); else { setQi(qi + 1); setTried([]); setRight(false) } }, 1100)
  }

  return (
    <div>
      <GameHeader title="أسئلة فسحي" onBack={onBack} right={rounds.length ? `${qi + 1}/${rounds.length}` : ''} />
      {!r ? <p className="text-center text-muted py-10">ما في أسئلة لهذا العمر الآن</p>
        : done ? <WinScreen emoji="💡" title="جاوبت كل الأسئلة!" sub="معلوماتك ممتازة" stars={starsFor(rounds.length * 3, mistakes)} onReplay={onReplay} /> : (
          <>
            <div className="flex items-center justify-center h-44 mb-4 bg-white rounded-3xl shadow-card overflow-hidden emoji text-8xl">
              {r.q.imageUrl && badImage !== r.q.id ? <img src={r.q.imageUrl} alt="" className="w-full h-full object-contain" onError={() => setBadImage(r.q.id)} /> : r.q.emoji}
            </div>
            <Prompt text={r.q.question} onSpeak={ask} />
            <div className="grid grid-cols-2 gap-3">
              {r.options.map(o => (
                <button key={o.i} onClick={() => pick(o.i)} className={`min-h-[88px] p-3 rounded-3xl font-display text-lg btn-press transition-all ${right && o.i === r.q.answer ? 'bg-green-200 ring-4 ring-green-400' : tried.includes(o.i) ? 'bg-gray-100 opacity-30' : 'bg-white shadow-card'}`}>
                  {o.emoji && <span className="emoji block text-4xl mb-1">{o.emoji}</span>}{o.text}
                </button>
              ))}
            </div>
          </>
        )}
    </div>
  )
}
