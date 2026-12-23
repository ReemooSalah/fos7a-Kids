import type { User as AuthUser } from '@supabase/supabase-js'
import { supabase } from './supabase'
import { merge, normalize, same, type Progress } from './progress'
import { clearProgress, getProfile, getSubscription, getUser, readProgress, setProgressListener, setSubscription, setUser, writeProgress, type ChildProfile } from './store'

/**
 * حساب الأم (بريد + رمز) وأطفالها، وحفظ تقدّم كل طفل في الحساب.
 * الشاشات تقرأ وتكتب في الجهاز دائماً (lib/store.ts) فيعمل التطبيق بدون إنترنت، وهذا الملف يزامن مع الحساب في الخلفية.
 */

export interface Child { id: string; nickname: string; age: number; avatar: string; interests: string[] }
export const MAX_CHILDREN = 4

const ACTIVE = 'fos7a_active_child', CHILDREN = 'fos7a_children', EXPIRED = 'fos7a_session_expired', DEVICE = 'fos7a_device', PROFILE = 'fos7a_child_profile'
const COLUMNS = 'id, nickname, age, avatar, interests'

// ما يعرفه الجهاز عن كل طفل: base آخر نسخة متفق عليها مع الحساب، stash تقدّم طفل ليس هو المستخدم الآن
interface Kid { base: Progress; stash?: Progress; pending?: { id: string; sent: Progress } }
const kidKey = (id: string) => `fos7a_kid_${id}`

function read<T>(key: string, fallback: T): T {
  try { const v = localStorage.getItem(key); return v ? (JSON.parse(v) as T) : fallback } catch { return fallback }
}
const save = (key: string, v: unknown) => localStorage.setItem(key, JSON.stringify(v))
const readKid = (id: string) => read<Kid>(kidKey(id), { base: normalize() })
const randomId = () => Math.random().toString(36).slice(2) + Date.now().toString(36)
function deviceId() {
  const id = localStorage.getItem(DEVICE) || randomId()
  localStorage.setItem(DEVICE, id)
  return id
}

export const getActiveChild = () => (typeof window === 'undefined' ? null : localStorage.getItem(ACTIVE))
export const cachedChildren = () => read<Child[]>(CHILDREN, [])
/** حساب حقيقي، وليس دخول النسخ القديمة الشكلي */
export const hasAccount = () => Boolean(supabase && (getUser()?.id.length ?? 0) === 36)
/** تقدّم على الجهاز من قبل الحسابات، غير مربوط بأي طفل */
export const hasUnclaimedProgress = () => !getActiveChild() && !same(readProgress(), normalize())

// عملية واحدة في كل مرة، حتى بين نافذتين في المتصفح
let queue: Promise<unknown> = Promise.resolve()
function exclusive<T>(fn: () => Promise<T>): Promise<T> {
  const run = () => (navigator.locks ? navigator.locks.request('fos7a-account', fn) as Promise<T> : fn())
  const next = queue.then(run, run)
  queue = next.catch(() => {})
  return next
}

// ── رسائل الأخطاء ─────────────────────────────────────────
function friendly(e: { message: string; code?: string; status?: number; name?: string }): Error {
  const code = e.code ?? ''
  if (code === 'over_email_send_rate_limit' || code === 'over_request_rate_limit' || e.status === 429) return new Error('محاولات كثيرة. انتظر قليلاً ثم حاول مرة أخرى')
  if (code === 'otp_expired') return new Error('الرمز غير صحيح أو انتهت مدته. تأكد منه أو اطلب رمزاً جديداً')
  if (code === 'email_address_invalid' || code === 'validation_failed') return new Error('البريد الإلكتروني غير صحيح')
  if (code === 'email_address_not_authorized') return new Error('خدمة البريد غير مكتملة الإعداد، فلا نستطيع الإرسال إلى هذا البريد بعد')
  if (/children_limit/.test(e.message)) return new Error(`يمكن إضافة ${MAX_CHILDREN} أطفال كحد أقصى`)
  if (/admin_account/.test(e.message)) return new Error('هذا حساب مشرفة لوحة التحكم، ولا يُحذف من التطبيق')
  if (/failed to fetch|network|load failed/i.test(e.message) || e.name === 'AuthRetryableFetchError') return new Error('تعذّر الاتصال. تأكد من الإنترنت ثم حاول مرة أخرى')
  return new Error('حدث خطأ غير متوقع. حاول مرة أخرى')
}
function client() {
  if (!supabase) throw new Error('الحسابات غير مربوطة في هذه النسخة')
  return supabase
}

// ── الدخول ────────────────────────────────────────────────
export async function sendCode(email: string) {
  const { error } = await client().auth.signInWithOtp({ email, options: { shouldCreateUser: true } })
  if (error) throw friendly(error)
}

/** يتحقق من الرمز ويعيد الشاشة التالية */
export async function verifyCode(email: string, token: string): Promise<string> {
  const { data, error } = await client().auth.verifyOtp({ email, token, type: 'email' })
  if (error) throw friendly(error)
  if (!data.user) throw friendly({ message: '' })
  return enter(data.user)
}

