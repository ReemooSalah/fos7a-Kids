'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { NavIcons } from '@/components/ui/icons'

const navItems = [
  { href: '/home', key: 'home', label: 'الرئيسية', also: [] as string[] },
  { href: '/learn', key: 'learn', label: 'تعلّم', also: ['/letters', '/english', '/numbers', '/math', '/world', '/prophets'] },
  { href: '/explore', key: 'explore', label: 'اكتشف', also: ['/search', '/content'] },
  { href: '/games', key: 'games', label: 'ألعاب', also: [] },
  { href: '/rewards', key: 'me', label: 'إنجازاتي', also: ['/library'] },
] as const

export default function BottomNav() {
  const pathname = usePathname()

  return (
    <nav
      aria-label="التنقل الرئيسي"
      className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[390px] h-[84px] bg-white z-40 flex items-center justify-around px-2 rounded-t-[30px]"
      style={{ boxShadow: '0 -8px 28px rgba(58,45,99,0.12)', paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      {navItems.map(item => {
        const match = (p: string) => pathname === p || pathname.startsWith(p + '/')
        const isActive = match(item.href) || item.also.some(match)
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? 'page' : undefined}
            className="flex flex-col items-center gap-0.5 w-[68px] btn-press"
          >
            <span className={`flex items-center justify-center w-14 h-9 rounded-[18px] ${isActive ? 'bg-sun' : ''}`}>
              {NavIcons[item.key](isActive ? '#3A2D63' : '#6B6290')}
            </span>
            <span className={`font-display text-[13px] leading-4 text-ink ${isActive ? 'font-extrabold' : '!font-semibold'}`}>{item.label}</span>
          </Link>
        )
      })}
    </nav>
  )
}
