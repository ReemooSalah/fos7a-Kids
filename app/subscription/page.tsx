'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Mascot from '@/components/ui/Mascot'
import { BackIcon, CheckIcon, CloseIcon } from '@/components/ui/icons'
import { getSubscription, getUser, setSubscription, type PlanId, type Subscription } from '@/lib/store'

const PLANS: { id: PlanId; name: string; price: string; period: string; color: string; emoji: string; popular?: boolean; features: string[]; disabled: string[] }[] = [
  { id: 'free', name: 'مجاني', price: '0', period: '', color: '#6b7280', emoji: '🎧',
    features: ['كل الحروف الـ28 مع الكتابة', '6 ألعاب تعليمية', 'قصص الأنبياء الأساسية', 'قراءة آلية بصوت تختاره'],
    disabled: ['القصص المميزة 👑', 'تحميل بدون إنترنت', 'حساب عائلي'] },
  { id: 'premium', name: 'مميز', price: '29', period: '/شهر', color: '#5C35BF', emoji: '👑', popular: true,
    features: ['كل مزايا المجاني', 'كل قصص الأنبياء كاملة', 'تحميل بدون إنترنت', 'بدون إعلانات', 'تقارير أسبوعية للوالدين', '7 أيام تجربة مجانية'],
    disabled: ['حساب عائلي (4 أطفال)'] },
  { id: 'family', name: 'عائلي', price: '49', period: '/شهر', color: '#F5A623', emoji: '👨‍👩‍👧‍👦',
    features: ['4 حسابات أطفال', 'كل مزايا المميز', 'لوحة تحكم الوالدين', 'تحليلات مفصلة', 'دعم أولوية', '7 أيام تجربة مجانية'], disabled: [] },
]

type Step = 'plans' | 'email' | 'code' | 'done'

