'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import { AdminProvider, useAdmin, type Section } from '@/components/admin/ctx'
import Overview from '@/components/admin/Overview'
import ContentPanel from '@/components/admin/ContentPanel'
import UploadPanel from '@/components/admin/UploadPanel'
import GamesPanel from '@/components/admin/GamesPanel'
import SoundsPanel from '@/components/admin/SoundsPanel'
import ImagesPanel from '@/components/admin/ImagesPanel'
import SettingsPanel from '@/components/admin/SettingsPanel'
import { Btn, Field, Icon, inputCls, type IconName } from '@/components/admin/ui'

const LOCAL_PIN = '4444' // يُستخدم فقط عندما لا يكون Supabase مُعدّاً: يفتح لوحة تجربة على هذا الجهاز وحده

const NAV: { id: Section; label: string; icon: IconName; el: () => JSX.Element }[] = [
  { id: 'home', label: 'نظرة عامة', icon: 'home', el: Overview },
  { id: 'content', label: 'المحتوى', icon: 'list', el: ContentPanel },
  { id: 'upload', label: 'رفع جماعي', icon: 'upload', el: UploadPanel },
  { id: 'games', label: 'أسئلة الألعاب', icon: 'game', el: GamesPanel },
  { id: 'sounds', label: 'الأصوات', icon: 'mic', el: SoundsPanel },
  { id: 'images', label: 'الصور', icon: 'image', el: ImagesPanel },
  { id: 'settings', label: 'الإعدادات', icon: 'gear', el: SettingsPanel },
]

type Auth = 'loading' | 'out' | 'in' | 'notadmin' | 'offline'

/** لوحة التحكم تملأ الشاشة كلها، خارج عرض الجوال الخاص بتطبيق الأطفال */
const Full = ({ children, center }: { children: React.ReactNode; center?: boolean }) => (
  <div dir="rtl" className={`fixed inset-0 z-[45] overflow-y-auto bg-[#F8F5FE] text-ink ${center ? 'flex items-center justify-center p-5' : ''}`}>{children}</div>
)

export default function AdminPage() {
  const [auth, setAuth] = useState<Auth>('loading')

  const check = useCallback(async (userId?: string) => {
    if (!supabase || !userId) { setAuth('out'); return }
    const { data, error } = await supabase.from('admins').select('user_id').eq('user_id', userId).maybeSingle()
    // انقطاع مؤقت أثناء العمل لا يُخرج المشرفة ولا يضيّع ما كتبته
    if (error) setAuth(a => (a === 'in' ? 'in' : 'offline'))
    else setAuth(data ? 'in' : 'notadmin')
  }, [])

  useEffect(() => {
    if (!supabase) { setAuth(sessionStorage.getItem('fos7a_admin_auth') === 'true' ? 'in' : 'out'); return }
    // setTimeout: استدعاء Supabase من داخل هذا الحدث مباشرةً قد يعلّق تسجيل الدخول
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'TOKEN_REFRESHED') return
      setTimeout(() => check(session?.user.id), 0)
    })
    return () => data.subscription.unsubscribe()
  }, [check])

  const logout = async () => { if (supabase) await supabase.auth.signOut({ scope: 'local' }); else sessionStorage.removeItem('fos7a_admin_auth'); setAuth('out') }

  if (auth === 'loading') return <Full center><span className="w-8 h-8 rounded-full border-4 border-ink border-t-transparent animate-spin" role="status" aria-label="جاري التحميل" /></Full>
  if (auth === 'offline') return <Full center><Message title="تعذّر الاتصال بقاعدة البيانات" body="تأكدي من الإنترنت ثم حاولي مرة أخرى."><Btn variant="primary" onClick={() => location.reload()}>إعادة المحاولة</Btn></Message></Full>
  if (auth === 'notadmin') return <Full center><Message title="هذا الحساب ليس مشرفاً" body="سجّلتِ الدخول، لكن الحساب غير مضاف في جدول المشرفين. شغّلي ملف supabase/make-admin.sql في Supabase."><Btn variant="primary" onClick={logout}>تسجيل الخروج</Btn></Message></Full>
  if (auth === 'out') return <Full center><Login onIn={() => setAuth('in')} /></Full>
  return <Shell logout={logout} />
}

function Message({ title, body, children }: { title: string; body: string; children: React.ReactNode }) {
  return <div className="bg-white rounded-3xl border border-[#E9E3F5] p-7 max-w-sm w-full"><h1 className="font-display text-2xl mb-2">{title}</h1><p className="text-[15px] leading-7 mb-5">{body}</p>{children}</div>
}