async function enter(u: AuthUser): Promise<string> {
  const prev = getUser()
  if (hasAccount() && prev!.id !== u.id) await exclusive(async () => { leaveDevice(); setSubscription(null) })
  setUser({ id: u.id, name: 'ولي الأمر', email: u.email ?? '', joinDate: u.created_at })
  localStorage.removeItem(EXPIRED)
  return chooseChild()
}

async function chooseChild(): Promise<string> {
  let children: Child[]
  try { children = await fetchChildren() } catch { return getActiveChild() ? '/home' : '/children' }
  if (getActiveChild()) { await settle(syncNow()); return '/home' }
  if (children.length === 0) return '/setup'
  if (children.length === 1 && !hasUnclaimedProgress()) { await activateChild(children[0]); return '/home' }
  return '/children'
}

/** أول شاشة عند فتح التطبيق. لا تنتظر الشبكة إن كان الدخول محفوظاً على الجهاز. */
export async function startRoute(): Promise<string> {
  if (!supabase) return !getUser() ? '/auth/login' : !getProfile() ? '/setup' : '/home'
  if (hasAccount() && !localStorage.getItem(EXPIRED)) return getActiveChild() ? '/home' : chooseChild()
  const { data } = await supabase.auth.getSession()
  return data.session ? enter(data.session.user) : '/auth/login'
}

/** ينقل تقدّم الطفل الحالي إلى جيبه ويفرغ الجهاز لحساب أو طفل آخر */
function stashActive() {
  const id = getActiveChild()
  if (id) save(kidKey(id), { ...readKid(id), stash: readProgress() })
  clearProgress()
  localStorage.removeItem(ACTIVE)
  localStorage.removeItem(PROFILE)
}
function leaveDevice() {
  stashActive()
  localStorage.removeItem(CHILDREN)
  localStorage.removeItem('fos7a_user')
}

async function endSession() {
  // بدون إنترنت لا يمسح Supabase الجلسة، فنمسحها بأنفسنا
  await supabase?.auth.signOut({ scope: 'local' }).catch(() => {})
  Object.keys(localStorage).filter(k => /^sb-.+-auth-token/.test(k)).forEach(k => localStorage.removeItem(k))
}

export async function signOutParent() {
  if (hasAccount()) {
    const ids = cachedChildren().map(c => c.id)
    // إن تعذّر الحفظ يبقى التقدّم على الجهاز ويُرفع عند دخول الحساب نفسه مرة أخرى
    const saved = await settle(syncNow())
    await exclusive(async () => { leaveDevice(); if (saved) ids.forEach(id => localStorage.removeItem(kidKey(id))) })
    await endSession()
  } else {
    localStorage.removeItem('fos7a_user')
    localStorage.removeItem(PROFILE)
  }
}

export async function deleteAccount() {
  const { error } = await client().rpc('delete_my_account')
  if (error) throw friendly(error)
  const ids = cachedChildren().map(c => c.id)
  await exclusive(async () => {
    leaveDevice()
    ids.forEach(id => localStorage.removeItem(kidKey(id)))
    if (getSubscription()) setSubscription(null)
  })
  await endSession()
}

// ── الأطفال ───────────────────────────────────────────────
const toProfile = (c: Child): ChildProfile => ({ avatar: c.avatar, childName: c.nickname, age: c.age, interests: c.interests })
const toRow = (p: ChildProfile) => ({ nickname: p.childName.trim(), age: p.age, avatar: p.avatar, interests: p.interests })

export async function fetchChildren(): Promise<Child[]> {
  const { data, error } = await client().from('children').select(COLUMNS).order('created_at')
  if (error) throw friendly(error)
  save(CHILDREN, data)
  const active = (data as Child[]).find(c => c.id === getActiveChild())
  if (active) save(PROFILE, toProfile(active))
  else if (getActiveChild()) await exclusive(async () => { const id = getActiveChild()!; stashActive(); localStorage.removeItem(kidKey(id)) }) // حُذف من جهاز آخر
  return data as Child[]
}

/** adopt: يضيف التقدّم القديم الموجود على الجهاز إلى هذا الطفل */
export async function activateChild(child: Child, adopt = false) {
  await exclusive(async () => {
    const orphan = !getActiveChild() && adopt ? readProgress() : null
    if (getActiveChild() !== child.id) {
      stashActive()
      const { stash, ...kid } = readKid(child.id)
      const own = stash ?? kid.base
      writeProgress(orphan ? merge(normalize(), orphan, own) : own)
      save(kidKey(child.id), kid)
      localStorage.setItem(ACTIVE, child.id)
    }
    save(PROFILE, toProfile(child))
  })
  await settle(syncNow())
}

export async function addChild(p: ChildProfile, adopt = false) {
  const { data, error } = await client().from('children').insert(toRow(p)).select(COLUMNS).single()
  if (error) throw friendly(error)
  save(CHILDREN, [...cachedChildren(), data])
  await activateChild(data as Child, adopt)
}

