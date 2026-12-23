import { supabase } from './supabase'
import { dbError, writeStorage } from './storageErrors'
import type { Skill } from './skills'

/** بنك أسئلة الألعاب: تُكتب الأسئلة في لوحة التحكم وتقرؤها ألعاب السؤال والجواب. */

export { SKILLS, type Skill } from './skills'

export interface GameChoice { text: string; emoji?: string }
export interface GameQuestion {
  id: string
  question: string
  emoji: string
  imageUrl?: string
  audioUrl?: string
  choices: GameChoice[]
  /** رقم الإجابة الصحيحة داخل choices (يبدأ من صفر) */
  answer: number
  skill: Skill
  ageMin: number
  ageMax: number
  status: 'published' | 'draft'
}

const KEY = 'fos7a_game_questions'

interface Row {
  id: string; question: string; emoji: string | null; image_url: string | null; audio_url: string | null
  choices: GameChoice[]; answer: number; skill: Skill; age_min: number; age_max: number; status: 'published' | 'draft'
}
const fromRow = (r: Row): GameQuestion => ({
  id: r.id, question: r.question, emoji: r.emoji ?? '❓', imageUrl: r.image_url || undefined, audioUrl: r.audio_url || undefined,
  choices: r.choices, answer: r.answer, skill: r.skill, ageMin: r.age_min, ageMax: r.age_max, status: r.status,
})
const toRow = (q: GameQuestion): Row => ({
  id: q.id, question: q.question, emoji: q.emoji || null, image_url: q.imageUrl || null, audio_url: q.audioUrl || null,
  choices: q.choices, answer: q.answer, skill: q.skill, age_min: q.ageMin, age_max: q.ageMax, status: q.status,
})

function readLocal(): GameQuestion[] {
  if (typeof window === 'undefined') return []
  try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : [] } catch { return [] }
}

/** الأسئلة المنشورة المناسبة للعمر. تعيد قائمة فارغة إن لم توجد أسئلة، وآخر نسخة محفوظة بدون إنترنت. */
export async function loadGameQuestions(age?: number): Promise<GameQuestion[]> {
  let list = readLocal()
  if (supabase) {
    try {
      const { data, error } = await supabase.from('game_questions').select('*').eq('status', 'published')
      if (!error && data) {
        list = (data as Row[]).map(fromRow)
        try { localStorage.setItem(KEY, JSON.stringify(list)) } catch {}
      }
    } catch {}
  }
  return list.filter(q => q.status === 'published' && (age === undefined || (q.ageMin <= age && q.ageMax >= age)))
}

/** كل الأسئلة مع المسودات، للوحة التحكم */
export async function loadQuestionsForAdmin(): Promise<GameQuestion[]> {
  if (!supabase) return readLocal()
  const { data, error } = await supabase.from('game_questions').select('*').order('created_at', { ascending: false }).order('id')
  if (error) throw dbError(error)
  return (data as Row[]).map(fromRow)
}

export const newQuestionId = () => 'q-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7)

export async function saveQuestions(list: GameQuestion[]): Promise<void> {
  if (supabase) {
    const { error } = await supabase.from('game_questions').upsert(list.map(toRow))
    if (error) throw dbError(error)
    return
  }
  const old = readLocal()
  const ids = new Set(list.map(q => q.id))
  const known = new Set(old.map(q => q.id))
  const next = old.map(q => (ids.has(q.id) ? list.find(x => x.id === q.id)! : q))
  writeStorage(KEY, JSON.stringify([...list.filter(q => !known.has(q.id)), ...next]))
}

export async function deleteQuestions(ids: string[]): Promise<void> {
  if (supabase) {
    const { error } = await supabase.from('game_questions').delete().in('id', ids)
    if (error) throw dbError(error)
  } else writeStorage(KEY, JSON.stringify(readLocal().filter(q => !ids.includes(q.id))))
}
