'use client'

import { useEffect, useRef, useState } from 'react'
import { gridFromAlpha, scoreTrace, type GlyphGrid, type Point, type TraceVerdict } from '@/lib/tracing'

interface Props {
  /** الحرف المراد كتابته */
  char: string
  /** لون القلم */
  color?: string
  /** يُستدعى عند اكتمال التتبع بنسبة كافية */
  onComplete?: () => void
  /** نسبة تغطية الحرف المطلوبة للنجاح (0–1) */
  threshold?: number
  /** نسبة الخط التي يجب أن تكون فوق الحرف (0–1) */
  minAccuracy?: number
}

const SIZE = 280

/**
 * لوحة تتبع الحرف: يُرسم الحرف بشكل باهت، ويرسم الطفل فوقه بإصبعه.
 * التقييم في lib/tracing.ts: لازم الخط يكون فوق الحرف (دقة) ويغطي معظمه (تغطية).
 */
export default function TracingCanvas({ char, color = '#5C35BF', onComplete, threshold = 0.6, minAccuracy = 0.7 }: Props) {
  const guideRef = useRef<HTMLCanvasElement>(null)
  const drawRef = useRef<HTMLCanvasElement>(null)
  const drawing = useRef(false)
  const last = useRef<{ x: number; y: number } | null>(null)
  const gridRef = useRef<GlyphGrid | null>(null)
  const strokesRef = useRef<Point[][]>([])
  const retryTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [coverage, setCoverage] = useState(0)
  const [verdict, setVerdict] = useState<TraceVerdict>('empty')
  const [done, setDone] = useState(false)
  const [strokes, setStrokes] = useState(0)

  // رسم الحرف الإرشادي وحساب القناع
  useEffect(() => {
    let cancelled = false
    const paint = () => {
      const g = guideRef.current
      if (!g || cancelled) return
      const ctx = g.getContext('2d')!
      ctx.clearRect(0, 0, SIZE, SIZE)
      // خلفية نقاط
      ctx.fillStyle = '#E9E5F5'
      for (let x = 20; x < SIZE; x += 26) for (let y = 20; y < SIZE; y += 26) { ctx.beginPath(); ctx.arc(x, y, 1.5, 0, Math.PI * 2); ctx.fill() }
      // خط الأساس
      ctx.strokeStyle = '#D8D0F0'; ctx.setLineDash([6, 6]); ctx.lineWidth = 2
      ctx.beginPath(); ctx.moveTo(20, SIZE * 0.68); ctx.lineTo(SIZE - 20, SIZE * 0.68); ctx.stroke(); ctx.setLineDash([])
      // الحرف
      ctx.font = `bold ${SIZE * 0.62}px Cairo, "Noto Naskh Arabic", sans-serif`
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.fillStyle = 'rgba(92,53,191,0.18)'
      ctx.fillText(char, SIZE / 2, SIZE / 2 + 8)
      ctx.strokeStyle = 'rgba(92,53,191,0.45)'; ctx.lineWidth = 2; ctx.setLineDash([5, 5])
      ctx.strokeText(char, SIZE / 2, SIZE / 2 + 8)
      ctx.setLineDash([])

      // قناع البكسلات التي تخص الحرف (نحسب على شبكة 4×4 لتخفيف الحمل)
      const tmp = document.createElement('canvas'); tmp.width = SIZE; tmp.height = SIZE
      const t = tmp.getContext('2d')!
      t.font = ctx.font; t.textAlign = 'center'; t.textBaseline = 'middle'; t.fillStyle = '#000'
      t.fillText(char, SIZE / 2, SIZE / 2 + 8)
      gridRef.current = gridFromAlpha(t.getImageData(0, 0, SIZE, SIZE).data, SIZE, 4)
    }
    reset()
    paint()
    // نعيد الرسم بعد تحميل الخط حتى يطابق القناع شكل الحرف الظاهر
    document.fonts?.ready.then(paint)
    return () => { cancelled = true; if (retryTimer.current) clearTimeout(retryTimer.current) }
  }, [char])

  const pos = (e: React.PointerEvent) => {
    const rect = drawRef.current!.getBoundingClientRect()
    const scale = SIZE / rect.width
    return { x: (e.clientX - rect.left) * scale, y: (e.clientY - rect.top) * scale }
  }

  const start = (e: React.PointerEvent) => {
    if (done) return
    drawing.current = true
    const p = pos(e); last.current = p
    if (retryTimer.current) { clearTimeout(retryTimer.current); retryTimer.current = null; clearInk() }
    if (verdict === 'off-track') setVerdict('keep-going')
    strokesRef.current.push([p])
    const ctx = drawRef.current!.getContext('2d')!
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(p.x, p.y, 9, 0, Math.PI * 2); ctx.fill()
    ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
  }

  const move = (e: React.PointerEvent) => {
    if (!drawing.current || !last.current) return
    const p = pos(e)
    const ctx = drawRef.current!.getContext('2d')!
    ctx.strokeStyle = color; ctx.lineWidth = 18; ctx.lineCap = 'round'; ctx.lineJoin = 'round'
    ctx.beginPath(); ctx.moveTo(last.current.x, last.current.y); ctx.lineTo(p.x, p.y); ctx.stroke()
    strokesRef.current[strokesRef.current.length - 1]?.push(p)
    last.current = p
  }

  const end = () => {
    if (!drawing.current) return
    drawing.current = false; last.current = null
    setStrokes(s => s + 1)
    const grid = gridRef.current; if (!grid) return
    const score = scoreTrace(grid, strokesRef.current, { minCoverage: threshold, minAccuracy })
    setCoverage(score.verdict === 'off-track' ? 0 : score.coverage)
    setVerdict(score.verdict)
    if (score.verdict === 'pass' && !done) { setDone(true); onComplete?.() }
    else if (score.verdict === 'off-track') {
      // رسالة لطيفة ثم نمسح اللوحة ليحاول من جديد
      if (retryTimer.current) clearTimeout(retryTimer.current)
      retryTimer.current = setTimeout(() => { retryTimer.current = null; clearInk() }, 1400)
    }
  }

  const clearInk = () => {
    drawRef.current?.getContext('2d')?.clearRect(0, 0, SIZE, SIZE)
    strokesRef.current = []; setCoverage(0); setStrokes(0)
  }

  function reset() {
    if (retryTimer.current) { clearTimeout(retryTimer.current); retryTimer.current = null }
    clearInk(); setDone(false); setVerdict('empty')
  }

  const clear = reset

  const pct = Math.min(100, Math.round((coverage / threshold) * 100))

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative rounded-3xl overflow-hidden shadow-lg bg-white no-select" style={{ width: SIZE, height: SIZE, maxWidth: '100%' }}>
        <canvas ref={guideRef} width={SIZE} height={SIZE} className="absolute inset-0 w-full h-full" />
        <canvas
          ref={drawRef} width={SIZE} height={SIZE}
          className="absolute inset-0 w-full h-full touch-none"
          onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onPointerLeave={end}
        />
        {verdict === 'off-track' && !done && (
          <div className="absolute inset-x-0 top-3 flex justify-center pointer-events-none">
            <p className="px-4 py-2 rounded-2xl bg-white/95 shadow font-bold text-sm text-gray-700 bounce-in">🙂 حاول مرة أخرى، امشِ فوق الحرف</p>
          </div>
        )}
        {done && (
          <div className="absolute inset-0 bg-white/80 flex flex-col items-center justify-center bounce-in">
            <span className="text-7xl">🌟</span>
            <p className="font-black text-xl mt-2" style={{ color }}>أحسنت!</p>
          </div>
        )}
      </div>
      <div className="w-full max-w-[280px]">
        <div className="flex justify-between text-xs text-gray-400 mb-1">
          <span>التتبع</span><span>{pct}%</span>
        </div>
        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
          <div className="h-full rounded-full transition-all duration-300" style={{ width: `${pct}%`, background: color }} />
        </div>
      </div>
      <div className="flex gap-2">
        <button onClick={clear} className="px-5 py-2 rounded-xl bg-gray-100 text-gray-600 text-sm font-semibold btn-press">🧽 امسح</button>
        <span className="px-3 py-2 text-xs text-gray-400">{strokes} خط</span>
      </div>
    </div>
  )
}
