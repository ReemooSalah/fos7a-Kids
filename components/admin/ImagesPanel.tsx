'use client'

import { useMemo, useRef, useState } from 'react'
import { arabicLetters } from '@/lib/letters'
import { englishLetters } from '@/lib/english'
import { countries } from '@/lib/countries'
import { numbers } from '@/lib/numbers'
import { setImage } from '@/lib/images'
import { normalize } from '@/lib/adminImport'
import { useAdmin } from './ctx'
import { Btn, IconBtn, inputCls, PageTitle, Pager } from './ui'

interface Slot { key: string; label: string; sub: string; emoji: string }
const uniq = (l: Slot[]) => l.filter((s, i) => l.findIndex(x => x.key === s.key) === i)

const GROUPS: { id: string; label: string; slots: Slot[] }[] = [
  { id: 'ar', label: 'كلمات عربية', slots: uniq(arabicLetters.flatMap(l => l.words.map(w => ({ key: `word:${w.word.replace(/[\u064B-\u0652]/g, '')}`, label: w.word, sub: `حرف ${l.name}`, emoji: w.emoji })))) },
  { id: 'en', label: 'كلمات إنجليزية', slots: uniq(englishLetters.flatMap(l => l.words.map(w => ({ key: `en:${w.word.toLowerCase()}`, label: w.word, sub: w.ar, emoji: w.emoji })))) },
  { id: 'country', label: 'الدول', slots: countries.map(c => ({ key: `country:${c.code}`, label: c.name, sub: c.landmark ?? c.capital, emoji: c.landmarkEmoji ?? '🌍' })) },
  { id: 'number', label: 'الأرقام', slots: numbers.map(n => ({ key: `number:${n.n}`, label: `${n.n} ${n.ar}`, sub: n.en, emoji: n.emoji })) },
]
const PER_PAGE = 24

export default function ImagesPanel() {
  const { images, run, reload, notify, saveImage } = useAdmin()
  const [group, setGroup] = useState('ar')
  const [q, setQ] = useState('')
  const [missing, setMissing] = useState(false)
  const [page, setPage] = useState(0)
  const [busy, setBusy] = useState('')
  const file = useRef<HTMLInputElement>(null)
  const target = useRef('')

  const list = useMemo(() => GROUPS.find(g => g.id === group)!.slots.filter(s => (!missing || !images[s.key]) && (!q || normalize(s.label + ' ' + s.sub).includes(normalize(q)))), [group, q, missing, images])
  const pages = Math.max(1, Math.ceil(list.length / PER_PAGE)), cur = Math.min(page, pages - 1)

  const upload = async (key: string, f: File) => {
    setBusy(key)
    if (await run(async () => { await setImage(key, await saveImage(f, key)); await reload() })) notify('حُفظت الصورة')
    setBusy('')
  }

  return (
    <>
      <PageTitle title="صور الكلمات والدول" sub="الصورة تحل محل الإيموجي في دروس الحروف والأرقام والدول" />
      <div role="tablist" aria-label="نوع الصور" className="flex gap-2 overflow-x-auto pb-1 mb-3">
        {GROUPS.map(g => (
          <button key={g.id} type="button" role="tab" aria-selected={group === g.id} onClick={() => { setGroup(g.id); setPage(0) }} className={`flex-none h-10 px-4 rounded-xl text-sm font-bold ${group === g.id ? 'bg-ink text-white' : 'bg-white border border-[#DDD5EE] text-ink'}`}>{g.label} ({g.slots.filter(s => images[s.key]).length}/{g.slots.length})</button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <input type="search" aria-label="بحث في الصور" value={q} onChange={e => { setQ(e.target.value); setPage(0) }} placeholder="ابحثي" className={`${inputCls} !w-64 max-w-full`} />
        <label className="flex items-center gap-2 text-sm font-bold text-ink h-11"><input type="checkbox" checked={missing} onChange={e => { setMissing(e.target.checked); setPage(0) }} className="w-5 h-5 accent-[#3A2D63]" />الناقص فقط</label>
      </div>
      <input ref={file} type="file" accept="image/*" className="hidden" aria-label="ملف الصورة" onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) upload(target.current, f) }} />
      {list.length === 0 && <p className="text-center text-muted py-14">لا توجد نتائج.</p>}
      <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6 gap-3">
        {list.slice(cur * PER_PAGE, (cur + 1) * PER_PAGE).map(s => (
          <li key={s.key} className="bg-white rounded-2xl border border-[#E9E3F5] p-2.5"
            onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f && !busy) upload(s.key, f) }}>
            <div className="aspect-square rounded-xl bg-mist overflow-hidden flex items-center justify-center text-6xl">{images[s.key] ? <img src={images[s.key]} alt="" loading="lazy" className="w-full h-full object-cover" /> : s.emoji}</div>
            <p className="font-bold text-[15px] text-ink truncate mt-2">{s.label}</p>
            <p className="text-[13px] text-muted truncate">{s.sub}</p>
            <div className="flex gap-1 mt-2">
              <Btn small variant="soft" className="flex-1" busy={busy === s.key} disabled={!!busy} aria-label={`${images[s.key] ? 'تغيير' : 'رفع'} صورة ${s.label}`} onClick={() => { target.current = s.key; file.current?.click() }}>{images[s.key] ? 'تغيير' : 'رفع'}</Btn>
              {images[s.key] && <IconBtn icon="trash" danger label={`حذف صورة ${s.label}`} disabled={!!busy} onClick={() => run(async () => { await setImage(s.key, null); await reload() })} />}
            </div>
          </li>
        ))}
      </ul>
      <Pager page={cur} pages={pages} onPage={setPage} />
    </>
  )
}
