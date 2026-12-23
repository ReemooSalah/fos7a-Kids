'use client'

import { useEffect, useRef, useState } from 'react'
import { clampAge, MAX_AGE, MIN_AGE } from '@/lib/ages'
import { addContent, updateContent } from '@/lib/contentStore'
import { categoryLabels, getColorFromGradient, type Category, type ContentItem } from '@/lib/data'
import { audioDuration } from '@/lib/supabase'
import { speak, stopSpeaking } from '@/lib/speech'
import { AUDIO_LIMIT_MB, useAdmin } from './ctx'
import { CATS } from './Overview'
import { generateVoice, useVoices, VoiceSelect } from './voices'
import { Btn, Dropzone, Field, IconBtn, inputCls, Modal } from './ui'

type Form = Omit<ContentItem, 'id'>

const COLORS = [
  'from-green-400 to-emerald-600', 'from-blue-400 to-cyan-600', 'from-yellow-400 to-orange-500', 'from-pink-400 to-rose-600',
  'from-purple-500 to-indigo-600', 'from-teal-400 to-cyan-600', 'from-orange-400 to-red-500', 'from-amber-400 to-yellow-600',
  'from-violet-500 to-purple-700', 'from-rose-400 to-pink-600', 'from-emerald-500 to-teal-600', 'from-sky-400 to-blue-600',
]
const EMPTY: Form = {
  title: '', subtitle: '', category: 'stories', duration: '5:00', ageMin: 3, ageMax: 6, isPremium: false, emoji: '🎧',
  coverColor: COLORS[4], description: '', body: '', audioUrl: '', voiceId: '', imageUrl: '', isNew: true, isTrending: false, status: 'draft',
}

export const AGES = Array.from({ length: MAX_AGE - MIN_AGE + 1 }, (_, i) => MIN_AGE + i)

