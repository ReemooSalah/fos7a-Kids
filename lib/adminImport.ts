import { categoryLabels, type Category, type ContentItem } from './data.ts'
import { MAX_AGE, MIN_AGE } from './ages.ts'
import { SKILLS, type Skill } from './skills.ts'
import type { GameQuestion } from './gameBank.ts'

/** قراءة جداول Excel / Google Sheets المحفوظة بصيغة CSV وتحويلها إلى محتوى أو أسئلة. */

export type NewContent = Omit<ContentItem, 'id'>
export type NewQuestion = Omit<GameQuestion, 'id'>
export interface ParsedRow<T> { line: number; title: string; value?: T; errors: string[] }

const latinDigits = (s: string) => s.replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))

/** توحيد النص للمقارنة: بدون تشكيل ولا همزات ولا فروق مسافات */
export const normalize = (s: string) => latinDigits(s).toLowerCase()
  .replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
  .replace(/[_\-–—\s]+/g, ' ').trim()

export function parseCsv(text: string): string[][] {
  const src = text.replace(/^\uFEFF/, '')
  const head = src.slice(0, src.search(/\r?\n|$/))
  // إكسل العربي يفصل بالفاصلة المنقوطة، وجوجل شيت بالفاصلة
  const sep = [',', ';', '\t'].sort((a, b) => head.split(b).length - head.split(a).length)[0]
  const rows: string[][] = []
  let row: string[] = [], cell = '', quoted = false
  for (let i = 0; i < src.length; i++) {
    const c = src[i]
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') { cell += '"'; i++ }
      else if (c === '"') quoted = false
      else cell += c
    } else if (c === '"' && cell === '') quoted = true
    else if (c === sep) { row.push(cell); cell = '' }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = '' }
    else if (c !== '\r') cell += c
  }
  if (cell || row.length) { row.push(cell); rows.push(row) }
  return rows.map(r => r.map(x => x.trim()))
}

