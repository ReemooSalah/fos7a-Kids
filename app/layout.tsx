import type { Metadata, Viewport } from 'next'
import AppShell from '@/components/AppShell'
import './fonts.css'
import './globals.css'

export const metadata: Metadata = {
  title: 'فسحة - تعلم وترفيه للأطفال',
  description: 'منصة صوتية تعليمية ترفيهية للأطفال باللغة العربية: حروف، قصص الأنبياء، أناشيد، قرآن وألعاب',
  applicationName: 'فسحة',
  manifest: '/manifest.webmanifest',
  icons: { icon: '/icons/icon-192.png', apple: '/icons/apple-touch-icon.png' },
  appleWebApp: { capable: true, title: 'فسحة', statusBarStyle: 'default' },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  viewportFit: 'cover',
  themeColor: '#FFF4D9',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body className="bg-cream text-ink" style={{ fontFamily: "'Tajawal', 'Cairo', sans-serif" }}>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  )
}
