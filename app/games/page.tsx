'use client'

import { Suspense, useEffect, useRef, useState, type ComponentType } from 'react'
import dynamic from 'next/dynamic'
import { useRouter, useSearchParams } from 'next/navigation'
import BottomNav from '@/components/BottomNav'
import MiniPlayer from '@/components/MiniPlayer'
import type { GameProps } from '@/components/games/kit'
import Mascot from '@/components/ui/Mascot'
import Scene from '@/components/ui/Scene'
import { StarIcon } from '@/components/ui/icons'
import { KidHeader, KidScreen, StarPill, TINTS } from '@/components/ui/Kid'
import type { GameQuestion } from '@/lib/gameBank'
import { stopSpeaking } from '@/lib/speech'
import { getProfile, getStars } from '@/lib/store'

// كل لعبة تتحمّل لما الطفل يفتحها بس، عشان القائمة تفتح بسرعة
const lazy = (load: () => Promise<ComponentType<GameProps>>) =>
  dynamic(load, { ssr: false, loading: () => <div className="flex justify-center pt-40"><Mascot size={96} className="animate-pulse" /></div> })
const classic = () => import('@/components/games/classic')
const extra = () => import('@/components/games/extra')
const floaters = () => import('@/components/games/Floaters')
const drags = () => import('@/components/games/DragGames')
const quizzes = () => import('@/components/games/QuizGames')

interface Game {
  id: string; glyph: string; title: string; desc: string; stars: number
  /** أصغر وأكبر عمر تناسبه اللعبة */
  ages: [number, number]
  ltr?: boolean
  Play: ComponentType<GameProps>
}

