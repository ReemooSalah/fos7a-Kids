import { contentItems, type ContentItem } from './data'
import { isSupabaseConfigured, supabase } from './supabase'
import { MAX_AGE, MIN_AGE } from './ages'
import { dbError, writeStorage } from './storageErrors'

/**
 * مصدر المحتوى:
 *  - عند إعداد Supabase: قاعدة البيانات هي المصدر، وlocalStorage مجرد ذاكرة مؤقتة للسرعة.
 *  - بدون Supabase: التعديلات تُحفظ في localStorage على الجهاز فقط (السلوك القديم).
 *  - إن كانت القاعدة فارغة أو لا يمكن الوصول إليها: يُعرض المحتوى الافتراضي المضمّن.
 */

const CACHE_KEY = 'fos7a_content_cache'
const LOCAL_KEY = 'fos7a_content'
const LETTER_KEY = 'fos7a_letter_audio'

interface Row {
  id: string; title: string; subtitle: string | null; category: ContentItem['category']
  duration: string | null; age_min: number | null; age_max: number | null
  is_premium: boolean | null; emoji: string | null; cover_color: string | null
  description: string | null; body: string | null; audio_url: string | null
  voice_id: string | null; sort_order: number | null; is_new: boolean | null; is_trending: boolean | null
  image_url?: string | null
  status?: 'published' | 'draft' | null
}

const fromRow = (r: Row): ContentItem => ({
  id: r.id, title: r.title, subtitle: r.subtitle ?? '', category: r.category,
  duration: r.duration ?? '5:00', ageMin: r.age_min ?? MIN_AGE, ageMax: r.age_max ?? MAX_AGE,
  isPremium: !!r.is_premium, emoji: r.emoji ?? '🎧', coverColor: r.cover_color ?? 'from-purple-500 to-indigo-600',
  description: r.description ?? '', body: r.body ?? undefined, audioUrl: r.audio_url || undefined,
  voiceId: r.voice_id || undefined, imageUrl: r.image_url || undefined, order: r.sort_order ?? undefined,
  isNew: !!r.is_new, isTrending: !!r.is_trending, status: r.status ?? 'published',
})

const toRow = (i: ContentItem): Row => ({
  id: i.id, title: i.title, subtitle: i.subtitle || null, category: i.category,
  duration: i.duration || null, age_min: i.ageMin ?? null, age_max: i.ageMax ?? null,
  is_premium: !!i.isPremium, emoji: i.emoji || null, cover_color: i.coverColor || null,
  description: i.description || null, body: i.body || null, audio_url: i.audioUrl || null,
  voice_id: i.voiceId || null, image_url: i.imageUrl || null, sort_order: i.order ?? null, is_new: !!i.isNew, is_trending: !!i.isTrending,
  status: i.status ?? 'published',
})

function readJson<T>(key: string): T | null {
  try { const v = localStorage.getItem(key); return v ? (JSON.parse(v) as T) : null } catch { return null }
}

const isPublished = (i: ContentItem) => i.status !== 'draft'

function readStored(): ContentItem[] {
  if (typeof window === 'undefined') return contentItems
  const stored = readJson<ContentItem[]>(isSupabaseConfigured ? CACHE_KEY : LOCAL_KEY)
  return Array.isArray(stored) && stored.length ? stored : contentItems
}

/** قراءة فورية (متزامنة) من الذاكرة المؤقتة أو المحتوى الافتراضي — للعرض الأول السريع. المنشور فقط. */
export function getAllContent(): ContentItem[] {
  return readStored().filter(isPublished)
}

let inflight: Promise<ContentItem[]> | null = null

/** يجلب أحدث محتوى من Supabase (أو يعيد المحلي) ويحدّث الذاكرة المؤقتة */
export function loadContent(): Promise<ContentItem[]> {
  if (!supabase) return Promise.resolve(getAllContent())
  if (inflight) return inflight
  const sb = supabase
  inflight = (async () => {
    try {
      const { data, error } = await sb.from('content').select('*').order('sort_order', { ascending: true, nullsFirst: false }).order('created_at', { ascending: false })
      if (error) throw error
      if (!data || data.length === 0) return contentItems
      const items = (data as Row[]).map(fromRow).filter(isPublished)
      try { localStorage.setItem(CACHE_KEY, JSON.stringify(items)) } catch {}
      return items
    } catch {
      return getAllContent()
    } finally {
      setTimeout(() => { inflight = null }, 0)
    }
  })()
  return inflight
}

export async function getContentById(id: string): Promise<ContentItem | undefined> {
  return (await loadContent()).find(c => c.id === id)
}

/** كل المحتوى مع المسودات، للوحة التحكم. يرمي خطأً واضحاً بدل عرض نسخة قديمة. */
export async function loadContentForAdmin(): Promise<{ items: ContentItem[]; dbEmpty: boolean; schemaOld: boolean }> {
  if (!supabase) return { items: readStored(), dbEmpty: false, schemaOld: false }
  const { data, error } = await supabase.from('content').select('*').order('created_at', { ascending: false }).order('id')
  if (error) throw dbError(error)
  if (!data.length) return { items: contentItems, dbEmpty: true, schemaOld: false }
  return { items: (data as Row[]).map(fromRow), dbEmpty: false, schemaOld: !('status' in data[0]) }
}

