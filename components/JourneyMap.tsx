'use client'

import Link from 'next/link'
import { BookIcon, GlobeIcon } from '@/components/ui/icons'

export interface JourneyNode {
  title: string
  done: number
  total: number
  href: string
  bg: string
  glyph?: string
  glyphSize?: number
  icon?: 'globe' | 'book'
}

// مواقع العقد على المسار المتعرّج (بإحداثيات لوحة 390×680)
const POS = [[270, 60], [120, 150], [270, 240], [120, 330], [270, 420], [120, 510]]
const W = 390, H = 600

// خريطة الرحلة: الأقسام كعقد كبيرة على طريق، والعقدة الحالية = أول قسم لم يكتمل
export default function JourneyMap({ nodes }: { nodes: JourneyNode[] }) {
  const current = Math.max(0, nodes.findIndex(n => n.done < n.total))
  return (
    <div className="relative w-full" style={{ aspectRatio: `${W} / ${H}` }}>
      <div className="absolute inset-0 overflow-hidden rounded-t-[36px] bg-[#CFEFBF]">
      <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 w-full h-full" aria-hidden="true">
        <ellipse cx="60" cy="600" rx="130" ry="60" fill="#B9E5A6" />
        <ellipse cx="350" cy="580" rx="110" ry="70" fill="#B9E5A6" />
        {[['#E6D28A', 56], ['#F8E9B0', 48]].map(([c, w]) => (
          <path key={c} d="M270 60 C270 105 120 105 120 150 C120 195 270 195 270 240 C270 285 120 285 120 330 C120 375 270 375 270 420 C270 465 120 465 120 510" fill="none" stroke={c as string} strokeWidth={w as number} strokeLinecap="round" />
        ))}
        <path d="M270 60 C270 105 120 105 120 150 C120 195 270 195 270 240 C270 285 120 285 120 330 C120 375 270 375 270 420 C270 465 120 465 120 510" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeDasharray="2 10" opacity="0.9" />
        <g><rect x="56" y="62" width="8" height="22" rx="3" fill="#8A5A3C" /><circle cx="60" cy="54" r="19" fill="#4FB36A" /><circle cx="50" cy="64" r="12" fill="#5DC078" /></g>
        <g><rect x="326" y="146" width="7" height="20" rx="3" fill="#8A5A3C" /><circle cx="329" cy="140" r="16" fill="#4FB36A" /></g>
        <g><rect x="40" y="248" width="7" height="22" rx="3" fill="#8A5A3C" /><circle cx="44" cy="240" r="17" fill="#4FB36A" /><circle cx="35" cy="250" r="11" fill="#5DC078" /></g>
        <g><rect x="316" y="330" width="6" height="14" rx="3" fill="#FFF4D9" /><path d="M304 332 Q319 306 334 332z" fill="#FF7A6B" /><circle cx="313" cy="324" r="2.5" fill="#fff" /><circle cx="324" cy="320" r="2" fill="#fff" /></g>
        <g><ellipse cx="62" cy="424" rx="42" ry="24" fill="#9ED9F2" /><ellipse cx="54" cy="420" rx="14" ry="5" fill="#fff" opacity="0.6" /></g>
        <g><rect x="296" y="498" width="46" height="34" rx="4" fill="#FF7A6B" /><path d="M290 500 L319 476 L348 500z" fill="#C8504A" /><rect x="311" y="512" width="16" height="20" rx="3" fill="#FFE9B0" /></g>
        <g><rect x="40" y="528" width="7" height="20" rx="3" fill="#8A5A3C" /><circle cx="44" cy="520" r="15" fill="#4FB36A" /></g>
      </svg>
      </div>
      {nodes.slice(0, POS.length).map((n, i) => {
        const [cx, cy] = POS[i]
        const isCur = i === current
        return (
          <Link
            key={n.title}
            href={n.href}
            aria-label={`${n.title}: ${n.done} من ${n.total}`}
            className="absolute flex flex-col items-center gap-px bg-white rounded-[26px] pt-2 px-1.5 pb-1.5 btn-press"
            style={{
              left: `${((cx - 54) / W) * 100}%`, top: `${((cy - 44) / H) * 100}%`, width: `${(108 / W) * 100}%`, minHeight: 88,
              boxShadow: (isCur ? '0 0 0 5px #FFB703,' : '') + '0 8px 18px rgba(58,45,99,0.18)',
            }}
          >
            {isCur && (
              <span className="absolute -top-[30px] left-1/2 -translate-x-1/2 whitespace-nowrap font-display text-[13px] leading-[22px] px-3 bg-sun rounded-xl">ابدأ من هنا</span>
            )}
            <span className="flex items-center justify-center w-10 h-[34px] rounded-[14px]" style={{ background: n.bg }} aria-hidden="true">
              {n.icon === 'globe' ? <GlobeIcon /> : n.icon === 'book' ? <BookIcon /> : <span className="glyph" style={{ fontSize: n.glyphSize ?? 22 }}>{n.glyph}</span>}
            </span>
            <span className="font-display text-sm leading-[18px]">{n.title}</span>
            <span className="text-[11px] leading-[14px] text-muted font-bold">{n.done} / {n.total}</span>
          </Link>
        )
      })}
    </div>
  )
}
