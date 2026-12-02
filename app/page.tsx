'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Mascot from '@/components/ui/Mascot'

export default function SplashPage() {
  const router = useRouter()

  useEffect(() => {
    const timer = setTimeout(() => {
      const onboarded = localStorage.getItem('fos7a_onboarding_done')
      const user = localStorage.getItem('fos7a_user')
      const profile = localStorage.getItem('fos7a_child_profile')
      if (!onboarded) router.replace('/onboarding')
      else if (!user) router.replace('/auth/login')
      else if (!profile) router.replace('/setup')
      else router.replace('/home')
    }, 2200)
    return () => clearTimeout(timer)
  }, [router])

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-sun text-ink relative overflow-hidden">
      <svg viewBox="0 0 390 200" className="absolute bottom-0 left-0 w-full" aria-hidden="true">
        <path d="M0 120 Q100 80 200 112 T390 96 V200 H0z" fill="#FF9F1C" />
        <path d="M0 150 Q100 122 200 146 T390 140 V200 H0z" fill="#E88400" />
      </svg>
      <div className="relative flex flex-col items-center gap-2">
        <div className="bounce-in"><Mascot size={170} /></div>
        <h1 className="font-display text-6xl leading-[72px]">فُسحة</h1>
        <p className="text-lg font-bold">تعلّم، استمع، العب</p>
        <div className="flex gap-2 mt-4">
          {[0, 1, 2].map(i => (
            <div key={i} className="w-2.5 h-2.5 rounded-full bg-ink" style={{ animation: `pulse 1.2s ease-in-out ${i * 0.2}s infinite` }} />
          ))}
        </div>
      </div>
      <style jsx>{`
        @keyframes pulse {
          0%, 100% { opacity: 0.3; transform: scale(0.8); }
          50% { opacity: 1; transform: scale(1.2); }
        }
      `}</style>
    </div>
  )
}
