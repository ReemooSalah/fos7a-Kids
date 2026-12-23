'use client'

import { useRouter } from 'next/navigation'
import { BackIcon } from '@/components/ui/icons'

// رأس الصفحات الداخلية بلغة التصميم الجديدة (كريمي، زر رجوع أبيض دائري)
export default function PageHeader({
  title, subtitle, right, back = true,
}: { title: string; subtitle?: string; right?: React.ReactNode; back?: boolean; gradient?: boolean }) {
  const router = useRouter()
  return (
    <div className="pt-5 pb-3 px-[18px] bg-cream text-ink">
      <div className="flex items-center gap-3 min-h-[48px]">
        {back && (
          <button onClick={() => router.back()} aria-label="رجوع" className="flex-none w-11 h-11 rounded-full bg-white shadow-soft flex items-center justify-center btn-press">
            <BackIcon />
          </button>
        )}
        <div className="flex-1 min-w-0">
          <h1 className="font-display text-[26px] leading-8 truncate">{title}</h1>
          {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
        </div>
        {right}
      </div>
    </div>
  )
}