export async function updateChild(id: string, p: ChildProfile) {
  const { data, error } = await client().from('children').update(toRow(p)).eq('id', id).select(COLUMNS).single()
  if (error) throw friendly(error)
  save(CHILDREN, cachedChildren().map(c => (c.id === id ? data : c)))
  if (getActiveChild() === id) save(PROFILE, toProfile(data as Child))
}

export async function removeChild(id: string) {
  const { error } = await client().from('children').delete().eq('id', id)
  if (error) throw friendly(error)
  await exclusive(async () => { if (getActiveChild() === id) stashActive(); localStorage.removeItem(kidKey(id)) })
  save(CHILDREN, cachedChildren().filter(c => c.id !== id))
}

// ── المزامنة ──────────────────────────────────────────────
/** لا نوقف الشاشة على شبكة بطيئة. true إن اكتمل الحفظ. */
const settle = (p: Promise<unknown>, ms = 6000) =>
  Promise.race([p.then(() => true, () => false), new Promise<boolean>(r => setTimeout(() => r(false), ms))])

/** شبكة معلّقة لا يجوز أن تحجز المزامنة إلى الأبد */
function timeout(ms = 15000) {
  const c = new AbortController()
  setTimeout(() => c.abort(), ms)
  return c.signal
}

async function syncChild(id: string) {
  const db = client(), device = deviceId()
  const local = () => (getActiveChild() === id ? readProgress() : readKid(id).stash ?? readKid(id).base)
  // نكتب النتيجة مع ما كسبه الطفل أثناء انتظار الشبكة
  const commit = (sent: Progress, agreed: Progress) => {
    const now = merge(sent, local(), agreed)
    if (getActiveChild() === id) { writeProgress(now); save(kidKey(id), { base: agreed }) }
    else save(kidKey(id), { base: agreed, stash: now })
  }

  for (let attempt = 0; attempt < 5; attempt++) {
    const { data: row, error } = await db.from('child_progress').select('data, version, writes').eq('child_id', id).abortSignal(timeout()).maybeSingle()
    if (error) throw friendly(error)
    const kid = readKid(id)
    if (kid.pending) {
      // انقطع الرد على آخر حفظ: إن كان قد وصل فعلاً فلا نرسل نفس النجوم مرة ثانية
      if (row?.writes?.[device] === kid.pending.id) kid.base = kid.pending.sent
      delete kid.pending
      save(kidKey(id), kid)
    }
    const sent = local(), remote = normalize(row?.data), merged = merge(kid.base, sent, remote)
    if (same(merged, remote)) return commit(sent, remote)

    const writeId = randomId()
    save(kidKey(id), { ...kid, pending: { id: writeId, sent } })
    const next = { data: merged, version: (row?.version ?? 0) + 1, writes: { ...row?.writes, [device]: writeId } }
    const res = row
      ? await db.from('child_progress').update(next).eq('child_id', id).eq('version', row.version).select('version').abortSignal(timeout())
      : await db.from('child_progress').insert({ child_id: id, ...next }).select('version').abortSignal(timeout())
    if (res.error && res.error.code !== '23505') throw friendly(res.error)
    if (!res.error && res.data.length) return commit(sent, merged)
    // جهاز آخر حفظ قبلنا: نقرأ من جديد وندمج
  }
  throw new Error('تعذّر حفظ التقدّم')
}

export function syncNow(): Promise<void> {
  return exclusive(async () => {
    if (!hasAccount() || localStorage.getItem(EXPIRED)) return
    const active = getActiveChild()
    if (active) await syncChild(active)
    for (const c of cachedChildren()) {
      const kid = readKid(c.id)
      if (c.id !== active && kid.stash && !same(kid.stash, kid.base)) await syncChild(c.id)
    }
  })
}

/** يعمل طوال فتح التطبيق: يحفظ بعد كل تقدّم بثوانٍ، وعند إغلاق التطبيق أو رجوع الإنترنت */
export function startAccountSync(onChildGone: () => void): () => void {
  if (!supabase) return () => {}
  let timer: ReturnType<typeof setTimeout> | undefined
  const flush = () => { clearTimeout(timer); timer = undefined; syncNow().catch(() => {}) }
  setProgressListener(() => { if (!timer) timer = setTimeout(flush, 5000) })

  const refresh = async () => {
    if (!hasAccount() || !getActiveChild() || localStorage.getItem(EXPIRED)) return
    try { await fetchChildren() } catch { return }
    if (!getActiveChild()) onChildGone()
    else flush()
  }
  refresh()
  window.addEventListener('online', flush)
  const onVisible = () => (document.hidden ? flush() : refresh())
  document.addEventListener('visibilitychange', onVisible)

  // انتهت الجلسة من الخادم: لا نقاطع الطفل، ونطلب الدخول عند الفتح القادم
  const { data } = supabase.auth.onAuthStateChange(event => {
    if (event === 'SIGNED_OUT' && hasAccount()) localStorage.setItem(EXPIRED, '1')
  })
  return () => {
    clearTimeout(timer)
    setProgressListener(null)
    window.removeEventListener('online', flush)
    document.removeEventListener('visibilitychange', onVisible)
    data.subscription.unsubscribe()
  }
}
