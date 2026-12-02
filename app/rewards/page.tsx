'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { badges, levels } from '@/lib/data'
import BottomNav from '@/components/BottomNav'
import MiniPlayer from '@/components/MiniPlayer'
import Mascot from '@/components/ui/Mascot'
import { CheckIcon, HeartIcon, LockIcon, StarIcon } from '@/components/ui/icons'
import { KidHeader, KidScreen, SectionTitle } from '@/components/ui/Kid'
import { getBadges, getDailyLogs, getLetterProgress, getProfile, getStars, type ChildProfile } from '@/lib/store'

// أيام متتالية فيها نشاط مسجّل حتى اليوم
function streakDays(): number {
  const days = new Set(getDailyLogs().map(l => l.date))
  let n = 0
  const d = new Date()
  while (days.has(d.toISOString().slice(0, 10))) { n++; d.setDate(d.getDate() - 1) }
  return n
}

export default function RewardsPage() {
  const [stars, setStars] = useState(0)
  const [unlocked, setUnlocked] = useState<string[]>([])
  const [profile, setProfile] = useState<ChildProfile | null>(null)
  const [today, setToday] = useState({ listened: false, played: false, letter: false })
  const [streak, setStreak] = useState(0)

  useEffect(() => {
    setStars(getStars()); setUnlocked(getBadges()); setProfile(getProfile()); setStreak(streakDays())
    const lp = getLetterProgress()
    const t = new Date().toISOString().slice(0, 10)
    const log = getDailyLogs().find(l => l.date === t)
    setToday({ listened: !!log, played: parseInt(localStorage.getItem('fos7a_game_wins') || '0', 10) > 0, letter: lp.learned.length > 0 })
  }, [])

  const current = levels.reduce((acc, l) => (stars >= l.minStars ? l : acc), levels[0])
  const next = levels.find(l => l.minStars > stars)
  const pct = next ? ((stars - current.minStars) / (next.minStars - current.minStars)) * 100 : 100

  const DAILY = [
    { text: 'استمع إلى قصة', done: today.listened, stars: 10, href: '/prophets' },
    { text: 'تعلّم حرفاً جديداً', done: today.letter, stars: 15, href: '/letters' },
    { text: 'العب لعبة واحدة', done: today.played, stars: 15, href: '/games' },
  ]

  return (
    <KidScreen>
      <KidHeader title="إنجازاتي" back={false} />

      <div className="flex items-center gap-3.5 mt-2 min-h-[118px] px-4 py-3.5 bg-white rounded-[30px] shadow-lift">
        <span className="flex-none flex items-center justify-center w-[84px] h-[84px] bg-butter rounded-[28px]"><Mascot size={68} /></span>
        <div className="flex-1 min-w-0 flex flex-col gap-1">
          <p className="font-display text-[21px] leading-[26px] truncate">{profile?.childName || 'صديقي'} · {current.name}</p>
          <div className="h-3 bg-mist rounded-md overflow-hidden" role="progressbar" aria-label={next ? `التقدّم نحو مستوى ${next.name}` : 'أعلى مستوى'} aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full bg-sun rounded-md transition-all" style={{ width: `${pct}%` }} />
          </div>
          <p className="text-[13px] leading-[18px] text-muted">{next ? `تحتاج ${next.minStars - stars} نجمة لتصل إلى «${next.name}»` : 'وصلت لأعلى مستوى!'}</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 mt-2.5">
        {[{ v: stars, l: 'نجمة', bg: '#FFE9B0' }, { v: `${unlocked.length} / ${badges.length}`, l: 'شارة', bg: '#FFD6E0' }, { v: streak, l: 'أيام متتالية', bg: '#BFE6F7' }].map(s => (
          <div key={s.l} className="flex flex-col items-center justify-center h-[60px] rounded-[22px]" style={{ background: s.bg }}>
            <span className="font-display text-xl leading-6">{s.v}</span>
            <span className="text-xs leading-[14px] font-bold">{s.l}</span>
          </div>
        ))}
      </div>

      <SectionTitle>تحديات اليوم</SectionTitle>
      <div className="flex flex-col gap-2">
        {DAILY.map(d => (
          <Link key={d.text} href={d.href} className={`flex items-center gap-3 h-[52px] px-3 rounded-[22px] shadow-[0_6px_16px_rgba(58,45,99,0.08)] btn-press ${d.done ? 'bg-mint' : 'bg-white'}`}>
            <span className={`flex-none flex items-center justify-center w-7 h-7 rounded-full ${d.done ? 'bg-white' : 'border-[2.5px] border-[#C9BFE6]'}`} aria-hidden="true">{d.done && <CheckIcon />}</span>
            <span className={`flex-1 min-w-0 font-bold text-base leading-[22px] ${d.done ? 'line-through' : ''}`}>{d.text}</span>
            <span className="flex items-center gap-1 font-display text-sm px-2.5 h-[30px] bg-butter rounded-full">+{d.stars}<StarIcon size={14} /></span>
          </Link>
        ))}
      </div>

      <SectionTitle end={`${unlocked.length} / ${badges.length}`}>الشارات</SectionTitle>
      <div className="grid grid-cols-6 gap-2" role="list">
        {badges.map(b => {
          const u = unlocked.includes(b.id)
          return (
            <span key={b.id} role="listitem" title={b.description} aria-label={u ? `شارة: ${b.name}` : `شارة مقفلة: ${b.description}`}
              className={`flex items-center justify-center h-12 rounded-[18px] ${u ? 'bg-white shadow-card text-2xl' : 'bg-sand'}`}>
              {u ? b.emoji : <LockIcon size={20} color="#6B6290" />}
            </span>
          )
        })}
      </div>

      <Link href="/library" className="flex items-center gap-3 mt-3 h-14 px-4 bg-lilac rounded-3xl btn-press">
        <HeartIcon />
        <span className="flex-1 flex flex-col">
          <span className="font-display text-[17px] leading-[22px]">مكتبتي</span>
          <span className="text-xs leading-4">المفضلة والمحفوظات</span>
        </span>
      </Link>

      <MiniPlayer />
      <BottomNav />
    </KidScreen>
  )
}
