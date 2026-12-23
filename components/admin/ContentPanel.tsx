'use client'

import { useMemo, useState } from 'react'
import { AGE_BANDS, inBand } from '@/lib/ages'
import { addContent, deleteManyContent, updateManyContent } from '@/lib/contentStore'
import { categoryLabels, getColorFromGradient, type ContentItem } from '@/lib/data'
import { normalize } from '@/lib/adminImport'
import { NO_FILTER, useAdmin } from './ctx'
import { CATS } from './Overview'
import ContentForm from './ContentForm'
import { Btn, IconBtn, inputCls, PageTitle, Pager, Tag } from './ui'

const PER_PAGE = 25

export default function ContentPanel() {
  const { items, filter, setFilter, run, reload, notify, ask, ensureSeeded, loading } = useAdmin()
  const [q, setQ] = useState('')
  const [page, setPage] = useState(0)
  const [picked, setPicked] = useState<string[]>([])
  const [edit, setEdit] = useState<ContentItem | 'new' | null>(null)
  const [busy, setBusy] = useState(false)

  const list = useMemo(() => {
    const nq = normalize(q)
    const band = AGE_BANDS.find(b => b.id === filter.band)
    return items.filter(i => i.category !== 'letters'
      && (filter.category === 'all' || i.category === filter.category)
      && (filter.status === 'all' || (i.status ?? 'published') === filter.status)
      && (!band || inBand(i, band))
      && (filter.need === 'all' || (filter.need === 'audio' ? !i.audioUrl : filter.need === 'image' ? !i.imageUrl : !i.audioUrl && !i.body))
      && (!nq || normalize(i.title + ' ' + i.subtitle).includes(nq)))
  }, [items, filter, q])

  const pages = Math.max(1, Math.ceil(list.length / PER_PAGE))
  const cur = Math.min(page, pages - 1)
  const shown = list.slice(cur * PER_PAGE, (cur + 1) * PER_PAGE)
  // لا نطبّق إجراءً جماعياً على عنصر أخفاه الفلتر
  const sel = picked.filter(id => list.some(i => i.id === id))
  const set = (k: keyof typeof filter, v: string) => { setFilter({ ...filter, [k]: v }); setPage(0) }

  const bulk = async (patch: Partial<ContentItem>, msg: string, ids = sel) => {
    setBusy(true)
    const n = ids.length
    if (await run(async () => { await ensureSeeded(); await updateManyContent(ids, patch); await reload() })) { notify(`${msg} (${n})`); setPicked([]) }
    setBusy(false)
  }
  const remove = async (ids: string[]) => {
    const one = ids.length === 1 && items.find(i => i.id === ids[0])
    if (!await ask({ title: 'حذف المحتوى', body: one ? `سيُحذف «${one.title}» نهائياً ولا يمكن استرجاعه. لو تريدين إخفاءه فقط، حوّليه إلى مسودة.` : `سيُحذف ${ids.length} عناصر نهائياً ولا يمكن استرجاعها. لو تريدين إخفاءها فقط، حوّليها إلى مسودات.`, action: 'حذف نهائي', danger: true })) return
    setBusy(true)
    if (await run(async () => { await ensureSeeded(); await deleteManyContent(ids); await reload() })) { notify('تم الحذف'); setPicked([]) }
    setBusy(false)
  }
  const duplicate = async (i: ContentItem) => {
    const { id: _id, ...rest } = i
    if (await run(async () => { await ensureSeeded(); await addContent({ ...rest, title: `${i.title} (نسخة)`, status: 'draft' }); await reload() })) notify('أُنشئت نسخة كمسودة')
  }

  const selects = [
    { k: 'category' as const, label: 'النوع', opts: [['all', 'كل الأنواع'], ...CATS.map(c => [c, categoryLabels[c]])] },
    { k: 'band' as const, label: 'العمر', opts: [['all', 'كل الأعمار'], ...AGE_BANDS.map(b => [b.id, b.label])] },
    { k: 'status' as const, label: 'الحالة', opts: [['all', 'منشور ومسودة'], ['published', 'منشور'], ['draft', 'مسودة']] },
    { k: 'need' as const, label: 'الناقص', opts: [['all', 'المكتمل والناقص'], ['audio', 'بدون صوت'], ['image', 'بدون صورة'], ['both', 'بدون صوت ولا نص']] },
  ]
  const filtered = q || Object.values(filter).some(v => v !== 'all')

  return (
    <>
      <PageTitle title="المحتوى" sub={`${list.length} من ${items.filter(i => i.category !== 'letters').length} عنصر`}>
        <Btn variant="sun" icon="plus" onClick={() => setEdit('new')}>إضافة محتوى</Btn>
      </PageTitle>

      <div className="grid grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_1fr] gap-2 mb-3">
        <input type="search" aria-label="بحث في المحتوى" value={q} onChange={e => { setQ(e.target.value); setPage(0) }} placeholder="ابحثي بالعنوان" className={`${inputCls} col-span-2 lg:col-span-1`} />
        {selects.map(s => (
          <select key={s.k} aria-label={s.label} value={filter[s.k]} onChange={e => set(s.k, e.target.value)} className={`${inputCls} ${filter[s.k] !== 'all' ? 'border-ink bg-mist font-bold' : ''}`}>
            {s.opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        ))}
      </div>

      {sel.length > 0 && (
        <div className="sticky top-0 z-10 flex flex-wrap items-center gap-2 bg-lilac rounded-2xl px-4 py-2.5 mb-3" role="toolbar" aria-label="إجراءات على المحدد">
          <span className="font-bold text-sm text-ink me-2">محدد: {sel.length}</span>
          <Btn small busy={busy} onClick={() => bulk({ status: 'published' }, 'تم النشر')}>نشر</Btn>
          <Btn small busy={busy} onClick={() => bulk({ status: 'draft' }, 'تحوّل إلى مسودة')}>مسودة</Btn>
          <Btn small busy={busy} onClick={() => bulk({ isPremium: false }, 'أصبح مجانياً')}>مجاني</Btn>
          <Btn small busy={busy} onClick={() => bulk({ isPremium: true }, 'أصبح مدفوعاً')}>مدفوع</Btn>
          <select aria-label="تغيير العمر للمحدد" value="" disabled={busy} onChange={e => { const b = AGE_BANDS.find(x => x.id === e.target.value); if (b) bulk({ ageMin: b.min, ageMax: b.max }, 'تغيّر العمر') }} className="h-9 rounded-xl border border-[#DDD5EE] bg-white px-2 text-[13px] font-bold text-ink">
            <option value="">تغيير العمر…</option>{AGE_BANDS.map(b => <option key={b.id} value={b.id}>{b.label}</option>)}
          </select>
          <Btn small busy={busy} icon="trash" onClick={() => remove(sel)}>حذف</Btn>
          <button type="button" onClick={() => setPicked([])} className="text-[13px] font-bold text-ink underline ms-auto h-9 px-2">إلغاء التحديد</button>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-[#E9E3F5] overflow-hidden">
        <div className="flex items-center gap-3 px-3 md:px-4 h-11 border-b border-[#E9E3F5] text-[13px] font-bold text-muted">
          <input type="checkbox" aria-label="تحديد كل الظاهر" className="w-5 h-5 accent-[#3A2D63]" checked={shown.length > 0 && shown.every(i => sel.includes(i.id))}
            onChange={e => setPicked(e.target.checked ? Array.from(new Set([...sel, ...shown.map(i => i.id)])) : sel.filter(id => !shown.some(i => i.id === id)))} />
          تحديد الصفحة كلها
        </div>
        {shown.length === 0 && (
          <div className="py-14 text-center text-muted text-[15px]">
            {loading ? 'جاري التحميل…' : <><p className="mb-3">لا يوجد محتوى بهذه المواصفات.</p>{filtered && <Btn small onClick={() => { setFilter(NO_FILTER); setQ('') }}>إلغاء الفلاتر</Btn>}</>}
          </div>
        )}
        <ul className="divide-y divide-[#EEE9F8]">
          {shown.map(i => (
            <li key={i.id} className={`flex items-center gap-3 px-3 md:px-4 py-2.5 ${sel.includes(i.id) ? 'bg-[#F6F1FF]' : ''}`}>
              <input type="checkbox" aria-label={`تحديد ${i.title}`} className="w-5 h-5 flex-none accent-[#3A2D63]" checked={sel.includes(i.id)} onChange={e => setPicked(e.target.checked ? [...sel, i.id] : sel.filter(x => x !== i.id))} />
              <button type="button" onClick={() => setEdit(i)} className="flex items-center gap-3 flex-1 min-w-0 text-start rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink">
                <span aria-hidden="true" className="w-12 h-12 flex-none rounded-xl overflow-hidden flex items-center justify-center text-2xl" style={{ background: getColorFromGradient(i.coverColor) }}>
                  {i.imageUrl ? <img src={i.imageUrl} alt="" loading="lazy" className="w-full h-full object-cover" /> : i.emoji}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-bold text-[15px] text-ink truncate">{i.title}</span>
                  <span className="block text-[13px] text-muted truncate">{categoryLabels[i.category]} · {i.ageMin}–{i.ageMax} سنوات · {i.duration}</span>
                </span>
              </button>
              <span className="hidden md:flex gap-1.5">
                {i.status === 'draft' ? <Tag tone="warn">مسودة</Tag> : <Tag tone="good">منشور</Tag>}
                {i.isPremium && <Tag tone="sun">مدفوع</Tag>}
                {!i.audioUrl && <Tag>{i.body ? 'صوت آلي' : 'بدون صوت'}</Tag>}
              </span>
              <span className="flex">
                <span className="hidden md:flex"><IconBtn icon="copy" label={`نسخ ${i.title}`} onClick={() => duplicate(i)} /></span>
                <IconBtn icon="trash" danger label={`حذف ${i.title}`} disabled={busy} onClick={() => remove([i.id])} />
              </span>
            </li>
          ))}
        </ul>
      </div>
      <Pager page={cur} pages={pages} onPage={setPage} />
      {edit && <ContentForm item={edit === 'new' ? null : edit} onClose={() => setEdit(null)} />}
    </>
  )
}
