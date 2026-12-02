'use client'

import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { CloseIcon, PauseIcon, PlayIcon } from '@/components/ui/icons'
import { clearTrack, type CurrentTrack } from '@/lib/store'
import { stopSpeaking } from '@/lib/speech'

const HIDDEN_PATHS = ['/', '/onboarding', '/auth/login', '/auth/register', '/setup', '/player', '/admin']

export default function MiniPlayer() {
  const pathname = usePathname()
  const router = useRouter()
  const [track, setTrack] = useState<CurrentTrack | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const load = () => {
      const t = localStorage.getItem('fos7a_current_track')
      setTrack(t ? JSON.parse(t) : null)
      setIsPlaying(localStorage.getItem('fos7a_is_playing') === 'true')
      setProgress(parseInt(localStorage.getItem('fos7a_progress') || '0', 10))
    }
    load()
    window.addEventListener('storage', load)
    const interval = setInterval(load, 1000)
    return () => { window.removeEventListener('storage', load); clearInterval(interval) }
  }, [])

  const isHidden = HIDDEN_PATHS.some(p => (p === '/' ? pathname === '/' : pathname.startsWith(p)))
  if (isHidden || !track) return null

  return (
    <div className="fixed bottom-[96px] left-1/2 -translate-x-1/2 w-full max-w-[390px] px-3.5 z-40">
      <div
        onClick={() => router.push('/player')}
        className="h-[60px] bg-sun rounded-[30px] ps-3.5 pe-2.5 flex items-center gap-2.5 cursor-pointer btn-press text-ink"
        style={{ boxShadow: '0 10px 24px rgba(255,159,28,0.45)' }}
      >
        <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-xl flex-shrink-0">
          {track.emoji}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-display text-base leading-5 truncate">{track.title}</p>
          <div className="h-1 bg-white/50 rounded-full mt-1">
            <div className="h-full rounded-full transition-all duration-500 bg-ink" style={{ width: `${progress}%` }} />
          </div>
        </div>
        <button
          onClick={e => { e.stopPropagation(); router.push('/player') }}
          aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
          className="w-11 h-11 rounded-full flex items-center justify-center btn-press bg-ink"
        >
          {isPlaying ? <PauseIcon /> : <PlayIcon size={16} color="#fff" />}
        </button>
        <button
          onClick={e => { e.stopPropagation(); stopSpeaking(); clearTrack(); setTrack(null) }}
          aria-label="إغلاق المشغّل"
          className="w-8 h-8 rounded-full flex items-center justify-center btn-press bg-white/60"
        >
          <CloseIcon size={14} />
        </button>
      </div>
    </div>
  )
}
