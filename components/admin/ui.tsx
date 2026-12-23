'use client'

import { useEffect, useId, useRef, useState } from 'react'

/** عناصر واجهة لوحة التحكم المشتركة */

const ICONS = {
  home: 'M3 11l9-8 9 8M5 9.5V21h5v-6h4v6h5V9.5',
  list: 'M4 6h16M4 12h16M4 18h10',
  upload: 'M12 16V4m0 0L7 9m5-5l5 5M4 16v4h16v-4',
  game: 'M8 8h8a5 5 0 015 5v1a4 4 0 01-7 2.6h-4A4 4 0 013 14v-1a5 5 0 015-5zM8 11v4M6 13h4M16 12h.01M18 14h.01',
  mic: 'M12 3a3 3 0 013 3v5a3 3 0 01-6 0V6a3 3 0 013-3zM6 11a6 6 0 0012 0M12 17v4',
  image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01',
  gear: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4',
  plus: 'M12 5v14M5 12h14',
  edit: 'M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3',
  trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13',
  close: 'M6 6l12 12M18 6L6 18',
  play: 'M8 5v14l11-7z',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  search: 'M11 4a7 7 0 110 14 7 7 0 010-14zM20 20l-4-4',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 110 6 3 3 0 010-6z',
  exit: 'M14 4H5v16h9M10 12h11m0 0l-4-4m4 4l-4 4',
  check: 'M5 12l5 5L20 7',
  alert: 'M12 4l9 16H3zM12 10v4M12 17h.01',
  back: 'M9 5l7 7-7 7',
} as const
export type IconName = keyof typeof ICONS

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="flex-none">
      <path d={ICONS[name]} />
    </svg>
  )
}

const VARIANT = {
  primary: 'bg-ink text-white hover:bg-[#2D2250]',
  sun: 'bg-sun text-ink hover:bg-tangerine',
  soft: 'bg-mist text-ink hover:bg-lilac',
  line: 'bg-white text-ink border border-[#DDD5EE] hover:bg-mist',
  danger: 'bg-[#C4314B] text-white hover:bg-[#A82740]',
}