const newId = () => 'c-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7)

function writeLocal(items: ContentItem[]) {
  writeStorage(LOCAL_KEY, JSON.stringify(items))
}

export async function addContent(item: Omit<ContentItem, 'id'>): Promise<ContentItem> {
  return (await addManyContent([item]))[0]
}

export async function addManyContent(list: Omit<ContentItem, 'id'>[]): Promise<ContentItem[]> {
  const full: ContentItem[] = list.map(i => ({ ...i, id: newId() }))
  if (supabase) {
    const { error } = await supabase.from('content').insert(full.map(toRow))
    if (error) throw dbError(error)
  } else writeLocal([...full, ...readStored()])
  return full
}

/** يعدّل الحقول المرسلة فقط ويترك الباقي كما هو في القاعدة */
export async function updateContent(id: string, updates: Partial<ContentItem>): Promise<void> {
  return updateManyContent([id], updates)
}

export async function updateManyContent(ids: string[], updates: Partial<ContentItem>): Promise<void> {
  if (!ids.length) return
  if (!supabase) { writeLocal(readStored().map(i => (ids.includes(i.id) ? { ...i, ...updates, id: i.id } : i))); return }
  const all = toRow({ ...updates } as ContentItem)
  const patch = Object.fromEntries((Object.keys(updates) as (keyof ContentItem)[]).flatMap(k => {
    const col = COLUMN[k]
    return col ? [[col, all[col]]] : []
  }))
  const { data, error } = await supabase.from('content').update(patch).in('id', ids).select('id')
  if (error) throw dbError(error)
  if (data.length !== ids.length) throw new Error('بعض العناصر لم تُحفظ. حدّثي الصفحة وجرّبي مرة أخرى')
}

const COLUMN: Partial<Record<keyof ContentItem, keyof Row>> = {
  title: 'title', subtitle: 'subtitle', category: 'category', duration: 'duration', ageMin: 'age_min', ageMax: 'age_max',
  isPremium: 'is_premium', emoji: 'emoji', coverColor: 'cover_color', description: 'description', body: 'body',
  audioUrl: 'audio_url', voiceId: 'voice_id', imageUrl: 'image_url', order: 'sort_order', isNew: 'is_new', isTrending: 'is_trending', status: 'status',
}

export async function deleteManyContent(ids: string[]): Promise<void> {
  if (!ids.length) return
  if (supabase) {
    const { error } = await supabase.from('content').delete().in('id', ids)
    if (error) throw dbError(error)
  } else writeLocal(readStored().filter(i => !ids.includes(i.id)))
}

/** دمج مجموعة عناصر حسب المعرّف (لاستعادة نسخة احتياطية): الموجود يتحدّث والجديد يُضاف */
export async function saveAllContent(items: ContentItem[]): Promise<void> {
  if (supabase) {
    const { error } = await supabase.from('content').upsert(items.map(toRow))
    if (error) throw dbError(error)
  } else {
    const ids = new Set(items.map(i => i.id))
    writeLocal([...items, ...readStored().filter(i => !ids.has(i.id))])
  }
}

/** يرفع المحتوى الافتراضي المضمّن (قصص الأنبياء وغيرها) إلى قاعدة البيانات */
export async function seedDefaults(): Promise<number> {
  if (!supabase) throw new Error('Supabase غير مُعدّ')
  const rows = contentItems.map(({ ...i }) => toRow({ ...i, progress: undefined } as ContentItem))
  const { error } = await supabase.from('content').upsert(rows)
  if (error) throw dbError(error)
  return rows.length
}

/** يحذف كل محتوى القاعدة فيعود المحتوى الافتراضي المضمّن للظهور */
export async function resetContent(): Promise<void> {
  if (supabase) {
    const { error } = await supabase.from('content').delete().neq('id', '')
    if (error) throw dbError(error)
    localStorage.removeItem(CACHE_KEY)
  } else localStorage.removeItem(LOCAL_KEY)
}

/** قراءة ملف كـ data URL (للوضع المحلي بدون Supabase فقط، ملفات صغيرة) */
export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(r.result as string)
    r.onerror = reject
    r.readAsDataURL(file)
  })
}

// ── أصوات الحروف ──────────────────────────────────────────
/** يجلب أصوات الحروف المرفوعة من القاعدة ويحدّث الذاكرة التي يقرؤها المشغّل */
export async function loadLetterAudio(): Promise<void> {
  if (!supabase) return
  try {
    const { data, error } = await supabase.from('letter_audio').select('letter_id, audio_url')
    if (error || !data) return
    const map: Record<string, string> = {}
    for (const r of data as { letter_id: string; audio_url: string }[]) map[r.letter_id] = r.audio_url
    localStorage.setItem(LETTER_KEY, JSON.stringify(map))
  } catch {}
}

export async function saveLetterAudioRemote(letterId: string, url: string | null): Promise<void> {
  if (!supabase) return
  if (url) {
    const { error } = await supabase.from('letter_audio').upsert({ letter_id: letterId, audio_url: url, updated_at: new Date().toISOString() })
    if (error) throw dbError(error)
  } else {
    const { error } = await supabase.from('letter_audio').delete().eq('letter_id', letterId)
    if (error) throw dbError(error)
  }
}
