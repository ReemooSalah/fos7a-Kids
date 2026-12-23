/**
 * تقييم كتابة الطفل فوق الحرف/الرقم الباهت.
 *
 * الفكرة: نحوّل شكل الحرف إلى شبكة خلايا (mask) ونقيس شيئين:
 *  - الدقة (accuracy): كم من خط الطفل كان داخل "ممر" حول الحرف؟
 *    الخربشة العشوائية أغلبها خارج الممر، فدقتها منخفضة.
 *  - التغطية (coverage): كم من الحرف مرّ عليه خط الطفل (من النقاط الدقيقة فقط)؟
 *    الكتابة الناقصة تغطيتها منخفضة.
 * النجاح يحتاج الاثنين معاً. الحدود متسامحة لتناسب أصابع الأطفال.
 *
 * ملاحظة: الحروف تُرسم من الخط (font) بدون بيانات ترتيب الضربات،
 * لذلك لا نفرض ترتيب أو اتجاه الكتابة هنا.
 */

export interface Point { x: number; y: number }

export interface GlyphGrid {
  /** عدد الخلايا أفقياً وعمودياً */
  cols: number
  rows: number
  /** حجم الخلية بالبكسل */
  cell: number
  /** 1 = الخلية جزء من الحرف */
  mask: Uint8Array
  /** المسافة (بالبكسل) من كل خلية لأقرب خلية من الحرف */
  dist: Float32Array
  /** عدد خلايا الحرف */
  total: number
}

export interface TraceOptions {
  /** أبعد مسافة (px) من حافة الحرف تُعتبر "على الحرف" */
  tolerance: number
  /** نصف قطر التغطية حول كل نقطة دقيقة (px) */
  hitRadius: number
  /** أقل تغطية مطلوبة للنجاح (0–1) */
  minCoverage: number
  /** أقل دقة مطلوبة للنجاح (0–1) */
  minAccuracy: number
  /** أقل عدد نقاط قبل أن نحكم أن الطفل خرج عن الحرف */
  minSamplesForJudgement: number
  /** المسافة بين النقاط عند إعادة التقسيم (px) */
  sampleStep: number
}

export const DEFAULT_TRACE_OPTIONS: TraceOptions = {
  tolerance: 14,
  hitRadius: 14,
  minCoverage: 0.6,
  minAccuracy: 0.7,
  minSamplesForJudgement: 25,
  sampleStep: 3,
}

export type TraceVerdict = 'empty' | 'keep-going' | 'off-track' | 'pass'

export interface TraceScore {
  coverage: number
  accuracy: number
  samples: number
  verdict: TraceVerdict
}

/** يبني الشبكة من قناة الشفافية (alpha) لصورة مربعة مرسوم عليها الحرف */
export function gridFromAlpha(rgba: ArrayLike<number>, size: number, cell = 4, alphaThreshold = 100): GlyphGrid {
  const cols = Math.floor(size / cell), rows = cols
  const mask = new Uint8Array(cols * rows)
  for (let cy = 0; cy < rows; cy++) for (let cx = 0; cx < cols; cx++) {
    let filled = false
    for (let dy = 0; dy < cell && !filled; dy++) for (let dx = 0; dx < cell && !filled; dx++) {
      const i = ((cy * cell + dy) * size + (cx * cell + dx)) * 4 + 3
      if (rgba[i] > alphaThreshold) filled = true
    }
    if (filled) mask[cy * cols + cx] = 1
  }
  return gridFromMask(mask, cols, rows, cell)
}

/** يبني الشبكة من قناع جاهز ويحسب حقل المسافات (chamfer 3-4) */
export function gridFromMask(mask: Uint8Array, cols: number, rows: number, cell: number): GlyphGrid {
  const INF = 1e9
  const d = new Float32Array(cols * rows)
  let total = 0
  for (let i = 0; i < mask.length; i++) { d[i] = mask[i] ? 0 : INF; if (mask[i]) total++ }
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= cols || y >= rows ? INF : d[y * cols + x])
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const i = y * cols + x
    d[i] = Math.min(d[i], at(x - 1, y) + 3, at(x, y - 1) + 3, at(x - 1, y - 1) + 4, at(x + 1, y - 1) + 4)
  }
  for (let y = rows - 1; y >= 0; y--) for (let x = cols - 1; x >= 0; x--) {
    const i = y * cols + x
    d[i] = Math.min(d[i], at(x + 1, y) + 3, at(x, y + 1) + 3, at(x + 1, y + 1) + 4, at(x - 1, y + 1) + 4)
  }
  // تحويل وحدات chamfer إلى بكسل
  for (let i = 0; i < d.length; i++) d[i] = d[i] >= INF ? INF : (d[i] / 3) * cell
  return { cols, rows, cell, mask, dist: d, total }
}

/** يعيد تقسيم الخط إلى نقاط متساوية المسافة تقريباً */
export function resample(stroke: Point[], step: number): Point[] {
  if (stroke.length === 0) return []
  const out: Point[] = [stroke[0]]
  for (let i = 1; i < stroke.length; i++) {
    const a = stroke[i - 1], b = stroke[i]
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / step))
    for (let k = 1; k <= n; k++) out.push({ x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n })
  }
  return out
}

/** يقيّم كل خطوط الطفل منذ آخر مسح */
export function scoreTrace(grid: GlyphGrid, strokes: Point[][], opts: Partial<TraceOptions> = {}): TraceScore {
  const o = { ...DEFAULT_TRACE_OPTIONS, ...opts }
  const { cols, rows, cell, mask, dist } = grid
  const hit = new Uint8Array(mask.length)
  const r = Math.ceil(o.hitRadius / cell)
  let samples = 0, inside = 0, hits = 0

  for (const stroke of strokes) {
    for (const p of resample(stroke, o.sampleStep)) {
      samples++
      const cx = Math.floor(p.x / cell), cy = Math.floor(p.y / cell)
      if (cx < 0 || cy < 0 || cx >= cols || cy >= rows) continue // خارج اللوحة = خارج الحرف
      if (dist[cy * cols + cx] > o.tolerance) continue
      inside++
      // فقط النقاط الدقيقة تحسب في التغطية
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        const x = cx + dx, y = cy + dy
        if (x < 0 || y < 0 || x >= cols || y >= rows) continue
        if ((dx * dx + dy * dy) * cell * cell > o.hitRadius * o.hitRadius) continue
        const i = y * cols + x
        if (mask[i] && !hit[i]) { hit[i] = 1; hits++ }
      }
    }
  }

  const coverage = grid.total ? hits / grid.total : 0
  const accuracy = samples ? inside / samples : 0
  let verdict: TraceVerdict
  if (samples === 0) verdict = 'empty'
  else if (accuracy < o.minAccuracy && samples >= o.minSamplesForJudgement) verdict = 'off-track'
  else if (coverage >= o.minCoverage && accuracy >= o.minAccuracy) verdict = 'pass'
  else verdict = 'keep-going'
  return { coverage, accuracy, samples, verdict }
}
