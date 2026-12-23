/** الفئة العمرية للتطبيق: من سنتين إلى عشر سنوات */
export const MIN_AGE = 2
export const MAX_AGE = 10

export const AGE_BANDS = [
  { id: '2-4', label: '٢ – ٤ سنوات', min: 2, max: 4 },
  { id: '5-7', label: '٥ – ٧ سنوات', min: 5, max: 7 },
  { id: '8-10', label: '٨ – ١٠ سنوات', min: 8, max: 10 },
] as const

export const inBand = (i: { ageMin: number; ageMax: number }, b: { min: number; max: number }) => i.ageMin <= b.max && i.ageMax >= b.min

export const clampAge = (n: number) => Math.min(MAX_AGE, Math.max(MIN_AGE, Math.round(n) || MIN_AGE))
