'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Mascot from '@/components/ui/Mascot'
import { sendCode, verifyCode } from '@/lib/account'
import { isSupabaseConfigured } from '@/lib/supabase'
import { setUser, getProfile } from '@/lib/store'

const PENDING = 'fos7a_login_pending' // فتح تطبيق البريد قد يغلق فسحة، فنتذكر أننا ننتظر الرمز
const RESEND_SECONDS = 60
const digits = (s: string) => s.replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[۰-۹]/g, d => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/\D/g, '')

const field = 'w-full h-14 px-4 bg-cream rounded-[20px] border-2 border-transparent focus:outline-none focus:border-sun text-ink placeholder:text-muted'
const primary = 'w-full h-[58px] rounded-full bg-ink text-white font-display text-xl btn-press disabled:opacity-40'

export default function LoginPage() {
  const router = useRouter()
  const [step, setStep] = useState<'email' | 'code'>('email')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [wait, setWait] = useState(0)

  useEffect(() => {
    try {
      const p = JSON.parse(localStorage.getItem(PENDING) || 'null')
      if (p && Date.now() - p.at < 3600_000) {
        setEmail(p.email); setStep('code')
        setWait(Math.max(0, RESEND_SECONDS - Math.floor((Date.now() - p.at) / 1000)))
      }
    } catch {}
  }, [])
  useEffect(() => {
    if (wait <= 0) return
    const t = setTimeout(() => setWait(wait - 1), 1000)
    return () => clearTimeout(t)
  }, [wait])

  const run = async (fn: () => Promise<void>) => {
    setBusy(true); setError('')
    try { await fn() } catch (e) { setError((e as Error).message) }
    setBusy(false)
  }
  const send = () => run(async () => {
    const mail = email.trim().toLowerCase()
    if (!/^\S+@\S+\.\S+$/.test(mail)) throw new Error('اكتب بريداً إلكترونياً صحيحاً')
    await sendCode(mail)
    localStorage.setItem(PENDING, JSON.stringify({ email: mail, at: Date.now() }))
    setEmail(mail); setCode(''); setStep('code'); setWait(RESEND_SECONDS)
  })
  const verify = () => run(async () => {
    const next = await verifyCode(email, code)
    localStorage.removeItem(PENDING)
    router.replace(next)
  })
  const changeEmail = () => { localStorage.removeItem(PENDING); setStep('email'); setCode(''); setError(''); setWait(0) }
  const tryOnDevice = () => {
    setUser({ id: 'device', name: 'تجربة على هذا الجهاز', email: '', joinDate: new Date().toISOString() })
    router.replace(getProfile() ? '/home' : '/setup')
  }

  const title = !isSupabaseConfigured ? 'أهلاً بك في فسحة' : step === 'email' ? 'دخول الأهل' : 'اكتب الرمز'

  return (
    <div className="min-h-screen bg-sun text-ink flex flex-col">
      <div className="flex flex-col items-center text-center px-6 pt-8 pb-5">
        <Mascot size={120} />
        <h1 className="font-display text-[32px] leading-10 mt-1">{title}</h1>
      </div>

      <div className="flex-1 bg-white rounded-t-[36px] px-[18px] pt-7 pb-8">
        {!isSupabaseConfigured ? (
          <div className="flex flex-col gap-4">
            <p className="text-base leading-7">هذه نسخة تجربة بدون حسابات. التقدّم يُحفظ على هذا الجهاز فقط.</p>
            <button type="button" onClick={tryOnDevice} className={primary}>ابدأ التجربة</button>
          </div>
        ) : step === 'email' ? (
          <form onSubmit={e => { e.preventDefault(); send() }} noValidate className="flex flex-col gap-4">
            <p className="text-base leading-7">اكتب بريدك ونرسل لك رمز الدخول. لا تحتاج كلمة مرور، وإن لم يكن لك حساب ننشئه لك.</p>
            <div>
              <label htmlFor="email" className="block text-sm font-bold mb-2">البريد الإلكتروني</label>
              <input id="email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" dir="ltr" value={email}
                onChange={e => setEmail(e.target.value)} placeholder="name@example.com" className={`${field} text-left text-base`} />
            </div>
            {error && <p role="alert" className="bg-blush rounded-[18px] px-4 py-3 text-sm font-medium leading-6">{error}</p>}
            <button type="submit" disabled={busy || !email.trim()} className={primary}>{busy ? 'جاري الإرسال...' : 'أرسل الرمز'}</button>
            <p className="text-sm leading-6 text-muted">بحسابك يبقى تقدّم طفلك ونجومه محفوظاً على أي جهاز. نحفظ عن الطفل اسم الدلع والعمر والاهتمامات وتقدّمه في التعلّم فقط.</p>
          </form>
        ) : (
          <form onSubmit={e => { e.preventDefault(); verify() }} className="flex flex-col gap-4">
            <p className="text-base leading-7">أرسلنا رمزاً إلى <bdi dir="ltr" className="font-bold break-all">{email}</bdi>. إن لم يصل خلال دقيقة، ابحث عنه في البريد غير المرغوب.</p>
            <div>
              <label htmlFor="code" className="block text-sm font-bold mb-2">رمز الدخول</label>
              <input id="code" type="text" inputMode="numeric" autoComplete="one-time-code" autoFocus dir="ltr" value={code}
                onChange={e => setCode(digits(e.target.value).slice(0, 10))} className={`${field} text-center font-display text-2xl tracking-[0.3em]`} />
            </div>
            {error && <p role="alert" className="bg-blush rounded-[18px] px-4 py-3 text-sm font-medium leading-6">{error}</p>}
            <button type="submit" disabled={busy || code.length < 6} className={primary}>{busy ? 'لحظة من فضلك...' : 'دخول'}</button>
            <div className="flex gap-2">
              <button type="button" onClick={send} disabled={busy || wait > 0} className="flex-1 h-12 rounded-full bg-mist font-bold text-sm btn-press disabled:opacity-60">{wait > 0 ? `رمز جديد بعد ${wait} ثانية` : 'أرسل رمزاً جديداً'}</button>
              <button type="button" onClick={changeEmail} disabled={busy} className="flex-1 h-12 rounded-full bg-mist font-bold text-sm btn-press">تغيير البريد</button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
