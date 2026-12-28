import { sound } from '@hito/core/audio'
const $ = <T extends HTMLElement = HTMLElement>(q: string) => document.querySelector<T>(q)!
const el = (t: string, c = '', x = '') => { const e = document.createElement(t); e.className = c; e.textContent = x; return e }
/** 画面の文字とボタン */
export class UI {
  act = $('#act'); wave = $('#wave'); dark = $('#dark'); dog = $('#dog'); private sayN = 0; private last = ''
  hud(on: boolean) { document.body.classList.toggle('play', on) }
  title(seen: boolean, go: () => void, anew: () => void) { const t = $('#title'), a = $<HTMLButtonElement>('#go'), b = $<HTMLButtonElement>('#anew'); t.hidden = false; a.textContent = seen ? 'つづきから' : 'はじめる'; b.hidden = !seen; a.onclick = go; b.onclick = () => { if (b.dataset.sure) { delete b.dataset.sure; b.textContent = 'はじめから'; anew() } else { b.dataset.sure = '1'; b.textContent = 'いまの灯りは消えます。もう一度おすと、はじめから' } } }
  closeTitle() { $('#title').hidden = true }
  /** 一文ずつ。押すと次へ */
  private step(show: (s: string) => void, a: string[]) { return new Promise<void>((done) => { let i = 0, at = performance.now(); const next = () => { if (performance.now() - at < 250) return; at = performance.now(); if (++i < a.length) { show(a[i]); sound.play('ui') } else { removeEventListener('pointerup', next); removeEventListener('keydown', key); done() } }, key = (e: KeyboardEvent) => { if (['Enter', 'Space', 'KeyE', 'KeyJ'].includes(e.code) && !e.repeat) { e.preventDefault(); next() } }; show(a[0]); addEventListener('pointerup', next); addEventListener('keydown', key) }) }
  async lines(a: string[]) { const b = $('#lines'), p = $('#lines p'); b.hidden = false; await this.step((s) => { p.textContent = s; p.getAnimations().forEach((q) => q.cancel()); p.animate([{ opacity: 0 }, { opacity: 1 }], 900) }, a); b.hidden = true }
  async talk(name: string, a: string[]) { const b = $('#talk'); $('#say').hidden = true; b.hidden = false; $('#talk b').textContent = name; await this.step((s) => { $('#talk p').textContent = s }, a); b.hidden = true }
  choose(a: [string, string][]) { const b = $('#pick'); b.replaceChildren(); b.hidden = false; return new Promise<number>((done) => a.forEach(([t, d], i) => { const q = el('button') as HTMLButtonElement; q.type = 'button'; q.append(el('b', '', t), el('span', '', d)); q.onclick = () => { b.hidden = true; sound.play('ui'); setTimeout(() => done(i), 60) }; b.append(q); if (!i) q.focus({ preventScroll: true }) })) }
  map(a: { name: string; line: string; got: boolean[]; kind: string | null }[], f: (i: number) => void) { const b = $('#map'), l = $('#map div'); l.replaceChildren(); b.hidden = false; const end = (i: number) => { b.hidden = true; sound.play('ui'); f(i) }; a.forEach((o, i) => { const q = el('button', `k${i}`) as HTMLButtonElement, n = o.got.filter(Boolean).length; q.type = 'button'; q.append(el('b', '', o.name), el('span', '', o.line)); const s = el('i'); for (let k = 0; k < 3; k++) s.append(el('u', o.got[k] ? 'on' : '')); s.setAttribute('aria-label', `集めた灯り ${n}、全部で3`); s.setAttribute('role', 'img'); q.append(s); q.onclick = () => end(i); l.append(q) }); $<HTMLButtonElement>('#map .no').onclick = () => end(-1); (l.firstElementChild as HTMLElement).focus({ preventScroll: true }) }
  name(t: string) { const e = $('#name'); e.textContent = t; e.getAnimations().forEach((a) => a.cancel()); e.animate([{ opacity: 0, letterSpacing: '.5em' }, { opacity: 1, letterSpacing: '.3em', offset: 0.25 }, { opacity: 1, letterSpacing: '.28em', offset: 0.75 }, { opacity: 0, letterSpacing: '.26em' }], { duration: 4200, easing: 'ease-out' }) }
  say(_: string, t: string, s = 4) { const e = $('#say'), n = ++this.sayN; e.textContent = t; e.hidden = false; setTimeout(() => { if (n === this.sayN) e.hidden = true }, s * 1000) }
  goal(t: string) { $('#goal').textContent = t }
  lamps(lit: number, hold: number) { const e = $('#lamps'); e.replaceChildren(); for (let i = 0; i < 12; i++) e.append(el('u', i < lit ? 'on' : i < lit + hold ? 'hold' : '')); e.setAttribute('aria-label', `街の灯り ${lit}、手もとの灯り ${hold}、全部で12`) }
  action(t: string | null) { if (t === this.last) return; this.last = t ?? ''; this.act.hidden = !t; if (t) this.act.textContent = t }
  dogReady(r: boolean, w: boolean, both = false) { this.dog.classList.toggle('wait', !r && !w); this.dog.classList.toggle('both', both && !w); const t = w ? 'おいで' : both ? 'ふたり' : 'モク'; if (this.dog.textContent !== t) this.dog.textContent = t }
  flash() { $('#hurt').animate([{ opacity: 0.8 }, { opacity: 0 }], 600) }
}
