import { countries } from '@/lib/countries'
import CountryView from './CountryView'

// تجهيز كل الصفحات وقت البناء: تفتح فوراً وتعمل داخل التطبيق بدون إنترنت
export const generateStaticParams = () => countries.map(c => ({ code: c.code }))

export default function Page() {
  return <CountryView />
}