export default function SubscriptionPage() {
  const router = useRouter()
  const [selected, setSelected] = useState<PlanId>('premium')
  const [step, setStep] = useState<Step>('plans')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [sentCode, setSentCode] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [existing, setExisting] = useState<Subscription | null>(null)

  useEffect(() => {
    setExisting(getSubscription())
    const u = getUser(); if (u?.email) setEmail(u.email)
  }, [])

  const plan = PLANS.find(p => p.id === selected)!

  const sendCode = async () => {
    if (!/^\S+@\S+\.\S+$/.test(email)) { setError('أدخل بريداً إلكترونياً صحيحاً'); return }
    setError(''); setLoading(true)
    await new Promise(r => setTimeout(r, 900))
    // في النسخة التجريبية يُولَّد الرمز محلياً ويُعرض على الشاشة.
    // عند ربط خادم بريد (مثل Resend أو SendGrid) يُرسَل الرمز إلى البريد بدلاً من عرضه.
    const c = String(Math.floor(1000 + Math.random() * 9000))
    setSentCode(c); setLoading(false); setStep('code')
  }

  const verify = async () => {
    if (code !== sentCode) { setError('الرمز غير صحيح، حاول مرة أخرى'); return }
    setError(''); setLoading(true)
    await new Promise(r => setTimeout(r, 700))
    const until = new Date(); until.setDate(until.getDate() + (selected === 'free' ? 36500 : 7))
    setSubscription({ plan: selected, email, verified: true, since: new Date().toISOString(), until: until.toISOString() })
    const u = getUser(); if (u) localStorage.setItem('fos7a_user', JSON.stringify({ ...u, email, isPremium: selected !== 'free' }))
    setLoading(false); setStep('done')
    setTimeout(() => router.push('/home'), 2200)
  }

  const cancel = () => { setSubscription(null); setExisting(null) }

  if (step === 'done') return (
    <div className="min-h-screen flex flex-col items-center justify-center text-ink px-8 text-center bg-sun">
      <div className="bounce-in"><Mascot size={170} explorer /></div>
      <h1 className="font-display text-[32px] leading-10 mt-2">مرحباً بك في فسحة {plan.name}!</h1>
      <p className="text-base font-medium">{selected === 'free' ? 'تم تفعيل حسابك' : 'بدأت تجربتك المجانية لمدة 7 أيام'}</p>
      <p className="text-sm mt-1 opacity-70" dir="ltr">{email}</p>
    </div>
  )

  const goBack = () => (step === 'plans' ? router.back() : setStep(step === 'code' ? 'email' : 'plans'))
  const title = step === 'plans' ? 'فسحة بلس' : step === 'email' ? 'بريدك الإلكتروني' : 'تأكيد البريد'
  const sub = step === 'plans' ? 'محتوى تعليمي آمن لأطفالكم، بلا إعلانات' : step === 'email' ? 'سنرسل لك رمز تحقق' : `أرسلنا رمزاً إلى ${email}`
  const field = 'w-full bg-cream rounded-[20px] px-4 h-14 text-ink border-2 border-transparent focus:outline-none focus:border-sun text-base'
  const primaryBtn = 'btn-press w-full h-[58px] rounded-full font-display text-xl text-white bg-ink disabled:opacity-40'

  return (
    <div className="min-h-screen bg-sun text-ink relative flex flex-col">
      <svg viewBox="0 0 390 300" className="absolute top-0 left-0 w-full" aria-hidden="true">
        <circle cx="56" cy="120" r="16" fill="#FF7A6B" />
        <circle cx="334" cy="96" r="9" fill="#fff" opacity="0.7" />
        <circle cx="318" cy="190" r="6" fill="#CDB8FF" />
        <circle cx="78" cy="206" r="5" fill="#fff" opacity="0.7" />
        <path d="M0 262 Q90 220 190 250 T390 236 V300 H0z" fill="#FF9F1C" />
      </svg>

      <div className="relative flex items-center justify-between h-12 mx-[18px] pt-5 box-content">
        <button onClick={goBack} aria-label={step === 'plans' ? 'إغلاق' : 'رجوع'} className="flex items-center justify-center w-11 h-11 bg-white rounded-full shadow-soft btn-press">
          {step === 'plans' ? <CloseIcon /> : <BackIcon />}
        </button>
        <span className="text-[13px] font-bold px-3.5 h-[30px] flex items-center bg-white rounded-full">للأهل فقط</span>
      </div>

      <div className="relative flex flex-col items-center text-center px-6 mt-1">
        <Mascot size={step === 'plans' ? 130 : 96} explorer />
        <h1 className="font-display text-[32px] leading-10">{title}</h1>
        <p className="text-[15px] leading-[22px] font-medium">{sub}</p>
      </div>

      <div className="relative mt-6 flex-1 bg-white rounded-t-[36px] px-[18px] pt-5 pb-8 min-h-[520px] flex flex-col gap-3">
        {existing?.verified && existing.plan !== 'free' && step === 'plans' && (
          <div className="bg-mint rounded-[22px] p-3.5 flex items-center gap-3">
            <span className="flex-none w-8 h-8 rounded-full bg-white flex items-center justify-center"><CheckIcon /></span>
            <div className="flex-1 min-w-0"><p className="font-bold text-sm">اشتراكك {existing.plan === 'family' ? 'العائلي' : 'المميز'} مفعّل</p><p className="text-xs truncate">{existing.email} · حتى {new Date(existing.until).toLocaleDateString('ar-EG')}</p></div>
            <button onClick={cancel} className="text-xs font-bold text-[#B23A2E] btn-press px-2 h-11">إلغاء</button>
          </div>
        )}

        {step === 'plans' && (
          <>
            <div className="grid grid-cols-3 gap-2 mt-1" role="tablist" aria-label="الباقات">
              {PLANS.map(p => {
                const on = selected === p.id
                return (
                  <button key={p.id} role="tab" aria-selected={on} onClick={() => setSelected(p.id)}
                    className={`relative flex items-center justify-center h-12 rounded-full font-display text-base btn-press ${on ? 'bg-sun' : 'bg-mist'}`}
                    style={on ? { boxShadow: '0 6px 14px rgba(255,159,28,0.45)' } : undefined}>
                    {p.name}
                    {p.popular && <span className="absolute -top-[11px] text-[11px] font-bold leading-[18px] px-2 bg-ink text-white rounded-[9px] font-body">الأشهر</span>}
                  </button>
                )
              })}
            </div>

            <div className="flex items-center justify-between mt-1">
              <div className="flex items-baseline gap-1.5">
                <span className="font-display text-5xl leading-none">{plan.price}</span>
                <span className="font-display text-lg">{plan.price === '0' ? 'مجاناً للأبد' : `ريال${plan.period}`}</span>
              </div>
              {plan.price !== '0' && <span className="text-[13px] font-bold px-3 h-[30px] flex items-center bg-mint rounded-full">أول 7 أيام مجاناً</span>}
            </div>

            <div className="flex flex-col gap-2.5">
              {plan.features.map(f => (
                <div key={f} className="flex items-center gap-2.5 text-base leading-[22px] font-medium">
                  <span className="flex-none flex items-center justify-center w-[26px] h-[26px] bg-mint rounded-full"><CheckIcon /></span>{f}
                </div>
              ))}
              {plan.disabled.map(f => (
                <div key={f} className="flex items-center gap-2.5 text-base leading-[22px] text-muted line-through decoration-1">
                  <span className="flex-none flex items-center justify-center w-[26px] h-[26px] bg-sand rounded-full"><CloseIcon size={12} color="#6B6290" /></span>{f}
                </div>
              ))}
            </div>

            <div className="flex-1" />
            <button onClick={() => setStep('email')} className={primaryBtn}>
              {plan.price === '0' ? 'تفعيل بالبريد الإلكتروني' : 'ابدأ التجربة المجانية'}
            </button>
            <p className="text-center text-[13px] leading-[18px] text-muted font-medium">{plan.price === '0' ? 'الاشتراك عبر البريد الإلكتروني' : `ثم ${plan.price} ريال${plan.period === '/شهر' ? ' شهرياً' : plan.period}`} · يمكنك الإلغاء في أي وقت</p>
          </>
        )}

        {step === 'email' && (
          <>
            <label className="block font-bold text-base">البريد الإلكتروني لولي الأمر</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="parent@email.com" dir="ltr" className={`${field} text-left`} />
            <p className="text-[13px] text-muted">سنستخدم بريدك لتأكيد الاشتراك وإرسال التقارير الأسبوعية.</p>
            {error && <p className="text-[#B23A2E] text-sm font-bold">{error}</p>}
            <div className="flex-1" />
            <button onClick={sendCode} disabled={loading} className={primaryBtn}>{loading ? 'جاري الإرسال...' : 'إرسال رمز التحقق'}</button>
          </>
        )}

        {step === 'code' && (
          <>
            <p className="text-base font-bold text-center">أدخل الرمز المكوّن من 4 أرقام</p>
            <input type="text" inputMode="numeric" maxLength={4} value={code} onChange={e => setCode(e.target.value.replace(/\D/g, ''))} dir="ltr" aria-label="رمز التحقق"
              className="w-52 mx-auto block text-center font-display text-4xl tracking-[12px] bg-cream border-2 border-transparent rounded-3xl h-[72px] focus:outline-none focus:border-sun" placeholder="• • • •" />
            {error && <p className="text-[#B23A2E] text-sm font-bold text-center">{error}</p>}
            <div className="bg-butter rounded-[20px] p-3.5 text-right">
              <p className="text-sm font-bold">وضع التجربة</p>
              <p className="text-[13px]">لم يُربط خادم البريد بعد، لذا الرمز هو: <b className="text-base tracking-widest" dir="ltr">{sentCode}</b></p>
            </div>
            <button onClick={sendCode} className="text-sm font-bold btn-press h-11 underline">إعادة إرسال الرمز</button>
            <div className="flex-1" />
            <button onClick={verify} disabled={loading || code.length < 4} className={primaryBtn}>{loading ? 'جاري التفعيل...' : 'تأكيد وتفعيل'}</button>
          </>
        )}
      </div>
    </div>
  )
}
