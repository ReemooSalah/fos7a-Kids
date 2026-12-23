/** مساعدات التخزين المحلي لحالة الطفل والاشتراك والتقدم */
import { normalize, type Progress } from './progress'

export interface User {
  id: string
  name: string
  email: string
  joinDate: string
}

export interface ChildProfile {
  avatar: string
  childName: string
  age: number
  interests: string[]
}

export type PlanId = 'free' | 'premium' | 'family'

export interface Subscription {
  plan: PlanId
  email: string
  verified: boolean
  since: string
  /** تاريخ انتهاء التجربة/الاشتراك */
  until: string
}

function read<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback
  try {
    const v = localStorage.getItem(key)
    return v ? (JSON.parse(v) as T) : fallback
  } catch {
    return fallback
  }
}

function write(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value))
  if (PROGRESS_KEYS.includes(key)) onChange?.()
}

// ── تقدّم الطفل الحالي كقطعة واحدة (للحفظ في الحساب، انظر lib/account.ts) ──
const PROGRESS_KEYS = ['fos7a_stars', 'fos7a_badges', 'fos7a_letters', 'fos7a_learn', 'fos7a_game_wins', 'fos7a_history', 'fos7a_favorites', 'fos7a_daily_log', 'fos7a_today']
let onChange: (() => void) | null = null
export function setProgressListener(fn: (() => void) | null) { onChange = fn }

export const readProgress = (): Progress => normalize({
  stars: getStars(), wins: read('fos7a_game_wins', 0), badges: getBadges(), letters: getLetterProgress(), learn: getLearn(),
  history: getHistory(), favorites: getFavorites(), log: getDailyLogs(), today: read('fos7a_today', null),
})
export function writeProgress(p: Progress) {
  const values = [p.stars, p.badges, p.letters, p.learn, p.wins, p.history, p.favorites, p.log, p.today]
  PROGRESS_KEYS.forEach((k, i) => localStorage.setItem(k, JSON.stringify(values[i])))
}
export function clearProgress() {
  PROGRESS_KEYS.forEach(k => localStorage.removeItem(k))
  clearTrack()
}

/** تاريخ اليوم بتوقيت الجهاز (toISOString يعطي توقيت غرينتش فيُحسب ما بعد منتصف الليل على أمس) */
export function dayKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

// ── تحديات اليوم (تبدأ من جديد كل يوم) ───────────────────
interface TodayDone { date: string; letter: boolean; game: boolean }
export function getTodayDone(): TodayDone {
  const t = read<TodayDone | null>('fos7a_today', null)
  return t?.date === dayKey() ? t : { date: dayKey(), letter: false, game: false }
}
const markToday = (what: 'letter' | 'game') => write('fos7a_today', { ...getTodayDone(), [what]: true })

export const getUser = () => read<User | null>('fos7a_user', null)
export const setUser = (u: User) => write('fos7a_user', u)
export const getProfile = () => read<ChildProfile | null>('fos7a_child_profile', null)
export const setProfile = (p: ChildProfile) => write('fos7a_child_profile', p)

// ── الاشتراك ─────────────────────────────────────────────
export const getSubscription = () => read<Subscription | null>('fos7a_subscription', null)
export const setSubscription = (s: Subscription | null) =>
  s ? write('fos7a_subscription', s) : localStorage.removeItem('fos7a_subscription')

export function isPremiumActive(): boolean {
  const s = getSubscription()
  if (!s || !s.verified || s.plan === 'free') return false
  return new Date(s.until).getTime() > Date.now()
}

// ── النجوم ────────────────────────────────────────────────
export const getStars = () => (typeof window === 'undefined' ? 0 : parseInt(localStorage.getItem('fos7a_stars') || '0', 10))
export function addStars(n: number): number {
  const total = getStars() + n
  write('fos7a_stars', total)
  return total
}

// ── الشارات ───────────────────────────────────────────────
export const getBadges = () => read<string[]>('fos7a_badges', [])
export function unlockBadge(id: string): boolean {
  const b = getBadges()
  if (b.includes(id)) return false
  write('fos7a_badges', [...b, id])
  return true
}

// ── تقدم الحروف ───────────────────────────────────────────
export interface LetterProgress {
  learned: string[]  // حروف تم الاستماع لها واستكشافها
  written: string[]  // حروف كتبها الطفل بنجاح
}
export const getLetterProgress = () => read<LetterProgress>('fos7a_letters', { learned: [], written: [] })
export function markLetterLearned(id: string) {
  const p = getLetterProgress()
  if (!p.learned.includes(id)) {
    p.learned.push(id)
    write('fos7a_letters', p)
    markToday('letter')
    if (p.learned.length >= 14) unlockBadge('letters_half')
    if (p.learned.length >= 28) unlockBadge('letters_all')
    return true
  }
  return false
}
export function markLetterWritten(id: string) {
  const p = getLetterProgress()
  if (!p.written.includes(id)) {
    p.written.push(id)
    write('fos7a_letters', p)
    if (p.written.length >= 10) unlockBadge('writer')
    return true
  }
  return false
}

