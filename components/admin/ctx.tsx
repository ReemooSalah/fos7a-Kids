'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ContentItem } from '@/lib/data'
import { fileToDataUrl, loadContentForAdmin, loadLetterAudio, seedDefaults } from '@/lib/contentStore'
import { loadQuestionsForAdmin, type GameQuestion } from '@/lib/gameBank'
import { getImages, loadImages, uploadImage, type ImageMap } from '@/lib/images'
import { getLetterAudio } from '@/lib/speech'
import { isSupabaseConfigured, supabase, uploadAudio } from '@/lib/supabase'
import { compressImage } from '@/lib/compressImage'
import { Btn, Icon, Modal } from './ui'

export type Section = 'home' | 'content' | 'upload' | 'games' | 'sounds' | 'images' | 'settings'
export interface ContentFilter { category: string; band: string; status: string; need: string }
export const NO_FILTER: ContentFilter = { category: 'all', band: 'all', status: 'all', need: 'all' }

interface Ask { title: string; body: string; action: string; danger?: boolean; typed?: string }

interface Ctx {
  cloud: boolean
  items: ContentItem[]; questions: GameQuestion[]; images: ImageMap; letters: Record<string, string>
  dbEmpty: boolean; schemaOld: boolean; loading: boolean; loadError: string
  reload: () => Promise<void>
  /** يضمن أن القاعدة فيها المحتوى الافتراضي قبل أي حفظ، وإلا لاختفى باقي المحتوى من التطبيق */
  ensureSeeded: () => Promise<void>
  notify: (msg: string, bad?: boolean) => void
  /** ينفّذ العملية ويعرض خطأها إن فشلت. يعيد true عند النجاح */
  run: (fn: () => Promise<void>) => Promise<boolean>
  ask: (q: Ask) => Promise<boolean>
  go: (s: Section, f?: Partial<ContentFilter>) => void
  filter: ContentFilter; setFilter: (f: ContentFilter) => void
  saveAudio: (f: File, folder: string, name: string) => Promise<string>
  saveImage: (f: File, key: string) => Promise<string>
}

const AdminCtx = createContext<Ctx | null>(null)
export const useAdmin = () => useContext(AdminCtx)!

export const AUDIO_LIMIT_MB = isSupabaseConfigured ? 50 : 3

export function errText(e: unknown): string {
  if (e instanceof DOMException && e.name === 'QuotaExceededError') return 'مساحة المتصفح امتلأت، ولم يُحفظ الملف. لرفع ملفات أكثر اربطي Supabase'
  return e instanceof Error && e.message ? e.message : 'حصل خطأ غير متوقع'
}

export async function saveAudio(f: File, folder: string, name: string) {
  if (!f.type.startsWith('audio/') && !/\.(mp3|m4a|aac|wav|ogg)$/i.test(f.name)) throw new Error('اختاري ملف صوت (mp3 أو m4a)')
  if (f.size > AUDIO_LIMIT_MB * 1024 * 1024) throw new Error(`الملف أكبر من ${AUDIO_LIMIT_MB} ميجا`)
  return supabase ? uploadAudio(f, folder, name) : fileToDataUrl(f)
}

export async function saveImage(f: File, key: string) {
  if (!f.type.startsWith('image/')) throw new Error('اختاري ملف صورة')
  if (f.size > 25 * 1024 * 1024) throw new Error('الصورة أكبر من 25 ميجا')
  const small = await compressImage(f, supabase ? 1000 : 480)
  return supabase ? uploadImage(small, key) : fileToDataUrl(small)
}

