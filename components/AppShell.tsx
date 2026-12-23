'use client'

import { useEffect } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { Capacitor } from '@capacitor/core'
import { App } from '@capacitor/app'
import { SplashScreen } from '@capacitor/splash-screen'
import { startAccountSync } from '@/lib/account'
import { loadVoices } from '@/lib/speech'

// شاشات لا يوجد ما قبلها: زر الرجوع فيها يصغّر التطبيق
const ROOTS = ['/', '/home', '/onboarding', '/auth/login']

/** إطار التطبيق: عرض الجوال، والربط مع أندرويد وآيفون. لوحة التحكم تأخذ عرض الشاشة كاملاً. */
export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    SplashScreen.hide().catch(() => {})
    loadVoices()
  }, [])

  // حفظ تقدّم الطفل في حساب الأم
  useEffect(() => startAccountSync(() => router.replace('/children')), [router])

  // زر الرجوع في أندرويد
  useEffect(() => {
    if (Capacitor.getPlatform() !== 'android') return
    const listener = App.addListener('backButton', ({ canGoBack }) => {
      if (ROOTS.includes(pathname)) App.minimizeApp()
      else if (canGoBack) window.history.back()
      else router.replace('/home')
    })
    return () => { listener.then(l => l.remove()) }
  }, [pathname, router])

  if (pathname.startsWith('/admin')) return <>{children}</>
  return <div className="app-shell bg-cream">{children}</div>
}
