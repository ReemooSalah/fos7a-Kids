'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Mascot from '@/components/ui/Mascot'
import { BackIcon, SpeakerIcon, StarIcon } from '@/components/ui/icons'
import { speak } from '@/lib/speech'
import { sfx } from '@/lib/sfx'
import { addStars, recordGameWin } from '@/lib/store'
import './games.css'

export interface GameProps {
  /** عمر الطفل، تتحدد بيه الصعوبة */
  age: number
  onBack: () => void
  /** يبدأ اللعبة من جديد بأسئلة جديدة */
  onReplay: () => void
}

export function shuffle<T>(a: readonly T[]): T[] {
  const r = [...a]
  for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]] }
  return r
}
export const pickOne = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)]

/** النجوم تنقص مع الأخطاء، لكن الطفل دايماً يطلع بحاجة */
export const starsFor = (max: number, mistakes: number) => Math.max(5, max - mistakes * 2)

/** setTimeout يتلغي تلقائياً لما الطفل يطلع من اللعبة */
export function useLater() {
  const ids = useRef(new Set<ReturnType<typeof setTimeout>>())
  useEffect(() => { const s = ids.current; return () => { s.forEach(clearTimeout); s.clear() } }, [])
  return useCallback((fn: () => void, ms: number) => {
    const id = setTimeout(() => { ids.current.delete(id); fn() }, ms)
    ids.current.add(id)
  }, [])
}

export function WinScreen({ emoji, title, sub, stars, onReplay }: { emoji: string; title: string; sub: string; stars: number; onReplay: () => void }) {
  const counted = useRef(false)
  useEffect(() => {
    if (counted.current) return
    counted.current = true
    speak(title)
    if (stars > 0) { sfx.win(); addStars(stars); recordGameWin() }
  }, [stars, title])
  return (
    <div className="text-center py-8 bounce-in">
      <div className="mx-auto w-fit"><Mascot size={140} explorer /></div>
      <div className="emoji text-5xl mt-1" aria-hidden="true">{emoji}</div>
      <p className="font-display text-[28px] leading-9 mt-1">{title}</p>
      <p className="text-muted text-base mb-3">{stars > 0 ? sub : 'جرّب مرة ثانية، أنت قريب!'}</p>
      <div className="mx-auto w-fit flex items-center gap-1.5 h-12 px-5 bg-butter rounded-full font-display text-2xl mb-5">+{stars} <StarIcon size={26} /></div>
      <button onClick={onReplay} className="w-full h-[58px] rounded-full bg-ink text-white font-display text-xl btn-press">العب مجدداً</button>
    </div>
  )
}

export function GameHeader({ title, onBack, right }: { title: string; onBack: () => void; right?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 mb-5">
      <button onClick={onBack} aria-label="رجوع" className="flex-none w-11 h-11 rounded-full bg-white shadow-soft flex items-center justify-center btn-press"><BackIcon /></button>
      <h2 className="flex-1 font-display text-2xl leading-8 truncate">{title}</h2>
      <div className="flex-none text-sm font-bold text-muted min-w-[40px] text-left">{right}</div>
    </div>
  )
}

/** سطر السؤال، يُضغط عليه لإعادة سماعه */
export function Prompt({ text, onSpeak }: { text: string; onSpeak?: () => void }) {
  return (
    <button onClick={onSpeak ?? (() => speak(text))} className="w-full bg-white rounded-3xl py-3.5 px-5 mb-5 shadow-card font-display text-lg btn-press flex items-center justify-center gap-2">
      <SpeakerIcon /> <span>{text}</span>
    </button>
  )
}

/**
 * سحب وإفلات باللمس. الحركة تتكتب على العنصر مباشرة بدون إعادة رسم React عشان تكون سلسة.
 * ولو الطفل ما بيعرف يسحب: يضغط العنصر ثم يضغط المكان.
 */
export function useDragDrop(onDrop: (item: string, zone: string) => void) {
  const [selected, setSelected] = useState<string | null>(null)
  const drag = useRef<{ id: number; x: number; y: number; moved: boolean } | null>(null)
  const suppressClick = useRef(false)

  const zoneAt = (x: number, y: number) => {
    let best: { id: string; d: number } | null = null
    document.querySelectorAll<HTMLElement>('[data-zone]').forEach(el => {
      const r = el.getBoundingClientRect(), pad = 24
      if (x < r.left - pad || x > r.right + pad || y < r.top - pad || y > r.bottom + pad) return
      const d = Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2))
      if (!best || d < best.d) best = { id: el.dataset.zone!, d }
    })
    return (best as { id: string } | null)?.id ?? null
  }

  const release = (el: HTMLElement) => { el.style.transform = ''; el.style.zIndex = ''; el.style.transition = ''; drag.current = null }

  const itemProps = (item: string) => ({
    // inline عشان تغلب قاعدة touch-action العامة للأزرار، وإلا السحب يتحول لتمرير الصفحة
    style: { touchAction: 'none' as const },
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      if (drag.current) return
      suppressClick.current = false
      drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false }
      e.currentTarget.setPointerCapture(e.pointerId)
    },
    onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
      const d = drag.current
      if (!d || d.id !== e.pointerId) return
      const dx = e.clientX - d.x, dy = e.clientY - d.y
      if (!d.moved && Math.hypot(dx, dy) < 8) return
      d.moved = true
      const s = e.currentTarget.style
      s.transition = 'none'; s.zIndex = '30'; s.transform = `translate(${dx}px, ${dy}px) scale(1.12)`
    },
    onPointerUp: (e: React.PointerEvent<HTMLElement>) => {
      const d = drag.current
      if (!d || d.id !== e.pointerId) return
      release(e.currentTarget)
      if (!d.moved) return
      suppressClick.current = true
      setSelected(null)
      const zone = zoneAt(e.clientX, e.clientY)
      if (zone) onDrop(item, zone)
    },
    onPointerCancel: (e: React.PointerEvent<HTMLElement>) => release(e.currentTarget),
    onClick: () => {
      if (suppressClick.current) { suppressClick.current = false; return }
      setSelected(s => (s === item ? null : item))
    },
  })

  const zoneProps = (zone: string) => ({
    'data-zone': zone,
    onClick: () => { if (selected) { const s = selected; setSelected(null); onDrop(s, zone) } },
  })

  return { selected, itemProps, zoneProps }
}
