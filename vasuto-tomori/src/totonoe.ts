import { sound } from '@hito/core/audio'
/** 遊ぶ人にあわせて整える。音、ゆれ、文字の大きさ、光のまぶしさ、手のひらのふるえ */
const KEY = 'vasuto-tomori-totonoe'
type T = { music: number; se: number; yure: number; moji: number; hikari: number; te: number }
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const base: T = { music: 2, se: 2, yure: calm ? 0 : 2, moji: 0, hikari: calm ? 1 : 0, te: 1 }
const read = (): T => { const v = { ...base }; try { const s = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<T>; for (const k in ROWS) { const q = s[k as keyof T]; if (typeof q === 'number' && ROWS[k as keyof T][1][q]) v[k as keyof T] = q } } catch { /* はじめの値で */ } return v }
export const ROWS: Record<keyof T, [string, string[]]> = { music: ['曲', ['なし', '小', '中', '大']], se: ['音', ['なし', '小', '中', '大']], yure: ['画面のゆれ', ['なし', '弱い', 'ふつう']], moji: ['文字', ['ふつう', '大きい', 'もっと']], hikari: ['強い光', ['ふつう', 'やわらかい']], te: ['手のふるえ', ['なし', 'あり']] }
export const TOTONOE: T = read()
const LV = [0, 0.4, 0.75, 1]
export const settle = () => { const s = TOTONOE, r = document.documentElement; sound.level([0, 0.4, 0.7, 0.95][s.music], [0, 0.45, 0.8, 1][s.se]); r.style.setProperty('--moji', String([1, 1.18, 1.36][s.moji])); r.classList.toggle('yawaraka', !!s.hikari) }
/** ゆれの強さ */
export const yure = () => [0, LV[1], 1][TOTONOE.yure]
/** 手のひらのふるえ。使えない端末では、何もしない */
export const furue = (ms: number) => { if (TOTONOE.te && document.body.classList.contains('touch')) try { navigator.vibrate?.(ms) } catch { /* 続ける */ } }
/** 開いて、閉じるまで待つ。えらんだ物を返す */
export function totonoe(photo: boolean) {
  const b = document.querySelector<HTMLElement>('#tune-in')!, l = b.querySelector('div')!; l.replaceChildren(); b.hidden = false
  for (const k of Object.keys(ROWS) as (keyof T)[]) {
    if (k === 'te' && !('vibrate' in navigator && document.body.classList.contains('touch'))) continue
    const [name, opt] = ROWS[k], f = document.createElement('fieldset'), g = document.createElement('legend'); g.textContent = name; f.append(g)
    opt.forEach((o, i) => { const q = document.createElement('button'); q.type = 'button'; q.textContent = o; q.setAttribute('aria-pressed', String(TOTONOE[k] === i)); q.onclick = () => { TOTONOE[k] = i; try { localStorage.setItem(KEY, JSON.stringify(TOTONOE)) } catch { /* 覚えられなくてもよい */ } settle(); f.querySelectorAll('button').forEach((e, j) => e.setAttribute('aria-pressed', String(i === j))); sound.play('ui'); if (k === 'te' && i) furue(40) }; f.append(q) }); l.append(f)
  }
  const p = b.querySelector<HTMLButtonElement>('.ok')!, n = b.querySelector<HTMLButtonElement>('.no')!; p.hidden = !photo; n.focus({ preventScroll: true })
  return new Promise<'' | 'photo' | 'kiroku'>((r) => { const end = (v: '' | 'photo' | 'kiroku') => { removeEventListener('keydown', esc, true); b.hidden = true; sound.play('ui'); r(v) }, esc = (e: KeyboardEvent) => { if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); end('') } }; addEventListener('keydown', esc, true); p.onclick = () => end('photo'); b.querySelector<HTMLButtonElement>('.log')!.onclick = () => end('kiroku'); n.onclick = () => end('') })
}
