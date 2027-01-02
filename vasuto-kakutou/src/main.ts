import './style.css'
import { sound } from '@hito/core/audio'
import { USU } from '@hito/actors/people'
import { KATA } from './kata.ts'
import { FULL, K, hajimeru, renshu, susumeru } from './tatakai.ts'
import type { Ba } from './tatakai.ts'
import { Aite } from './aite.ts'
import { BASHO, Butai } from './butai.ts'
import { Nyuryoku } from './te.ts'
import { Renshu } from './renshu.ts'
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!, load = $('#load'), menu = $('#menu'), hud = $('#hud'), say = $('#say'), cut = $('#cut')
if (matchMedia('(pointer: coarse)').matches) { document.body.classList.add('touch'); const u = import.meta.glob<string>('../../vasuto-tomori/src/usu/*.webp', { eager: true, import: 'default', query: '?url' }); USU.pics = Object.fromEntries(Object.entries(u).map(([k, v]) => [k.split('/').pop()!.slice(0, -5), v])) }
/** 顔（えらぶ画面）と、元のイラストの立ち絵（奥義） */
const KAO = import.meta.glob<string>('../../vasuto-tomori/src/kao/*.webp', { eager: true, import: 'default', query: '?url' }), E = import.meta.glob<string>('../../vasuto-tomori/src/art/*.webp', { eager: true, import: 'default', query: '?url' })
const kao = (id: string) => KAO[`../../vasuto-tomori/src/kao/${id}.webp`], tachie = (id: string) => E[`../../vasuto-tomori/src/art/${id}.webp`]
const MODE = ['ひとりで・やさしい', 'ひとりで・ふつう', 'ひとりで・つよい', 'ふたりで', 'れんしゅう'], sel = { p0: 0, p1: 1, st: 0, mo: 0 }
let b: Ba | null = null, ai: Aite | null = null, sayT = 0; const te = new Nyuryoku(), bu = new Butai($<HTMLCanvasElement>('#view')), ren = new Renshu($('#ren'), bu)

// ── えらぶ画面 ──
const row = (id: keyof typeof sel, names: string[], f?: () => unknown, pic?: string[]) => $(`#${id}`).replaceChildren(...names.map((n, i) => { const q = document.createElement('button'); q.type = 'button'; if (pic) { const m = document.createElement('img'); m.src = pic[i]; m.alt = ''; q.append(m) } q.append(n); q.onclick = () => { sel[id] = i; mark(); sound.start(); sound.play('ui'); void f?.() }; return q }))
const mark = () => { for (const id of ['p0', 'p1', 'st', 'mo'] as const) [...$(`#${id}`).children].forEach((q, i) => q.setAttribute('aria-pressed', String(i === sel[id]))); $('#w0').textContent = KATA[sel.p0].way; $('#w1').textContent = KATA[sel.p1].way }
const people = () => bu.hito(sel.p0, sel.p1), names = KATA.map((k) => k.name), faces = KATA.map((k) => kao(k.id))
row('p0', names, people, faces); row('p1', names, people, faces); row('st', BASHO.map((q) => q.name), () => bu.basho(sel.st)); row('mo', MODE); mark()

const shout = (t: string, s = 1.1) => { say.textContent = t; say.classList.add('on'); sayT = s }
const start = async () => { sound.start(); sound.keep(); load.hidden = false; await people(); load.hidden = true; menu.hidden = true; hud.hidden = false; document.body.classList.add('play'); b = hajimeru(sel.p0, sel.p1); const r = sel.mo === 4; ren.hajime(r); ai = sel.mo < 3 ? new Aite(sel.mo as 0 | 1 | 2, (Date.now() & 0xffff) | 1) : null; [0, 1].forEach((i) => { $(`#b${i} b`).textContent = KATA[b!.h[i].k].name; for (const id of [KATA[b!.h[i].k].id]) new Image().src = tachie(id) }); shout(r ? 'れんしゅう' : '1本目', 1.1) }
const back = () => { b = null; owaru(); ren.hajime(false); menu.hidden = false; hud.hidden = true; document.body.classList.remove('play') }; $('#go').onclick = () => void start(); $('#yameru').onclick = back

