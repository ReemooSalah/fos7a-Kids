'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { CheckIcon } from '@/components/ui/icons'
import { KidHeader, KidScreen, TINTS } from '@/components/ui/Kid'
import { activateChild, cachedChildren, fetchChildren, getActiveChild, hasAccount, hasUnclaimedProgress, MAX_CHILDREN, removeChild, type Child } from '@/lib/account'
import { getSubscription, isPremiumActive } from '@/lib/store'

const years = (n: number) => (n === 2 ? 'سنتان' : `${n} سنوات`)

/** أطفال الحساب: اختيار من يلعب الآن، وإضافة وتعديل وحذف */
export default function ChildrenPage() {
  const router = useRouter()
  const [children, setChildren] = useState<Child[] | null>(null)
  const [active, setActive] = useState<string | null>(null)
  const [unclaimed, setUnclaimed] = useState(false)
  const [adopt, setAdopt] = useState(true)
  const [removing, setRemoving] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setError('')
    const cached = cachedChildren()
    if (cached.length) setChildren(cached)
    try {
      const list = await fetchChildren()
      if (!list.length) { router.replace('/setup'); return }
      setChildren(list)
    } catch (e) { setError((e as Error).message) }
    setActive(getActiveChild()); setUnclaimed(hasUnclaimedProgress())
  }, [router])
  useEffect(() => { if (hasAccount()) load(); else router.replace('/') }, [load, router])

  const run = async (fn: () => Promise<void>) => {
    setBusy(true); setError('')
    try { await fn() } catch (e) { setError((e as Error).message) }
    setBusy(false)
  }
  const pick = (c: Child) => run(async () => { await activateChild(c, adopt); router.replace('/home') })
  const remove = (id: string) => run(async () => { await removeChild(id); setRemoving(null); await load() })
  const add = () => {
    const allowed = isPremiumActive() && getSubscription()?.plan === 'family' ? MAX_CHILDREN : 1
    router.push((children?.length ?? 0) < allowed ? `/setup?new=1${unclaimed && adopt ? '&adopt=1' : ''}` : '/subscription')
  }

  return (
    <KidScreen nav={false} className="flex flex-col gap-3">
      <KidHeader title={active ? 'الأطفال' : 'من يلعب الآن؟'} back={Boolean(active)} backHref="/parent-dashboard" />

      {unclaimed && (
        <label className="flex items-start gap-3 px-4 py-3.5 bg-butter rounded-[22px] text-sm leading-6 font-medium">
          <input type="checkbox" checked={adopt} onChange={e => setAdopt(e.target.checked)} className="mt-1 w-5 h-5 flex-none" style={{ accentColor: '#3A2D63' }} />
          على هذا الجهاز نجوم وتقدّم قديم. أضفه إلى الطفل الذي تختاره.
        </label>
      )}
      {error && (
        <div role="alert" className="bg-blush rounded-[22px] px-4 py-3 text-sm font-medium leading-6 flex items-center gap-3">
          <span className="flex-1">{error}</span>
          {!children && <button onClick={load} className="h-11 px-4 bg-white rounded-full font-bold btn-press">إعادة المحاولة</button>}
        </div>
      )}
      {!children && !error && <p role="status" className="text-center text-muted py-10">جاري التحميل...</p>}

      {children?.map((c, i) => (
        <div key={c.id} className="bg-white rounded-[28px] shadow-card p-3.5">
          <button onClick={() => pick(c)} disabled={busy} className="w-full flex items-center gap-3.5 text-start btn-press">
            <span className="flex-none flex items-center justify-center w-[72px] h-[72px] rounded-3xl text-4xl" style={{ background: TINTS[i % TINTS.length] }}>{c.avatar}</span>
            <span className="flex-1 min-w-0">
              <span className="block font-display text-xl leading-7 truncate">{c.nickname}</span>
              <span className="block text-sm text-muted">{years(c.age)}{c.id === active ? ' · يلعب الآن' : ''}</span>
            </span>
            {c.id === active && <span className="flex-none w-9 h-9 rounded-full bg-mint flex items-center justify-center"><CheckIcon /></span>}
          </button>
          {active && (removing === c.id ? (
            <div className="mt-3 pt-3 border-t-2 border-sand">
              <p className="text-sm leading-6">حذف {c.nickname} يمسح نجومه وتقدّمه نهائياً.</p>
              <div className="flex gap-2 mt-2">
                <button onClick={() => setRemoving(null)} disabled={busy} className="flex-1 h-11 rounded-full bg-mist font-bold text-sm btn-press">تراجع</button>
                <button onClick={() => remove(c.id)} disabled={busy} className="flex-1 h-11 rounded-full bg-[#B23A2E] text-white font-bold text-sm btn-press disabled:opacity-50">نعم، احذف</button>
              </div>
            </div>
          ) : (
            <div className="flex gap-2 mt-3">
              <button onClick={() => router.push(`/setup?id=${c.id}`)} disabled={busy} className="flex-1 h-11 rounded-full bg-mist font-bold text-sm btn-press">تعديل</button>
              <button onClick={() => setRemoving(c.id)} disabled={busy} className="flex-1 h-11 rounded-full bg-mist font-bold text-sm text-[#B23A2E] btn-press">حذف</button>
            </div>
          ))}
        </div>
      ))}

      {children && children.length < MAX_CHILDREN && (
        <button onClick={add} disabled={busy} className="h-[58px] rounded-full bg-sun shadow-sun font-display text-lg btn-press">+ إضافة طفل</button>
      )}
      {children && children.length < MAX_CHILDREN && <p className="text-center text-sm text-muted">أكثر من طفل متاح في الباقة العائلية</p>}
    </KidScreen>
  )
}
