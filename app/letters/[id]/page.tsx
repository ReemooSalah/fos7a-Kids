import { arabicLetters } from '@/lib/letters'
import LetterView from './LetterView'

// تجهيز كل الصفحات وقت البناء: تفتح فوراً وتعمل داخل التطبيق بدون إنترنت
export const generateStaticParams = () => arabicLetters.map(l => ({ id: l.id }))

export default function Page() {
  return <LetterView />
}