function Login({ onIn }: { onIn: () => void }) {
  const [email, setEmail] = useState('')
  const [secret, setSecret] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setError('')
    if (!supabase) {
      if (secret === LOCAL_PIN) { sessionStorage.setItem('fos7a_admin_auth', 'true'); onIn() } else setError('الرمز غير صحيح')
      return
    }
    setBusy(true)
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: secret })
    setBusy(false)
    if (error) setError(error.status === 400 ? 'البريد أو كلمة المرور غير صحيحة' : 'تعذّر الاتصال. حاولي بعد قليل')
  }
  return (
    <form onSubmit={submit} className="bg-white rounded-3xl border border-[#E9E3F5] p-7 max-w-sm w-full space-y-4">
      <div><h1 className="font-display text-2xl">لوحة تحكم فسحة</h1><p className="text-sm text-muted">{isSupabaseConfigured ? 'ادخلي بحساب المشرفة' : 'وضع التجربة على هذا الجهاز. الرمز 4444'}</p></div>
      {isSupabaseConfigured && <Field label="البريد الإلكتروني">{id => <input id={id} type="email" required dir="ltr" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} className={inputCls} />}</Field>}
      <Field label={isSupabaseConfigured ? 'كلمة المرور' : 'الرمز'} error={error}>{id => <input id={id} type="password" required dir="ltr" autoComplete={isSupabaseConfigured ? 'current-password' : 'off'} inputMode={isSupabaseConfigured ? undefined : 'numeric'} value={secret} onChange={e => setSecret(e.target.value)} className={inputCls} />}</Field>
      <Btn type="submit" variant="primary" busy={busy} className="w-full">دخول</Btn>
      <Link href="/home" className="block text-center text-sm font-bold text-muted">رجوع للتطبيق</Link>
    </form>
  )
}

function Shell({ logout }: { logout: () => void }) {
  const [section, setSectionState] = useState<Section>('home')
  // القسم محفوظ في الرابط، فزر الرجوع والتحديث يعملان كما هو متوقع
  useEffect(() => {
    const read = () => { const h = location.hash.slice(1); setSectionState(NAV.some(n => n.id === h) ? (h as Section) : 'home') }
    read(); window.addEventListener('hashchange', read)
    return () => window.removeEventListener('hashchange', read)
  }, [])
  const setSection = useCallback((s: Section) => { location.hash = s }, [])
  return <AdminProvider section={section} setSection={setSection}><Frame section={section} logout={logout} /></AdminProvider>
}

function Frame({ section, logout }: { section: Section; logout: () => void }) {
  const { go, loadError, loading, reload } = useAdmin()
  // على الجوال: التبويب المفتوح يبقى ظاهراً في الشريط
  useEffect(() => { document.querySelector('nav [aria-current=page]')?.scrollIntoView({ block: 'nearest', inline: 'center' }) }, [section])
  const Panel = NAV.find(n => n.id === section)!.el
  return (
    <Full>
      <div className="md:flex min-h-full">
        <aside className="md:w-56 md:flex-none md:sticky md:top-0 md:h-dvh bg-white border-b md:border-b-0 md:border-e border-[#E9E3F5] flex flex-col">
          <div className="flex items-center justify-between px-4 pt-4 md:py-5">
            <p className="font-display text-xl">لوحة فسحة</p>
            <span className="md:hidden flex gap-1"><MiniLink href="/home" label="فتح التطبيق" icon="eye" /><button type="button" aria-label="خروج" onClick={logout} className="w-10 h-10 inline-flex items-center justify-center rounded-lg"><Icon name="exit" /></button></span>
          </div>
          <nav aria-label="أقسام اللوحة" className="flex md:flex-col gap-1 overflow-x-auto px-3 py-2 md:py-0">
            {NAV.map(n => (
              <button key={n.id} type="button" onClick={() => go(n.id)} aria-current={section === n.id ? 'page' : undefined}
                className={`flex-none flex items-center gap-2.5 h-11 px-3 rounded-xl text-[15px] font-bold whitespace-nowrap focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink ${section === n.id ? 'bg-ink text-white' : 'hover:bg-mist'}`}>
                <Icon name={n.icon} />{n.label}
              </button>
            ))}
          </nav>
          <div className="hidden md:block mt-auto p-3 space-y-1">
            <Link href="/home" target="_blank" className="flex items-center gap-2.5 h-11 px-3 rounded-xl text-[15px] font-bold hover:bg-mist"><Icon name="eye" />فتح التطبيق</Link>
            <button type="button" onClick={logout} className="w-full flex items-center gap-2.5 h-11 px-3 rounded-xl text-[15px] font-bold hover:bg-mist"><Icon name="exit" />خروج</button>
          </div>
        </aside>
        <main className="flex-1 min-w-0 px-4 py-5 md:px-8 md:py-7 max-w-[1240px]">
          {loadError && <div role="alert" className="flex flex-wrap items-center gap-3 bg-[#FDECEF] text-[#8E1C32] rounded-2xl px-4 py-3 mb-4 text-[15px] font-bold"><span className="flex-1">{loadError}</span><Btn small onClick={reload}>إعادة المحاولة</Btn></div>}
          {loading ? <p className="text-muted py-20 text-center">جاري تحميل المحتوى…</p> : <Panel key={section} />}
        </main>
      </div>
    </Full>
  )
}

const MiniLink = ({ href, label, icon }: { href: string; label: string; icon: IconName }) => <Link href={href} aria-label={label} className="w-10 h-10 inline-flex items-center justify-center rounded-lg"><Icon name={icon} /></Link>
