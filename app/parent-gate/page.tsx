'use client'

import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { LockIcon } from '@/components/ui/icons'
import { KidHeader, KidScreen } from '@/components/ui/Kid'

// قفل الأهل: سؤال حسابي بسيط حتى لا يدخل الطفل إلى الإعدادات والاشتراك
function Gate() {
  const router = useRouter()
  const params = useSearchParams()
  const raw = params.get('next') || '/parent-dashboard'
  const next = raw.startsWith('/') && !raw.startsWith('//') ? raw : '/parent-dashboard'
  const [q, setQ] = useState<{ a: number; b: number; options: number[] } | null>(null)
  const [wrong, setWrong] = useState<number | null>(null)

  const newQuestion = () => {
    const a = 5 + Math.floor(Math.random() * 5), b = 3 + Math.floor(Math.random() * 6)
    const sum = a + b
    const set = new Set([sum])
    while (set.size < 4) set.add(sum + (Math.floor(Math.random() * 7) - 3))
    setQ({ a, b, options: Array.from(set).sort(() => Math.random() - 0.5) })
  }
  useEffect(newQuestion, [])

  const pick = (n: number) => {
    if (!q) return
    if (n === q.a + q.b) router.replace(next)
    else { setWrong(n); setTimeout(() => { setWrong(null); newQuestion() }, 600) }
  }

  return (
    <KidScreen nav={false} className="flex flex-col gap-4">
      <KidHeader title="منطقة الأهل" backHref="/home" />
      <div className="flex flex-col items-center gap-3 mt-6">
        <span className="flex items-center justify-center w-[120px] h-[120px] bg-sun rounded-full" style={{ boxShadow: '0 12px 26px rgba(255,159,28,0.4)' }}><LockIcon size={56} /></span>
        <h2 className="font-display text-[28px] leading-9 text-center">هذه المنطقة للأهل فقط</h2>
        <p className="text-base leading-6 text-center text-muted">أجب على السؤال لتفتح الإعدادات والاشتراك</p>
      </div>
      <div className="flex items-center justify-center h-[84px] bg-white rounded-[28px] shadow-card font-display text-4xl" dir="ltr">
        {q ? `${q.a} + ${q.b} = ؟` : '…'}
      </div>
      <div className="grid grid-cols-2 gap-3">
        {q?.options.map(n => (
          <button key={n} type="button" onClick={() => pick(n)}
            className={`flex items-center justify-center h-16 rounded-3xl shadow-card font-display text-[26px] btn-press ${wrong === n ? 'bg-coral text-white shake' : 'bg-white'}`}>{n}</button>
        ))}
      </div>
      <div className="flex-1" />
      <Link href="/home" className="flex items-center justify-center h-[52px] bg-mist rounded-full font-display text-lg btn-press">رجوع إلى عالم الطفل</Link>
    </KidScreen>
  )
}

export default function ParentGatePage() {
  return <Suspense fallback={<div className="min-h-screen bg-cream" />}><Gate /></Suspense>
}
