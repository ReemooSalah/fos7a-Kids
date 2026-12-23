'use client'

import { useState } from 'react'
import { resetContent, saveAllContent, saveLetterAudioRemote } from '@/lib/contentStore'
import { categoryLabels, type ContentItem } from '@/lib/data'
import { saveQuestions, type GameQuestion } from '@/lib/gameBank'
import { setImage } from '@/lib/images'
import { setLetterAudio } from '@/lib/speech'
import { useAdmin } from './ctx'
import { Btn, Card, download, Dropzone, PageTitle, Tag } from './ui'

interface Backup { content: ContentItem[]; questions: GameQuestion[]; letterAudio: Record<string, string>; images: Record<string, string> }

const isMap = (v: unknown): v is Record<string, string> => !!v && typeof v === 'object' && Object.values(v).every(x => typeof x === 'string')

function readBackup(text: string): Backup {
  let d: any
  try { d = JSON.parse(text) } catch { throw new Error('الملف ليس نسخة احتياطية من فسحة') }
  const content = Array.isArray(d) ? d : d?.content
  if (!Array.isArray(content) || content.some(i => typeof i?.id !== 'string' || typeof i?.title !== 'string' || !(i?.category in categoryLabels))) throw new Error('الملف ليس نسخة احتياطية من فسحة')
  return { content, questions: Array.isArray(d.questions) ? d.questions : [], letterAudio: isMap(d.letterAudio) ? d.letterAudio : {}, images: isMap(d.images) ? d.images : {} }
}

export default function SettingsPanel() {
  const { cloud, dbEmpty, schemaOld, items, questions, letters, images, ask, run, reload, notify, ensureSeeded } = useAdmin()
  const [busy, setBusy] = useState(false)

  const restore = async (f: File) => {
    let b: Backup | undefined
    if (!await run(async () => { b = readBackup(await f.text()) }) || !b) return
    const { content, questions: qs, letterAudio, images: im } = b
    if (!await ask({ title: 'استعادة النسخة', body: `في الملف ${content.length} محتوى و${qs.length} سؤال و${Object.keys(letterAudio).length} صوت حرف و${Object.keys(im).length} صورة. العناصر الموجودة بنفس المعرّف ستُستبدل بنسخة الملف، والباقي لا يتغير.`, action: 'استعادة' })) return
    setBusy(true)
    if (await run(async () => {
      await ensureSeeded(); await saveAllContent(content)
      if (qs.length) await saveQuestions(qs)
      for (const [id, url] of Object.entries(letterAudio)) { await saveLetterAudioRemote(id, url); setLetterAudio(id, url) }
      for (const [k, url] of Object.entries(im)) await setImage(k, url)
      await reload()
    })) notify('تمت الاستعادة')
    else await reload()
    setBusy(false)
  }
  const reset = async () => {
    if (!await ask({ title: 'إعادة المحتوى الأصلي', body: `سيُحذف كل المحتوى الذي أضفتيه أو عدّلتيه (${items.length} عنصر) ويرجع المحتوى المضمّن في التطبيق. نزّلي نسخة احتياطية أولاً.`, action: 'حذف والعودة للأصل', danger: true, typed: 'حذف' })) return
    setBusy(true)
    if (await run(async () => { await resetContent(); await reload() })) notify('رجع المحتوى الأصلي')
    setBusy(false)
  }

  const steps = [
    <>افتحي <a className="underline font-bold" href="https://supabase.com/dashboard" target="_blank" rel="noreferrer">Supabase</a> واعملي مشروعاً جديداً.</>,
    <>من SQL Editor الصقي ملف <code dir="ltr">supabase/schema.sql</code> كاملاً واضغطي Run.</>,
    <>من Authentication ثم Users أضيفي حسابك ببريدك وكلمة مرور قوية، ثم شغّلي <code dir="ltr">supabase/make-admin.sql</code> بعد كتابة بريدك فيه.</>,
    <>من Vercel ثم Settings ثم Environment Variables أضيفي <code dir="ltr">NEXT_PUBLIC_SUPABASE_URL</code> و <code dir="ltr">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>، ثم Redeploy.</>,
    <>لتوليد الأصوات (اختياري) أضيفي أيضاً <code dir="ltr">SUPABASE_SERVICE_ROLE_KEY</code> و <code dir="ltr">ELEVENLABS_API_KEY</code>. هذان سرّيان، فلا تضيفي قبلهما NEXT_PUBLIC.</>,
    <>ارجعي لهذه الصفحة: ستطلب بريدك وكلمة المرور بدل الرمز.</>,
  ]

  return (
    <>
      <PageTitle title="الإعدادات" />
      <div className="grid xl:grid-cols-2 gap-5 items-start">
        <Card title="قاعدة البيانات" action={cloud ? (schemaOld ? <Tag tone="warn">تحتاج تحديث</Tag> : <Tag tone="good">متصلة</Tag>) : <Tag tone="warn">غير مربوطة</Tag>}>
          {cloud ? <p className="text-[15px] leading-7 text-ink">{schemaOld ? 'شغّلي ملف supabase/schema.sql الجديد في SQL Editor. لن يحذف محتواك.' : dbEmpty ? 'متصلة لكنها فارغة. انقلي المحتوى من صفحة «نظرة عامة».' : 'كل ما تنشريه يصل لكل الأجهزة عند فتح التطبيق.'}</p> : (
            <><p className="text-[15px] leading-7 text-ink mb-3">الرفع الآن محفوظ في هذا المتصفح فقط. لتشغيله لكل الأطفال:</p>
              <ol className="list-decimal ps-5 space-y-2 text-[15px] leading-7 text-ink">{steps.map((s, i) => <li key={i}>{s}</li>)}</ol></>
          )}
        </Card>
        <Card title="النسخة الاحتياطية" sub="ملف واحد فيه بيانات المحتوى والأسئلة وروابط الأصوات والصور">
          <Btn className="mb-3" onClick={() => download(`fos7a-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify({ content: items, questions, letterAudio: letters, images }, null, 2), 'application/json')}>تنزيل نسخة</Btn>
          <Dropzone compact accept=".json,application/json" busy={busy} onFiles={f => restore(f[0])} title="استعادة من ملف" hint="تشوفي ملخصاً قبل التنفيذ" />
        </Card>
        <Card title="إعادة المحتوى الأصلي" sub="يحذف كل تعديلاتك على المحتوى. لا يلمس الأسئلة ولا أصوات الحروف ولا الصور.">
          <Btn icon="trash" busy={busy} onClick={reset}>إعادة للأصل…</Btn>
        </Card>
      </div>
    </>
  )
}
