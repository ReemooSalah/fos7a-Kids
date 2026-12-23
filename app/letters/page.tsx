'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import BottomNav from '@/components/BottomNav'
import MiniPlayer from '@/components/MiniPlayer'
import { SpeakerIcon } from '@/components/ui/icons'
import { KidHeader, KidScreen, RoundButton, SectionTitle, TINTS } from '@/components/ui/Kid'
import { arabicLetters } from '@/lib/letters'
import { getLetterProgress } from '@/lib/store'
import { speak } from '@/lib/speech'

export default function LettersPage() {
  const [learned, setLearned] = useState<string[]>([])
  const [written, setWritten] = useState<string[]>([])

  useEffect(() => {
    const p = getLetterProgress()
    setLearned(p.learned); setWritten(p.written)
  }, [])

  const nextLetter = arabicLetters.find(l => !learned.includes(l.id)) || arabicLetters[0]

  return (
    <KidScreen>
      <KidHeader
        title="الحروف العربية"
        backHref="/learn"
        right={
          <RoundButton tone="sun" label="استمع لأسماء الحروف" onClick={() => speak('أ ب ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل م ن ه و ي')}>
            <SpeakerIcon />
          </RoundButton>
        }
      />

      <Link href={`/letters/${nextLetter.id}`} className="relative flex items-center gap-3.5 mt-3 h-[130px] px-4 py-3.5 bg-sun rounded-[30px] overflow-hidden shadow-sun btn-press">
        <svg viewBox="0 0 354 130" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 w-full h-full" aria-hidden="true">
          <circle cx="40" cy="30" r="12" fill="#FF7A6B" />
          <path d="M0 108 Q70 84 150 104 T354 96 V130 H0z" fill="#FF9F1C" />
          <g><rect x="22" y="96" width="6" height="18" rx="3" fill="#8A5A3C" /><circle cx="25" cy="90" r="12" fill="#4FB36A" /></g>
        </svg>
        <span className="relative flex-none w-[84px] h-24 flex items-center justify-center bg-white rounded-[26px] glyph text-[68px]" aria-hidden="true">{nextLetter.char}</span>
        <span className="relative flex-1 min-w-0 flex flex-col gap-1">
          <span className="text-[13px] font-bold leading-[18px]">{learned.length ? 'أكمل من هنا' : 'ابدأ من هنا'}</span>
          <span className="font-display text-[22px] leading-7 truncate">{nextLetter.name} — {nextLetter.words[0].word}</span>
          <span className="self-start flex items-center h-9 px-4 bg-ink text-white rounded-full font-display text-[15px]">ابدأ الدرس</span>
        </span>
      </Link>

      <div className="grid grid-cols-3 gap-2 mt-3">
        {[{ v: `${learned.length} / ${arabicLetters.length}`, l: 'حرفاً' }, { v: learned.length, l: 'استمعت' }, { v: written.length, l: 'كتبت' }].map(s => (
          <div key={s.l} className="flex flex-col items-center justify-center h-14 bg-white rounded-[20px] shadow-card">
            <span className="font-display text-lg leading-[22px]">{s.v}</span>
            <span className="text-xs leading-[14px] text-muted font-bold">{s.l}</span>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2.5 mt-3">
        <Link href="/games?game=order" className="flex items-center justify-center h-12 bg-blush rounded-full font-display text-base btn-press">ترتيب الحروف</Link>
        <Link href="/games?game=spell" className="flex items-center justify-center h-12 bg-mint rounded-full font-display text-base btn-press">كوّن الكلمة</Link>
      </div>

      <SectionTitle>كل الحروف</SectionTitle>
      <div className="grid grid-cols-7 gap-1.5">
        {arabicLetters.map((l, i) => {
          const isNext = l.id === nextLetter.id
          const done = learned.includes(l.id)
          return (
            <Link
              key={l.id}
              href={`/letters/${l.id}`}
              aria-label={`حرف ${l.name}${done ? '، تعلّمته' : ''}`}
              className="relative flex items-center justify-center h-[46px] rounded-2xl glyph text-2xl btn-press"
              style={isNext ? { background: '#FFB703', boxShadow: '0 0 0 3px #fff, 0 4px 10px rgba(255,159,28,0.5)' } : { background: TINTS[i % 6] }}
            >
              {l.char}
              {done && <span className="absolute -top-1 -left-1 w-4 h-4 rounded-full bg-white shadow text-[9px] flex items-center justify-center text-ink" aria-hidden="true">✓</span>}
            </Link>
          )
        })}
      </div>

      <MiniPlayer />
      <BottomNav />
    </KidScreen>
  )
}