export default function ContentForm({ item, onClose }: { item: ContentItem | null; onClose: () => void }) {
  const { cloud, run, reload, notify, ask, ensureSeeded, saveAudio, saveImage } = useAdmin()
  const [start] = useState<Form>(() => item ? { ...EMPTY, ...item, ageMin: clampAge(item.ageMin), ageMax: clampAge(item.ageMax), status: item.status ?? 'published' } : EMPTY)
  const [form, setForm] = useState<Form>(start)
  const [busy, setBusy] = useState<'' | 'save' | 'audio' | 'image' | 'voice'>('')
  const [tried, setTried] = useState(false)
  const [link, setLink] = useState('')
  const [linkError, setLinkError] = useState('')
  const voices = useVoices()
  const alive = useRef(true)
  const set = (p: Partial<Form>) => setForm(f => ({ ...f, ...p }))
  const dirty = JSON.stringify(form) !== JSON.stringify(start)

  useEffect(() => { alive.current = true; return () => { alive.current = false; stopSpeaking() } }, [])
  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const errors = {
    title: !form.title.trim() ? 'اكتبي عنواناً' : '',
    age: form.ageMin > form.ageMax ? '«من» لازم يكون أصغر من «إلى»' : '',
    duration: !/^\d{1,3}:[0-5]\d$/.test(form.duration) ? 'تُكتب هكذا 4:30' : '',
    audio: form.audioUrl && !/^(https:|http:\/\/localhost|data:audio|\/)/i.test(form.audioUrl) ? 'الرابط لازم يبدأ بـ https://' : '',
  }
  const invalid = Object.values(errors).some(Boolean)

  const close = async () => {
    if (dirty && !await ask({ title: 'إغلاق بدون حفظ؟', body: 'التعديلات التي كتبتيها لم تُحفظ بعد.', action: 'إغلاق بدون حفظ', danger: true })) return
    onClose()
  }
  const save = async (status: 'published' | 'draft') => {
    setTried(true)
    if (invalid) return
    setBusy('save')
    const data = { ...form, title: form.title.trim(), status }
    const ok = await run(async () => { await ensureSeeded(); if (item) await updateContent(item.id, data); else await addContent(data); await reload() })
    setBusy('')
    if (ok) { notify(status === 'draft' ? 'حُفظ كمسودة' : 'حُفظ ونُشر في التطبيق'); onClose() }
  }
  const setAudio = async (url: string) => {
    if (!alive.current) return
    set({ audioUrl: url })
    const d = await audioDuration(url)
    if (d) set({ duration: d })
  }
  const applyLink = () => {
    if (!link) return
    if (/^https:\/\//i.test(link)) { setLinkError(''); setAudio(link); setLink('') } else setLinkError('الرابط لازم يبدأ بـ https://')
  }
  const upload = async (kind: 'audio' | 'image', f: File) => {
    setBusy(kind)
    await run(async () => {
      if (kind === 'audio') await setAudio(await saveAudio(f, 'content', item?.id || 'new'))
      else { const imageUrl = await saveImage(f, `content-${item?.id || 'new'}`); set({ imageUrl }) }
    })
    setBusy('')
  }
  const makeVoice = async () => {
    if (form.audioUrl && !await ask({ title: 'توليد صوت جديد؟', body: 'يوجد صوت لهذا المحتوى. التوليد من جديد يستهلك من رصيد ElevenLabs.', action: 'توليد' })) return
    setBusy('voice')
    if (await run(async () => setAudio(await generateVoice(form.body!, form.voiceId!, item?.id || 'new')))) notify('جاهز. اسمعي الصوت ثم احفظي')
    setBusy('')
  }

  const isDraft = form.status === 'draft'
  return (
    <Modal wide title={item ? 'تعديل المحتوى' : 'إضافة محتوى'} onClose={close}
      footer={<>
        {tried && invalid && <p className="me-auto self-center text-sm font-bold text-[#B3263F]">راجعي الخانات المعلّمة بالأحمر</p>}
        <Btn onClick={() => save('draft')} disabled={!!busy}>{isDraft ? 'حفظ كمسودة' : 'تحويل إلى مسودة'}</Btn>
        <Btn variant="primary" busy={busy === 'save'} disabled={!!busy} onClick={() => save('published')}>{isDraft ? 'حفظ ونشر' : 'حفظ'}</Btn>
      </>}>
      <div className="grid md:grid-cols-[1fr_260px] gap-6">
        <div className="space-y-4 min-w-0">
          <Field label="العنوان" error={tried ? errors.title : ''}>{id => <input id={id} value={form.title} onChange={e => set({ title: e.target.value })} placeholder="قصة النملة والجرادة" className={inputCls} />}</Field>
          <Field label="العنوان الفرعي">{id => <input id={id} value={form.subtitle} onChange={e => set({ subtitle: e.target.value })} placeholder="قصص الحيوانات" className={inputCls} />}</Field>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="col-span-2"><Field label="النوع">{id => <select id={id} value={form.category} onChange={e => set({ category: e.target.value as Category })} className={inputCls}>{CATS.map(c => <option key={c} value={c}>{categoryLabels[c]}</option>)}</select>}</Field></div>
            <Field label="العمر من" error={errors.age}>{id => <select id={id} value={form.ageMin} onChange={e => set({ ageMin: +e.target.value })} className={inputCls}>{AGES.map(a => <option key={a}>{a}</option>)}</select>}</Field>
            <Field label="العمر إلى">{id => <select id={id} value={form.ageMax} onChange={e => set({ ageMax: +e.target.value })} className={inputCls}>{AGES.map(a => <option key={a}>{a}</option>)}</select>}</Field>
          </div>

          <fieldset>
            <legend className="text-[13px] font-bold text-ink mb-1.5">الصوت</legend>
            {form.audioUrl ? (
              <div className="flex items-center gap-2 bg-mist rounded-xl p-2">
                <audio controls preload="metadata" src={form.audioUrl} className="flex-1 min-w-0 h-10" />
                <IconBtn icon="trash" danger label="إزالة الصوت" onClick={() => set({ audioUrl: '' })} />
              </div>
            ) : (
              <div className="space-y-2">
                <Dropzone compact accept="audio/*,.mp3,.m4a" busy={busy === 'audio'} onFiles={f => upload('audio', f[0])} title="رفع ملف صوت" hint={`mp3 أو m4a حتى ${AUDIO_LIMIT_MB} ميجا، والمدة تُحسب تلقائياً`} />
                <input aria-label="أو رابط الصوت" dir="ltr" value={link} onChange={e => setLink(e.target.value.trim())} onBlur={applyLink} onKeyDown={e => { if (e.key === 'Enter') applyLink() }} placeholder="https://… أو الصقي رابط الملف" className={inputCls} />
              </div>
            )}
            {(errors.audio || (!form.audioUrl && linkError)) && <p className="text-[13px] text-[#B3263F] font-medium mt-1">{errors.audio || linkError}</p>}
          </fieldset>

          <Field label="نص القصة أو الدرس" hint={`${(form.body || '').length} حرف. يُقرأ بالصوت الآلي إذا لم يوجد تسجيل.`}>{id => <textarea id={id} rows={8} value={form.body} onChange={e => set({ body: e.target.value })} className={`${inputCls} h-auto py-2.5 leading-7 resize-y`} />}</Field>
          {form.body && <Btn small icon="play" onClick={() => speak(form.body!.split(/[.!؟]/)[0])}>اسمعي أول جملة</Btn>}
          {cloud && form.body && (
            <div className="bg-mist rounded-2xl p-3 space-y-2">
              <p className="text-[13px] font-bold text-ink">توليد الصوت من النص (ElevenLabs)</p>
              {form.category === 'quran'
                ? <p className="text-sm text-muted">القرآن يُرفع بتلاوة قارئ حقيقي فقط.</p>
                : <><VoiceSelect voices={voices} value={form.voiceId || ''} onChange={voiceId => set({ voiceId })} />{voices.list.length > 0 && <Btn small variant="primary" icon="mic" busy={busy === 'voice'} disabled={!!busy || !form.voiceId} onClick={makeVoice}>توليد الصوت</Btn>}</>}
            </div>
          )}
          <Field label="وصف قصير للوالدين">{id => <textarea id={id} rows={2} value={form.description} onChange={e => set({ description: e.target.value })} className={`${inputCls} h-auto py-2.5 leading-7 resize-y`} />}</Field>
        </div>

        <div className="space-y-4">
          <div>
            <p className="text-[13px] font-bold text-ink mb-1.5">الغلاف</p>
            <div className="relative aspect-square max-w-[260px] rounded-2xl overflow-hidden flex items-center justify-center text-8xl" style={{ background: getColorFromGradient(form.coverColor) }}>
              {form.imageUrl ? <img src={form.imageUrl} alt="صورة الغلاف" className="w-full h-full object-cover" /> : form.emoji}
            </div>
          </div>
          <Dropzone compact accept="image/*" busy={busy === 'image'} onFiles={f => upload('image', f[0])} title={form.imageUrl ? 'تغيير الصورة' : 'رفع صورة'} hint="مربعة أفضل، وتُصغَّر تلقائياً" />
          {form.imageUrl ? <Btn small icon="trash" onClick={() => set({ imageUrl: '' })}>إزالة الصورة</Btn> : (
            <>
              <Field label="الإيموجي">{id => <input id={id} value={form.emoji} onChange={e => set({ emoji: e.target.value })} className={inputCls} />}</Field>
              <div role="radiogroup" aria-label="لون الغلاف" className="grid grid-cols-6 gap-2">
                {COLORS.map((c, i) => <button key={c} type="button" role="radio" aria-checked={form.coverColor === c} aria-label={`لون ${i + 1}`} onClick={() => set({ coverColor: c })} className={`aspect-square rounded-lg ${form.coverColor === c ? 'ring-2 ring-offset-2 ring-ink' : ''}`} style={{ background: getColorFromGradient(c) }} />)}
              </div>
            </>
          )}
          <Field label="المدة" error={errors.duration}>{id => <input id={id} dir="ltr" value={form.duration} onChange={e => set({ duration: e.target.value })} className={`${inputCls} text-end`} />}</Field>
          {form.category === 'prophets' && <Field label="الترتيب الزمني">{id => <input id={id} type="number" min={1} value={form.order ?? ''} onChange={e => set({ order: e.target.value ? +e.target.value : undefined })} className={inputCls} />}</Field>}
          <div className="space-y-1">
            {([['isPremium', 'للمشتركين فقط'], ['isNew', 'علامة «جديد»'], ['isTrending', 'يظهر في الأكثر استماعاً']] as const).map(([k, l]) => (
              <label key={k} className="flex items-center gap-3 h-10 text-[15px] text-ink cursor-pointer"><input type="checkbox" checked={!!form[k]} onChange={e => set({ [k]: e.target.checked })} className="w-5 h-5 accent-[#3A2D63]" />{l}</label>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  )
}
