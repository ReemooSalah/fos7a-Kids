'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Mascot from '@/components/ui/Mascot'
import { CrownIcon, ForwardIcon, LockIcon } from '@/components/ui/icons'
import { KidHeader, KidScreen } from '@/components/ui/Kid'
import { getAllContent, loadContent } from '@/lib/contentStore'
import { arabicLetters } from '@/lib/letters'
import { dayKey, getBadges, getDailyLogs, getHistory, getLearn, getLetterProgress, getProfile, getStars, isPremiumActive, type ChildProfile, type DayLog, type LearnProgress } from '@/lib/store'
import { hasAccount } from '@/lib/account'
import { isMobileBuild } from '@/lib/native'
import type { ContentItem } from '@/lib/data'

const DAY_NAMES = ['أحد', 'اثن', 'ثلا', 'أرب', 'خمي', 'جمع', 'سبت']

export default function ParentDashboardPage() {
  const [profile, setProfile] = useState<ChildProfile | null>(null)
  const [logs, setLogs] = useState<DayLog[]>([])
  const [history, setHistory] = useState<ContentItem[]>([])
  const [letters, setLetters] = useState({ learned: [] as string[], written: [] as string[] })
  const [stars, setStars] = useState(0)
  const [badgeCount, setBadgeCount] = useState(0)
  const [learn, setLearn] = useState<LearnProgress | null>(null)
  const [premium, setPremium] = useState(false)
  const [account, setAccount] = useState(false)

  useEffect(() => {
    setProfile(getProfile()); setLogs(getDailyLogs()); setStars(getStars()); setBadgeCount(getBadges().length); setLearn(getLearn()); setPremium(isPremiumActive()); setAccount(hasAccount())
    const mapHistory = (all: ContentItem[]) => setHistory(getHistory().map(id => all.find(c => c.id === id)).filter(Boolean) as ContentItem[])
    mapHistory(getAllContent()); loadContent().then(mapHistory)
    setLetters(getLetterProgress())
  }, [])

  // آخر 7 أيام
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i))
    const key = dayKey(d)
    const log = logs.find(l => l.date === key)
    return { day: DAY_NAMES[d.getDay()], minutes: Math.round(log?.minutes || 0), items: log?.items.length || 0, isToday: i === 6 }
  })
  const totalMin = week.reduce((a, b) => a + b.minutes, 0)
  const maxMin = Math.max(...week.map(w => w.minutes), 1)
  const byCategory = history.reduce<Record<string, number>>((acc, c) => { acc[c.category] = (acc[c.category] || 0) + 1; return acc }, {})
  const catLabel: Record<string, string> = { prophets: 'الأنبياء', stories: 'القصص', nasheeds: 'الأناشيد', quran: 'القرآن', podcast: 'بودكاست' }

  const card = 'bg-white rounded-[28px] shadow-card p-[18px]'
  const settingsRows = [
    ...(account ? [{ label: 'الأطفال', hint: 'تبديل الطفل أو إضافة طفل أو تعديل بياناته', href: '/children' }] : []),
    { label: 'إدارة الاشتراك', hint: premium ? 'اشتراكك مفعّل' : 'الباقات والتجربة المجانية', href: '/subscription' },
    { label: 'صوت القراءة والإعدادات', hint: 'الصوت والسرعة وتسجيل الخروج', href: '/settings' },
    { label: 'لوحة التحكم', hint: 'رفع محتوى وأصوات', href: '/admin' },
  ].filter(r => r.href !== '/admin' || !isMobileBuild)

  return (
    <KidScreen nav={false} className="flex flex-col gap-3">
      <KidHeader title="منطقة الأهل" backHref="/home" />

      <div className="flex items-center gap-2.5 px-3.5 py-3 bg-mint rounded-[22px]">
        <LockIcon size={24} />
        <span className="flex-1 text-sm leading-5 font-medium">هذه المنطقة تُفتح بسؤال حسابي حتى لا يصل إليها الطفل.</span>
      </div>

      <div className="flex items-center gap-3.5 px-4 py-3.5 bg-white rounded-[28px] shadow-card">
        <span className="flex-none flex items-center justify-center w-[72px] h-[72px] bg-butter rounded-3xl text-4xl">{profile?.avatar || <Mascot size={56} />}</span>
        <div className="flex-1 min-w-0">
          <p className="font-display text-xl leading-[26px] truncate">{profile?.childName || 'ملف الطفل'}</p>
          <p className="text-sm leading-5 text-muted truncate">{profile?.age ? `${profile.age} سنوات · ` : ''}الباقة الحالية: {premium ? 'مميزة' : 'مجانية'}</p>
        </div>
        <div className="text-center"><p className="font-display text-2xl leading-7">{stars}</p><p className="text-muted text-[11px] font-bold">نجمة</p></div>
      </div>

      {!premium && (
        <Link href="/subscription" className="flex items-center gap-3 h-[76px] px-4 bg-sun rounded-[28px] shadow-sun btn-press">
          <CrownIcon />
          <span className="flex-1 flex flex-col">
            <span className="font-display text-[19px] leading-6">جرّب فسحة بلس</span>
            <span className="text-[13px] leading-[18px]">7 أيام مجاناً · قصص كاملة وتقرير أسبوعي</span>
          </span>
        </Link>
      )}

      <div className={card}>
        <h2 className="font-display text-lg mb-3">التقرير الأسبوعي</h2>
        <div className="grid grid-cols-4 gap-2 mb-5">
          {[{ l: 'دقيقة', v: totalMin, bg: '#FFE9B0' }, { l: 'استماع', v: history.length, bg: '#FFD6E0' }, { l: 'حروف', v: `${letters.learned.length}/28`, bg: '#E4DAFB' }, { l: 'شارات', v: badgeCount, bg: '#BFE6F7' }].map(s => (
            <div key={s.l} className="rounded-[18px] py-2.5 text-center" style={{ background: s.bg }}><p className="font-display text-lg leading-6">{s.v}</p><p className="text-[11px] font-bold">{s.l}</p></div>
          ))}
        </div>
        <h3 className="text-muted text-xs font-bold mb-3">دقائق الاستماع اليومي</h3>
        <div className="flex items-end gap-1.5 h-24">
          {week.map((w, i) => (
            <div key={i} className="flex-1 flex flex-col items-center gap-1">
              <span className="text-[10px] text-muted font-bold">{w.minutes || ''}</span>
              <div className="w-full rounded-t-lg transition-all" style={{ height: `${Math.max((w.minutes / maxMin) * 64, 4)}px`, background: w.isToday ? '#FFB703' : '#E4DAFB' }} />
              <span className="text-muted text-[11px] font-bold">{w.day}</span>
            </div>
          ))}
        </div>
        {totalMin === 0 && <p className="text-center text-xs text-muted mt-3">لا يوجد نشاط مسجّل هذا الأسبوع بعد</p>}
      </div>

      <div className={card}>
        <h2 className="font-display text-lg mb-3">التعلّم بالأرقام</h2>
        <div className="grid grid-cols-2 gap-2">
          {[{ l: 'حروف إنجليزية', v: `${learn?.english.learned.length ?? 0} / 26`, bg: '#FFD6E0' }, { l: 'أرقام 0–20', v: `${learn?.numbers.filter(k => +k <= 20).length ?? 0} / 21`, bg: '#CFEFBF' },
            { l: 'مسائل حساب', v: `${learn?.math.correct ?? 0} صحيحة من ${learn?.math.solved ?? 0}`, bg: '#BFE6F7' }, { l: 'دول تعرّف عليها', v: `${learn?.countries.length ?? 0}`, bg: '#FFE2BD' }].map(s => (
            <div key={s.l} className="rounded-[20px] p-3" style={{ background: s.bg }}><p className="text-xs font-bold text-muted">{s.l}</p><p className="font-display text-base mt-0.5">{s.v}</p></div>
          ))}
        </div>
      </div>

      <div className={card}>
        <h2 className="font-display text-lg mb-3">تقدّم الحروف العربية</h2>
        <div className="grid grid-cols-7 gap-1.5">
          {arabicLetters.map(l => {
            const learned = letters.learned.includes(l.id), written = letters.written.includes(l.id)
            return (
              <Link key={l.id} href={`/letters/${l.id}`} className="aspect-square rounded-xl flex items-center justify-center glyph text-lg"
                style={{ background: written ? '#FFB703' : learned ? '#E4DAFB' : '#F7EFD9', color: written || learned ? '#3A2D63' : '#6B6290' }}>{l.char}</Link>
            )
          })}
        </div>
        <div className="flex gap-4 mt-3 text-xs text-muted font-bold">
          <span><span className="inline-block w-3 h-3 rounded bg-sun align-middle ms-1" /> كتبه</span>
          <span><span className="inline-block w-3 h-3 rounded bg-lilac align-middle ms-1" /> استمع له</span>
          <span><span className="inline-block w-3 h-3 rounded bg-sand align-middle ms-1" /> لم يبدأ</span>
        </div>
      </div>

      {Object.keys(byCategory).length > 0 && (
        <div className={card}>
          <h2 className="font-display text-lg mb-3">ماذا يفضّل طفلك؟</h2>
          {Object.entries(byCategory).sort((a, b) => b[1] - a[1]).map(([cat, n]) => (
            <div key={cat} className="mb-2">
              <div className="flex justify-between text-sm mb-1"><span className="font-bold">{catLabel[cat] || cat}</span><span className="text-muted text-xs">{n}</span></div>
              <div className="h-2 bg-mist rounded-full"><div className="h-full rounded-full bg-sun" style={{ width: `${(n / history.length) * 100}%` }} /></div>
            </div>
          ))}
        </div>
      )}

      <div className={card}>
        <h2 className="font-display text-lg mb-3">آخر ما استمع إليه</h2>
        {history.length === 0 ? <p className="text-sm text-muted">لا يوجد سجل بعد</p> : (
          <div className="space-y-3">
            {history.slice(0, 5).map((item, i) => (
              <Link key={item.id} href={`/content?id=${item.id}`} className="flex items-center gap-3 btn-press">
                <span className="font-display w-5 text-sm">{i + 1}</span>
                <span className="text-2xl">{item.emoji}</span>
                <div className="flex-1 min-w-0"><p className="text-sm font-bold truncate">{item.title}</p><p className="text-muted text-xs truncate">{item.subtitle} · {item.duration}</p></div>
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white rounded-[28px] shadow-card overflow-hidden">
        {settingsRows.map((r, i) => (
          <Link key={r.href} href={r.href} className={`flex items-center gap-3 min-h-16 px-[18px] py-2 btn-press ${i < settingsRows.length - 1 ? 'border-b-2 border-sand' : ''}`}>
            <span className="flex-1 flex flex-col"><span className="font-bold text-base leading-[22px]">{r.label}</span><span className="text-[13px] leading-[18px] text-muted">{r.hint}</span></span>
            <ForwardIcon size={18} />
          </Link>
        ))}
      </div>
    </KidScreen>
  )
}