// ── 奥義の見せ場。この間は決まりを進めない。何かボタンを押せば、とばせる（押したボタンは覚えておく）──
const MISE = 1; let mise = -1
const miseru = (i: number) => { const q = KATA[b!.h[i].k], m = cut.querySelector('img')!; mise = 0; m.src = tachie(q.id); cut.querySelector('b')!.textContent = q.te.ougi.name; cut.querySelector('small')!.textContent = q.name; cut.style.setProperty('--c', `rgb(${q.iro.map((v) => Math.round(v * 255)).join()})`); cut.className = i ? 'on migi' : 'on'; bu.yoru = { i, k: 0 } }
const owaru = () => { mise = -1; cut.className = ''; bu.yoru = { i: -1, k: 0 } }

// ── 進める ──
const MIJIKAI: Record<string, string> = { mamoru: 'まもった', taeru: '耐えた', tsukamu: 'つかまれた' }, moji = [0, 0]
const step = () => {
  if (!b) return; const [x, y0] = te.yomu(!ai && !ren.on), y = ai ? ai.think(b, 1) : ren.on ? ren.aite(b) : y0; susumeru(b, x, y); bu.koto(b); if (ren.on) { ren.miru(b); renshu(b) }
  for (const e of b.koto) { if (e.t === 'hajime') shout(`${b.kai}本目`, 0.9); if (e.t === 'kimari') shout(e.who < 0 ? 'あいこ' : b.jikan <= 0 ? '時間ぎれ' : `${KATA[b.h[e.who].k].name}　一本`, 1.9); if (e.t === 'ougi') miseru(e.who); if (MIJIKAI[e.t] && e.who >= 0) { $(`#r${e.who} small`).textContent = MIJIKAI[e.t]; moji[e.who] = 40 } }
  if (b.men === 'tatakau' && b.mt === 1 && !ren.on) shout('はじめ', 0.7)
  if (b.men === 'owari') { if (b.mt === 1) shout(b.kachi < 0 ? 'ひきわけ' : `${KATA[b.h[b.kachi].k].name}の勝ち`, 3); if (b.mt > 190) back() }
}
const paint = () => {
  if (!b) return; $('#clock').textContent = ren.on ? '∞' : String(Math.ceil(b.jikan / 60))
  b.h.forEach((h, i) => { const e = $(`#b${i}`), k = h.akari / KATA[h.k].akari; for (const q of e.querySelectorAll<HTMLElement>('s,u')) q.style.transform = `scaleX(${k})`; e.querySelector('em')!.textContent = '●'.repeat(h.kachi) + '○'.repeat(Math.max(0, 2 - h.kachi)); const g = e.querySelector('p')!; g.style.setProperty('--g', String(h.ki / FULL)); g.classList.toggle('full', h.ki >= FULL); $(`#r${1 - i} b`).textContent = h.ren > 1 ? `${h.ren}れん` : ''; if (moji[i] > 0 && --moji[i] === 0) $(`#r${i} small`).textContent = '' })
}
let acc = 0, osu = 0
const tick = (dt: number) => {
  if (mise >= 0) { const p = te.sakidori(ai || ren.on ? 1 : 2) & (K.jaku | K.kyou | K.waza | K.nage | K.ougi), now = p & ~osu; osu = p; mise += dt; bu.yoru.k = Math.min(1, mise / 0.22, Math.max(0, (MISE - mise) / 0.16)); if (mise >= MISE || (now && mise > 0.12)) owaru() } else { osu = ~0; acc = Math.min(acc + dt, 0.1); while (acc >= 1 / 60 && mise < 0) { acc -= 1 / 60; step() } }
  sayT -= dt; if (sayT < 0) say.classList.remove('on'); paint(); bu.draw(b, dt)
}
try {
  bu.basho(0); await people(); load.hidden = true; menu.hidden = false; const dbg = new URLSearchParams(location.search).has('debug')
  if (dbg) Object.assign(window, { k: { bu, sel, people, back, start, tick, paint, miseru, owaru, ren, say, step: (x: number, y: number) => { susumeru(b!, x, y); bu.koto(b!); if (ren.on) { ren.miru(b!); renshu(b!) } }, get b() { return b }, set ai(a: Aite | null) { ai = a }, Aite }, ready: 1 })
  let last = 0; const loop = (t: number) => { const dt = last ? Math.min(0.1, (t - last) / 1000) : 0; last = t; if (dt > 0) tick(dt); requestAnimationFrame(loop) }; if (!dbg) requestAnimationFrame(loop); addEventListener('visibilitychange', () => { last = 0 })
} catch (e) { console.error(e); load.hidden = false; load.textContent = 'この端末では表示できませんでした。' }