const GAMES: Game[] = [
  // ── ٢–٤ ──
  { id: 'balloons', glyph: '🎈', title: 'فرقع البالونات', desc: 'اضغط البالون وتعلّم الألوان', stars: 25, ages: [2, 6], Play: lazy(() => floaters().then(m => m.BalloonGame)) },
  { id: 'find', glyph: '🐱👂', title: 'اسمع واختار', desc: 'أين القطة؟ اسمع واضغط صورتها', stars: 24, ages: [2, 8], Play: lazy(() => quizzes().then(m => m.FindGame)) },
  { id: 'baskets', glyph: '🧺🍎', title: 'رتّب السلال', desc: 'اسحب كل شيء إلى سلته', stars: 24, ages: [2, 6], Play: lazy(() => drags().then(m => m.BasketGame)) },
  { id: 'shadows', glyph: '🦒', title: 'طابق الظل', desc: 'اسحب الصورة إلى ظلها', stars: 24, ages: [2, 7], Play: lazy(() => drags().then(m => m.ShadowGame)) },
  { id: 'memory', glyph: 'أ = أ', title: 'بطاقات الذاكرة', desc: 'اوجد أزواج البطاقات', stars: 20, ages: [3, 10], Play: lazy(() => classic().then(m => m.MemoryGame)) },
  { id: 'count', glyph: '123', title: 'عدّ واختر', desc: 'عدّ الأشياء واختر الرقم', stars: 20, ages: [3, 6], Play: lazy(() => classic().then(m => m.CountGame)) },
  // ── ٥–٧ ──
  { id: 'hunt', glyph: 'ب ت', title: 'صيد الحروف', desc: 'اصطد الحرف قبل ما يطير', stars: 25, ages: [4, 8], Play: lazy(() => floaters().then(m => m.LetterHuntGame)) },
  { id: 'pattern', glyph: '🔴🔵؟', title: 'أكمل النمط', desc: 'ماذا يأتي بعد ذلك؟', stars: 24, ages: [4, 9], Play: lazy(() => quizzes().then(m => m.PatternGame)) },
  { id: 'dots', glyph: '1•2•3', title: 'وصّل الأرقام', desc: 'وصّل النقاط واكتشف الشكل', stars: 24, ages: [4, 10], ltr: true, Play: lazy(() => import('@/components/games/DotsGame').then(m => m.default)) },
  { id: 'simon', glyph: '🎵', title: 'كرّر اللحن', desc: 'احفظ الألوان وكررها', stars: 28, ages: [5, 10], Play: lazy(() => import('@/components/games/SimonGame').then(m => m.default)) },
  { id: 'maze', glyph: '🐰🥕', title: 'المتاهة', desc: 'وصّل الأرنب إلى الجزرة', stars: 28, ages: [5, 10], Play: lazy(() => import('@/components/games/MazeGame').then(m => m.default)) },
  { id: 'trace', glyph: 'ـبـ', title: 'اكتب الحرف', desc: 'تتبّع الحرف بإصبعك', stars: 30, ages: [4, 8], Play: lazy(() => classic().then(m => m.TraceGame)) },
  { id: 'listen', glyph: '؟', title: 'أي حرف تسمع؟', desc: 'استمع واختر الحرف الصحيح', stars: 24, ages: [4, 8], Play: lazy(() => classic().then(m => m.ListenGame)) },
  { id: 'order', glyph: 'أ ب ت', title: 'ترتيب الحروف', desc: 'رتّب الحروف حسب الهجاء', stars: 25, ages: [5, 8], Play: lazy(() => classic().then(m => m.OrderGame)) },
  { id: 'spell', glyph: 'ك ت ب', title: 'كوّن الكلمة', desc: 'رتّب الحروف لتكوين كلمة', stars: 30, ages: [5, 9], Play: lazy(() => classic().then(m => m.SpellGame)) },
  { id: 'enlisten', glyph: 'ABC', title: 'Which letter?', desc: 'استمع واختر الحرف الإنجليزي', stars: 24, ages: [5, 9], ltr: true, Play: lazy(() => extra().then(m => m.EnglishListenGame)) },
  // ── ٨–١٠ ──
  { id: 'sudoku', glyph: '🍎🍌', title: 'سودوكو الصور', desc: 'كل صورة مرة في الصف والعمود', stars: 32, ages: [7, 10], Play: lazy(() => import('@/components/games/SudokuGame').then(m => m.default)) },
  { id: 'mathrace', glyph: '+ ×', title: 'سباق الحساب', desc: 'حل أسرع ما يمكن', stars: 24, ages: [5, 10], Play: lazy(() => extra().then(m => m.MathRaceGame)) },
  { id: 'enspell', glyph: 'Aa', title: 'Spell it!', desc: 'كوّن الكلمة الإنجليزية', stars: 30, ages: [6, 10], ltr: true, Play: lazy(() => extra().then(m => m.EnglishSpellGame)) },
  { id: 'capitals', glyph: 'ع', title: 'ما العاصمة؟', desc: 'اختر عاصمة الدولة', stars: 32, ages: [7, 10], Play: lazy(() => extra().then(m => m.CapitalsGame)) },
  { id: 'flags', glyph: '🇸🇩', title: 'علم مَن؟', desc: 'تعرّف على أعلام الدول', stars: 32, ages: [7, 10], Play: lazy(() => extra().then(m => m.FlagsGame)) },
]

const BankGame = dynamic(() => import('@/components/games/BankGame'), { ssr: false })

const BANDS = [
  { label: '٢–٤', min: 2, max: 4, play: 3 },
  { label: '٥–٧', min: 5, max: 7, play: 6 },
  { label: '٨–١٠', min: 8, max: 10, play: 9 },
]
const bandOf = (age: number) => (age <= 4 ? 0 : age <= 7 ? 1 : 2)

function GameCard({ id, glyph, title, desc, stars, ltr, tint, onOpen }: Pick<Game, 'id' | 'glyph' | 'title' | 'desc' | 'stars' | 'ltr'> & { tint: string; onOpen: (id: string) => void }) {
  return (
    <button type="button" data-game={id} onClick={() => onOpen(id)} className="flex flex-col gap-1 min-h-[196px] p-2.5 pb-3 bg-white rounded-[28px] shadow-card btn-press text-right">
      <span className="flex items-center justify-center w-full h-[92px] rounded-[22px] glyph text-[30px]" style={{ background: tint }} aria-hidden="true" dir={ltr ? 'ltr' : undefined}>{glyph}</span>
      <span className="font-display text-lg leading-6 mt-1">{title}</span>
      <span className="text-[13px] leading-[18px] text-muted">{desc}</span>
      <span className="mt-auto flex items-center gap-1 text-xs font-bold"><StarIcon size={14} /> حتى {stars}</span>
    </button>
  )
}

