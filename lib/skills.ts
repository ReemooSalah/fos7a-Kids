/** مجالات أسئلة الألعاب */
export const SKILLS = {
  letters: 'الحروف', numbers: 'الأرقام والحساب', english: 'الإنجليزية', animals: 'الحيوانات والطبيعة',
  world: 'الدول', islamic: 'ديني', general: 'معلومات عامة',
} as const
export type Skill = keyof typeof SKILLS
