import { numbers } from '@/lib/numbers'
import NumberView from './NumberView'

// تجهيز كل الصفحات وقت البناء: تفتح فوراً وتعمل داخل التطبيق بدون إنترنت
export const generateStaticParams = () => numbers.map(x => ({ n: String(x.n) }))

export default function Page() {
  return <NumberView />
}
