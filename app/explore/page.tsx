'use client'

import { Suspense, useState, useEffect } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import BottomNav from '@/components/BottomNav'
import MiniPlayer from '@/components/MiniPlayer'
import Scene from '@/components/ui/Scene'
import { LockIcon, PlayIcon, SearchIcon } from '@/components/ui/icons'
import { KidHeader, KidScreen, SectionTitle, TINTS } from '@/components/ui/Kid'
import { type ContentItem } from '@/lib/data'
import { getAllContent, loadContent } from '@/lib/contentStore'
import { AGE_BANDS, inBand } from '@/lib/ages'
import { getProfile, isPremiumActive } from '@/lib/store'

const CATEGORIES = [
  { id: 'all', label: 'الكل' },
  { id: 'prophets', label: 'الأنبياء' },
  { id: 'stories', label: 'قصص' },
  { id: 'nasheeds', label: 'أناشيد' },
  { id: 'quran', label: 'قرآن' },
  { id: 'podcast', label: 'بودكاست' },
  { id: 'lessons', label: 'دروس' },
]

const KIND: Record<string, string> = { prophets: 'قصص الأنبياء', stories: 'قصص', nasheeds: 'أناشيد', quran: 'قرآن', podcast: 'بودكاست', lessons: 'دروس' }

function ExploreContent() {
  const searchParams = useSearchParams()
  const [category, setCategory] = useState(searchParams.get('category') || 'all')
  const [q, setQ] = useState('')
  const [age, setAge] = useState('all')
  const [items, setItems] = useState<ContentItem[]>([])
  const [premium, setPremium] = useState(false)

  useEffect(() => { setItems(getAllContent()); loadContent().then(setItems); setPremium(isPremiumActive())
    // نبدأ بعمر الطفل المسجّل، ويقدر يفتح كل الأعمار
    const childAge = getProfile()?.age
    setAge(AGE_BANDS.find(b => childAge && childAge >= b.min && childAge <= b.max)?.id ?? 'all')
  }, [])

  const query = q.trim()
  const band = AGE_BANDS.find(b => b.id === age)
  const filtered = items.filter(item => {
    if (item.category === 'letters') return false
    if (category !== 'all' && item.category !== category) return false
    if (band && !query && !inBand(item, band)) return false
    if (query && !`${item.title} ${item.subtitle ?? ''}`.includes(query)) return false
    return true
  })
  const trending = filtered.filter(i => i.isTrending)
  const list = trending.length && category === 'all' && !query ? [...trending, ...filtered.filter(i => !i.isTrending)] : filtered

  return (
    <KidScreen>
      <KidHeader title="اكتشف" back={false} />

      <label className="flex items-center gap-2.5 h-[52px] mt-1.5 px-[18px] bg-white rounded-full shadow-card">
        <SearchIcon />
        <input
          type="search"
          value={q}
          onChange={e => setQ(e.target.value)}
          placeholder="ابحث عن قصة أو حرف أو نشيد"
          aria-label="بحث"
          className="flex-1 min-w-0 h-11 bg-transparent outline-none text-base text-ink placeholder:text-muted"
        />
      </label>

      <div className="flex gap-2 mt-3 overflow-x-auto -mx-[18px] px-[18px] pb-1">
        {CATEGORIES.map(c => {
          const on = category === c.id
          return (
            <button key={c.id} type="button" onClick={() => setCategory(c.id)} aria-pressed={on}
              className={`flex-none h-11 px-[18px] rounded-full font-display text-[15px] btn-press ${on ? 'bg-ink text-white' : 'bg-white shadow-[0_4px_12px_rgba(58,45,99,0.08)]'}`}>
              {c.label}
            </button>
          )
        })}
      </div>

      <div className="flex gap-2 mt-2 overflow-x-auto -mx-[18px] px-[18px] pb-1" role="group" aria-label="العمر">
        {[{ id: 'all', label: 'كل الأعمار' }, ...AGE_BANDS].map(b => (
          <button key={b.id} type="button" onClick={() => setAge(b.id)} aria-pressed={age === b.id}
            className={`flex-none h-11 px-4 rounded-full text-[14px] font-bold btn-press ${age === b.id ? 'bg-sun' : 'bg-white/70 text-muted'}`}>
            {b.label}
          </button>
        ))}
      </div>

      <div className="relative mt-3 h-[110px] rounded-[28px] overflow-hidden">
        <Scene variant="sea" />
        <div className="absolute right-4 top-3.5 flex flex-col gap-0.5">
          <span className="font-display text-xl leading-[26px]">استمع وتعلّم</span>
          <span className="text-[13px] leading-[18px] font-medium">قصص، أناشيد وقرآن</span>
        </div>
      </div>

      <SectionTitle end={`${list.length}`}>{category === 'all' && !query ? 'الأكثر استماعاً' : 'النتائج'}</SectionTitle>
      {list.length === 0 ? (
        <p className="text-center text-muted py-10 font-bold">لا توجد نتائج مطابقة</p>
      ) : (
        <div className="flex flex-col gap-2.5">
          {list.map((item, i) => {
            const locked = item.isPremium && !premium
            return (
              <Link key={item.id} href={`/content?id=${item.id}`} className="flex items-center gap-3 min-h-[68px] py-2.5 px-3 bg-white rounded-3xl shadow-card btn-press">
                <span className="relative flex-none flex items-center justify-center w-12 h-12 rounded-2xl text-2xl overflow-hidden" style={{ background: TINTS[(i + 3) % 6] }} aria-hidden="true">
                  {item.imageUrl ? <img src={item.imageUrl} alt="" className="w-full h-full object-cover" /> : item.emoji}
                </span>
                <span className="flex-1 min-w-0 flex flex-col">
                  <span className="font-display text-[17px] leading-[22px] truncate">{item.title}</span>
                  <span className="text-[13px] leading-[18px] text-muted truncate">{KIND[item.category] || item.subtitle} · {item.duration}</span>
                </span>
                {locked ? (
                  <span className="flex-none flex items-center gap-1 h-7 px-2.5 bg-butter rounded-full text-xs font-bold"><LockIcon size={14} />بلس</span>
                ) : (
                  <span className="flex-none flex items-center justify-center w-11 h-11 bg-sun rounded-full"><PlayIcon size={16} /></span>
                )}
              </Link>
            )
          })}
        </div>
      )}

      <MiniPlayer />
      <BottomNav />
    </KidScreen>
  )
}

export default function ExplorePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-cream" />}>
      <ExploreContent />
    </Suspense>
  )
}
