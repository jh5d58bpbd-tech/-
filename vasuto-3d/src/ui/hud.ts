import { Vector3 } from 'three'
import type { Camera } from 'three'
import type { Enemy } from '../game/enemy'

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const petal = (n: number, r0: number, r1: number, w: number) => Array.from({ length: n }, (_, i) => `<path style="transform:rotate(${(i * 360) / n}deg)" d="M0 ${-r0}C${w} ${-(r0 + (r1 - r0) * 0.35)} ${w * 0.9} ${-(r0 + (r1 - r0) * 0.75)} 0 ${-r1}C${-w * 0.9} ${-(r0 + (r1 - r0) * 0.75)} ${-w} ${-(r0 + (r1 - r0) * 0.35)} 0 ${-r0}Z"/>`).join('')

/** 画面の表示。体力は十の灯り、満灯は八枚の花びらで見せる */
export class Hud {
  private hp = $('#hp'); private ki = $('#ki'); private foes: HTMLElement[] = []; private v = new Vector3(); private last = ''; private noteT = 0; private gauge: HTMLElement[][] = []; private kiN = -1; private hpN = -1
  constructor() { this.hp.innerHTML = Array.from({ length: 10 }, () => '<i><b></b></i>').join(''); const k = `<svg viewBox="-50 -50 100 100"><g>${petal(8, 14, 44, 11)}</g><circle r="8"/></svg>`; this.ki.innerHTML = k; $('#bSpecial').insertAdjacentHTML('afterbegin', k); const paw = '<svg viewBox="-20 -20 40 40"><path d="M0 -1C6 -1 11 5 10 10C9 15 4 12 0 12C-4 12 -9 15 -10 10C-11 5 -6 -1 0 -1Z"/><circle cx="-12" cy="-3" r="3.6"/><circle cx="-5" cy="-10" r="4"/><circle cx="5" cy="-10" r="4"/><circle cx="12" cy="-3" r="3.6"/></svg>'; for (const s of ['#pal', '#bPal']) $(s).insertAdjacentHTML('afterbegin', paw) }
  screen(n: string) { document.body.dataset.s = n }
  stats(hp: number, ki: number) {
    const h = Math.ceil(hp); if (h !== this.hpN) { this.hp.querySelectorAll<HTMLElement>('b').forEach((e, i) => { e.style.transform = `scaleY(${Math.min(1, Math.max(0, (h - i * 10) / 10))})`; (e.parentElement as HTMLElement).classList.toggle('out', h <= i * 10) }); this.hp.classList.toggle('low', h <= 30); this.hp.setAttribute('aria-valuenow', String(h)); if (h < this.hpN) { this.hp.classList.remove('shake'); void this.hp.offsetWidth; this.hp.classList.add('shake') } if (this.hpN > h && this.hpN >= 0) this.ouch(this.hpN - h); $('#hpN').textContent = String(h); this.hpN = h }
    const n = Math.floor((ki / 100) * 8 + 1e-6); if (n !== this.kiN) { document.querySelectorAll('#ki,#bSpecial').forEach((s) => { s.querySelectorAll('path').forEach((p, i) => p.classList.toggle('on', i < n)); s.classList.toggle('full', n >= 8) }); this.kiN = n }
  }
  /** 受けた痛み。画面のふちの赤みと、減った数で知らせる */
  private ouch(n: number) { const e = $('#ouch'), v = $('#hurt'); e.textContent = `−${n}`; for (const q of [e, v]) { q.classList.remove('on'); void q.offsetWidth; q.classList.add('on') } }
  /** はじめから遊ぶとき、前の回の文字や敵の名を残さない */
  wipe() { clearTimeout(this.noteT); for (const s of ['#note', '#memory', '#area', '#shout', '#ouch', '#hurt']) { const e = $(s); e.classList.remove('on'); e.textContent = '' } this.tip(''); this.arrow(null); this.mark(null, 0); this.last = ''; this.hpN = -1; this.foes.forEach((e) => { e.style.display = 'none' }); $('#feed').textContent = '' }
  private markN = ''
  /** いちばん近い思いの場所。画面の中にあれば、その真上に印と距離を出す */
  mark(p: Vector3 | null, d: number, cam?: Camera) { const e = $('#mark'); if (!p || !cam) { e.style.display = 'none'; return } const v = this.v.set(p.x, p.y + 3.1, p.z).project(cam), on = v.z < 1 && Math.abs(v.x) < 0.94 && Math.abs(v.y) < 0.8; e.style.display = on ? '' : 'none'; if (!on) return; e.style.transform = `translate(${((v.x + 1) / 2) * innerWidth}px,${((1 - v.y) / 2) * innerHeight}px) translate(-50%,-100%)`; const t = `${Math.round(d)}m`; if (t !== this.markN) e.querySelector('span')!.textContent = this.markN = t }
  tale(t: string) { const p = $('#tale p'), c = $('#tale .cut'); for (const q of [p, c]) { q.classList.remove('on'); void q.offsetWidth; q.classList.add('on') } p.textContent = t }
  private palN = -1
  /** 犬の遠吠えが、あとどれだけで使えるか */
  pal(k: number) { const n = Math.round(k * 40); if (n === this.palN) return; this.palN = n; document.querySelectorAll<HTMLElement>('#pal,#bPal').forEach((e) => { e.style.setProperty('--k', `${n * 9}deg`); e.classList.toggle('full', n >= 40) }) }
  bars(list: Enemy[], cam: Camera, w: number, h: number) {
    list.forEach((e, i) => { const d = (this.foes[i] ??= (() => { const q = document.createElement('div'); q.className = 'foe'; q.innerHTML = '<span></span><i><u></u><b></b></i>'; q.querySelector('span')!.textContent = e.mind.name; $('#foes').append(q); this.gauge.push([q.querySelector('b')!, q.querySelector('u')!]); return q })()); this.v.set(e.pos.x, e.pos.y + 2.75, e.pos.z).project(cam); const on = e.fighting && this.v.z < 1 && Math.abs(this.v.x) < 1.05 && Math.abs(this.v.y) < 1.1; d.style.display = on ? '' : 'none'; if (!on) return; d.style.transform = `translate(${((this.v.x + 1) / 2) * w}px,${((1 - this.v.y) / 2) * h}px) translate(-50%,-100%)`; const k = Math.max(0, e.hp / e.max); this.gauge[i][0].style.transform = this.gauge[i][1].style.transform = `scaleX(${k})`; d.classList.toggle('stun', e.state === 'stun') })
  }
  /** 行き先の向き。null で隠す */
  arrow(a: number | null) { const e = $('#way'); e.classList.toggle('on', a !== null); if (a !== null) e.style.transform = `rotate(${Math.round((Math.PI - a) * 57.3)}deg)` }
  /** ほどけた思いが残す、ひと言 */
  memory(n: string, l: string, wait = 0) { const e = $('#memory'); e.style.animationDelay = `${wait}s`; e.innerHTML = `<i>${n}</i><b>${l}</b>`; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on') }
  goal(t: string, s: string) { const k = t + s; if (k === this.last) return; this.last = k; $('#goal b').textContent = t; $('#goal span').textContent = s; const g = $('#goal'); g.classList.remove('new'); void g.offsetWidth; g.classList.add('new') }
  note(t: string, ms = 900) { const n = $('#note'); n.textContent = t; n.classList.remove('on'); void n.offsetWidth; n.classList.add('on'); clearTimeout(this.noteT); this.noteT = window.setTimeout(() => n.classList.remove('on'), ms) }
  tip(t: string) { const e = $('#tip'); if (e.textContent !== t) e.textContent = t; e.classList.toggle('on', !!t) }
  shout(a: string, b: string) { $('#area').classList.remove('on'); const e = $('#shout'); e.innerHTML = `<b>${a}</b><i>${b}</i>`; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on') }
  area(n: string, r: string) { const e = $('#area'); e.innerHTML = `<b>${n}</b><i>${r}</i>`; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on') }
  greet(a: string, b: string) { $('#meet h2').textContent = a; $('#meet p').textContent = b }
  met(t: string) { $('#rNew').textContent = t }
  result(time: number, hurt: number) { const m = Math.floor(time / 60), s = Math.floor(time % 60); $('#rTime').textContent = `${m}分${String(s).padStart(2, '0')}秒`; $('#rHurt').textContent = hurt ? `${hurt}` : 'なし'; $('#rRank').textContent = hurt < 30 ? '月' : hurt < 90 ? '星' : '灯' }
}
