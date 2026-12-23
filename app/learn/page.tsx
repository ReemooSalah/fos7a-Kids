'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import BottomNav from '@/components/BottomNav'
import MiniPlayer from '@/components/MiniPlayer'
import Mascot from '@/components/ui/Mascot'
import Scene from '@/components/ui/Scene'
import { ForwardIcon } from '@/components/ui/icons'
import { KidHeader, KidScreen, ProgressBar } from '@/components/ui/Kid'
import { arabicLetters } from '@/lib/letters'
import { englishLetters } from '@/lib/english'
import { countries } from '@/lib/countries'
import { getAllContent, loadContent } from '@/lib/contentStore'
import { getHistory, getLearn, getLetterProgress, type LearnProgress } from '@/lib/store'

export default function LearnPage() {
  const [ar, setAr] = useState(0)
  const [lp, setLp] = useState<LearnProgress | null>(null)
  const [prophets, setProphets] = useState({ done: 0, total: 16 })

  useEffect(() => {
    setAr(getLetterProgress().learned.length); setLp(getLearn())
    const history = getHistory()
    const apply = (all: ReturnType<typeof getAllContent>) => {
      const list = all.filter(c => c.category === 'prophets')
      setProphets({ done: list.filter(c => history.includes(c.id)).length, total: list.length || 16 })
    }
    apply(getAllContent()); loadContent().then(apply)
  }, [])

  const sections = [
    { href: '/letters', title: 'الحروف العربية', glyph: 'أ', size: 28, bg: '#E4DAFB', done: ar, total: arabicLetters.length },
    { href: '/english', title: 'English Letters', glyph: 'Aa', size: 22, bg: '#FFD6E0', done: lp?.english.learned.length ?? 0, total: englishLetters.length },
    { href: '/numbers', title: 'الأرقام من 0 إلى 100', glyph: '123', size: 18, bg: '#CFEFBF', done: lp?.numbers.filter(k => +k <= 20).length ?? 0, total: 21 },
    { href: '/math', title: 'الحساب', glyph: '+ ×', size: 20, bg: '#BFE6F7', done: Math.min(lp?.math.correct ?? 0, 50), total: 50 },
    { href: '/world', title: 'الدول والعواصم', glyph: 'ع', size: 26, bg: '#FFE2BD', done: lp?.countries.length ?? 0, total: countries.length },
    { href: '/prophets', title: 'قصص الأنبياء', glyph: 'ق', size: 26, bg: '#FFE9B0', done: prophets.done, total: prophets.total },
  ]

  return (
    <KidScreen>
      <KidHeader title="هيا نتعلّم" subtitle="اختر ما تريد أن تتعلمه اليوم" back={false} />

      <div className="relative mt-2.5 h-[150px] rounded-[28px] overflow-hidden">
        <Scene variant="green" />
        <div className="absolute right-[18px] bottom-1.5"><Mascot size={78} explorer /></div>
      </div>

      <div className="flex flex-col gap-2.5 mt-3">
        {sections.map(s => (
          <Link key={s.href} href={s.href} className="flex items-center gap-3 h-[72px] ps-3 pe-3.5 bg-white rounded-[26px] shadow-card btn-press">
            <span className="flex-none flex items-center justify-center w-[52px] h-[52px] rounded-[18px] glyph" style={{ background: s.bg, fontSize: s.size }} aria-hidden="true">{s.glyph}</span>
            <span className="flex-1 min-w-0 flex flex-col gap-1.5">
              <span className="font-display text-[17px] leading-[22px] truncate">{s.title}</span>
              <span className="flex items-center gap-2">
                <ProgressBar value={s.done} max={s.total} className="flex-1" />
                <span className="text-xs font-bold leading-4 text-muted whitespace-nowrap">{s.done} / {s.total}</span>
              </span>
            </span>
            <ForwardIcon />
          </Link>
        ))}
      </div>

      <MiniPlayer />
      <BottomNav />
    </KidScreen>
  )
}
