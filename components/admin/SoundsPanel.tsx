'use client'

import { useEffect, useRef, useState } from 'react'
import { arabicLetters } from '@/lib/letters'
import { saveLetterAudioRemote, updateContent } from '@/lib/contentStore'
import { setLetterAudio } from '@/lib/speech'
import { audioDuration } from '@/lib/supabase'
import { errText, useAdmin } from './ctx'
import { generateVoice, useVoices, VoiceSelect, type HttpError } from './voices'
import { Btn, Card, IconBtn, PageTitle } from './ui'

interface Bulk { done: number; total: number; current: string; errors: string[]; finished: boolean }

export default function SoundsPanel() {
  const { letters, cloud, run, notify, reload, saveAudio } = useAdmin()
  const file = useRef<HTMLInputElement>(null)
  const target = useRef('')
  const player = useRef<HTMLAudioElement | null>(null)
  const [busy, setBusy] = useState('')
  useEffect(() => () => { player.current?.pause() }, [])

  const store = async (id: string, url: string | null) => { await saveLetterAudioRemote(id, url); setLetterAudio(id, url) }
  const upload = async (f: File) => {
    const id = target.current
    setBusy(id)
    if (await run(async () => { if (f.size > 2 * 1024 * 1024) throw new Error('صوت الحرف لازم يكون أقل من 2 ميجا'); await store(id, await saveAudio(f, 'letters', id)); await reload() })) notify('حُفظ صوت الحرف')
    setBusy('')
  }

  return (
    <>
      <PageTitle title="الأصوات" sub="أصوات الحروف، وتوليد أصوات القصص" />
      {cloud && <VoiceStudio store={store} />}
      <Card title="أصوات الحروف" sub={`${arabicLetters.filter(l => letters[l.id]).length} من ${arabicLetters.length} بصوت مسجّل. الباقي يُقرأ بالصوت الآلي.`}>
        <input ref={file} type="file" accept="audio/*,.mp3,.m4a" className="hidden" aria-label="ملف صوت الحرف" onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) upload(f) }} />
        <ul className="grid sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-2">
          {arabicLetters.map(l => {
            const url = letters[l.id]
            return (
              <li key={l.id} className={`flex items-center gap-2 rounded-xl p-2 ${url ? 'bg-mint/60' : 'bg-mist'}`}>
                <span className="w-11 h-11 flex-none rounded-lg bg-white flex items-center justify-center font-display text-2xl text-ink">{l.char}</span>
                <span className="flex-1 min-w-0"><span className="block font-bold text-[15px] text-ink">{l.name}</span><span className="block text-[13px] text-muted">{busy === l.id ? 'جاري الرفع…' : url ? 'مسجّل' : 'صوت آلي'}</span></span>
                {url && <IconBtn icon="play" label={`تشغيل ${l.name}`} onClick={() => { player.current?.pause(); player.current = new Audio(url); player.current.play().catch(() => notify('تعذّر تشغيل الملف', true)) }} />}
                <IconBtn icon="upload" label={`رفع صوت ${l.name}`} disabled={!!busy} onClick={() => { target.current = l.id; file.current?.click() }} />
                {url && <IconBtn icon="trash" danger label={`حذف صوت ${l.name}`} disabled={!!busy} onClick={() => run(async () => { await store(l.id, null); await reload() })} />}
              </li>
            )
          })}
        </ul>
      </Card>
    </>
  )
}

/** توليد جماعي. القرآن مستثنى عمداً: التلاوة تُرفع بصوت قارئ حقيقي وليس بصوت اصطناعي. */
function VoiceStudio({ store }: { store: (id: string, url: string) => Promise<void> }) {
  const { items, letters, ask, ensureSeeded, reload, run } = useAdmin()
  const voices = useVoices()
  const [voice, setVoice] = useState('')
  const [bulk, setBulk] = useState<Bulk | null>(null)
  const stop = useRef(false)
  useEffect(() => () => { stop.current = true }, [])
  const stories = items.filter(i => i.category !== 'quran' && i.body?.trim() && !i.audioUrl)
  const left = arabicLetters.filter(l => !letters[l.id])
  const working = !!bulk && !bulk.finished

  const start = async (kind: 'stories' | 'letters') => {
    const jobs = kind === 'stories'
      ? stories.map(i => ({ label: i.title, chars: i.body!.length, run: async () => {
          const audioUrl = await generateVoice(i.body!, voice, i.id)
          const duration = await audioDuration(audioUrl)
          await updateContent(i.id, { audioUrl, voiceId: voice, ...(duration ? { duration } : {}) })
        } }))
      : left.map(l => ({ label: `حرف ${l.name}`, chars: l.name.length, run: async () => store(l.id, await generateVoice(l.name, voice, `letter-${l.id}`)) }))
    const chars = jobs.reduce((a, j) => a + j.chars, 0)
    if (!await ask({ title: 'توليد الأصوات', body: `سيُولَّد ${jobs.length} ملف صوتي، حوالي ${chars.toLocaleString('en')} حرف تُخصم من رصيدك في ElevenLabs.`, action: 'ابدأ التوليد' })) return
    if (!await run(ensureSeeded)) return
    stop.current = false
    const st: Bulk = { done: 0, total: jobs.length, current: '', errors: [], finished: false }
    for (const j of jobs) {
      if (stop.current) break
      st.current = j.label; setBulk({ ...st })
      try { await j.run(); st.done++ } catch (e) {
        st.errors = [...st.errors, `${j.label}: ${errText(e)}`]
        // مفتاح خاطئ أو رصيد منتهٍ أو ضغط زائد: لا فائدة من المتابعة
        if ([401, 402, 429, 500, 502].includes((e as HttpError).status ?? 0)) break
      }
    }
    setBulk({ ...st, current: '', finished: true })
    await reload()
  }

  return (
    <Card className="mb-5" title="توليد الأصوات بـ ElevenLabs" sub="يعمل صوتاً لكل قصة أو حرف ليس له تسجيل. القرآن مستثنى.">
      <div className="max-w-md"><VoiceSelect voices={voices} value={voice} onChange={setVoice} /></div>
      {voices.list.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-3">
          <Btn variant="primary" disabled={!voice || working || !stories.length} onClick={() => start('stories')}>القصص ({stories.length})</Btn>
          <Btn variant="primary" disabled={!voice || working || !left.length} onClick={() => start('letters')}>الحروف ({left.length})</Btn>
          {working && <Btn onClick={() => { stop.current = true }}>إيقاف بعد الملف الحالي</Btn>}
        </div>
      )}
      {bulk && (
        <div className="mt-4" aria-live="polite">
          <p className="flex justify-between text-sm font-bold text-ink mb-1"><span>{bulk.finished ? (bulk.errors.length ? 'توقف مع أخطاء' : 'انتهى') : bulk.current}</span><span>{bulk.done} من {bulk.total}</span></p>
          <div className="h-2 bg-mist rounded-full overflow-hidden"><div className="h-full bg-sun rounded-full transition-all" style={{ width: `${(bulk.done / Math.max(1, bulk.total)) * 100}%` }} /></div>
          {bulk.errors.map(e => <p key={e} className="text-[13px] text-[#B3263F] mt-1">{e}</p>)}
        </div>
      )}
    </Card>
  )
}
