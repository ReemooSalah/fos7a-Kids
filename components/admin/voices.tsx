'use client'

import { useCallback, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { errText } from './ctx'
import { Btn, inputCls } from './ui'

export interface Voice { id: string; name: string; category: string; meta: string; preview: string }
export type HttpError = Error & { status?: number }

async function api(path: string, body?: unknown) {
  // الرمز يتجدد كل ساعة، فنقرؤه وقت الطلب
  const token = (await supabase?.auth.getSession())?.data.session?.access_token
  const r = await fetch(path, { method: body ? 'POST' : 'GET', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) { const e: HttpError = new Error([j.error || 'تعذّر الاتصال بالخادم', j.detail?.slice(0, 120)].filter(Boolean).join(' — ')); e.status = r.status; throw e }
  return j
}

export const generateVoice = async (text: string, voiceId: string, contentId: string): Promise<string> => (await api('/api/tts', { text, voiceId, contentId })).url

let cache: Voice[] = []
export function useVoices() {
  const [list, setList] = useState<Voice[]>(cache)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const load = useCallback(async () => {
    setBusy(true); setError('')
    try { cache = (await api('/api/voices')).voices; setList(cache); if (!cache.length) setError('لا توجد أصوات في حسابك في ElevenLabs') } catch (e) { setError(errText(e)) }
    setBusy(false)
  }, [])
  return { list, error, busy, load }
}

export function VoiceSelect({ voices, value, onChange }: { voices: ReturnType<typeof useVoices>; value: string; onChange: (id: string) => void }) {
  const preview = voices.list.find(v => v.id === value)?.preview
  return (
    <div className="space-y-2">
      {voices.list.length === 0 ? <Btn small busy={voices.busy} onClick={voices.load}>عرض أصواتي من ElevenLabs</Btn> : (
        <select aria-label="الصوت" value={value} onChange={e => onChange(e.target.value)} className={inputCls}>
          <option value="">اختاري الصوت</option>
          {voices.list.map(v => <option key={v.id} value={v.id}>{v.name}{v.meta ? ` (${v.meta})` : ''}</option>)}
        </select>
      )}
      {preview && <audio controls src={preview} className="w-full h-9" />}
      {voices.error && <p className="text-[13px] font-medium text-[#B3263F]">{voices.error}</p>}
    </div>
  )
}
