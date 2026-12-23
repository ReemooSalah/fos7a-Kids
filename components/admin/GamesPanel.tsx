'use client'

import { useState } from 'react'
import { AGE_BANDS, inBand } from '@/lib/ages'
import { deleteQuestions, newQuestionId, saveQuestions, SKILLS, type GameQuestion, type Skill } from '@/lib/gameBank'
import { normalize, parseQuestionCsv, questionTemplate, type NewQuestion, type ParsedRow } from '@/lib/adminImport'
import { speak } from '@/lib/speech'
import { useAdmin } from './ctx'
import { AGES } from './ContentForm'
import { readCsv, RowsPreview } from './UploadPanel'
import { Btn, download, Dropzone, Field, IconBtn, inputCls, Modal, PageTitle, Pager, Tag } from './ui'

const PER_PAGE = 25

export default function GamesPanel() {
  const { questions, run, reload, notify, ask, schemaOld } = useAdmin()
  const [skill, setSkill] = useState('all')
  const [band, setBand] = useState('all')
  const [q, setQ] = useState('')
  const [page, setPage] = useState(0)
  const [edit, setEdit] = useState<GameQuestion | null>(null)
  const [importing, setImporting] = useState(false)
  const [busy, setBusy] = useState(false)

  const b = AGE_BANDS.find(x => x.id === band)
  const list = questions.filter(x => (skill === 'all' || x.skill === skill) && (!b || inBand(x, b)) && (!q || normalize(x.question).includes(normalize(q))))
  const pages = Math.max(1, Math.ceil(list.length / PER_PAGE)), cur = Math.min(page, pages - 1)
  const drafts = list.filter(x => x.status === 'draft')

  const blank = (): GameQuestion => ({ id: newQuestionId(), question: '', emoji: '❓', choices: [{ text: '' }, { text: '' }, { text: '' }], answer: 0, skill: 'general', ageMin: 3, ageMax: 6, status: 'published' })
  const remove = async (x: GameQuestion) => {
    if (!await ask({ title: 'حذف السؤال', body: `سيُحذف «${x.question}» نهائياً.`, action: 'حذف نهائي', danger: true })) return
    if (await run(async () => { await deleteQuestions([x.id]); await reload() })) notify('تم الحذف')
  }
  const publishAll = async () => {
    setBusy(true)
    if (await run(async () => { await saveQuestions(drafts.map(d => ({ ...d, status: 'published' as const }))); await reload() })) notify(`نُشر ${drafts.length} سؤال`)
    setBusy(false)
  }

  return (
    <>
      <PageTitle title="أسئلة الألعاب" sub="كل سؤال منشور يظهر في لعبة السؤال والجواب للأطفال في عمره">
        <Btn icon="upload" disabled={schemaOld} onClick={() => setImporting(true)}>رفع جدول</Btn>
        <Btn variant="sun" icon="plus" disabled={schemaOld} onClick={() => setEdit(blank())}>سؤال جديد</Btn>
      </PageTitle>
      {schemaOld && <p className="bg-butter rounded-2xl px-4 py-3 mb-4 text-[15px] text-ink">هذه الصفحة تعمل بعد تشغيل ملف supabase/schema.sql الجديد في Supabase.</p>}
      <div className="grid grid-cols-2 lg:grid-cols-[2fr_1fr_1fr] gap-2 mb-3">
        <input type="search" aria-label="بحث في الأسئلة" value={q} onChange={e => { setQ(e.target.value); setPage(0) }} placeholder="ابحثي في الأسئلة" className={`${inputCls} col-span-2 lg:col-span-1`} />
        <select aria-label="المجال" value={skill} onChange={e => { setSkill(e.target.value); setPage(0) }} className={inputCls}><option value="all">كل المجالات</option>{Object.entries(SKILLS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <select aria-label="العمر" value={band} onChange={e => { setBand(e.target.value); setPage(0) }} className={inputCls}><option value="all">كل الأعمار</option>{AGE_BANDS.map(x => <option key={x.id} value={x.id}>{x.label}</option>)}</select>
      </div>
      {drafts.length > 0 && <div className="flex flex-wrap items-center gap-3 bg-lilac rounded-2xl px-4 py-2.5 mb-3 text-sm font-bold text-ink">{drafts.length} مسودة في هذه القائمة <Btn small busy={busy} onClick={publishAll}>نشرها كلها</Btn></div>}
      <div className="bg-white rounded-2xl border border-[#E9E3F5]">
        {list.length === 0 && <p className="py-14 px-6 text-center text-[15px] text-muted">{questions.length ? 'لا توجد أسئلة بهذه المواصفات.' : 'لا توجد أسئلة بعد. أضيفي سؤالاً، أو نزّلي القالب من «رفع جدول» وارفعي عشرات الأسئلة مرة واحدة.'}</p>}
        <ul className="divide-y divide-[#EEE9F8]">
          {list.slice(cur * PER_PAGE, (cur + 1) * PER_PAGE).map(x => (
            <li key={x.id} className="flex items-center gap-3 px-3 md:px-4 py-3">
              <button type="button" onClick={() => setEdit(x)} className="flex items-center gap-3 flex-1 min-w-0 text-start rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink">
                <span aria-hidden="true" className="w-12 h-12 flex-none rounded-xl bg-mist overflow-hidden flex items-center justify-center text-2xl">{x.imageUrl ? <img src={x.imageUrl} alt="" className="w-full h-full object-cover" /> : x.emoji}</span>
                <span className="min-w-0"><span className="block font-bold text-[15px] text-ink truncate">{x.question}</span><span className="block text-[13px] text-muted truncate">{SKILLS[x.skill] ?? x.skill} · {x.ageMin}–{x.ageMax} سنوات · الإجابة: {x.choices[x.answer]?.emoji} {x.choices[x.answer]?.text}</span></span>
              </button>
              {x.status === 'draft' && <Tag tone="warn">مسودة</Tag>}
              <IconBtn icon="trash" danger label={`حذف ${x.question}`} onClick={() => remove(x)} />
            </li>
          ))}
        </ul>
      </div>
      <Pager page={cur} pages={pages} onPage={setPage} />
      {edit && <QuestionForm start={edit} onClose={() => setEdit(null)} />}
      {importing && <ImportQuestions onClose={() => setImporting(false)} />}
    </>
  )
}

function ImportQuestions({ onClose }: { onClose: () => void }) {
  const { questions, run, reload, notify } = useAdmin()
  const [rows, setRows] = useState<ParsedRow<NewQuestion>[]>([])
  const [busy, setBusy] = useState(false)
  const dup = (r: ParsedRow<NewQuestion>) => questions.some(x => normalize(x.question) === normalize(r.title))
  const fresh = rows.filter(r => r.value && !dup(r))
  const save = async () => {
    setBusy(true)
    const ok = await run(async () => { await saveQuestions(fresh.map(r => ({ ...r.value!, id: newQuestionId() }))); await reload() })
    setBusy(false)
    if (ok) { notify(`أُضيف ${fresh.length} سؤال`); onClose() }
  }
  return (
    <Modal wide title="رفع جدول أسئلة" onClose={onClose} footer={<><Btn onClick={onClose}>إلغاء</Btn><Btn variant="primary" busy={busy} disabled={!fresh.length} onClick={save}>إضافة {fresh.length || ''} سؤال</Btn></>}>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4"><p className="text-[15px] text-ink">كل سطر سؤال، ومعه من خيارين إلى أربعة. احفظي الجدول بصيغة CSV UTF-8.</p><Btn small onClick={() => download('fos7a-questions-template.csv', questionTemplate(), 'text/csv')}>تنزيل القالب</Btn></div>
      <Dropzone accept=".csv,text/csv" onFiles={f => run(async () => { setRows([]); setRows(parseQuestionCsv(await readCsv(f[0]))) })} title="رفع ملف CSV" />
      <RowsPreview rows={rows} note={r => (dup(r) ? 'موجود من قبل، لن يُضاف' : '')} />
    </Modal>
  )
}

function QuestionForm({ start, onClose }: { start: GameQuestion; onClose: () => void }) {
  const { run, reload, notify, ask, saveAudio, saveImage } = useAdmin()
  const [f, setF] = useState(start)
  const [busy, setBusy] = useState<'' | 'save' | 'audio' | 'image'>('')
  const [tried, setTried] = useState(false)
  const set = (p: Partial<GameQuestion>) => setF(x => ({ ...x, ...p }))
  const choice = (i: number, p: Partial<GameQuestion['choices'][0]>) => set({ choices: f.choices.map((c, j) => (j === i ? { ...c, ...p } : c)) })
  const errQ = !f.question.trim() ? 'اكتبي السؤال' : ''
  const errC = f.choices.some(c => !c.text.trim() && !c.emoji?.trim()) ? 'كل خيار يحتاج كلمة أو إيموجي. احذفي الخيار الفارغ' : ''
  const errA = f.ageMin > f.ageMax ? '«من» لازم يكون أصغر من «إلى»' : ''

  const save = async (status: 'published' | 'draft') => {
    setTried(true)
    if (errQ || errC || errA) return
    setBusy('save')
    const ok = await run(async () => { await saveQuestions([{ ...f, question: f.question.trim(), choices: f.choices.map(c => ({ text: c.text.trim(), emoji: c.emoji?.trim() || undefined })), status }]); await reload() })
    setBusy('')
    if (ok) { notify(status === 'draft' ? 'حُفظ كمسودة' : 'حُفظ ونُشر'); onClose() }
  }
  const up = async (k: 'audio' | 'image', file: File) => {
    setBusy(k)
    await run(async () => { if (k === 'audio') { const audioUrl = await saveAudio(file, 'questions', f.id); set({ audioUrl }) } else { const imageUrl = await saveImage(file, f.id); set({ imageUrl }) } })
    setBusy('')
  }
  const close = async () => {
    if (JSON.stringify(f) !== JSON.stringify(start) && !await ask({ title: 'إغلاق بدون حفظ؟', body: 'التعديلات لم تُحفظ بعد.', action: 'إغلاق بدون حفظ', danger: true })) return
    onClose()
  }

  return (
    <Modal wide title="سؤال" onClose={close} footer={<><Btn disabled={!!busy} onClick={() => save('draft')}>حفظ كمسودة</Btn><Btn variant="primary" busy={busy === 'save'} disabled={!!busy} onClick={() => save('published')}>حفظ ونشر</Btn></>}>
      <div className="grid md:grid-cols-[1fr_260px] gap-6">
        <div className="space-y-4">
          <Field label="السؤال" error={tried ? errQ : ''}>{id => <input id={id} value={f.question} onChange={e => set({ question: e.target.value })} placeholder="أي حيوان يعيش في البحر؟" className={inputCls} />}</Field>
          <fieldset>
            <legend className="text-[13px] font-bold text-ink mb-1.5">الخيارات. حددي الإجابة الصحيحة</legend>
            <div className="space-y-2">
              {f.choices.map((c, i) => (
                <div key={i} className={`flex items-center gap-2 rounded-xl p-1.5 ${f.answer === i ? 'bg-mint' : 'bg-mist'}`}>
                  <input type="radio" name="answer" aria-label={`الخيار ${i + 1} هو الصحيح`} checked={f.answer === i} onChange={() => set({ answer: i })} className="w-5 h-5 mx-1.5 flex-none accent-[#24501A]" />
                  <input aria-label={`إيموجي الخيار ${i + 1}`} value={c.emoji || ''} onChange={e => choice(i, { emoji: e.target.value })} placeholder="إيموجي" className={`${inputCls} !w-16 text-center !px-1 placeholder:text-xs`} />
                  <input aria-label={`نص الخيار ${i + 1}`} value={c.text} onChange={e => choice(i, { text: e.target.value })} placeholder="السمكة" className={inputCls} />
                  <IconBtn icon="close" label={`حذف الخيار ${i + 1}`} disabled={f.choices.length <= 2} onClick={() => set({ choices: f.choices.filter((_, j) => j !== i), answer: f.answer === i ? 0 : f.answer > i ? f.answer - 1 : f.answer })} />
                </div>
              ))}
            </div>
            {tried && errC && <p className="text-[13px] text-[#B3263F] font-medium mt-1">{errC}</p>}
            {f.choices.length < 4 && <Btn small icon="plus" className="mt-2" onClick={() => set({ choices: [...f.choices, { text: '' }] })}>خيار آخر</Btn>}
          </fieldset>
          <div>
            <p className="text-[13px] font-bold text-ink mb-1.5">صوت السؤال (مهم للأعمار من ٢ إلى ٥)</p>
            {f.audioUrl
              ? <div className="flex items-center gap-2 bg-mist rounded-xl p-2"><audio controls src={f.audioUrl} className="flex-1 min-w-0 h-10" /><IconBtn icon="trash" danger label="إزالة الصوت" onClick={() => set({ audioUrl: undefined })} /></div>
              : <><Dropzone compact accept="audio/*,.mp3,.m4a" busy={busy === 'audio'} onFiles={x => up('audio', x[0])} title="رفع صوت" hint="بدونه يُقرأ السؤال بالصوت الآلي" />{f.question && <Btn small icon="play" className="mt-2" onClick={() => speak(f.question)}>اسمعي الصوت الآلي</Btn>}</>}
          </div>
        </div>
        <div className="space-y-4">
          <div className="aspect-square max-w-[260px] rounded-2xl bg-mist overflow-hidden flex items-center justify-center text-8xl">{f.imageUrl ? <img src={f.imageUrl} alt="صورة السؤال" className="w-full h-full object-cover" /> : f.emoji}</div>
          <Dropzone compact accept="image/*" busy={busy === 'image'} onFiles={x => up('image', x[0])} title={f.imageUrl ? 'تغيير الصورة' : 'رفع صورة'} />
          {f.imageUrl ? <Btn small icon="trash" onClick={() => set({ imageUrl: undefined })}>إزالة الصورة</Btn> : <Field label="الإيموجي">{id => <input id={id} value={f.emoji} onChange={e => set({ emoji: e.target.value })} className={inputCls} />}</Field>}
          <Field label="المجال">{id => <select id={id} value={f.skill} onChange={e => set({ skill: e.target.value as Skill })} className={inputCls}>{Object.entries(SKILLS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>}</Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="العمر من" error={errA}>{id => <select id={id} value={f.ageMin} onChange={e => set({ ageMin: +e.target.value })} className={inputCls}>{AGES.map(a => <option key={a}>{a}</option>)}</select>}</Field>
            <Field label="العمر إلى">{id => <select id={id} value={f.ageMax} onChange={e => set({ ageMax: +e.target.value })} className={inputCls}>{AGES.map(a => <option key={a}>{a}</option>)}</select>}</Field>
          </div>
        </div>
      </div>
    </Modal>
  )
}
