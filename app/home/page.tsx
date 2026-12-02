'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import BottomNav from '@/components/BottomNav'
import MiniPlayer from '@/components/MiniPlayer'
import JourneyMap, { type JourneyNode } from '@/components/JourneyMap'
import Mascot from '@/components/ui/Mascot'
import { LockIcon, PlayIcon } from '@/components/ui/icons'
import { StarPill } from '@/components/ui/Kid'
import { arabicLetters } from '@/lib/letters'
import { englishLetters } from '@/lib/english'
import { countries } from '@/lib/countries'
import { getAllContent, loadContent } from '@/lib/contentStore'
import { getHistory, getLearn, getLetterProgress, getProfile, getStars, type ChildProfile, type LearnProgress } from '@/lib/store'

export default function HomePage() {
  const [profile, setProfile] = useState<ChildProfile | null>(null)
  const [stars, setStars] = useState(0)
  const [learned, setLearned] = useState<string[]>([])
  const [lp, setLp] = useState<LearnProgress | null>(null)
  const [prophets, setProphets] = useState({ done: 0, total: 16 })

  useEffect(() => {
    setProfile(getProfile()); setStars(getStars())
    setLearned(getLetterProgress().learned); setLp(getLearn())
    const history = getHistory()
    const apply = (all: ReturnType<typeof getAllContent>) => {
      const list = all.filter(c => c.category === 'prophets')
      setProphets({ done: list.filter(c => history.includes(c.id)).length, total: list.length || 16 })
    }
    apply(getAllContent()); loadContent().then(apply)
  }, [])

  const nextLetter = arabicLetters.find(l => !learned.includes(l.id)) || arabicLetters[0]
  const name = profile?.childName?.trim()

  const nodes: JourneyNode[] = [
    { title: 'الحروف', done: learned.length, total: arabicLetters.length, href: '/letters', bg: '#E4DAFB', glyph: 'أ', glyphSize: 24 },
    { title: 'English', done: lp?.english.learned.length ?? 0, total: englishLetters.length, href: '/english', bg: '#FFD6E0', glyph: 'Aa', glyphSize: 20 },
    { title: 'الأرقام', done: lp?.numbers.filter(k => +k <= 20).length ?? 0, total: 21, href: '/numbers', bg: '#CFEFBF', glyph: '123', glyphSize: 16 },
    { title: 'الحساب', done: Math.min(lp?.math.correct ?? 0, 50), total: 50, href: '/math', bg: '#BFE6F7', glyph: '+ ×', glyphSize: 18 },
    { title: 'الدول', done: lp?.countries.length ?? 0, total: countries.length, href: '/world', bg: '#FFE2BD', icon: 'globe' },
    { title: 'الأنبياء', done: prophets.done, total: prophets.total, href: '/prophets', bg: '#FFE9B0', icon: 'book' },
  ]

  return (
    <div className="min-h-screen bg-cream text-ink">
      <div className="px-[18px] pt-5">
        <div className="flex items-center gap-2.5 h-14">
          <span className="flex-none flex items-center justify-center w-14 h-14 bg-white rounded-full shadow-soft">
            <Mascot size={46} />
          </span>
          <div className="flex-1 min-w-0">
            <p className="font-display text-[22px] leading-7 truncate">أهلاً يا {name || 'بطل'}!</p>
            <p className="text-sm leading-[18px] text-muted">جاهز لمغامرة اليوم؟</p>
          </div>
          <StarPill stars={stars} href="/rewards" />
          <Link href="/parent-gate?next=/parent-dashboard" aria-label="منطقة الأهل" className="flex-none flex items-center justify-center w-11 h-11 bg-white rounded-full shadow-soft btn-press">
            <LockIcon />
          </Link>
        </div>

        <Link href={`/letters/${nextLetter.id}`} className="flex items-center gap-3 mt-3 h-16 ps-3.5 pe-2 bg-sun rounded-[32px] shadow-sun btn-press">
          <span className="flex-none flex items-center justify-center w-11 h-11 bg-white rounded-full glyph text-[28px]" aria-hidden="true">{nextLetter.char}</span>
          <span className="flex-1 min-w-0 flex flex-col">
            <span className="text-xs leading-4 font-bold">مهمة اليوم</span>
            <span className="font-display text-lg leading-6 truncate">نتعلّم حرف {nextLetter.name}</span>
          </span>
          <span className="flex-none flex items-center justify-center w-12 h-12 bg-ink rounded-full">
            <PlayIcon color="#fff" />
          </span>
        </Link>
      </div>

      <div className="mt-12">
        <JourneyMap nodes={nodes} />
        <div className="h-[84px] bg-[#CFEFBF]" />
      </div>

      <MiniPlayer />
      <BottomNav />
    </div>
  )
}
