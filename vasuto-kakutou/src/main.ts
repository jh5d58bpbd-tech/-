import './style.css'
import { sound } from '@hito/core/audio'
import { USU } from '@hito/actors/people'
import { KATA } from './kata.ts'
import { FULL, hajimeru, susumeru } from './tatakai.ts'
import type { Ba } from './tatakai.ts'
import { Aite } from './aite.ts'
import { BASHO, Butai } from './butai.ts'
import { Nyuryoku } from './te.ts'
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!, load = $('#load'), menu = $('#menu'), hud = $('#hud'), say = $('#say')
if (matchMedia('(pointer: coarse)').matches) { document.body.classList.add('touch'); const u = import.meta.glob<string>('../../vasuto-tomori/src/usu/*.webp', { eager: true, import: 'default', query: '?url' }); USU.pics = Object.fromEntries(Object.entries(u).map(([k, v]) => [k.split('/').pop()!.slice(0, -5), v])) }
const MODE = ['ひとりで・やさしい', 'ひとりで・ふつう', 'ひとりで・つよい', 'ふたりで'], sel = { p0: 0, p1: 1, st: 0, mo: 0 }
let b: Ba | null = null, ai: Aite | null = null, sayT = 0; const te = new Nyuryoku(), bu = new Butai($<HTMLCanvasElement>('#view'))
const row = (id: keyof typeof sel, names: string[], f?: () => unknown) => { const r = $(`#${id}`); r.replaceChildren(...names.map((n, i) => { const q = document.createElement('button'); q.type = 'button'; q.textContent = n; q.onclick = () => { sel[id] = i; mark(); sound.start(); sound.play('ui'); void f?.() }; return q })) }
const mark = () => { for (const id of ['p0', 'p1', 'st', 'mo'] as const) [...$(`#${id}`).children].forEach((q, i) => q.setAttribute('aria-pressed', String(i === sel[id]))); $('#w0').textContent = `左　${KATA[sel.p0].way}`; $('#w1').textContent = `右　${KATA[sel.p1].way}` }
const people = () => bu.hito(sel.p0, sel.p1), names = KATA.map((k) => k.name)
row('p0', names, people); row('p1', names, people); row('st', BASHO.map((q) => q.name), () => bu.basho(sel.st)); row('mo', MODE); mark()
const shout = (t: string, s = 1.1) => { say.textContent = t; say.classList.add('on'); sayT = s }
const start = async () => { sound.start(); sound.keep(); load.hidden = false; await people(); load.hidden = true; menu.hidden = true; hud.hidden = false; document.body.classList.add('play'); b = hajimeru(sel.p0, sel.p1); ai = sel.mo < 3 ? new Aite(sel.mo as 0 | 1 | 2, (Date.now() & 0xffff) | 1) : null; [0, 1].forEach((i) => { $(`#b${i} b`).textContent = KATA[b!.h[i].k].name }); shout('はじめ', 1.2) }
const back = () => { b = null; menu.hidden = false; hud.hidden = true; document.body.classList.remove('play') }; $('#go').onclick = () => void start()
const step = () => { if (!b) return; const [x, y] = te.yomu(!ai); susumeru(b, x, ai ? ai.think(b, 1) : y); bu.koto(b); for (const e of b.koto) { if (e.t === 'hajime') shout(`${b.kai}本目`, 1.1); if (e.t === 'kimari') shout(e.who < 0 ? 'あいこ' : b.jikan <= 0 ? '時間ぎれ' : `${KATA[b.h[e.who].k].name}　一本`, 1.9); if (e.t === 'ougi') shout(KATA[b.h[e.who].k].te.ougi.name, 0.8) } if (b.men === 'owari') { if (b.mt === 1) shout(b.kachi < 0 ? 'ひきわけ' : `${KATA[b.h[b.kachi].k].name}の勝ち`, 3); if (b.mt > 190) back() } }
const paint = () => { if (!b) return; $('#clock').textContent = String(Math.ceil(b.jikan / 60)); b.h.forEach((h, i) => { const e = $(`#b${i}`), k = h.akari / KATA[h.k].akari; for (const q of e.querySelectorAll<HTMLElement>('s,u')) q.style.transform = `scaleX(${k})`; e.querySelector('em')!.textContent = '●'.repeat(h.kachi); const g = e.querySelector('p')!; g.style.setProperty('--g', String(h.ki / FULL)); g.classList.toggle('full', h.ki >= FULL); $(`#r${1 - i}`).textContent = h.ren > 1 ? `${h.ren}れん` : '' }) }
let acc = 0; const tick = (dt: number) => { acc = Math.min(acc + dt, 0.1); while (acc >= 1 / 60) { acc -= 1 / 60; step() } sayT -= dt; if (sayT < 0) say.classList.remove('on'); paint(); bu.draw(b, dt) }
try {
  bu.basho(0); await people(); load.hidden = true; menu.hidden = false; const dbg = new URLSearchParams(location.search).has('debug')
  if (dbg) Object.assign(window, { k: { bu, sel, people, back, start, tick, step: (x: number, y: number) => { susumeru(b!, x, y); bu.koto(b!) }, get b() { return b }, set ai(a: Aite | null) { ai = a }, Aite }, ready: 1 })
  let last = 0; const loop = (t: number) => { const dt = last ? Math.min(0.1, (t - last) / 1000) : 0; last = t; if (dt > 0) tick(dt); requestAnimationFrame(loop) }; if (!dbg) requestAnimationFrame(loop); addEventListener('visibilitychange', () => { last = 0 })
} catch (e) { console.error(e); load.hidden = false; load.textContent = 'この端末では表示できませんでした。' }
