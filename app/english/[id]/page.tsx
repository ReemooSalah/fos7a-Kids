import { englishLetters } from '@/lib/english'
import EnglishLetterView from './EnglishLetterView'

// تجهيز كل الصفحات وقت البناء: تفتح فوراً وتعمل داخل التطبيق بدون إنترنت
export const generateStaticParams = () => englishLetters.map(l => ({ id: l.id }))

export default function Page() {
  return <EnglishLetterView />
}
