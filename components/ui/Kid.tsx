'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { BackIcon, StarIcon } from './icons'

// غلاف الشاشة: خلفية كريمية، هوامش ومساحة للشريط السفلي
export function KidScreen({ children, className = '', bg = '#FFF4D9', nav = true }: { children: React.ReactNode; className?: string; bg?: string; nav?: boolean }) {
  return (
    <div className={`min-h-screen text-ink px-[18px] pt-5 ${nav ? 'pb-36' : 'pb-8'} ${className}`} style={{ background: bg }}>
      {children}
    </div>
  )
}

// زر دائري أبيض بحجم لمس ≥ 44px
export function RoundButton({ onClick, href, label, children, tone = 'white' }: { onClick?: () => void; href?: string; label: string; children: React.ReactNode; tone?: 'white' | 'sun' }) {
  const cls = `flex-none w-11 h-11 rounded-full flex items-center justify-center btn-press ${tone === 'sun' ? 'bg-sun' : 'bg-white shadow-soft'}`
  if (href) return <Link href={href} aria-label={label} className={cls}>{children}</Link>
  return <button type="button" onClick={onClick} aria-label={label} className={cls}>{children}</button>
}

export function BackButton({ href }: { href?: string }) {
  const router = useRouter()
  return <RoundButton label="رجوع" href={href} onClick={href ? undefined : () => router.back()}><BackIcon /></RoundButton>
}

// رأس الشاشة: رجوع + عنوان + عنصر اختياري
export function KidHeader({ title, subtitle, back = true, backHref, right }: { title: string; subtitle?: string; back?: boolean; backHref?: string; right?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 min-h-[48px]">
      {back && <BackButton href={backHref} />}
      <div className="flex-1 min-w-0">
        <h1 className={`font-display ${back ? 'text-[26px] leading-8' : 'text-[28px] leading-[34px]'} truncate`}>{title}</h1>
        {subtitle && <p className="text-sm leading-5 text-muted">{subtitle}</p>}
      </div>
      {right}
    </div>
  )
}

export function StarPill({ stars, href }: { stars: number; href?: string }) {
  const inner = (
    <>
      <StarIcon size={24} />
      <span>{stars}</span>
    </>
  )
  const cls = 'flex-none flex items-center gap-1.5 h-11 ps-3 pe-3.5 bg-white rounded-full shadow-soft font-display text-lg'
  if (href) return <Link href={href} aria-label={`نجومك: ${stars}`} className={`${cls} btn-press`}>{inner}</Link>
  return <div aria-label={`نجومك: ${stars}`} className={cls}>{inner}</div>
}

export function SectionTitle({ children, end }: { children: React.ReactNode; end?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between mt-4 mb-1.5">
      <h2 className="font-display text-[19px] leading-[26px]">{children}</h2>
      {end && <div className="text-sm font-bold text-muted">{end}</div>}
    </div>
  )
}

export function ProgressBar({ value, max, className = '' }: { value: number; max: number; className?: string }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0
  return (
    <div className={`h-2 rounded bg-mist overflow-hidden ${className}`} role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={max}>
      <div className="h-full rounded bg-sun transition-all" style={{ width: `${pct}%` }} />
    </div>
  )
}

// الألوان الفاتحة المتكررة للبطاقات والحروف
export const TINTS = ['#E4DAFB', '#FFD6E0', '#CFEFBF', '#BFE6F7', '#FFE2BD', '#FFE9B0']