export function AdminProvider({ section, setSection, children }: { section: Section; setSection: (s: Section) => void; children: React.ReactNode }) {
  const [items, setItems] = useState<ContentItem[]>([])
  const [questions, setQuestions] = useState<GameQuestion[]>([])
  const [images, setImages] = useState<ImageMap>({})
  const [letters, setLetters] = useState<Record<string, string>>({})
  const [dbEmpty, setDbEmpty] = useState(false)
  const [schemaOld, setSchemaOld] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [toast, setToast] = useState<{ msg: string; bad?: boolean; n: number } | null>(null)
  const [asking, setAsking] = useState<(Ask & { done: (ok: boolean) => void }) | null>(null)
  const [typed, setTyped] = useState('')
  const [filter, setFilter] = useState<ContentFilter>(NO_FILTER)

  const notify = useCallback((msg: string, bad?: boolean) => setToast({ msg, bad, n: Date.now() }), [])
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), toast.bad ? 7000 : 3000)
    return () => clearTimeout(t)
  }, [toast])

  const reload = useCallback(async () => {
    const [c, q] = await Promise.allSettled([loadContentForAdmin(), loadQuestionsForAdmin(), loadLetterAudio()])
    if (c.status === 'fulfilled') { setItems(c.value.items); setDbEmpty(c.value.dbEmpty); setLoadError('') } else setLoadError(errText(c.reason))
    if (q.status === 'fulfilled') setQuestions(q.value)
    setSchemaOld((c.status === 'fulfilled' && c.value.schemaOld) || (q.status === 'rejected' && /schema\.sql/.test(errText(q.reason))))
    setLetters({ ...getLetterAudio() }); setImages({ ...getImages() })
    setLoading(false)
  }, [])

  useEffect(() => { reload(); loadImages().then(m => setImages({ ...m })) }, [reload])

  const ensureSeeded = useCallback(async () => { if (supabase && dbEmpty) { await seedDefaults(); setDbEmpty(false) } }, [dbEmpty])
  const run = useCallback(async (fn: () => Promise<void>) => {
    try { await fn(); return true } catch (e) { notify(errText(e), true); return false }
  }, [notify])
  const ask = useCallback((q: Ask) => new Promise<boolean>(done => { setTyped(''); setAsking({ ...q, done }) }), [])
  const go = useCallback((s: Section, f?: Partial<ContentFilter>) => { if (s === 'content') setFilter({ ...NO_FILTER, ...f }); setSection(s) }, [setSection])
  const answer = (ok: boolean) => { asking?.done(ok); setAsking(null) }

  const value = useMemo<Ctx>(() => ({
    cloud: isSupabaseConfigured, items, questions, images, letters, dbEmpty, schemaOld, loading, loadError,
    reload, ensureSeeded, notify, run, ask, go, filter, setFilter, saveAudio, saveImage,
  }), [items, questions, images, letters, dbEmpty, schemaOld, loading, loadError, reload, ensureSeeded, notify, run, ask, go, filter])

  return (
    <AdminCtx.Provider value={value}>
      {children}
      {asking && (
        <Modal title={asking.title} onClose={() => answer(false)}
          footer={<><Btn onClick={() => answer(false)}>إلغاء</Btn><Btn variant={asking.danger ? 'danger' : 'primary'} disabled={!!asking.typed && typed.trim() !== asking.typed} onClick={() => answer(true)}>{asking.action}</Btn></>}>
          <p className="text-[15px] leading-7 text-ink">{asking.body}</p>
          {asking.typed && <label className="block mt-4 text-sm font-bold text-ink">للتأكيد اكتبي «{asking.typed}»<input autoFocus value={typed} onChange={e => setTyped(e.target.value)} className="mt-2 w-full h-11 rounded-xl border border-[#DDD5EE] px-3 focus:outline-none focus:border-ink" /></label>}
        </Modal>
      )}
      <div aria-live="polite" className="fixed z-[60] bottom-5 inset-x-4 flex justify-center pointer-events-none">
        {toast && (
          <div key={toast.n} className={`slide-up pointer-events-auto flex items-center gap-2 max-w-lg px-4 py-3 rounded-2xl text-sm font-bold shadow-xl ${toast.bad ? 'bg-[#FDECEF] text-[#8E1C32] border border-[#F3B9C4]' : 'bg-ink text-white'}`}>
            <Icon name={toast.bad ? 'alert' : 'check'} size={18} />{toast.msg}
          </div>
        )}
      </div>
    </AdminCtx.Provider>
  )
}