export function Btn({ variant = 'line', icon, busy, small, children, className = '', ...rest }:
  { variant?: keyof typeof VARIANT; icon?: IconName; busy?: boolean; small?: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" {...rest} disabled={rest.disabled || busy}
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-bold whitespace-nowrap transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${small ? 'h-9 px-3 text-[13px]' : 'h-11 px-4 text-sm'} ${VARIANT[variant]} ${className}`}>
      {busy ? <span className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin" aria-hidden="true" /> : icon && <Icon name={icon} size={18} />}
      {children}
    </button>
  )
}

export function IconBtn({ icon, label, danger, ...rest }: { icon: IconName; label: string; danger?: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" aria-label={label} title={label} {...rest}
      className={`w-9 h-9 flex-none inline-flex items-center justify-center rounded-lg transition-colors disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink ${danger ? 'text-[#C4314B] hover:bg-[#FDECEF]' : 'text-ink hover:bg-mist'}`}>
      <Icon name={icon} size={18} />
    </button>
  )
}

export const inputCls = 'w-full h-11 rounded-xl border border-[#DDD5EE] bg-white px-3 text-[15px] text-ink placeholder:text-[#8A82A6] focus:outline-none focus:border-ink focus:ring-2 focus:ring-lilac'

export function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: (id: string) => React.ReactNode }) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="block text-[13px] font-bold text-ink mb-1.5">{label}</label>
      {children(id)}
      {error ? <p className="text-[13px] text-[#B3263F] font-medium mt-1">{error}</p> : hint && <p className="text-[13px] text-muted mt-1">{hint}</p>}
    </div>
  )
}

export function Card({ title, sub, action, children, className = '' }: { title?: string; sub?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`bg-white rounded-2xl border border-[#E9E3F5] p-4 md:p-5 ${className}`}>
      {title && (
        <div className="flex items-start justify-between gap-3 mb-4">
          <div><h2 className="font-display text-lg leading-6 text-ink">{title}</h2>{sub && <p className="text-[13px] text-muted mt-0.5">{sub}</p>}</div>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

export function Tag({ tone = 'plain', children }: { tone?: 'plain' | 'good' | 'warn' | 'sun'; children: React.ReactNode }) {
  const c = { plain: 'bg-mist text-ink', good: 'bg-mint text-[#24501A]', warn: 'bg-peach text-[#7A3E00]', sun: 'bg-butter text-[#6B4A00]' }[tone]
  return <span className={`inline-flex items-center h-6 px-2 rounded-md text-xs font-bold whitespace-nowrap ${c}`}>{children}</span>
}

export function PageTitle({ title, sub, children }: { title: string; sub?: string; children?: React.ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-3 mb-5">
      <div><h1 className="font-display text-[26px] leading-9 text-ink">{title}</h1>{sub && <p className="text-sm text-muted">{sub}</p>}</div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </header>
  )
}

/** منطقة سحب وإفلات، وتعمل أيضاً بالضغط */
export function Dropzone({ accept, multiple, onFiles, busy, title, hint, compact }:
  { accept: string; multiple?: boolean; onFiles: (f: File[]) => void; busy?: boolean; title: string; hint?: string; compact?: boolean }) {
  const ref = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)
  return (
    <div
      onDragOver={e => { e.preventDefault(); setOver(true) }}
      onDragLeave={() => setOver(false)}
      onDrop={e => { e.preventDefault(); setOver(false); if (busy) return; const f = Array.from(e.dataTransfer.files); if (f.length) onFiles(multiple ? f : f.slice(0, 1)) }}>
      <input ref={ref} type="file" accept={accept} multiple={multiple} className="hidden" aria-label={title}
        onChange={e => { const f = Array.from(e.target.files || []); e.target.value = ''; if (f.length) onFiles(f) }} />
      <button type="button" disabled={busy} onClick={() => ref.current?.click()}
        className={`w-full rounded-2xl border-2 border-dashed text-ink flex items-center justify-center gap-3 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink ${compact ? 'px-4 py-3 text-start' : 'px-6 py-10 flex-col text-center'} ${over ? 'border-ink bg-lilac' : 'border-[#CFC4E8] bg-[#FBF9FF] hover:bg-mist'}`}>
        {busy ? <span className="w-6 h-6 rounded-full border-2 border-ink border-t-transparent animate-spin" /> : <Icon name="upload" size={compact ? 20 : 30} />}
        <span><span className="block font-bold text-[15px]">{busy ? 'جاري الرفع…' : title}</span>{hint && <span className="block text-[13px] text-muted mt-0.5">{hint}</span>}</span>
      </button>
    </div>
  )
}

// النوافذ المفتوحة بالترتيب، حتى يغلق Escape العليا فقط
const openModals: symbol[] = []

export function Modal({ title, onClose, children, footer, wide }: { title: string; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const close = useRef(onClose); close.current = onClose
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    const me = Symbol()
    openModals.push(me)
    if (!ref.current?.contains(document.activeElement)) ref.current?.focus()
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape' && openModals[openModals.length - 1] === me) close.current() }
    document.addEventListener('keydown', key)
    return () => { document.removeEventListener('keydown', key); openModals.splice(openModals.indexOf(me), 1); before?.focus?.() }
  }, [])
  return (
    <div className="fixed inset-0 z-50 bg-ink/50 flex items-end md:items-center justify-center md:p-6" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} className={`bg-white w-full ${wide ? 'md:max-w-4xl' : 'md:max-w-md'} max-h-[94dvh] rounded-t-3xl md:rounded-3xl flex flex-col outline-none`}>
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[#E9E3F5]"><h2 className="font-display text-xl text-ink">{title}</h2><IconBtn icon="close" label="إغلاق" onClick={onClose} /></div>
        <div className="overflow-y-auto p-5">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 px-5 py-4 border-t border-[#E9E3F5]">{footer}</div>}
      </div>
    </div>
  )
}

export function Pager({ page, pages, onPage }: { page: number; pages: number; onPage: (p: number) => void }) {
  if (pages < 2) return null
  return (
    <div className="flex items-center justify-center gap-3 mt-4 text-sm font-bold text-ink">
      <Btn small disabled={page === 0} onClick={() => onPage(page - 1)}>السابق</Btn>
      <span>{page + 1} من {pages}</span>
      <Btn small disabled={page >= pages - 1} onClick={() => onPage(page + 1)}>التالي</Btn>
    </div>
  )
}

export function download(name: string, text: string, type: string) {
  const a = document.createElement('a')
  const url = URL.createObjectURL(new Blob([text], { type }))
  a.href = url; a.download = name; a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
