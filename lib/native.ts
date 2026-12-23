/**
 * true في نسخة تطبيق الجوال (npm run build:mobile)، false في الموقع.
 * قيمة ثابتة وقت البناء، وتُستخدم لإخفاء ما لا يوجد داخل التطبيق مثل لوحة التحكم.
 */
export const isMobileBuild = process.env.NEXT_PUBLIC_MOBILE_BUILD === '1'