function GamesContent() {
  const router = useRouter()
  const id = useSearchParams().get('game')
  const [stars, setStars] = useState(0)
  const [childAge, setChildAge] = useState<number | null>(null)
  const [band, setBand] = useState(1)
  const [ready, setReady] = useState(false)
  const [questions, setQuestions] = useState<GameQuestion[]>([])
  const [run, setRun] = useState(0)
  const fromMenu = useRef(false)

  useEffect(() => {
    const age = getProfile()?.age
    if (age) { setChildAge(age); setBand(bandOf(age)) }
    setReady(true)
  }, [])
  // عند الدخول والخروج من لعبة: حدّث النجوم وأوقف الكلام
  useEffect(() => { setStars(getStars()); return stopSpeaking }, [id])

  const active = GAMES.find(g => g.id === id)
  // عمر الطفل نفسه لو الفئة فئته، وإلا عمر وسط الفئة المختارة
  const age = childAge && bandOf(childAge) === band ? childAge : BANDS[band].play

  // أسئلة الداشبورد: تظهر كلعبة لما يكون في أسئلة منشورة لعمر الطفل
  useEffect(() => {
    if (!ready) return
    let on = true
    import('@/lib/gameBank').then(m => m.loadGameQuestions(age)).then(q => { if (on) setQuestions(q) }).catch(() => { if (on) setQuestions([]) })
    return () => { on = false }
  }, [age, ready])

  // اللعبة في الرابط، عشان زر الرجوع في الجوال يرجّع لقائمة الألعاب
  const open = (g: string) => { fromMenu.current = true; router.push(`/games?game=${g}`) }
  const back = () => {
    if (fromMenu.current) { fromMenu.current = false; router.back() } else router.replace('/games')
  }

  if (id === 'bank' || active) {
    const props = { age, onBack: back, onReplay: () => setRun(r => r + 1) }
    return (
      <KidScreen nav={false}>
        {ready && (active ? <active.Play key={`${active.id}-${run}`} {...props} /> : <BankGame key={`${run}-${questions.length}`} questions={questions} {...props} />)}
      </KidScreen>
    )
  }

  const b = BANDS[band]
  const games = GAMES.filter(g => g.ages[0] <= b.max && g.ages[1] >= b.min)
  // تحدّي اليوم: لعبة مختلفة كل يوم من ألعاب الفئة
  const daily = games[new Date().getDate() % games.length]

  return (
    <KidScreen>
      <KidHeader title="ألعاب" subtitle="العب وتعلّم واجمع النجوم" back={false} right={<StarPill stars={stars} />} />

      <div className="flex gap-2 mt-3" role="group" aria-label="العمر">
        {BANDS.map((x, i) => (
          <button key={x.label} type="button" onClick={() => setBand(i)} aria-pressed={band === i}
            className={`flex-1 h-12 rounded-full font-display text-lg btn-press ${band === i ? 'bg-ink text-white' : 'bg-white shadow-soft'}`}>{x.label} سنين</button>
        ))}
      </div>

      <button type="button" onClick={() => open(daily.id)} className="relative block w-full mt-3 h-[136px] rounded-[30px] overflow-hidden shadow-sun btn-press text-right">
        <Scene variant="sun" />
        <span className="absolute right-[18px] top-3.5 flex flex-col gap-1.5 items-start">
          <span className="text-xs font-bold leading-[22px] px-2.5 bg-white rounded-[11px]">تحدّي اليوم · حتى {daily.stars} نجمة</span>
          <span className="font-display text-2xl leading-[30px]">{daily.title}</span>
          <span className="flex items-center h-[34px] px-4 bg-ink text-white rounded-full font-display text-sm">ابدأ التحدّي</span>
        </span>
        <span className="absolute left-3.5 bottom-1.5"><Mascot size={76} /></span>
      </button>

      <div className="grid grid-cols-2 gap-3 mt-3.5">
        {questions.length > 0 && <GameCard id="bank" glyph="💡" title="أسئلة فسحي" desc="جاوب على أسئلة فسحي" stars={24} tint={TINTS[5]} onOpen={open} />}
        {games.map((g, i) => (
          <GameCard key={g.id} {...g} tint={TINTS[i % 6]} onOpen={open} />
        ))}
      </div>
      <MiniPlayer />
      <BottomNav />
    </KidScreen>
  )
}

export default function GamesPage() {
  return <Suspense fallback={<div className="min-h-screen bg-cream" />}><GamesContent /></Suspense>
}
