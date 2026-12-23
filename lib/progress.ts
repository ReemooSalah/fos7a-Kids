/** تقدّم الطفل كبيانات صافية، ودمجه بين جهازين. بدون متصفح أو شبكة حتى يسهل اختباره. */

interface Tally { solved: number; correct: number }
export interface Progress {
  stars: number
  wins: number
  badges: string[]
  letters: { learned: string[]; written: string[] }
  learn: {
    english: { learned: string[]; written: string[] }
    numbers: string[]
    countries: string[]
    math: Tally & { byLevel: Record<string, Tally> }
  }
  history: string[]
  favorites: string[]
  log: { date: string; minutes: number; items: string[] }[]
  today: { date: string; letter: boolean; game: boolean } | null
}

/** يكمل أي حقل ناقص، حتى لا تتعطل النسخ القديمة من البيانات */
export function normalize(v?: unknown): Progress {
  const p = (v ?? {}) as Partial<Progress>
  const learn = (p.learn ?? {}) as Partial<Progress['learn']>
  return {
    stars: Number(p.stars) || 0,
    wins: Number(p.wins) || 0,
    badges: p.badges ?? [],
    letters: { learned: p.letters?.learned ?? [], written: p.letters?.written ?? [] },
    learn: {
      english: { learned: learn.english?.learned ?? [], written: learn.english?.written ?? [] },
      numbers: learn.numbers ?? [],
      countries: learn.countries ?? [],
      math: { solved: learn.math?.solved ?? 0, correct: learn.math?.correct ?? 0, byLevel: learn.math?.byLevel ?? {} },
    },
    history: p.history ?? [],
    favorites: p.favorites ?? [],
    log: p.log ?? [],
    today: p.today ?? null,
  }
}

// قاعدة البيانات تعيد ترتيب المفاتيح، لذلك نرتبها قبل المقارنة
const stable = (v: unknown): string =>
  Array.isArray(v) ? `[${v.map(stable).join()}]`
    : v && typeof v === 'object' ? `{${Object.keys(v).sort().map(k => `${k}:${stable((v as Record<string, unknown>)[k])}`).join()}}`
    : JSON.stringify(v)
export const same = (a: unknown, b: unknown) => stable(a) === stable(b)

const count = (base: number, local: number, remote: number) => Math.max(0, remote + local - base)

function list(base: string[], local: string[], remote: string[]): string[] {
  if (same(local, base)) return remote
  if (same(remote, base)) return local
  return [
    ...local.filter(x => remote.includes(x) || !base.includes(x)),
    ...remote.filter(x => !local.includes(x) && !base.includes(x)),
  ]
}
const tally = (b: Tally | undefined, l: Tally | undefined, r: Tally | undefined): Tally => ({
  solved: count(b?.solved ?? 0, l?.solved ?? 0, r?.solved ?? 0),
  correct: count(b?.correct ?? 0, l?.correct ?? 0, r?.correct ?? 0),
})

/**
 * دمج ثلاثي: base آخر نسخة اتفق عليها هذا الجهاز مع الحساب، وlocal ما عليه الآن، وremote ما في الحساب.
 * ما أضافه كل طرف منذ base يُجمع، فنجوم الجهازين لا تضيع ولا تُحسب مرتين.
 */
export function merge(base: Progress, local: Progress, remote: Progress): Progress {
  if (same(local, base)) return remote
  if (same(remote, base)) return local
  const [bm, lm, rm] = [base.learn.math, local.learn.math, remote.learn.math]
  const levels = Array.from(new Set([...Object.keys(lm.byLevel), ...Object.keys(rm.byLevel)]))
  const dates = Array.from(new Set([...local.log, ...remote.log].map(d => d.date))).sort().slice(-30)
  const day = (p: Progress, date: string) => p.log.find(d => d.date === date) ?? { date, minutes: 0, items: [] }
  const [lt, rt] = [local.today, remote.today]
  return {
    stars: count(base.stars, local.stars, remote.stars),
    wins: count(base.wins, local.wins, remote.wins),
    badges: list(base.badges, local.badges, remote.badges),
    letters: {
      learned: list(base.letters.learned, local.letters.learned, remote.letters.learned),
      written: list(base.letters.written, local.letters.written, remote.letters.written),
    },
    learn: {
      english: {
        learned: list(base.learn.english.learned, local.learn.english.learned, remote.learn.english.learned),
        written: list(base.learn.english.written, local.learn.english.written, remote.learn.english.written),
      },
      numbers: list(base.learn.numbers, local.learn.numbers, remote.learn.numbers),
      countries: list(base.learn.countries, local.learn.countries, remote.learn.countries),
      math: { ...tally(bm, lm, rm), byLevel: Object.fromEntries(levels.map(k => [k, tally(bm.byLevel[k], lm.byLevel[k], rm.byLevel[k])])) },
    },
    history: list(base.history, local.history, remote.history).slice(0, 30),
    favorites: list(base.favorites, local.favorites, remote.favorites),
    log: dates.map(date => {
      const [b, l, r] = [day(base, date), day(local, date), day(remote, date)]
      return { date, minutes: count(b.minutes, l.minutes, r.minutes), items: list(b.items, l.items, r.items) }
    }),
    today: !lt || !rt ? lt ?? rt
      : lt.date === rt.date ? { date: lt.date, letter: lt.letter || rt.letter, game: lt.game || rt.game }
      : lt.date > rt.date ? lt : rt,
  }
}
