'use client'

import { useEffect, useState } from 'react'
import { AGE_BANDS } from '@/lib/ages'
import { addContent, addManyContent, updateContent } from '@/lib/contentStore'
import { colorAt, contentTemplate, groupFiles, normalize, parseContentCsv, type FileGroup, type NewContent, type ParsedRow } from '@/lib/adminImport'
import { categoryLabels, type Category } from '@/lib/data'
import { audioDuration } from '@/lib/supabase'
import { AUDIO_LIMIT_MB, errText, useAdmin } from './ctx'
import { AGES } from './ContentForm'
import { CATS } from './Overview'
import { Btn, Card, download, Dropzone, Field, IconBtn, inputCls, PageTitle, Tag } from './ui'

interface Job extends FileGroup<File> { matchId?: string; state: 'wait' | 'busy' | 'done' | 'error'; msg?: string }

export default function UploadPanel() {
  return (
    <>
      <PageTitle title="رفع جماعي" sub="ارفعي عدداً كبيراً من الملفات أو جدولاً كاملاً مرة واحدة" />
      <div className="grid xl:grid-cols-2 gap-5 items-start"><FilesUpload /><SheetUpload /></div>
    </>
  )
}

function FilesUpload() {
  const { items, saveAudio, saveImage, ensureSeeded, reload, notify, go, run } = useAdmin()
  const [jobs, setJobs] = useState<Job[]>([])
  const [rejected, setRejected] = useState<{ name: string; reason: string }[]>([])
  const [category, setCategory] = useState<Category>('stories')
  const [ages, setAges] = useState<[number, number]>([AGE_BANDS[0].min, AGE_BANDS[0].max])
  const [premium, setPremium] = useState(false)
  const [running, setRunning] = useState(false)

  useEffect(() => {
    if (!running) return
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [running])

  const pick = (files: File[]) => {
    const kept = jobs.filter(j => j.state !== 'done').flatMap(j => [j.audio, j.image]).filter((f): f is File => !!f)
    const { groups, rejected } = groupFiles([...kept, ...files])
    setRejected(rejected)
    setJobs(groups.map(g => ({ ...g, matchId: items.find(i => normalize(i.title) === g.key)?.id, state: 'wait' })))
  }
  const patch = (key: string, p: Partial<Job>) => setJobs(js => js.map(j => (j.key === key ? { ...j, ...p } : j)))
  const waiting = jobs.filter(j => j.state === 'wait' || j.state === 'error')
  const ageBad = ages[0] > ages[1]

  const start = async () => {
    setRunning(true)
    if (!await run(ensureSeeded)) { setRunning(false); return }
    let ok = 0, n = 0
    for (const j of waiting) {
      patch(j.key, { state: 'busy', msg: undefined })
      try {
        const up: Partial<NewContent> = {}
        if (j.audio) { up.audioUrl = await saveAudio(j.audio, 'content', j.matchId || 'bulk'); up.duration = (await audioDuration(up.audioUrl)) || undefined; if (!up.duration) delete up.duration }
        if (j.image) up.imageUrl = await saveImage(j.image, `content-${j.matchId || 'bulk'}`)
        if (j.matchId) await updateContent(j.matchId, up)
        else await addContent({ title: j.title, subtitle: '', category, ageMin: ages[0], ageMax: ages[1], isPremium: premium, duration: '5:00', emoji: '🎧', coverColor: colorAt(n), description: '', isNew: true, isTrending: false, status: 'draft', ...up })
        ok++; patch(j.key, { state: 'done' })
      } catch (e) { patch(j.key, { state: 'error', msg: errText(e) }) }
      n++
    }
    await reload(); setRunning(false)
    if (ok) notify(`اكتمل رفع ${ok} من ${waiting.length}`)
    else notify('لم يُرفع أي ملف. السبب مكتوب جنب كل ملف', true)
  }

  return (
    <Card title="ملفات صوت وصور" sub="اسم الملف يصبح العنوان. لو الصوت والصورة بنفس الاسم يُجمعان في عنصر واحد، ولو الاسم مطابق لمحتوى موجود يُضاف الملف إليه.">
      <Dropzone multiple accept="audio/*,image/*,.mp3,.m4a" busy={running} onFiles={pick} title="اسحبي الملفات هنا أو اضغطي للاختيار" hint={`صوت حتى ${AUDIO_LIMIT_MB} ميجا للملف، والصور تُصغَّر تلقائياً`} />
      {rejected.length > 0 && <ul className="mt-3 text-sm text-[#7A3E00] bg-peach rounded-xl p-3 space-y-1">{rejected.map((r, i) => <li key={i}><b>{r.name}</b>: {r.reason}</li>)}</ul>}
      {jobs.length > 0 && (
        <>
          {waiting.some(j => !j.matchId) && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
              <Field label="نوع الجديد">{id => <select id={id} value={category} onChange={e => setCategory(e.target.value as Category)} className={inputCls}>{CATS.map(c => <option key={c} value={c}>{categoryLabels[c]}</option>)}</select>}</Field>
              <Field label="العمر من" error={ageBad ? 'أكبر من «إلى»' : ''}>{id => <select id={id} value={ages[0]} onChange={e => setAges([+e.target.value, ages[1]])} className={inputCls}>{AGES.map(a => <option key={a}>{a}</option>)}</select>}</Field>
              <Field label="العمر إلى">{id => <select id={id} value={ages[1]} onChange={e => setAges([ages[0], +e.target.value])} className={inputCls}>{AGES.map(a => <option key={a}>{a}</option>)}</select>}</Field>
              <Field label="الاشتراك">{id => <select id={id} value={premium ? '1' : ''} onChange={e => setPremium(!!e.target.value)} className={inputCls}><option value="">مجاني</option><option value="1">مدفوع</option></select>}</Field>
            </div>
          )}
          <ul className="mt-4 divide-y divide-[#EEE9F8] border border-[#E9E3F5] rounded-xl max-h-[380px] overflow-y-auto">
            {jobs.map(j => (
              <li key={j.key} className="flex items-center gap-2 px-3 py-2">
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-[15px] text-ink truncate">{j.title}</p>
                  <p className={`text-[13px] ${j.msg ? 'text-[#B3263F]' : 'text-muted'}`}>{j.msg || [j.audio && 'صوت', j.image && 'صورة'].filter(Boolean).join(' + ') + (j.matchId ? '، يُضاف لمحتوى موجود' : '، عنصر جديد')}</p>
                </div>
                {j.state === 'done' ? <Tag tone="good">تم</Tag> : j.state === 'busy' ? <Tag tone="sun">جاري الرفع</Tag> : j.state === 'error' ? <Tag tone="warn">لم يُرفع</Tag> : null}
                {!running && j.state !== 'done' && <IconBtn icon="close" label={`إزالة ${j.title} من القائمة`} onClick={() => setJobs(js => js.filter(x => x.key !== j.key))} />}
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2 mt-4">
            {waiting.length > 0 && <Btn variant="primary" icon="upload" busy={running} disabled={ageBad} onClick={start}>رفع {waiting.length} {jobs.some(j => j.state === 'error') ? '(إعادة المحاولة)' : ''}</Btn>}
            {!running && jobs.some(j => j.state === 'done') && <Btn onClick={() => go('content', { status: 'draft' })}>مراجعة المسودات ونشرها</Btn>}
          </div>
          <p className="text-[13px] text-muted mt-2">العناصر الجديدة تُحفظ كمسودات حتى تراجعيها وتنشريها.</p>
        </>
      )}
    </Card>
  )
}

function SheetUpload() {
  const { items, ensureSeeded, reload, notify, run, go } = useAdmin()
  const [rows, setRows] = useState<ParsedRow<NewContent>[]>([])
  const [busy, setBusy] = useState(false)
  const good = rows.filter(r => r.value)
  const dup = (r: ParsedRow<NewContent>) => items.some(i => normalize(i.title) === normalize(r.title))
  const fresh = good.filter(r => !dup(r))

  const read = (f: File) => run(async () => { setRows([]); setRows(parseContentCsv(await readCsv(f))) })
  const save = async () => {
    setBusy(true)
    if (await run(async () => { await ensureSeeded(); await addManyContent(fresh.map(r => r.value!)); await reload() })) { notify(`أُضيف ${fresh.length} عنصر`); setRows([]); go('content') }
    setBusy(false)
  }
  return (
    <Card title="جدول Excel أو Google Sheets" sub="اكتبي كل المحتوى في جدول، واحفظيه بصيغة CSV UTF-8، ثم ارفعيه هنا."
      action={<Btn small onClick={() => download('fos7a-content-template.csv', contentTemplate(), 'text/csv')}>تنزيل القالب</Btn>}>
      <Dropzone accept=".csv,text/csv" onFiles={f => read(f[0])} busy={busy} title="رفع ملف CSV" hint="تشوفي المعاينة أولاً قبل أي حفظ" />
      <RowsPreview rows={rows} note={r => (dup(r) ? 'موجود من قبل، لن يُضاف' : '')} />
      {fresh.length > 0 && <Btn variant="primary" busy={busy} className="mt-4" onClick={save}>إضافة {fresh.length} عنصر</Btn>}
    </Card>
  )
}

/** إكسل بدون UTF-8 يحفظ العربي بترميز ويندوز القديم، فنقرؤه به إن لزم */
export async function readCsv(f: File): Promise<string> {
  if (/\.xlsx?$/i.test(f.name)) throw new Error('هذا ملف Excel. من Excel اختاري حفظ باسم ثم CSV UTF-8')
  const buf = await f.arrayBuffer()
  try { return new TextDecoder('utf-8', { fatal: true }).decode(buf) } catch { return new TextDecoder('windows-1256').decode(buf) }
}

export function RowsPreview<T>({ rows, note }: { rows: ParsedRow<T>[]; note?: (r: ParsedRow<T>) => string }) {
  if (!rows.length) return null
  const bad = rows.filter(r => !r.value).length
  return (
    <>
      <p className="text-sm font-bold text-ink mt-4 mb-2">{rows.length} سطر{bad ? `، منها ${bad} فيها خطأ ولن تُضاف` : '، كلها سليمة'}</p>
      <ul className="divide-y divide-[#EEE9F8] border border-[#E9E3F5] rounded-xl max-h-[320px] overflow-y-auto">
        {rows.map(r => (
          <li key={r.line} className="flex items-start gap-3 px-3 py-2 text-[15px]">
            <span className="text-[13px] text-muted w-14 flex-none pt-0.5">سطر {r.line}</span>
            <span className="flex-1 min-w-0"><span className="font-bold text-ink">{r.title || '(بدون عنوان)'}</span>{r.errors.map(e => <span key={e} className="block text-[13px] text-[#B3263F]">{e}</span>)}{r.value && note?.(r) && <span className="block text-[13px] text-muted">{note(r)}</span>}</span>
          </li>
        ))}
      </ul>
    </>
  )
}
