'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { addChild, cachedChildren, hasAccount, updateChild } from '@/lib/account'
import { getProfile, setProfile } from '@/lib/store'
import { clampAge } from '@/lib/ages'

const AVATARS = ['🦁', '🐘', '🦊', '🐬', '🐸', '🦋', '🐼', '🦄', '🐯', '🐺', '🦉', '🐧']
const INTERESTS = [
  { id: 'letters', label: 'الحروف', emoji: '🔤' },
  { id: 'prophets', label: 'قصص الأنبياء', emoji: '🌟' },
  { id: 'stories', label: 'القصص', emoji: '📚' },
  { id: 'quran', label: 'القرآن', emoji: '📖' },
  { id: 'nasheeds', label: 'الأناشيد', emoji: '🎵' },
  { id: 'games', label: 'الألعاب', emoji: '🎮' },
  { id: 'science', label: 'العلوم', emoji: '🔬' },
  { id: 'nature', label: 'الطبيعة', emoji: '🌿' },
]

export default function SetupPage() {
  const [step, setStep] = useState(1)
  const [avatar, setAvatar] = useState('🦁')
  const [childName, setChildName] = useState('')
  const [age, setAge] = useState(0)
  const [interests, setInterests] = useState<string[]>([])
  const router = useRouter()

  const toggle = (id: string) => setInterests(p => (p.includes(id) ? p.filter(i => i !== id) : [...p, id]))
  // ‎?id=‎ تعديل طفل، و‎?new=1‎ إضافة طفل، وبدونهما أول طفل في الحساب
  const [editId, setEditId] = useState<string | null>(null)
  const [extra, setExtra] = useState(false)
  const [adopt, setAdopt] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const q = new URLSearchParams(location.search)
    const child = cachedChildren().find(c => c.id === q.get('id'))
    const old = child ? { avatar: child.avatar, childName: child.nickname, age: child.age, interests: child.interests } : q.has('new') ? null : getProfile()
    if (child) setEditId(child.id)
    if (q.has('new')) { setExtra(true); setAdopt(q.has('adopt')) }
    if (old) { setAvatar(old.avatar); setChildName(old.childName.slice(0, 30)); setAge(old.age ? clampAge(old.age) : 0); setInterests(old.interests) }
  }, [])

  const finish = async () => {
    const profile = { avatar, childName: childName.trim(), age, interests }
    if (!hasAccount()) { setProfile(profile); router.push('/home'); return }
    setBusy(true); setError('')
    try {
      if (editId) await updateChild(editId, profile)
      else await addChild(profile, adopt)
      router.replace(editId ? '/children' : '/home')
    } catch (e) { setError((e as Error).message); setBusy(false) }
  }
  const disabled = busy || (step === 1 && !childName.trim()) || (step === 2 && age === 0)

  return (
    <div className="min-h-screen flex flex-col bg-gray-100">
      <div className="pt-5 pb-6 px-6" style={{ background: 'linear-gradient(135deg, #1E0A4A, #5C35BF)' }}>
        <div className="flex gap-2 mb-6">
          {[1, 2, 3].map(s => (
            <div key={s} className="flex-1 h-1.5 rounded-full transition-all duration-300" style={{ background: s <= step ? '#F5A623' : 'rgba(255,255,255,0.3)' }} />
          ))}
        </div>
        <h1 className="text-2xl font-black text-white">
          {step === 1 && (editId ? 'تعديل بيانات الطفل' : extra ? 'من هو طفلك الجديد؟' : '👋 مرحباً! من هو طفلك؟')}
          {step === 2 && '🎂 كم عمره؟'}
          {step === 3 && '❤️ ما الذي يحبه؟'}
        </h1>
        <p className="text-white/60 text-sm mt-1">الخطوة {step} من 3</p>
      </div>

      <div className="flex-1 px-6 py-8">
        {step === 1 && (
          <div>
            <p className="text-gray-600 font-semibold mb-5 text-center">اختر صورة لطفلك</p>
            <div className="grid grid-cols-4 gap-3 mb-8">
              {AVATARS.map(a => (
                <button key={a} onClick={() => setAvatar(a)} className="aspect-square rounded-2xl text-4xl flex items-center justify-center btn-press transition-all"
                  style={{ background: avatar === a ? '#5C35BF' : 'white', transform: avatar === a ? 'scale(1.05)' : 'scale(1)', boxShadow: avatar === a ? '0 4px 20px rgba(92,53,191,0.4)' : '0 2px 8px rgba(0,0,0,0.08)' }}>
                  {a}
                </button>
              ))}
            </div>
            <p className="text-gray-600 font-semibold mb-3" id="nickname">اسم الدلع أو الاسم الأول</p>
            <input type="text" maxLength={30} aria-labelledby="nickname" value={childName} onChange={e => setChildName(e.target.value)} placeholder="مثال: سعد، نور، ريم..."
              className="w-full bg-white rounded-2xl px-5 py-4 text-gray-800 placeholder-gray-400 border border-gray-200 focus:outline-none focus:border-purple-400 text-base font-medium" />
            <p className="text-gray-500 text-xs mt-2 leading-5">لا نحتاج الاسم الكامل ولا صورة الطفل.</p>
          </div>
        )}

        {step === 2 && (
          <div className="text-center">
            <div className="text-8xl mb-6">{age === 0 ? '🤔' : age <= 4 ? '👶' : age <= 7 ? '🧒' : '👦'}</div>
            <div className="grid grid-cols-3 gap-3">
              {[2, 3, 4, 5, 6, 7, 8, 9, 10].map(a => (
                <button key={a} onClick={() => setAge(a)} className="py-4 rounded-2xl font-bold text-xl btn-press"
                  style={{ background: age === a ? '#5C35BF' : 'white', color: age === a ? 'white' : '#374151', boxShadow: age === a ? '0 4px 20px rgba(92,53,191,0.4)' : '0 2px 8px rgba(0,0,0,0.06)' }}>
                  {a}
                </button>
              ))}
            </div>
            {age > 0 && <p className="mt-4 text-gray-500 font-medium">{age === 2 ? 'سنتان' : `${age} سنوات`}</p>}
          </div>
        )}

        {step === 3 && (
          <div>
            <p className="text-gray-500 text-sm mb-5 text-center">اختر اهتماماً واحداً أو أكثر</p>
            <div className="grid grid-cols-2 gap-3">
              {INTERESTS.map(it => {
                const sel = interests.includes(it.id)
                return (
                  <button key={it.id} onClick={() => toggle(it.id)} className="rounded-2xl py-4 px-4 flex items-center gap-3 btn-press transition-all"
                    style={{ background: sel ? '#5C35BF' : 'white', boxShadow: sel ? '0 4px 16px rgba(92,53,191,0.4)' : '0 2px 8px rgba(0,0,0,0.06)' }}>
                    <span className="text-2xl">{it.emoji}</span>
                    <span className="font-semibold text-sm" style={{ color: sel ? 'white' : '#374151' }}>{it.label}</span>
                    {sel && <span className="mr-auto text-white text-sm">✓</span>}
                  </button>
                )
              })}
            </div>
          </div>
        )}
      </div>

      {error && <p role="alert" className="mx-6 mb-3 bg-red-50 text-red-700 rounded-2xl px-4 py-3 text-sm font-medium">{error}</p>}
      <div className="px-6 pb-10 flex gap-3">
        {step > 1 && (
          <button onClick={() => setStep(step - 1)} className="flex-1 py-4 rounded-2xl font-semibold btn-press bg-white text-gray-600 border border-gray-200">→ رجوع</button>
        )}
        <button onClick={() => (step === 3 ? finish() : setStep(step + 1))} disabled={disabled}
          className="flex-1 py-4 rounded-2xl font-bold text-white text-lg btn-press shadow-lg"
          style={{ background: disabled ? '#9CA3AF' : 'linear-gradient(135deg, #5C35BF, #2D1B69)' }}>
          {busy ? 'جاري الحفظ...' : step < 3 ? 'التالي ←' : editId ? 'حفظ التعديل' : '🎉 ابدأ الاستكشاف!'}
        </button>
      </div>
    </div>
  )
}
