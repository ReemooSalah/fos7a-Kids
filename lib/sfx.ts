/** مؤثرات صوتية خفيفة تتولد في الجهاز (بدون ملفات ولا إنترنت) */

let ctx: AudioContext | null = null

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null
  if (!ctx) ctx = new Ctor()
  // المتصفح يوقف الصوت لحد أول لمسة
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  return ctx
}

function tone(freq: number, at = 0, dur = 0.15, type: OscillatorType = 'sine', slideTo?: number) {
  const a = audio()
  if (!a) return
  const t = a.currentTime + at
  const osc = a.createOscillator()
  const gain = a.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t)
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur)
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(0.18, t + 0.01)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  osc.connect(gain).connect(a.destination)
  osc.start(t)
  osc.stop(t + dur + 0.02)
}

export const sfx = {
  pop: () => tone(520, 0, 0.12, 'triangle', 1100),
  good: () => { tone(660, 0, 0.12); tone(880, 0.1, 0.18) },
  /** صوت هادئ للخطأ، ما يخوّف الطفل */
  bad: () => tone(240, 0, 0.18, 'sine', 180),
  step: () => tone(440, 0, 0.05, 'triangle'),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.22)),
  /** نغمات لعبة الألحان */
  note: (i: number) => tone([262, 330, 392, 523][i % 4], 0, 0.35, 'triangle'),
}
