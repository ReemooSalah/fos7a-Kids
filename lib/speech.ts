import { Capacitor, registerPlugin } from '@capacitor/core'
import type { TextToSpeechPlugin } from '@capacitor-community/text-to-speech'

// نسجّل الإضافة بأنفسنا لأن استيرادها المباشر يحتاج window ويوقف بناء الصفحات على الخادم
const TextToSpeech = registerPlugin<TextToSpeechPlugin>('TextToSpeech')

/**
 * طبقة الصوت: قراءة آلية (Web Speech API) مع اختيار الصوت،
 * أو ملفات صوتية مرفوعة من الداشبورد.
 */

export interface VoiceSettings {
  /** اسم صوت النظام المختار (speechSynthesis) */
  voiceName: string | null
  /** سرعة القراءة 0.5 – 1.5 */
  rate: number
  /** طبقة الصوت 0.5 – 2 */
  pitch: number
}

const KEY = 'fos7a_voice'
const LETTER_AUDIO_KEY = 'fos7a_letter_audio'

export const defaultVoiceSettings: VoiceSettings = { voiceName: null, rate: 0.9, pitch: 1.1 }

export function getVoiceSettings(): VoiceSettings {
  if (typeof window === 'undefined') return defaultVoiceSettings
  try {
    const s = localStorage.getItem(KEY)
    if (s) return { ...defaultVoiceSettings, ...JSON.parse(s) }
  } catch {}
  return defaultVoiceSettings
}

export function saveVoiceSettings(s: Partial<VoiceSettings>) {
  localStorage.setItem(KEY, JSON.stringify({ ...getVoiceSettings(), ...s }))
}

/** شكل موحّد للصوت: من المتصفح أو من نظام الجوال */
export type AppVoice = Pick<SpeechSynthesisVoice, 'name' | 'lang'>

// داخل تطبيق الجوال نستخدم محرّك الصوت الأصلي: WebView أندرويد لا يدعم speechSynthesis إطلاقاً.
const native = Capacitor.isNativePlatform()
let nativeVoices: AppVoice[] = []

export function speechSupported(): boolean {
  return typeof window !== 'undefined' && (native || 'speechSynthesis' in window)
}

const isArabic = (v: AppVoice) => v.lang.toLowerCase().startsWith('ar')
const isEnglish = (v: AppVoice) => v.lang.toLowerCase().startsWith('en')

/** أصوات النظام العربية أولاً ثم الباقي */
export function listVoices(): AppVoice[] {
  if (!speechSupported()) return []
  const all: AppVoice[] = native ? nativeVoices : window.speechSynthesis.getVoices()
  return [...all.filter(isArabic), ...all.filter(v => !isArabic(v))]
}

/** تنتظر تحميل الأصوات (بعض المتصفحات تحمّلها بشكل غير متزامن) */
export async function loadVoices(): Promise<AppVoice[]> {
  if (!speechSupported()) return []
  if (native) {
    // محرّك أندرويد يحتاج لحظات حتى يجهز بعد فتح التطبيق
    for (let i = 0; i < 5 && !nativeVoices.length; i++) {
      try { nativeVoices = (await TextToSpeech.getSupportedVoices()).voices } catch {}
      if (!nativeVoices.length) await new Promise(r => setTimeout(r, 400))
    }
    return listVoices()
  }
  const v = listVoices()
  if (v.length) return v
  return new Promise(resolve => {
    const done = () => {
      window.speechSynthesis.removeEventListener('voiceschanged', done)
      clearTimeout(timer)
      resolve(listVoices())
    }
    const timer = setTimeout(done, 1500)
    window.speechSynthesis.addEventListener('voiceschanged', done)
  })
}

export function pickVoice(): AppVoice | null {
  const voices = listVoices()
  const { voiceName } = getVoiceSettings()
  return voices.find(v => v.name === voiceName) || voices.find(isArabic) || null
}

