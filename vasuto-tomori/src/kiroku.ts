import { sound } from '@hito/core/audio'
/** 旅のきろく。三つの所に残す：この端末／見ている人だけが読める置き場（Claude にサインインしている時）／うつして持ち運べる「しるし」。
 *  端末の中の保存は、アプリの枠の中では消えることがあるので、ひとつに頼らない。名前や会話は入れない。旅の進みだけ */
const KEY = 'vasuto-tomori-2', MAE = 'vasuto-tomori-2-mae'
export type Moto = { t?: number; seen?: boolean; yume?: boolean }
type Snap = { exists: boolean; data(): Record<string, unknown> | undefined; metadata?: { fromCache?: boolean } }
type Doc = { get(): Promise<Snap>; set(v: Record<string, unknown>): Promise<void> }
type Claude = { use(n: string): Promise<unknown> }
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))
const read = (k: string): Moto | null => { try { return JSON.parse(localStorage.getItem(k) ?? 'null') as Moto | null } catch { return null } }
const write = (k: string, v: Moto) => { try { localStorage.setItem(k, JSON.stringify(v)); return true } catch { return false } }
const susunda = (v: Moto | null) => !!v && (!!v.seen || !!v.yume)

/** 本人だけの置き場。doc が null の間は、読めていないので、書かない（前の旅を、消さないため） */
let ima: Doc | null = null, mae: Doc | null = null, busy = false, next: Moto | null = null, last = '', timer = 0, ok = { here: true, kumo: false }
let before: Moto | null = read(MAE)
const body = (v: Moto) => ({ v: 1, t: v.t ?? 0, s: JSON.stringify(v) })
const nakami = (q: Snap): Moto | null => { const d = q.exists ? q.data() : undefined; if (typeof d?.s !== 'string') return null; try { return JSON.parse(d.s) as Moto } catch { return null } }
const flush = async () => {
  clearTimeout(timer); if (busy || !ima || !next) return; busy = true
  while (next && ima) { const v: Moto = next, k = JSON.stringify({ ...v, t: 0 }); next = null; if (k === last) continue
    for (let i = 0; i < 2; i++) try { await ima!.set(body(v)); last = k; ok.kumo = true; break } catch (e) { ok.kumo = false; if (!i && ['unavailable', 'resource_exhausted'].includes((e as { code?: string }).code ?? '')) await wait(2500); else { ima = null; break } } }
  busy = false
}
/** しまう。続けて呼ばれても、置き場へは、まとめて一度。中身が変わらない時は、時刻も変えない（古い端末の旅が、新しい旅より先に立たないため） */
let prev = ''
export const hajime = (v: Moto) => { prev = JSON.stringify({ ...v, t: 0 }) }
export const simau = (v: Moto, now = false) => { const k = JSON.stringify({ ...v, t: 0 }); if (k !== prev || !v.t) { prev = k; v.t = Date.now() } ok.here = write(KEY, v); next = JSON.parse(JSON.stringify(v)) as Moto; clearTimeout(timer); if (now) void flush(); else timer = window.setTimeout(() => void flush(), 700) }
/** ひとつ前の旅を、別にとっておく */
export const totteoku = (v: Moto | null) => { if (!susunda(v)) return; before = JSON.parse(JSON.stringify(v)) as Moto; write(MAE, before); void mae?.set(body(before)).catch(() => {}) }
export const hitotumae = () => before
/** 置き場をひらいて、前の旅を読む。無ければ null。答えが無い時は、書きもしない */
export const sagasu = async (): Promise<Moto | null> => {
  const c = (window as { claude?: Claude }).claude; if (!c?.use) return null
  try {
    const [db, user] = (await Promise.all([c.use('db'), c.use('user')])) as [{ doc(p: string): Doc } | null, { id(): Promise<string | null> } | null], id = db && user ? await user.id() : null; if (!db || !id) return null
    const a = db.doc(`data/users/${id}/ima`), b = db.doc(`data/users/${id}/mae`); let q: Snap | null = null
    for (let i = 0; i < 3; i++) { try { q = await a.get(); if (q.exists || !q.metadata?.fromCache) break; q = null } catch { q = null } await wait(1500) } if (!q) return null
    const v = nakami(q); mae = b; if (!before) before = await b.get().then(nakami, () => null); ima = a; ok.kumo = !!v; if (v) last = JSON.stringify({ ...v, t: 0 }); void flush(); return v
  } catch { return null }
}

