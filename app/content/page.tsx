import { Suspense } from 'react'
import ContentView from './ContentView'

// المعرّف في الرابط (?id=) وليس في المسار: تطبيق الجوال ثابت،
// ولا يمكنه امتلاك صفحة لكل محتوى يُضاف لاحقاً من لوحة التحكم.
export default function ContentPage() {
  return <Suspense fallback={<div className="min-h-screen bg-gray-100" />}><ContentView /></Suspense>
}