// ── تقدّم الأقسام الأخرى (إنجليزي / أرقام / حساب / دول) ──
export interface LearnProgress {
  english: { learned: string[]; written: string[] }
  numbers: string[]
  countries: string[]
  math: { solved: number; correct: number; byLevel: Record<string, { solved: number; correct: number }> }
}
const emptyLearn = (): LearnProgress => ({ english: { learned: [], written: [] }, numbers: [], countries: [], math: { solved: 0, correct: 0, byLevel: {} } })
export const getLearn = () => ({ ...emptyLearn(), ...read<Partial<LearnProgress>>('fos7a_learn', {}) }) as LearnProgress
function saveLearn(p: LearnProgress) { write('fos7a_learn', p) }

export function markEnglish(id: string, kind: 'learned' | 'written') {
  const p = getLearn()
  if (p.english[kind].includes(id)) return false
  p.english[kind].push(id); saveLearn(p)
  if (p.english.learned.length >= 26) unlockBadge('english_all')
  return true
}
export function markNumber(n: number) {
  const p = getLearn(); const k = String(n)
  if (p.numbers.includes(k)) return false
  p.numbers.push(k); saveLearn(p)
  if (p.numbers.length >= 21) unlockBadge('numbers_all')
  return true
}
export function markCountry(code: string) {
  const p = getLearn()
  if (p.countries.includes(code)) return false
  p.countries.push(code); saveLearn(p)
  if (p.countries.length >= 10) unlockBadge('explorer')
  return true
}
export function recordMath(levelId: string, correct: boolean) {
  const p = getLearn()
  p.math.solved++; if (correct) p.math.correct++
  const l = p.math.byLevel[levelId] || { solved: 0, correct: 0 }
  l.solved++; if (correct) l.correct++
  p.math.byLevel[levelId] = l; saveLearn(p)
  if (p.math.correct >= 50) unlockBadge('math_star')
}

// ── الألعاب ───────────────────────────────────────────────
export function recordGameWin() {
  const wins = parseInt(localStorage.getItem('fos7a_game_wins') || '0', 10) + 1
  write('fos7a_game_wins', wins)
  markToday('game')
  if (wins >= 5) unlockBadge('game_master')
}

// ── السجل والمفضلة ────────────────────────────────────────
export const getFavorites = () => read<string[]>('fos7a_favorites', [])
export function toggleFavorite(id: string): boolean {
  const f = getFavorites()
  const next = f.includes(id) ? f.filter(x => x !== id) : [...f, id]
  write('fos7a_favorites', next)
  return next.includes(id)
}
export const getDownloads = () => read<string[]>('fos7a_downloads', [])
export function toggleDownload(id: string): boolean {
  const d = getDownloads()
  const next = d.includes(id) ? d.filter(x => x !== id) : [...d, id]
  write('fos7a_downloads', next)
  return next.includes(id)
}
export const getHistory = () => read<string[]>('fos7a_history', [])
export function pushHistory(id: string) {
  const h = [id, ...getHistory().filter(x => x !== id)].slice(0, 30)
  write('fos7a_history', h)
  unlockBadge('first_story')
  if (h.length >= 5) unlockBadge('five_stories')
  if (h.filter(x => x.startsWith('p-')).length >= 3) unlockBadge('prophet_lover')
}

// ── سجل الاستماع اليومي (للوالدين) ──────────────────────
export interface DayLog { date: string; minutes: number; items: string[] }
export function logListening(id: string, seconds: number) {
  const logs = read<DayLog[]>('fos7a_daily_log', [])
  const today = dayKey()
  let day = logs.find(l => l.date === today)
  if (!day) { day = { date: today, minutes: 0, items: [] }; logs.push(day) }
  day.minutes += seconds / 60
  if (!day.items.includes(id)) day.items.push(id)
  write('fos7a_daily_log', logs.slice(-30))
  // streak
  const dates = new Set(logs.map(l => l.date))
  let streak = 0
  for (let i = 0; i < 7; i++) {
    const d = new Date(); d.setDate(d.getDate() - i)
    if (dates.has(dayKey(d))) streak++
    else break
  }
  if (streak >= 7) unlockBadge('streak_7')
}
export const getDailyLogs = () => read<DayLog[]>('fos7a_daily_log', [])

// ── المشغل ───────────────────────────────────────────────
export interface CurrentTrack { id: string; title: string; emoji: string; coverColor: string }
export const getCurrentTrack = () => read<CurrentTrack | null>('fos7a_current_track', null)
export function startTrack(t: CurrentTrack, progress = 0) {
  write('fos7a_current_track', t)
  localStorage.setItem('fos7a_is_playing', 'true')
  localStorage.setItem('fos7a_progress', String(progress))
  pushHistory(t.id)
}
export function clearTrack() {
  localStorage.removeItem('fos7a_current_track')
  localStorage.removeItem('fos7a_is_playing')
  localStorage.removeItem('fos7a_progress')
}