// ---- しるし。旅の進みを、そのまま文字にしたもの。送信はしない
const HEAD = 'VASUTO-TABI.', sum = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36) }
const through = async (b: Uint8Array, s: ReadableWritablePair<Uint8Array, BufferSource>, max = 2e5) => { const r = new Blob([b as BlobPart]).stream().pipeThrough(s).getReader(), a: Uint8Array[] = []; let n = 0; for (;;) { const { done, value } = await r.read(); if (done) break; a.push(value); if ((n += value.length) > max) throw Error('長すぎる') } const o = new Uint8Array(n); n = 0; for (const x of a) { o.set(x, n); n += x.length } return o }
export const utusu = async (v: Moto) => { let b = new TextEncoder().encode(JSON.stringify(v)), m = 'J'; try { b = (await through(b, new CompressionStream('deflate-raw') as ReadableWritablePair<Uint8Array, BufferSource>)) as typeof b; m = 'Z' } catch { /* 縮めずに */ } const s = btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); return `${HEAD}${m}.${sum(s)}.${s}` }
export const yomu = async (q: string): Promise<unknown> => { const m = q.replace(/\s/g, '').match(/VASUTO-TABI\.([JZ])\.([0-9a-z]+)\.([\w-]{8,60000})/); if (!m || sum(m[3]) !== m[2]) return null; try { let b = Uint8Array.from(atob(m[3].replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)); if (m[1] === 'Z') b = (await through(b, new DecompressionStream('deflate-raw') as ReadableWritablePair<Uint8Array, BufferSource>)) as typeof b; return JSON.parse(new TextDecoder().decode(b)) } catch { return null } }

// ---- 画面
type G = { save: Moto; state: string; shirusu(): boolean; torikae(v: unknown): boolean }
const $ = <T extends HTMLElement>(q: string) => document.querySelector<T>(q)!
let fade = 0
/** 「きろくしました」の、小さな知らせ */
export const sirase = () => { const e = $('#shirusi'); e.classList.add('on'); clearTimeout(fade); fade = window.setTimeout(() => e.classList.remove('on'), 1700) }
const itu = (t: number) => (t ? new Date(t).toLocaleString('ja-JP', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '')
export function kiroku(g: G) {
  const b = $('#kiroku'), p = b.querySelector('p')!, t = b.querySelector('textarea')!, B = (q: string) => b.querySelector<HTMLButtonElement>(q)!, now = B('.now'), copy = B('.copy'), use = B('.use'), back = B('.back'), no = B('.no'), free = () => g.state === 'title' || g.state === 'play'
  const basho = () => (ok.here && ok.kumo ? 'この端末と、あなただけが読める置き場に、自動で残しています。' : ok.kumo ? 'あなただけが読める置き場に、自動で残しています。' : ok.here ? 'この端末に、自動で残しています。アプリによっては消えることがあるので、「しるし」もうつしておくと安心です。' : 'この端末には残せません。「しるし」をうつして、とっておいてください。')
  const some = susunda(g.save), say = (s: string) => (p.textContent = s); t.value = ''; now.hidden = g.state !== 'play'; copy.disabled = !some; const m = before; back.hidden = !m || !susunda(m); back.textContent = `ひとつ前の旅にもどす　${itu(m?.t ?? 0)}`; say(basho() + (g.save.t ? `　さいごは ${itu(g.save.t)}。` : '')); b.hidden = false; no.focus({ preventScroll: true })
  return new Promise<void>((done) => {
    const end = () => { removeEventListener('keydown', esc, true); for (const q of [now, copy, use, back, no]) q.onclick = null; b.hidden = true; sound.play('ui'); done() }, esc = (e: KeyboardEvent) => { if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); end() } else if (e.target === t) e.stopPropagation() }; addEventListener('keydown', esc, true)
    const ireru = (v: unknown, bad: string) => { if (!free()) return say('いまは、場面のとちゅうです。歩ける時に、もう一度。'); const old = JSON.parse(JSON.stringify(g.save)) as Moto; if (!g.torikae(v)) return say(bad); totteoku(old); simau(g.save, true); end() }
    now.onclick = () => { const q = g.shirusu(); void flush(); sound.play('memory'); say(q ? 'きろくしました。つづきは、この場所から始まります。' : 'きろくしました。つづきは、さいごに着いた所か、戦いを終えた所から始まります。') }
    copy.onclick = async () => { g.shirusu(); const c = await utusu(g.save); t.value = c; try { await navigator.clipboard.writeText(c); say('しるしを、うつしました。メモなどに、はっておいてください。') } catch { t.select(); say(document.execCommand('copy') ? 'しるしを、うつしました。メモなどに、はっておいてください。' : '下の文字を長押しして、ぜんぶ選んで、コピーしてください。') } }
    use.onclick = async () => { const s = t.value.trim(); if (!s) { t.focus(); return say('下のわくに、とっておいたしるしを、はってください。') } const v = await yomu(s); if (!v) return say('しるしが、とちゅうで切れているようです。はじめから終わりまで、うつしてください。'); ireru(v, 'このしるしは、読めませんでした。') }
    back.onclick = () => ireru(m, 'ひとつ前の旅は、読めませんでした。'); no.onclick = end
  })
}
