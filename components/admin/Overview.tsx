'use client'

import { arabicLetters } from '@/lib/letters'
import { AGE_BANDS, inBand } from '@/lib/ages'
import { categoryLabels, type Category } from '@/lib/data'
import { seedDefaults } from '@/lib/contentStore'
import { useState } from 'react'
import { useAdmin } from './ctx'
import { Btn, Card, Icon, PageTitle } from './ui'

export const CATS = (Object.keys(categoryLabels) as Category[]).filter(c => c !== 'letters')

export default function Overview() {
  const { items, questions, letters, go, cloud, dbEmpty, schemaOld, run, reload, notify } = useAdmin()
  const [seeding, setSeeding] = useState(false)
  const live = items.filter(i => i.status !== 'draft')
  const drafts = items.length - live.length
  const real = items.filter(i => i.category !== 'letters')

  const todo = [
    { n: real.filter(i => !i.audioUrl).length, label: 'محتوى بدون تسجيل صوتي', note: 'يُقرأ الآن بالصوت الآلي', on: () => go('content', { need: 'audio' }) },
    { n: real.filter(i => !i.imageUrl).length, label: 'محتوى بدون صورة غلاف', note: 'يظهر بإيموجي', on: () => go('content', { need: 'image' }) },
    { n: real.filter(i => !i.audioUrl && !i.body).length, label: 'محتوى بدون صوت ولا نص', note: 'الطفل لن يسمع شيئاً', on: () => go('content', { need: 'both' }) },
    { n: drafts, label: 'مسودة في انتظار النشر', note: 'لا تظهر للأطفال', on: () => go('content', { status: 'draft' }) },
    { n: arabicLetters.filter(l => !letters[l.id]).length, label: 'حرف بدون صوت مسجّل', note: 'من أصل ٢٨ حرفاً', on: () => go('sounds') },
  ].filter(t => t.n > 0)

  const max = Math.max(1, ...CATS.flatMap(c => AGE_BANDS.map(b => live.filter(i => i.category === c && inBand(i, b)).length)))

  return (
    <>
      <PageTitle title="نظرة عامة" sub="ما الموجود في التطبيق، وما الناقص لكل عمر">
        <Btn variant="sun" icon="upload" onClick={() => go('upload')}>رفع ملفات</Btn>
      </PageTitle>

      {schemaOld && <Notice title="قاعدة البيانات تحتاج تحديث صغير" body="افتحي Supabase ثم SQL Editor، والصقي محتوى ملف supabase/schema.sql كاملاً واضغطي Run. لن يحذف شيئاً من محتواك. بعدها تعمل المسودات والدروس وأسئلة الألعاب." />}
      {!cloud && <Notice title="أنتِ في وضع التجربة على هذا الجهاز" body="ما ترفعينه هنا يبقى في هذا المتصفح فقط ولا يصل للأطفال، والمساحة قليلة. لتشغيل الرفع الحقيقي اربطي Supabase من صفحة الإعدادات." action={<Btn small onClick={() => go('settings')}>خطوات الربط</Btn>} />}
      {cloud && dbEmpty && <Notice title="قاعدة البيانات فارغة" body="المعروض الآن هو المحتوى المضمّن في التطبيق. انقليه للقاعدة مرة واحدة حتى تقدري تعدّليه."
        action={<Btn small variant="sun" busy={seeding} onClick={async () => { setSeeding(true); if (await run(async () => { await seedDefaults(); await reload() })) notify('انتقل المحتوى إلى القاعدة'); setSeeding(false) }}>نقل المحتوى</Btn>} />}

      <dl className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        {[
          { l: 'محتوى منشور', v: live.length }, { l: 'مسودات', v: drafts },
          { l: 'مجاني من المنشور', v: live.filter(i => !i.isPremium).length }, { l: 'أسئلة ألعاب', v: questions.length },
        ].map(s => (
          <div key={s.l} className="bg-white rounded-2xl border border-[#E9E3F5] px-4 py-3 flex flex-col-reverse"><dt className="text-[13px] text-muted">{s.l}</dt><dd className="font-display text-[30px] leading-10 text-ink">{s.v}</dd></div>
        ))}
      </dl>

      <div className="grid grid-cols-[minmax(0,1fr)] xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-5 items-start">
        <Card title="المحتوى المنشور حسب العمر" sub="اضغطي على أي رقم لفتح محتواه. الخانة البرتقالية فارغة وتحتاج محتوى.">
          <div className="overflow-x-auto -mx-1 px-1">
            <table className="w-full border-separate border-spacing-1 text-sm">
              <thead><tr><th scope="col" className="text-start text-[13px] text-muted font-bold p-1">النوع</th>{AGE_BANDS.map(b => <th key={b.id} scope="col" className="text-[13px] text-muted font-bold p-1">{b.label}</th>)}</tr></thead>
              <tbody>
                {CATS.map(c => (
                  <tr key={c}>
                    <th scope="row" className="text-start font-bold text-ink p-1 whitespace-nowrap">{categoryLabels[c]}</th>
                    {AGE_BANDS.map(b => {
                      const n = live.filter(i => i.category === c && inBand(i, b)).length
                      return (
                        <td key={b.id}>
                          <button type="button" aria-label={`${categoryLabels[c]}، ${b.label}: ${n}`} onClick={() => go('content', { category: c, band: b.id, status: 'published' })}
                            className="w-full h-11 rounded-lg font-bold text-ink hover:ring-2 hover:ring-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink"
                            style={{ background: n === 0 ? '#FFE2BD' : `rgba(156,126,228,${0.14 + 0.4 * (n / max)})` }}>{n}</button>
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card title="يحتاج شغل">
          {todo.length === 0 ? <p className="text-muted text-sm">كل المحتوى مكتمل ومنشور.</p> : (
            <ul className="divide-y divide-[#EEE9F8] -my-2">
              {todo.map(t => (
                <li key={t.label}>
                  <button type="button" onClick={t.on} className="w-full flex items-center gap-3 py-3 text-start rounded-lg hover:bg-mist focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink">
                    <span className="font-display text-xl text-ink w-10 text-center">{t.n}</span>
                    <span className="flex-1"><span className="block text-[15px] font-bold text-ink">{t.label}</span><span className="block text-[13px] text-muted">{t.note}</span></span>
                    <span className="text-muted rotate-180"><Icon name="back" size={16} /></span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  )
}

function Notice({ title, body, action }: { title: string; body: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-3 bg-butter rounded-2xl px-4 py-3 mb-4 text-ink">
      <Icon name="alert" size={22} />
      <div className="flex-1 min-w-[220px]"><p className="font-bold text-[15px]">{title}</p><p className="text-sm leading-6">{body}</p></div>
      {action}
    </div>
  )
}
