import type { Game } from './game'
import type { Line } from './story'
import { ACTS, FEEL } from './fight'
import type { Act, Fight } from './fight'
import { CAST, MATES, mate, who } from './cast'
import type { Cast } from './cast'
import { GOALS, DIVE, TITLE } from './story'
import { keep, save, started } from './save'
import { sound } from './audio'
import { url } from './stage'
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const el = (tag: string, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e }
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
/** 気持ちのしるし。文字を読まなくても、同じ形のボタンを押せばよい */
const ICON: Record<string, string> = { knot: '<path d="M5 15C5 6 19 6 19 13S8 19 8 12 21 7 21 17"/>', murmur: '<path d="M4 12c2.500-6 5-6 7 0s4.500 6 8 0"/><path d="M6 19c2-3 4-3 5.500 0"/>', blank: '<circle cx="12" cy="12" r="8" stroke-dasharray="3 3.600"/><circle cx="12" cy="12" r="2"/>', blame: '<path d="M12 21C4 15 3 11 4 8c1.500-4 6.500-4 8 0 1.500-4 6.500-4 8 0 1 3 0 7-8 13Z"/><path d="M12 8l-2 4 4 2-2 4"/>', light: '<path d="M12 3v5M12 16v5M3 12h5M16 12h5M6 6l3 3M15 15l3 3M18 6l-3 3M9 15l-3 3"/>' }
const icon = (k: string) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`
export class Hud {
  private sayT = 0; private popT = 0; private tipT = 0; private next: (() => void) | null = null; private stack: string[] = []; private queue: (() => Promise<void>)[] = []; private busy = false; private picks = { who: save.who, mate: save.mate }
  constructor(private g: Game) {
    const on = (s: string, f: () => void) => $(s).addEventListener('click', () => { sound.wake(); sound.play('tap'); f() })
    on('#go', () => { this.g.begin() }); on('#goPick', () => this.cast('title')); on('#bMenu', () => this.menu()); on('#mBack', () => this.back()); on('#mCast', () => this.cast('menu')); on('#mTitle', () => { this.g.paused = false; this.title() }); on('#mWipe', () => this.wipe()); on('#kBack', () => this.show(this.stack.pop() ?? 'title')); on('#kGo', () => void this.choose())
    on('#act', () => this.g.press()); $('#talk').addEventListener('click', () => this.next?.()); $('#card').addEventListener('click', () => this.next?.())
    for (const a of ACTS) { const b = el('button', 'do'); b.id = 'a-' + a.id; b.innerHTML = `${icon(a.fit)}<b>${a.name}</b><small>${a.note}</small>`; b.addEventListener('click', () => { sound.wake(); this.g.fight?.pick(a.id as Act) }); $('#acts').append(b) } on('#fMate', () => this.g.fight?.help())
    const hold = (s: string, d: number) => { const b = $(s), up = () => { if (this.g.hold === d) this.g.hold = 0; b.classList.remove('on') }; b.addEventListener('pointerdown', (e) => { e.preventDefault(); sound.wake(); b.setPointerCapture(e.pointerId); this.g.hold = d; b.classList.add('on') }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(k, up) }; hold('#left', -1); hold('#right', 1)
    for (const [s, k] of [['#oMusic', 'music'], ['#oSound', 'sound']] as const) { const i = $<HTMLInputElement>(s); i.value = String(save[k]); i.addEventListener('input', () => { save[k] = +i.value; sound.vol(); keep() }) } const m = $<HTMLInputElement>('#oMute'); m.checked = save.mute; m.addEventListener('change', () => { save.mute = m.checked; sound.wake(); sound.vol(); keep() })
    const q = $<HTMLSelectElement>('#oSharp'); q.value = String(save.sharp); q.addEventListener('change', () => { save.sharp = +q.value; keep(); dispatchEvent(new Event('sharp')) })
  }
  show(s: string) { document.body.dataset.s = s }
  title() { this.show('title'); this.g.state = 'title'; $('#go').textContent = started() ? '続きから' : 'はじめる'; $('#tNow').textContent = started() ? (save.q >= 9 ? '街の灯りは、みんな戻っている' : TITLE[Math.floor(save.q / 3)]) : '' }
  private menu() { if (document.body.dataset.s !== 'play' && document.body.dataset.s !== 'fight') return; this.g.paused = true; this.g.hold = 0; this.stack = [document.body.dataset.s]; this.bits(); this.show('menu'); $('#mCast').hidden = this.g.state === 'fight'; $('#mTitle').hidden = this.g.state !== 'walk' || this.g.dive >= 0 }
  back() { this.show(this.stack.pop() ?? 'play'); this.g.paused = false }
  private bits() { const b = $('#bits'); b.textContent = ''; const all = 12; $('#mBits').textContent = `思い出のかけら　${save.bits.length}／${all}`; for (const t of save.bits) b.append(el('li', '', t)) }
  private armed = 0
  private wipe() { const b = $('#mWipe'); if (Date.now() - this.armed > 4000) { this.armed = Date.now(); b.textContent = '本当に消す（もう一度押す）'; setTimeout(() => { b.textContent = 'はじめからにする' }, 4000); return } this.armed = 0; b.textContent = 'はじめからにする'; this.g.paused = false; void this.g.reset().then(() => this.title()) }
  /** 人物を選ぶ */
  cast(from: string) { this.stack.push(from); this.picks = { who: save.who, mate: save.mate }; const put = (box: string, list: Cast[], key: 'who' | 'mate') => { const e = $(box); e.textContent = ''; for (const c of list) { const open = save.open.includes(c.id), b = el('button', 'face' + (open ? '' : c.id === 'sora' ? ' lock shade' : ' lock')); b.dataset.id = c.id; b.setAttribute('role', 'radio'); const im = el('img') as HTMLImageElement; im.src = url(!open && c.id === 'sora' ? 'p_shade' : 'p_' + c.id); im.alt = ''; im.draggable = false; b.append(im, el('span', '', open ? c.name : c.id === 'sora' ? '？？？' : c.name)); b.addEventListener('click', () => { sound.wake(); sound.play('tap'); if (open) this.picks[key] = c.id; this.info(c, open); this.mark() }); e.append(b) } }; put('#kList', CAST, 'who'); put('#kMate', MATES, 'mate'); this.info(who(save.who), true); this.mark(); this.show('cast') }
  private mark() { document.querySelectorAll<HTMLElement>('.face').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.id === this.picks.who || b.dataset.id === this.picks.mate))) }
  private info(c: Cast, open: boolean) {
    const hide = !open && c.id === 'sora'; $('#kName').textContent = hide ? '？？？' : c.name; $('#kRole').textContent = hide ? '' : c.role; $('#kHint').textContent = open ? c.line : `${hide ? '' : c.line + ' '}会えるとき：${c.lock}`; $('#kHint').classList.toggle('lock', !open); const d = $('#kMark'); d.textContent = ''; if (hide || c.mate) return
    const five = (n: number) => Math.max(1, Math.min(5, Math.round(n))); for (const [t, n] of [['足', five((c.walk - 190) / 32 + 1)], ['守り', five(5 - (c.guard - 0.55) * 4 - (100 - c.heart) / 25)], ['いやし', five(1.5 + c.heal * 1.2 + c.hear / 5)], ['ほどく', five(2.6 + c.untie * 2 + (c.ring - 1) * 2)]] as const) { d.append(el('dt', '', t)); const v = el('dd'); v.setAttribute('aria-label', `${n}／5`); for (let i = 0; i < 5; i++) v.append(el('i', i < n ? 'on' : '')); d.append(v) }
  }
  private async choose() { const ch = this.picks.who !== save.who || this.picks.mate !== save.mate; if (ch) { keep(this.picks); await this.g.dress() } const from = this.stack.pop() ?? 'title'; if (from === 'menu') this.back(); else this.g.begin() }
  act(t: string | null, name = '') { const b = $('#act'); b.classList.toggle('in', !!t); if (t) { b.querySelector('b')!.textContent = t; b.querySelector('small')!.textContent = name } }
  goal(flash = false) {
    const g = this.g, d = g.dive; let h = save.q >= 9 ? '見送りのあと' : TITLE[Math.floor(save.q / 3)], t = GOALS[Math.min(9, save.q)].text; if (d >= 0) { h = `${DIVE[d].name}　${g.room + 1}／4`; t = g.clear ? (g.room < 3 ? '奥の扉へ進む' : '街へ戻る') : DIVE[d].foes[g.room] ? `「${DIVE[d].foes[g.room]!.name}」と向きあう` : '忘れものを調べる' } const a = g.aim(); if (a?.far && d < 0) t = `${a.far}へ向かう`; $('#goal b').textContent = h; $('#goal span').textContent = t; if (flash) { const e = $('#goal'); e.classList.remove('hit'); void e.offsetWidth; e.classList.add('hit') }
  }
  place(t: string) { const e = $('#place'); e.textContent = t; e.classList.remove('in'); void e.offsetWidth; e.classList.add('in') }
  tip(t: string, ms: number) { const e = $('#tip'); e.textContent = t; e.classList.add('in'); clearTimeout(this.tipT); this.tipT = window.setTimeout(() => e.classList.remove('in'), ms) }
  private tap() { return new Promise<void>((r) => { this.next = () => { this.next = null; r() } }) }
  async talk(lines: Line[]) {
    this.show('talk'); const box = $('#talk'), name = $('#tkName'), text = $('#tkText'), ask = $('#tkAsk'); for (const l of lines) {
      ask.textContent = ''; box.classList.remove('ask'); if ('t' in l) { await this.type(name, text, l.s ?? '', l.t); continue }
      box.classList.add('ask'); const r = await new Promise<string>((res) => { l.ask.forEach(([q, a], i) => { const b = el('button', '', q); b.addEventListener('click', (e) => { e.stopPropagation(); sound.play('tap'); res(a) }); ask.append(b); if (!i) setTimeout(() => b.focus({ preventScroll: true }), 30) }) }); ask.textContent = ''; box.classList.remove('ask'); await this.type(name, text, l.s ?? '', r)
    } this.show('play')
  }
  /** 一文字ずつ。さわると全部出て、もう一度さわると次へ */
  private async type(name: HTMLElement, text: HTMLElement, s: string, t: string) { name.textContent = s; $('#talk').classList.toggle('mono', !s); $('#talk').classList.remove('done'); let skip = false; this.next = () => { skip = true }; for (let i = 1; i <= t.length && !skip; i++) { text.textContent = t.slice(0, i); if (i % 3 === 1 && s) sound.play('word'); await wait('……、。'.includes(t[i - 1]) ? 120 : 34); while (this.g.paused) await wait(60) } text.textContent = t; $('#talk').classList.add('done'); await wait(90); await this.tap(); sound.play('tap') }
  /** 順番に出す、小さな知らせ */
  private async pump() { if (this.busy) return; this.busy = true; while (this.queue.length) await this.queue.shift()!(); this.busy = false }
  private note(img: string, head: string, body: string) { this.queue.push(async () => { while (['talk', 'card', 'chat', 'menu', 'cast', 'fight', 'gate'].includes(document.body.dataset.s ?? '')) await wait(120); const e = $('#note'), i = e.querySelector('img')!; i.hidden = !img; if (img) i.src = img; e.querySelector('b')!.textContent = head; e.querySelector('span')!.textContent = body; e.classList.add('in'); await wait(3300); e.classList.remove('in'); await wait(420) }); void this.pump() }
  opened(c: Cast) { this.note(url('p_' + c.id), `${c.name}に会った`, c.mate ? 'メニューの「人物」から、いっしょに歩ける' : 'メニューの「人物」から、替われる') }
  bit(t: string) { this.note('', '思い出のかけら', t) }
  async card(head: string, a: string, b: string) { this.show('card'); $('#cdHead').textContent = head; $('#cdA').textContent = a; $('#cdB').textContent = b; await wait(900); await this.tap(); this.show('play') }
  gate(name: string, desc: string, note: string) { this.show('gate'); $('#gName').textContent = name; $('#gDesc').textContent = desc; $('#gNote').textContent = note; return new Promise<boolean>((r) => { const y = $('#gYes'), n = $('#gNo'), end = (v: boolean) => { y.onclick = n.onclick = null; sound.play('tap'); this.show('play'); r(v) }; y.onclick = () => end(true); n.onclick = () => end(false); setTimeout(() => y.focus({ preventScroll: true }), 30) }) }
  /** 向きあいの表示 */
  fight(f: Fight) {
    if (f.phase === 'end') { $('#acts').classList.add('off'); return } this.show('fight'); const m = $('#mood'), known = f.known; m.innerHTML = known ? icon(f.mood) : ''; m.append(el('b', '', f.f.name), el('span', '', known ? FEEL[f.mood] : '気持ちが読めない。言葉と姿を、よく見る')); const pk = $('#peek'); pk.innerHTML = f.peek ? icon(f.peek) : ''; if (f.peek) pk.append(el('span', '', '次は、' + FEEL[f.peek])); m.dataset.m = known ? f.mood : ''
    $('#acts').classList.toggle('off', f.phase !== 'pick'); const t = f.teach; for (const a of ACTS) { const b = $<HTMLButtonElement>('#a-' + a.id); b.classList.toggle('fit', t === a.id || (f.mood === 'light' && a.id === 'send')); b.classList.toggle('dim', a.id === 'send' ? f.mood !== 'light' : f.mood === 'light'); b.disabled = f.phase !== 'pick' } const h = $<HTMLButtonElement>('#fMate'); h.disabled = f.mateUsed || f.phase !== 'pick' || f.mood === 'light'; h.querySelector('b')!.textContent = f.mateName; (h.querySelector('img') as HTMLImageElement).src = url('p_' + mate(save.mate).id)
    $('#hint').textContent = f.phase === 'act' ? '光の輪が重なったら、画面をさわる' : f.phase === 'sigh' ? 'ため息がくる。輪が重なったら、さわって受けとめる' : f.phase === 'pick' ? (t ? '同じしるしのボタンを押す' : '') : ''
  }
  say(n: string, t: string) { const e = $('#say'); e.textContent = ''; if (n) e.append(el('b', '', n)); e.append(el('span', '', t)); e.classList.add('in'); clearTimeout(this.sayT); this.sayT = window.setTimeout(() => e.classList.remove('in'), 4200) }
  pop(t: string) { const e = $('#pop'); e.textContent = t; e.classList.remove('in'); void e.offsetWidth; e.classList.add('in'); clearTimeout(this.popT) }
  private lastH = -1; private lastK = -1
  step(_dt: number) {
    const f = this.g.fight; if (f) { if (f.heart !== this.lastH) { this.lastH = f.heart; const p = Math.round((f.heart / f.max) * 100); const e = $('#heart'); e.style.setProperty('--p', p + '%'); e.setAttribute('aria-valuenow', String(p)); e.classList.toggle('low', p < 35) } if (f.left !== this.lastK) { this.lastK = f.left; const k = $('#knots'); k.textContent = ''; for (let i = 0; i < f.f.knots; i++) k.append(el('i', i < f.left ? (i + 1 > f.left ? 'half' : 'on') : '')); k.setAttribute('aria-label', `残りの結び目 ${f.left}`) } } else this.lastH = this.lastK = -1
    const w = $('#way'), a = this.g.state === 'walk' ? this.g.aim() : null, half = this.g.vw / 2 - 60; if (a && Math.abs(a.x - this.g.cx) > half) { const d = a.x > this.g.cx ? 1 : -1; w.className = 'in ' + (d > 0 ? 'r' : 'l'); const m = Math.round(Math.abs(a.x - this.g.hero.x) / 150), t = (a.far ? a.far + 'へ' : 'あと') + (a.far ? '' : m + '歩'); if (w.lastElementChild!.textContent !== t) w.lastElementChild!.textContent = t } else w.className = ''
  }
}