export function toCsv(rows: (string | number)[][]): string {
  return '\uFEFF' + rows.map(r => r.map(v => (/[",;\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v))).join(',')).join('\r\n')
}

export const CONTENT_HEADERS = ['العنوان', 'العنوان الفرعي', 'النوع', 'العمر من', 'العمر إلى', 'الاشتراك', 'الحالة', 'الوصف', 'النص', 'رابط الصوت', 'رابط الصورة', 'الإيموجي', 'المدة']
export const QUESTION_HEADERS = ['السؤال', 'الإيموجي', 'خيار 1', 'خيار 2', 'خيار 3', 'خيار 4', 'رقم الإجابة', 'المجال', 'العمر من', 'العمر إلى', 'الحالة', 'رابط الصوت', 'رابط الصورة']

export const contentTemplate = () => toCsv([
  CONTENT_HEADERS,
  ['قصة النملة والجرادة', 'قصص الحيوانات', 'القصص', 3, 7, 'مجاني', 'مسودة', 'قصة قصيرة عن العمل والتعاون', 'في يوم من أيام الصيف، كانت النملة تجمع الطعام.', '', '', '🐜', '4:00'],
])
export const questionTemplate = () => toCsv([
  QUESTION_HEADERS,
  ['أي حيوان يعيش في البحر؟', '🌊', '🐟 السمكة', '🐪 الجمل', '🐈 القطة', '', 1, 'الحيوانات والطبيعة', 2, 5, 'مسودة', '', ''],
])

function reader(rows: string[][], required: string) {
  const heads = (rows[0] || []).map(normalize)
  if (!heads.includes(normalize(required))) throw new Error(`لم نجد عمود «${required}» في السطر الأول. استخدمي القالب الجاهز`)
  return (r: string[], name: string) => r[heads.indexOf(normalize(name))]?.trim() ?? ''
}

function parseAges(from: string, to: string, errors: string[]): [number, number] {
  const min = from ? Number(latinDigits(from)) : MIN_AGE
  const max = to ? Number(latinDigits(to)) : MAX_AGE
  if (![min, max].every(n => Number.isInteger(n) && n >= MIN_AGE && n <= MAX_AGE)) errors.push(`العمر لازم يكون رقم من ${MIN_AGE} إلى ${MAX_AGE}`)
  else if (min > max) errors.push('«العمر من» أكبر من «العمر إلى»')
  return [min, max]
}

function lookup<K extends string>(value: string, labels: Record<K, string>): K | undefined {
  const v = normalize(value)
  return (Object.keys(labels) as K[]).find(k => k === v || normalize(labels[k]) === v || normalize(labels[k]).replace(/^ال/, '') === v.replace(/^ال/, ''))
}

function parseStatus(v: string, errors: string[]): 'draft' | 'published' {
  const n = normalize(v)
  if (!n || n === 'مسوده' || n === 'draft') return 'draft'
  if (n === 'منشور' || n === 'published') return 'published'
  errors.push(`الحالة «${v}» غير معروفة. اكتبي: مسودة أو منشور`)
  return 'draft'
}

function checkUrl(v: string, name: string, errors: string[]): string | undefined {
  if (v && !/^https:\/\//i.test(v)) errors.push(`${name} لازم يبدأ بـ https://`)
  return v || undefined
}

const COLORS = ['from-green-400 to-emerald-600', 'from-blue-400 to-cyan-600', 'from-yellow-400 to-orange-500', 'from-pink-400 to-rose-600', 'from-purple-500 to-indigo-600', 'from-teal-400 to-cyan-600']
export const colorAt = (i: number) => COLORS[i % COLORS.length]

export function parseContentCsv(text: string): ParsedRow<NewContent>[] {
  const rows = parseCsv(text)
  const get = reader(rows, 'العنوان')
  return rows.slice(1).map((r, i) => ({ r, line: i + 2 })).filter(x => x.r.some(Boolean)).map(({ r, line }, i) => {
    const errors: string[] = []
    const title = get(r, 'العنوان')
    if (!title) errors.push('العنوان فارغ')
    const category = lookup(get(r, 'النوع'), categoryLabels) as Category | undefined
    if (!category || category === 'letters') errors.push(`النوع «${get(r, 'النوع')}» غير معروف`)
    const [ageMin, ageMax] = parseAges(get(r, 'العمر من'), get(r, 'العمر إلى'), errors)
    const sub = normalize(get(r, 'الاشتراك'))
    if (sub && !['مجاني', 'مدفوع', 'free', 'premium'].includes(sub)) errors.push('الاشتراك لازم يكون: مجاني أو مدفوع')
    const status = parseStatus(get(r, 'الحالة'), errors)
    const duration = latinDigits(get(r, 'المدة'))
    if (duration && !/^\d{1,3}:[0-5]\d$/.test(duration)) errors.push('المدة تُكتب هكذا 4:30')
    const audioUrl = checkUrl(get(r, 'رابط الصوت'), 'رابط الصوت', errors)
    const imageUrl = checkUrl(get(r, 'رابط الصورة'), 'رابط الصورة', errors)
    if (errors.length) return { line, title, errors }
    return {
      line, title, errors,
      value: {
        title, subtitle: get(r, 'العنوان الفرعي'), category: category!, ageMin, ageMax, status, audioUrl, imageUrl,
        isPremium: sub === 'مدفوع' || sub === 'premium', description: get(r, 'الوصف'), body: get(r, 'النص') || undefined,
        emoji: get(r, 'الإيموجي') || '🎧', duration: duration || '5:00', coverColor: colorAt(i), isNew: true, isTrending: false,
      },
    }
  })
}

const EMOJI_FIRST = new RegExp('^(\\p{Extended_Pictographic}[\\p{Extended_Pictographic}\\u200D\\uFE0F\\u{1F3FB}-\\u{1F3FF}]*|\\p{Regional_Indicator}{2})\\s*(.*)$', 'u')
/** «🐟 السمكة» ← إيموجي ونص */
export function splitChoice(s: string): { text: string; emoji?: string } {
  const m = s.match(EMOJI_FIRST)
  return m ? { emoji: m[1], text: m[2] } : { text: s }
}

export function parseQuestionCsv(text: string): ParsedRow<NewQuestion>[] {
  const rows = parseCsv(text)
  const get = reader(rows, 'السؤال')
  return rows.slice(1).map((r, i) => ({ r, line: i + 2 })).filter(x => x.r.some(Boolean)).map(({ r, line }) => {
    const errors: string[] = []
    const question = get(r, 'السؤال')
    if (!question) errors.push('السؤال فارغ')
    const raw = [1, 2, 3, 4].map(n => get(r, `خيار ${n}`))
    const choices = raw.filter(Boolean).map(splitChoice)
    if (choices.length < 2) errors.push('لازم خيارين على الأقل')
    if (raw.findIndex(c => !c) !== -1 && raw.slice(raw.findIndex(c => !c)).some(Boolean)) errors.push('اكتبي الخيارات بالترتيب بدون خانة فارغة بينها')
    const answer = Number(latinDigits(get(r, 'رقم الإجابة'))) - 1
    if (!Number.isInteger(answer) || answer < 0 || answer >= choices.length) errors.push('رقم الإجابة لازم يكون رقم أحد الخيارات')
    const skillRaw = get(r, 'المجال')
    const skill = skillRaw ? lookup(skillRaw, SKILLS) : 'general'
    if (!skill) errors.push(`المجال «${skillRaw}» غير معروف`)
    const [ageMin, ageMax] = parseAges(get(r, 'العمر من'), get(r, 'العمر إلى'), errors)
    const status = parseStatus(get(r, 'الحالة'), errors)
    const audioUrl = checkUrl(get(r, 'رابط الصوت'), 'رابط الصوت', errors)
    const imageUrl = checkUrl(get(r, 'رابط الصورة'), 'رابط الصورة', errors)
    if (errors.length) return { line, title: question, errors }
    return { line, title: question, errors, value: { question, choices, answer, skill: skill as Skill, ageMin, ageMax, status, audioUrl, imageUrl, emoji: get(r, 'الإيموجي') || '❓' } }
  })
}

export interface FileGroup<F> { key: string; title: string; audio?: F; image?: F }

/** يجمع الصوت والصورة اللذين لهما نفس الاسم في عنصر واحد: «الأسد.mp3» مع «الأسد.jpg» */
export function groupFiles<F extends { name: string; type: string }>(files: F[]): { groups: FileGroup<F>[]; rejected: { name: string; reason: string }[] } {
  const map = new Map<string, FileGroup<F>>()
  const rejected: { name: string; reason: string }[] = []
  for (const f of files) {
    const ext = f.name.split('.').pop()?.toLowerCase() || ''
    const kind = f.type.startsWith('audio/') || ['mp3', 'm4a', 'aac', 'wav', 'ogg'].includes(ext) ? 'audio'
      : f.type.startsWith('image/') || ['jpg', 'jpeg', 'png', 'webp'].includes(ext) ? 'image' : null
    if (!kind) { rejected.push({ name: f.name, reason: 'ليس ملف صوت ولا صورة' }); continue }
    const title = f.name.replace(/\.[^.]+$/, '').replace(/_+/g, ' ').replace(/\s+/g, ' ').trim()
    const key = normalize(title)
    const g = map.get(key) || { key, title }
    if (g[kind]) { rejected.push({ name: f.name, reason: `مكرر مع «${g[kind]!.name}»` }); continue }
    g[kind] = f; map.set(key, g)
  }
  return { groups: Array.from(map.values()), rejected }
}
