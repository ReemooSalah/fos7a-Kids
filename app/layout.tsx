import type { Metadata, Viewport } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'فسحة - تعلم وترفيه للأطفال',
  description: 'منصة صوتية تعليمية ترفيهية للأطفال باللغة العربية: حروف، قصص الأنبياء، أناشيد، قرآن وألعاب',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Baloo+Bhaijaan+2:wght@500;600;700;800&family=Tajawal:wght@400;500;700;800&family=Cairo:wght@400;600;700;800;900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-cream text-ink min-h-screen" style={{ fontFamily: "'Tajawal', 'Cairo', sans-serif" }}>
        <div className="max-w-[390px] mx-auto relative min-h-screen bg-cream">{children}</div>
      </body>
    </html>
  )
}