function pickEnglishVoice(): AppVoice | null {
  const voices = listVoices().filter(isEnglish)
  return voices.find(v => /google|samantha|daniel|karen|moira|alex|natural/i.test(v.name)) || voices[0] || null
}

/** أندرويد بدون بيانات الصوت العربي: يفتح شاشة تنزيلها */
export const canInstallVoices = native && Capacitor.getPlatform() === 'android'
export const installVoices = () => TextToSpeech.openInstall().catch(() => {})

export interface SpeakOptions {
  rate?: number
  pitch?: number
  /** يُستدعى عند انتهاء القراءة طبيعياً فقط، لا عند إيقافها أو استبدالها بقراءة أخرى */
  onEnd?: () => void
}

// رقم القراءة الحالية: أي قراءة أقدم منه أُلغيت ويجب تجاهل نهايتها
let currentId = 0

export function stopSpeaking() {
  currentId++
  if (native) TextToSpeech.stop().catch(() => {})
  else if (speechSupported()) window.speechSynthesis.cancel()
}

function say(text: string, voice: AppVoice | null, fallbackLang: string, rate: number, pitch: number, onEnd?: () => void) {
  if (!speechSupported()) { onEnd?.(); return }
  const id = ++currentId
  const finish = () => { if (id === currentId) onEnd?.() }
  const lang = voice?.lang || fallbackLang

  if (native) {
    const index = voice ? nativeVoices.findIndex(v => v.name === voice.name) : -1
    TextToSpeech.speak({ text, lang, rate, pitch, category: 'playback', ...(index >= 0 ? { voice: index } : {}) }).then(finish, finish)
    return
  }
  window.speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  if (voice) u.voice = voice as SpeechSynthesisVoice
  u.lang = lang
  u.rate = rate
  u.pitch = pitch
  u.onend = finish
  u.onerror = finish
  window.speechSynthesis.speak(u)
}

export function speak(text: string, opts: SpeakOptions = {}) {
  const s = getVoiceSettings()
  say(text, pickVoice(), 'ar-SA', opts.rate ?? s.rate, opts.pitch ?? s.pitch, opts.onEnd)
}

/** قراءة نص إنجليزي بصوت إنجليزي من النظام */
export function speakEn(text: string, opts: SpeakOptions = {}) {
  const s = getVoiceSettings()
  say(text, pickEnglishVoice(), 'en-US', opts.rate ?? Math.min(s.rate, 0.95), opts.pitch ?? s.pitch, opts.onEnd)
}

// ── أصوات الحروف المرفوعة من الداشبورد ─────────────────────
export type LetterAudioMap = Record<string, string>

export function getLetterAudio(): LetterAudioMap {
  if (typeof window === 'undefined') return {}
  try { return JSON.parse(localStorage.getItem(LETTER_AUDIO_KEY) || '{}') } catch { return {} }
}

export function setLetterAudio(letterId: string, url: string | null) {
  const map = getLetterAudio()
  if (url) map[letterId] = url
  else delete map[letterId]
  localStorage.setItem(LETTER_AUDIO_KEY, JSON.stringify(map))
}

let currentAudio: HTMLAudioElement | null = null

/** يشغّل ملف صوت مرفوع إن وُجد، وإلا يقرأ النص آلياً */
export function playLetterSound(letterId: string, fallbackText: string, onEnd?: () => void) {
  const url = getLetterAudio()[letterId]
  if (currentAudio) { currentAudio.pause(); currentAudio = null }
  if (url) {
    stopSpeaking()
    currentAudio = new Audio(url)
    const audio = currentAudio
    // onerror وplay().catch يحدثان معاً عند فشل الملف، فنقرأ النص مرة واحدة فقط
    let failed = false
    const fallback = () => { if (!failed && currentAudio === audio) { failed = true; speak(fallbackText, { onEnd }) } }
    audio.onended = () => onEnd?.()
    audio.onerror = fallback
    audio.play().catch(fallback)
    return
  }
  speak(fallbackText, { onEnd })
}
