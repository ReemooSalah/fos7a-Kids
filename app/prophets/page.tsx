'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import BottomNav from '@/components/BottomNav'
import MiniPlayer from '@/components/MiniPlayer'
import { LockIcon, NextIcon, PlayIcon, PrevIcon } from '@/components/ui/icons'
import { KidHeader, KidScreen, SectionTitle, TINTS } from '@/components/ui/Kid'
import { getAllContent, loadContent } from '@/lib/contentStore'
import { type ContentItem } from '@/lib/data'
import { getHistory, isPremiumActive } from '@/lib/store'

const BARS = [8, 14, 22, 12, 26, 18, 10, 24, 16, 28, 12, 20, 8, 26, 14, 20, 28, 10, 22, 16, 8, 24, 18, 12, 26, 14, 20, 10, 22, 16, 12, 24, 18, 10, 20, 14]

export default function ProphetsPage() {
  const [items, setItems] = useState<ContentItem[]>([])
  const [history, setHistory] = useState<string[]>([])
  const [premium, setPremium] = useState(false)
  const [sel, setSel] = useState<number | null>(null)

  useEffect(() => {
    const apply = (all: ContentItem[]) => setItems(all.filter(c => c.category === 'prophets').sort((a, b) => (a.order ?? 99) - (b.order ?? 99)))
    apply(getAllContent()); loadContent().then(apply)
    setHistory(getHistory()); setPremium(isPremiumActive())
  }, [])

  const listened = items.filter(i => history.includes(i.id)).length
  const firstNew = Math.max(0, items.findIndex(i => !history.includes(i.id)))
  const idx = sel ?? firstNew
  const cur = items[idx]
  const curLocked = !!cur?.isPremium && !premium
  const firstChar = (t: string) => t.replace(/^(?:(?:قصة|سيدنا|النبي)\s+)+/, '').trim().charAt(0)

  return (
    <KidScreen>
      <KidHeader title="قصص الأنبياء" backHref="/learn" right={<span className="text-sm font-bold text-muted">{listened} / {items.length}</span>} />

      {cur && (
        <div className="flex flex-col items-center gap-1 mt-3 px-[18px] pt-[18px] pb-4 bg-white rounded-[32px] shadow-lift">
          <span className="flex items-center justify-center w-[104px] h-[104px] bg-sun rounded-full overflow-hidden" style={{ boxShadow: '0 8px 18px rgba(255,159,28,0.4)' }}>
            {cur.imageUrl ? <img src={cur.imageUrl} alt="" className="w-full h-full object-cover" /> : <span className="glyph text-[60px]" aria-hidden="true">{firstChar(cur.title)}</span>}
          </span>
          <span className="text-xs font-bold leading-4 text-muted mt-1">القصة {idx + 1} من {items.length}</span>
          <span className="font-display text-2xl leading-7 text-center">{cur.title}</span>
          <div className="flex items-center justify-center gap-[3px] h-[30px] mt-0.5" aria-hidden="true">
            {BARS.map((h, i) => <span key={i} className="w-1 rounded-sm" style={{ height: h, background: i < Math.round(((cur.progress ?? 0) / 100) * BARS.length) || i < 3 ? '#FFB703' : '#E4DAFB' }} />)}
          </div>
          <div className="flex items-center justify-center gap-[22px] mt-0.5">
            <button type="button" aria-label="القصة السابقة" disabled={idx === 0} onClick={() => setSel(Math.max(0, idx - 1))} className="flex items-center justify-center w-11 h-11 bg-mist rounded-full btn-press disabled:opacity-40"><PrevIcon /></button>
            <Link href={`/content?id=${cur.id}`} aria-label={curLocked ? 'القصة في فسحة بلس' : 'تشغيل القصة'}
              className="flex items-center justify-center w-[60px] h-[60px] bg-sun rounded-full btn-press" style={{ boxShadow: '0 8px 18px rgba(255,159,28,0.45)' }}>
              {curLocked ? <LockIcon size={24} /> : <PlayIcon size={24} />}
            </Link>
            <button type="button" aria-label="القصة التالية" disabled={idx >= items.length - 1} onClick={() => setSel(Math.min(items.length - 1, idx + 1))} className="flex items-center justify-center w-11 h-11 bg-mist rounded-full btn-press disabled:opacity-40"><NextIcon /></button>
          </div>
        </div>
      )}

      <SectionTitle>رحلة القصص</SectionTitle>
      <div className="flex flex-col gap-2">
        {items.map((item, i) => {
          const locked = item.isPremium && !premium
          const done = history.includes(item.id)
          return (
            <Link key={item.id} href={`/content?id=${item.id}`}
              className={`flex items-center gap-3 h-14 px-3 rounded-[22px] shadow-[0_6px_16px_rgba(58,45,99,0.08)] btn-press ${locked ? 'bg-sand' : 'bg-white'}`}>
              <span className="flex-none flex items-center justify-center w-9 h-9 rounded-full glyph text-base" style={{ background: locked ? '#fff' : i === idx ? '#FFB703' : TINTS[(i + 1) % 6] }}>{done ? '✓' : i + 1}</span>
              <span className="flex-1 min-w-0 font-display text-[17px] leading-[22px] truncate">{item.title}</span>
              {locked ? (
                <span className="flex-none flex items-center gap-1 text-xs font-bold px-2.5 h-7 bg-butter rounded-full"><LockIcon size={14} />فسحة بلس</span>
              ) : (
                <span className="flex-none text-xs font-bold text-muted">{item.duration}</span>
              )}
            </Link>
          )
        })}
      </div>

      <MiniPlayer />
      <BottomNav />
    </KidScreen>
  )
}
