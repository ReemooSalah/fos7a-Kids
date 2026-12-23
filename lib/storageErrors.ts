/** رسائل أخطاء مفهومة لقاعدة البيانات ولمساحة المتصفح */

export function dbError(e: { message: string; code?: string }): Error {
  const code = e.code || ''
  // عمود أو جدول ناقص، أو قيد قديم على الفئات: ملف المخطط لم يُشغَّل بنسخته الجديدة
  if (['PGRST204', 'PGRST205', '42703', '42P01', '23514'].includes(code)) return new Error('قاعدة البيانات تحتاج تحديث: شغّلي ملف supabase/schema.sql مرة أخرى في Supabase')
  if (code === '42501' || /row-level security/i.test(e.message)) return new Error('ليس لديك صلاحية المشرف، أو انتهت الجلسة. سجّلي الدخول من جديد')
  if (/failed to fetch|network/i.test(e.message)) return new Error('لا يوجد اتصال بالإنترنت. لم يُحفظ التعديل')
  if (/exceeded the maximum allowed size/i.test(e.message)) return new Error('الملف أكبر من الحجم المسموح')
  return new Error(e.message)
}

export function writeStorage(key: string, value: string) {
  try { localStorage.setItem(key, value) } catch {
    throw new Error('مساحة المتصفح امتلأت، ولم يُحفظ الملف. لرفع ملفات أكثر اربطي Supabase')
  }
}
