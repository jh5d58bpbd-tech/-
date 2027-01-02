// 旅の地図。青い海に金の線、国の景色をそのまま浮かべる。行きたい国をさわると、ユキの灯りがそこへ動く
import { sound } from '@hito/core/audio'

const el = (t: string, c = '', x = '') => { const e = document.createElement(t); e.className = c; e.textContent = x; return e }
const E = import.meta.glob<string>('./kuni/*.webp', { eager: true, import: 'default', query: '?url' }), KAO = import.meta.glob<string>('./kao/{yuki,moku}.webp', { eager: true, import: 'default', query: '?url' })
/** 街、八つの国、塔。縦の画面と、横の画面の置き場所（百分率） */
const TATE: [number, number][] = [[50, 90], [17, 79], [52, 69], [84, 59], [52, 47], [17, 40], [33, 24], [67, 30], [85, 14], [50, 8]], YOKO: [number, number][] = [[8, 78], [15, 34], [30, 66], [37, 21], [50, 50], [55, 82], [69, 58], [66, 19], [83, 32], [89, 74]]
const line = (P: [number, number][]) => P.map(([x, y], i) => { if (!i) return `M${x} ${y}`; const [a, b] = P[i - 1], e = i % 2 ? 1 : -1; return `Q${(a + x) / 2 + (y - b) * 0.16 * e} ${(b + y) / 2 - (x - a) * 0.16 * e} ${x} ${y}` }).join('')
export type Kuni = { no: string; name: string; line: string; got: boolean[]; open: boolean; next: boolean; /** 前に歩いた国の、えらべる歩き方 */ walk?: [string, string, boolean][] }
/** えらぶまで待つ。返すのは、国の番号と歩き方。-1 は、街にのこる */
export const chizu = (a: Kuni[], here: number, ichi = false): Promise<[number, number]> => new Promise((ok) => {
  const b = document.querySelector<HTMLElement>('#map')!, sea = b.querySelector<HTMLElement>('div')!, inf = b.querySelector<HTMLElement>('aside')!; sea.replaceChildren(); const put = (e: HTMLElement, i: number) => { const t = TATE[i + 1], y = YOKO[i + 1]; e.style.setProperty('--tx', `${t[0]}%`); e.style.setProperty('--ty', `${t[1]}%`); e.style.setProperty('--yx', `${y[0]}%`); e.style.setProperty('--yy', `${y[1]}%`) }
  const reach = a.filter((o) => o.open).length; for (const [c, P] of [['tate', TATE], ['yoko', YOKO]] as const) { const w = document.createElement('span'); w.className = `michi ${c}`; w.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="saki" d="${line(P)}"/><path class="ima" d="${line(P.slice(0, reach + 1))}"/></svg>`; sea.append(w) }
  for (const [x, y, w, o] of [[92, 88, 3.4, 0.42], [6, 60, 2.6, 0.34], [96, 43, 2.8, 0.36], [8, 12, 3, 0.4], [52, 38, 2, 0.24]]) { const c = el('span', 'kumo'); for (const [k, v] of [['--x', `${x}%`], ['--y', `${y}%`], ['--w', w], ['--o', o]]) c.style.setProperty(String(k), String(v)); sea.append(c) }
  const home = el('span', 'machi'); home.style.backgroundImage = `url(${E['./kuni/9.webp']})`; put(home, -1); home.append(el('b', '', '灯りの街')); sea.append(home)
  const isle = a.map((o, i) => { const q = el('button', `isle k${i}`) as HTMLButtonElement, p = el('i'); q.type = 'button'; q.disabled = !o.open; put(q, i); p.style.backgroundImage = `url(${E[`./kuni/${i}.webp`]})`; if (o.next) q.classList.add('next'); if (o.got.every(Boolean) && o.got.length) q.classList.add('done'); q.append(p, el('b', '', o.open ? o.name.split(' ').pop()! : '？')); q.setAttribute('aria-label', o.open ? `${o.no} ${o.name}` : '霧のむこう。まだ、道が見えない'); q.onclick = () => { if (now === i) document.querySelector<HTMLElement>('#map .yuku')?.focus(); else pick(i, true) }; sea.append(q); return q })
  // 国境の分け合い市。一つめの国を終えると、街のとなりに浮かぶ
  if (ichi) { const q = el('button', 'ichiba') as HTMLButtonElement; q.type = 'button'; q.style.cssText = '--tx:84%;--ty:81%;--yx:21%;--yy:84%'; q.append(el('i'), el('b', '', '分け合い市')); q.setAttribute('aria-label', '国境の分け合い市に 寄る'); q.onclick = () => { if (gone) return; gone = true; sound.play('seal'); b.hidden = true; ok([-2, -1]) }; sea.append(q) }
  const hito = el('span', 'hito'); for (const k of ['yuki', 'moku']) { const m = document.createElement('img'); m.src = KAO[`./kao/${k}.webp`]; m.alt = ''; hito.append(m) } put(hito, here); sea.append(hito)
  let now = -9, gone = false; const end = (i: number, v: number) => { if (gone) return; gone = true; if (i < 0) { sound.play('ui'); b.hidden = true; ok([-1, -1]); return } sound.play('seal'); b.classList.add('deru'); isle[i].classList.add('iku'); setTimeout(() => { b.hidden = true; b.classList.remove('deru'); ok([i, v]) }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 520) }
  const pick = (i: number, by = false) => {
    now = i; const o = a[i]; isle.forEach((q, k) => { q.classList.toggle('on', k === i); q.setAttribute('aria-pressed', String(k === i)) }); requestAnimationFrame(() => put(hito, i)); if (by) { sound.play('ui'); sound.chime(i % 7) }
    const n = o.got.filter(Boolean).length, s = el('u-'); s.className = 'omoi'; for (const g of o.got) s.append(el('u', g ? 'on' : '')); s.setAttribute('role', 'img'); s.setAttribute('aria-label', `集めた思い出 ${n}、全部で3`)
    const go = o.walk ? o.walk.map(([t, d, was], k) => { const q = el('button', 'yuku'); q.append(el('b', '', t + (was ? '　歩いた' : '')), el('span', '', d)); q.onclick = () => end(i, k); return q }) : [(() => { const q = el('button', 'yuku tabi', 'この国へ 旅に出る'); q.onclick = () => end(i, -1); return q })()]; for (const q of go) (q as HTMLButtonElement).type = 'button'
    inf.replaceChildren(el('small', '', o.no), el('h3', '', o.name), ...(o.got.length ? [s] : []), el('p', '', o.line), ...go); inf.classList.toggle('mitsu', !!o.walk); if (by) inf.animate([{ opacity: 0, translate: '0 .5rem' }, { opacity: 1, translate: '0 0' }], 220)
  }
  b.querySelector<HTMLButtonElement>('.no')!.onclick = () => end(-1, -1); b.hidden = false; const first = Math.max(0, a.findIndex((o) => o.next)); pick(a.some((o) => o.next) ? first : a.length - 1); isle[now].focus({ preventScroll: true })
})
