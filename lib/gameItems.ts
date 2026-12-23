export type ItemGroup = 'animals' | 'sea' | 'food' | 'vehicles' | 'home' | 'nature'

export interface GameItem {
  /** الاسم بدون "ال" التعريف */
  ar: string
  en: string
  emoji: string
  group: ItemGroup
}

const g = (group: ItemGroup, rows: [string, string, string][]): GameItem[] =>
  rows.map(([ar, en, emoji]) => ({ ar, en, emoji, group }))

/** عناصر مشتركة بين الألعاب. كل إيموجي يظهر مرة واحدة عشان ما تتكرر إجابة. */
export const gameItems: GameItem[] = [
  ...g('animals', [['قطة', 'cat', '🐱'], ['كلب', 'dog', '🐶'], ['أسد', 'lion', '🦁'], ['فيل', 'elephant', '🐘'], ['أرنب', 'rabbit', '🐰'],
    ['جمل', 'camel', '🐪'], ['زرافة', 'giraffe', '🦒'], ['قرد', 'monkey', '🐵'], ['بقرة', 'cow', '🐮'], ['خروف', 'sheep', '🐑'], ['دجاجة', 'chicken', '🐔'], ['حصان', 'horse', '🐴']]),
  ...g('sea', [['سمكة', 'fish', '🐟'], ['حوت', 'whale', '🐋'], ['أخطبوط', 'octopus', '🐙'], ['سلطعون', 'crab', '🦀'], ['دولفين', 'dolphin', '🐬']]),
  ...g('food', [['تفاحة', 'apple', '🍎'], ['موزة', 'banana', '🍌'], ['بطيخة', 'watermelon', '🍉'], ['برتقالة', 'orange', '🍊'], ['فراولة', 'strawberry', '🍓'],
    ['جزرة', 'carrot', '🥕'], ['بيضة', 'egg', '🥚']]),
  ...g('vehicles', [['سيارة', 'car', '🚗'], ['طائرة', 'airplane', '✈️'], ['قطار', 'train', '🚂'], ['دراجة', 'bicycle', '🚲'], ['سفينة', 'ship', '🚢'], ['صاروخ', 'rocket', '🚀']]),
  ...g('home', [['كتاب', 'book', '📖'], ['مفتاح', 'key', '🔑'], ['كرسي', 'chair', '🪑'], ['كرة', 'ball', '⚽'], ['مظلة', 'umbrella', '☂️']]),
  ...g('nature', [['شمس', 'sun', '☀️'], ['قمر', 'moon', '🌙'], ['نجمة', 'star', '⭐'], ['شجرة', 'tree', '🌳'], ['وردة', 'rose', '🌹']]),
]

export const itemsIn = (group: ItemGroup) => gameItems.filter(i => i.group === group)
