import { Doll } from './doll'
import type { Painter, RGB, Tex } from './gl'
import { Stage, DOOR, ROOM, SCENE, W, load } from './stage'
import { AFTER, DIVE, GOALS, LOOKS, PLACE, TALK, TITLE } from './story'
import type { Line } from './story'
import { CAST, MATES, mate, who } from './cast'
import { keep, save, wipe } from './save'
import { sound } from './audio'
import { Hud } from './hud'
import { Fight } from './fight'
import { Wisp } from './wisp'

type Spot = { x: number; name: string; act: string; run: () => void; soft?: boolean; mark?: number }
export type State = 'title' | 'walk' | 'talk' | 'fight' | 'menu' | 'busy'
const NPC: Record<string, { x: number; q: number; img: string; h: number; y: number }> = { eki: { x: 2995, q: 0, img: 'npc1', h: 330, y: -96 }, syo: { x: 1370, q: 3, img: 'npc2', h: 400, y: -120 }, oku: { x: 2745, q: 6, img: 'npc3', h: 270, y: -105 } }
const GATE: Record<string, { x: number; q: number }> = { eki: { x: 1900, q: 1 }, syo: { x: 1175, q: 4 }, oku: { x: 2200, q: 7 } }
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
export class Game {
  paused = false; state: State = 'title'; hud = new Hud(this); stage: Stage; hero!: Doll; mate!: Doll; time = 0; cx = 1200; cy = 260; vw = 1778; vh = 1000; zoom = 1; hold = 0; run = false; fade = 1; private fadeTo = 1; fight: Fight | null = null; dive = -1; room = 0; clear = false; private spots: Spot[] = []; near: Spot | null = null; private npc: Record<string, Tex> = {}; private foot = 0; private heldFor = 0; private trainAt = 14; wisp: Wisp | null = null; private grey = 0; private drop = 0; seen = 0; goTo: number | null = null; private hush = 0
  constructor(public p: Painter, half: boolean) { this.stage = new Stage(p, half) }
  async boot() { await this.stage.enter(save.area in SCENE ? save.area : 'eki'); await this.dress(); for (const k of ['npc1', 'npc2', 'npc3']) this.npc[k] = await load(this.p, k); this.place(save.x); this.cx = this.clamp(save.x - (this.vw < 1000 ? 0 : this.vw * 0.1)); this.hud.title(); this.fadeTo = 0 }
  private dolls = new Map<string, [Tex, Tex]>()
  private async doll(id: string, h: number) { let t = this.dolls.get(id); if (!t) { t = [await load(this.p, 'c_' + id, { mip: true }), await load(this.p, 'c_' + id + '_f')]; this.dolls.set(id, t); if (this.dolls.size > 4) for (const [k, v] of this.dolls) if (k !== save.who && k !== save.mate && k !== id) { this.p.drop(v[0]); this.p.drop(v[1]); this.dolls.delete(k); break } } return new Doll(id, t[0], t[1], h) }
  async dress() { const x = this.hero?.x ?? save.x, d = this.hero?.dir ?? 1, a = await this.doll(save.who, who(save.who).h), b = await this.doll(save.mate, mate(save.mate).h); a.x = x; a.dir = d; b.x = x + 190 * d; b.dir = d; b.y = -168; this.hero = a; this.mate = b }
  private place(x: number) { this.hero.x = x; this.mate.x = x + 170; this.cx = this.clamp(x); this.build() }
  view(w: number, h: number) { const a = w / h; this.vh = Math.min(1700, Math.max(940, 800 / a)); this.vw = this.vh * a; if (this.vw > 2400) { this.vw = 2400; this.vh = 2400 / a } this.cy = this.vh < 1000 ? 238 : 260 - 85 * ((this.vh - 1000) / 700) }
  private clamp(x: number) { return Math.max(this.vw / 2, Math.min(W - this.vw / 2, x)) }
  get goal() { return GOALS[Math.min(save.q, 9)] }
  begin() { sound.wake(); this.state = 'walk'; this.hud.show('play'); sound.scene(this.dive >= 0 ? 'dive' : 'town'); this.build(); this.hud.goal(true); if (!save.tips.includes('walk')) { this.hud.tip('矢印のほうへ、歩いてみる', 7000); save.tips.push('walk'); keep() } }
  /** 立ち寄れる場所を並べ直す */
  build() {
    const s: Spot[] = []; this.spots = s
    if (this.dive >= 0) { const d = DIVE[this.dive], f = d.foes[this.room]; if (!f && !this.clear) s.push({ x: ROOM[this.room] + 60, name: '忘れもの', act: '調べる', run: () => void this.rest(), mark: 1 }); if (f && !this.clear) s.push({ x: ROOM[this.room] + 60, name: f.name, act: '向きあう', run: () => this.face(), mark: 1 }); if (this.clear) s.push({ x: DOOR[this.room] - 60, name: '扉', act: this.room < 3 ? '次の間へ' : '街へ戻る', run: () => void this.onward(), mark: 1 }); s.push({ x: 90, name: '来た道', act: '街へ戻る', soft: true, run: () => void this.leave('来た道を戻った。心の中は、あなたを待っている。') }); return }
    const a = save.area, n = NPC[a], g = GATE[a], q = save.q; if (q === n.q || q === n.q + 2) s.push({ x: n.x - 120, name: '', act: q === n.q ? '話す' : '届ける', run: () => void this.meet(q), mark: 1 }); else if (q > n.q + 2 || q === n.q + 1) s.push({ x: n.x - 120, name: '', act: '話す', run: () => void this.idle(a) })
    if (q === g.q) s.push({ x: g.x, name: '', act: '入る', run: () => void this.ask(), mark: 1 }); else if (q > g.q) s.push({ x: g.x, name: '', act: 'もう一度入る', soft: true, run: () => void this.ask(true) })
    for (const l of LOOKS[a]) s.push({ x: l.x, name: l.name, act: l.bit && !save.bits.includes(l.bit) ? '拾う' : '見る', soft: true, run: () => void this.look(l) })
    if (a !== 'oku') s.push({ x: 3700, name: a === 'eki' ? '商店街' : '屋上', act: a === 'eki' ? '商店街へ' : '屋上へ', run: () => void this.travel(a === 'eki' ? 'syo' : 'oku', 200) }); if (a !== 'eki') s.push({ x: 95, name: a === 'syo' ? '駅' : '商店街', act: a === 'syo' ? '駅へ' : '商店街へ', run: () => void this.travel(a === 'syo' ? 'eki' : 'syo', 3560) })
  }
  private async cut(f: () => Promise<void> | void) { this.state = 'busy'; this.hold = 0; this.goTo = null; this.hud.act(null); this.fadeTo = 1; await wait(520); await f(); this.fadeTo = 0; await wait(260) }
  async travel(to: string, x: number) { sound.play('tap'); await this.cut(async () => { await this.stage.enter(to); keep({ area: to, x }); this.place(x); this.hero.dir = x < 1900 ? 1 : -1 }); this.state = 'walk'; this.hud.place(PLACE[to]); this.hud.goal() }
  async talk(lines: Line[]) { this.state = 'talk'; this.hold = 0; this.goTo = null; this.hud.act(null); await this.hud.talk(lines); this.state = 'walk'; this.build(); this.hud.goal() }
  private open(id: string) { if (save.open.includes(id)) return; save.open.push(id); keep(); const c = [...CAST, ...MATES].find((x) => x.id === id)!; sound.play('open'); this.hud.opened(c) }
  private bit(b: string) { if (save.bits.includes(b)) return; save.bits.push(b); keep(); sound.play('bit'); this.hud.bit(b); if (save.bits.length >= 8) this.open('machi') }
  private async idle(a: string) { const n = (save.said['npc' + a] = (save.said['npc' + a] ?? 0) + 1); const q = NPC[a].q; if (save.q <= q + 1) { await this.talk([{ t: save.q === q + 1 ? 'いまは、なにも言わない。心の気配のほうを見ている。' : '顔が、よく見えない。まだ、話すときではないらしい。' }]); return } await this.talk([AFTER[a][(n - 1) % AFTER[a].length]]) }
  private async meet(q: number) {
    this.hero.dir = 1; await this.talk(TALK[q]); const ch = Math.floor(q / 3), done = q % 3 === 2; save.q = q + 1; if (q === 3) this.open('aya'); const gift = ['sora', 'matsu', 'cat'][ch], fresh = done && !save.open.includes(gift); if (fresh) save.open.push(gift); keep(); this.build(); if (!done) { this.hud.goal(true); return }
    this.state = 'busy'; if (ch === 0) { this.stage.train = 0; sound.play('train') } save.lit[NPC[Object.keys(NPC)[ch]] ? Object.keys(NPC)[ch] : 'eki'] = 3; keep(); sound.play('light'); sound.scene('calm'); await wait(ch === 0 ? 3000 : 1800); await this.hud.card(TITLE[ch], ['駅の灯りが、ひとつ戻った。', '傘屋の灯りが、ひとつ戻った。', 'あなたの灯りが、ひとつ戻った。'][ch], ch === 2 ? 'だれかを送った道の、いちばん端に、自分の家があった。' : ''); if (fresh) { sound.play('open'); this.hud.opened([...CAST, ...MATES].find((x) => x.id === gift)!) } this.state = 'walk'; this.build(); this.hud.goal(true)
  }
  private async look(l: (typeof LOOKS)[string][number]) { const n = (save.said[l.name] = (save.said[l.name] ?? 0) + 1); keep(); await this.talk([{ t: l.t[(n - 1) % l.t.length] }]); if (l.bit) this.bit(l.bit); if (l.open && n >= Math.min(2, l.t.length)) this.open(l.open) }
  private async ask(again = false) { const ch = Math.floor((again ? GATE[save.area].q : save.q) / 3), d = DIVE[ch], room = again ? 0 : save.room; this.state = 'talk'; const ok = await this.hud.gate(d.name, room ? `ふたつ目からは、続きの間（${room + 1}／4）へ戻れる。` : '部屋は四つ。いちばん奥で、思いの主と向きあう。', '灯が消えても、街へ戻るだけ。進んだところまでは残る。'); this.state = 'walk'; if (ok) await this.enter(ch, room); else this.build() }
  async enter(ch: number, room: number) { sound.play('dive'); sound.scene('dive'); await this.cut(async () => { await this.stage.enter('d' + (ch + 1)); this.dive = ch; this.room = room; this.clear = false; this.hero.x = room ? DOOR[room - 1] + 170 : 200; this.hero.dir = 1; this.mate.x = this.hero.x + 120; this.cx = this.clamp(this.hero.x); this.spawn(); this.build() }); this.hud.place(DIVE[ch].name); this.hud.goal(); if (!room) await this.talk([{ t: DIVE[ch].intro }]); this.state = 'walk' }
  private spawn() { const f = DIVE[this.dive].foes[this.room]; this.wisp = f ? new Wisp(ROOM[this.room] + (this.room === 3 ? 260 : 330), 190, this.dive, f.knots, !!f.big) : null }
  private face() { const f = DIVE[this.dive].foes[this.room]!; this.hero.dir = 1; this.hero.x = Math.min(this.hero.x, ROOM[this.room] - 60); this.state = 'fight'; this.hold = 0; this.goTo = null; this.hud.act(null); this.fight = new Fight(this, f, this.wisp!); sound.scene('fight') }
  /** 向きあいが終わったとき */
  async settled(win: boolean) {
    const f = DIVE[this.dive].foes[this.room]!, ch = this.dive, first = save.q === ch * 3 + 1; this.fight = null; this.state = 'busy'; this.hero.pose = 'none'; this.hud.show('play')
    if (!win) { await wait(700); sound.scene('town'); await this.leave('灯が細くなって、気がつくと街に立っていた。だいじょうぶ。続きから入れる。'); return }
    this.state = 'talk'; await this.hud.talk([{ s: f.name, t: f.end }]); if (this.wisp) this.wisp.gone = 1; this.hero.pose = 'raise'; sound.scene('calm'); sound.play('light'); await wait(1500); this.hero.pose = 'none'; this.bit(f.bit); this.clear = true; if (first) { const k = SCENE[['eki', 'syo', 'oku'][ch]].id; save.lit[k] = Math.max(save.lit[k] ?? 0, this.room === 0 ? 1 : 2); save.room = Math.max(save.room, Math.min(3, this.room + 1)) } keep(); if (ch === 0 && this.room === 0) this.open('neo'); this.state = 'walk'; this.build(); this.hud.goal(true)
  }
  private async rest() { const r = DIVE[this.dive].rest; await this.talk([{ t: r.t }, { t: r.give }]); this.bit(r.bit); this.clear = true; if (save.q === this.dive * 3 + 1) save.room = 3; keep(); this.build(); this.hud.goal(true) }
  private async onward() {
    sound.play('tap'); if (this.room < 3) { await this.cut(() => { this.room++; this.clear = false; this.hero.x = DOOR[this.room - 1] + 170; this.mate.x = this.hero.x + 110; this.cx = this.clamp(this.hero.x); this.spawn(); this.build() }); sound.scene('dive'); this.state = 'walk'; this.hud.goal(); return }
    const ch = this.dive; await this.talk([{ t: DIVE[ch].out }]); if (save.q === ch * 3 + 1) { save.q = ch * 3 + 2; save.room = 0; keep() } await this.leave('')
  }
  private async leave(t: string) { const a = ['eki', 'syo', 'oku'][this.dive]; if (this.wisp) this.wisp = null; await this.cut(async () => { this.dive = -1; await this.stage.enter(a); keep({ area: a, x: GATE[a].x - 130 }); this.place(GATE[a].x - 130) }); if (sound.mood !== 'calm') sound.scene('town'); this.hud.show('play'); this.state = 'walk'; this.hud.goal(); if (t) await this.talk([{ t }]) }
  async reset() { wipe(); this.dive = -1; this.wisp = null; this.fight = null; await this.stage.enter('eki'); await this.dress(); this.place(save.x) }
  press() { if (this.state === 'walk' && this.near) { const n = this.near; this.near = null; this.goTo = null; n.run() } }
  /** 絵をさわったところへ歩く */
  tap(sx: number) { if (this.state === 'fight') { this.fight?.tap(); return } if (this.state !== 'walk') return; const x = this.cx + (sx - 0.5) * this.vw / this.zoom; if (this.near && Math.abs(x - this.near.x) < 150) { this.press(); return } this.goTo = Math.max(60, Math.min(W - 60, x)) }
  step(dt: number) {
    this.time += dt; this.fade += Math.sign(this.fadeTo - this.fade) * Math.min(Math.abs(this.fadeTo - this.fade), dt * 2.1); const h = this.hero, m = this.mate, c = who(save.who), top = c.walk; let d = this.state === 'walk' ? this.hold : 0
    if (this.state === 'walk' && !d && this.goTo !== null) { d = Math.sign(this.goTo - h.x); if (Math.abs(this.goTo - h.x) < 14) { this.goTo = null; d = 0 } } else if (d) this.goTo = null
    this.heldFor = d ? this.heldFor + dt : 0; const fast = this.run || this.heldFor > 1.6, want = d * top * (fast ? 1.75 : 1); h.speed += (want - h.speed) * (1 - Math.exp(-dt * 8)); if (d) h.dir = d; const lo = this.dive >= 0 ? (this.room ? DOOR[this.room - 1] + 110 : 70) : 60, wall = this.dive >= 0 ? (this.clear ? DOOR[this.room] - 10 : ROOM[this.room] + 100) : W - 60; const nx = Math.max(lo, Math.min(wall, h.x + h.speed * dt)); if (nx === h.x || (nx === wall && d > 0) || (nx === lo && d < 0)) h.speed *= 0.5; h.x = nx; if (this.state === 'fight') h.speed = 0
    const pf = Math.floor(h.phase / Math.PI); if (pf !== this.foot) { this.foot = pf; if (Math.abs(h.speed) > 40) sound.play('step') } h.step(dt, top); const mx = this.state === 'fight' ? h.x + 150 : h.x + h.dir * (this.vw < 1000 ? 150 : 185), gap = mx - m.x; m.speed += ((Math.abs(gap) > 22 || Math.abs(h.speed) > 40 ? Math.max(-620, Math.min(620, gap * 3.2 + h.speed * 0.6)) : 0) - m.speed) * (1 - Math.exp(-dt * 6)); if (Math.abs(m.speed) > 25) m.dir = Math.sign(m.speed); else if (this.state !== 'walk' || Math.abs(gap) < 30) m.dir = h.dir; m.x += m.speed * dt; m.step(dt, 210)
    this.stage.step(dt); if (save.area === 'eki' && this.dive < 0) { this.trainAt -= dt; if (this.trainAt < 0) { this.trainAt = 34; if (this.stage.train < 0) { this.stage.train = 0; if (this.state !== 'title') sound.play('train') } } }
    const f = this.state === 'fight', zt = f ? (this.vw < 1000 ? 1 : 1.06) : this.state === 'talk' ? 1.05 : 1; this.zoom += (zt - this.zoom) * (1 - Math.exp(-dt * 2)); const tx = this.state === 'title' ? h.x - (this.vw < 1000 ? 0 : this.vw * 0.1) : f ? (h.x + this.wisp!.x) / 2 : h.x + h.dir * Math.min(150, this.vw * 0.12); this.cx += (this.clamp(tx) - this.cx) * (1 - Math.exp(-dt * 2.6)); this.drop += ((this.vw < 1000 ? 0 : f ? 118 : this.state === 'talk' ? 200 : 0) - this.drop) * (1 - Math.exp(-dt * 2.4)); this.grey += ((f && this.fight!.heart < 30 ? 0.5 : 0) - this.grey) * (1 - Math.exp(-dt * 2))
    if (this.wisp) this.wisp.step(dt, this.fight ? this.fight.left : this.clear ? 0 : 99); this.fight?.step(dt)
    if (this.state === 'walk') { let b: Spot | null = null, bd = 1e9; for (const s of this.spots) { const w = Math.abs(s.x - h.x), k = w + (s.soft ? 45 : 0); if (w < 135 && k < bd) { bd = k; b = s } } if (b !== this.near) { this.near = b; this.hud.act(b ? b.act : null, b?.name) } if (Math.floor(h.x / 400) !== this.hush) { this.hush = Math.floor(h.x / 400); if (this.dive < 0) keep({ x: Math.round(h.x) }) } } else this.near = null
    this.hud.step(dt)
  }
  /** 目標の場所。別の区画なら、そこへ続く道を指す */
  aim(): { x: number; far: string } | null {
    if (this.dive >= 0) return { x: this.clear ? DOOR[this.room] - 60 : ROOM[this.room] + 60, far: '' }; const g = this.goal; if (!g.area) return null; if (g.area === save.area) return { x: g.x, far: '' }; const o = ['eki', 'syo', 'oku'], to = o.indexOf(g.area) > o.indexOf(save.area); return { x: to ? 3700 : 95, far: PLACE[g.area] }
  }
  draw() {
    const p = this.p, vw = this.vw / this.zoom, vh = this.vh / this.zoom, sc = this.stage.s, t = this.time, cx = this.cx, cy = this.cy - (1 - 1 / this.zoom) * 60 - this.drop, h = this.hero, m = this.mate; p.begin(t, cx, cy, vw, vh); this.stage.back(cx, cy, vw, vh, t, 0)
    if (this.dive < 0) { this.rift(t); this.people(t) } else this.veil(cx, vw)
    if (this.wisp && this.wisp.fade > 0.01) { this.wisp.draw(p, t, this.fight ? this.fight.left : this.clear ? 0 : this.wisp.knots, !this.stage.rich) }
    p.glows(); for (const q of [h, m]) p.glow(q.x, q.y - 4, q.h * (q.four ? 0.55 : 0.32), [0.02, 0.01, 0.1], -0.55, 17); if (this.stage.rich) { h.draw(p, sc.look, t, true); m.draw(p, sc.look, t, true) } h.draw(p, sc.look, t); if (save.mate === 'moku' && save.who === 'yuki' && Math.abs(h.hand[0] - m.hand[0]) < 420) this.leash(); m.draw(p, sc.look, t)
    this.fight?.draw(p, t); this.marks(t); this.stage.frontal(cx, cy, vw, vh, t); p.end({ bloom: 0.62, edge: 0.62, grey: this.grey, grain: 1, fade: [0.03, 0.03, 0.11], f: this.fade })
  }
  private leash() { const p = this.p, [ax, ay] = this.hero.hand, [bx, by] = this.mate.hand, sag = Math.max(10, 90 - Math.abs(bx - ax) * 0.3); p.flat(); let x = ax, y = ay; for (let i = 1; i <= 10; i++) { const u = i / 10, X = ax + (bx - ax) * u, Y = ay + (by - ay) * u - sag * 4 * u * (1 - u); p.seg(x, y, X, Y, 1.7, 1.7, [0.3, 0.5, 0.62], 0.95); x = X; y = Y } }
  private people(t: number) { const n = NPC[save.area]; if (!n) return; if (save.area === 'eki' && save.q > 3 && save.q !== 9 && this.stage.train > 0.4) return; const tex = this.npc[n.img], w = n.h * tex.w / tex.h, p = this.p, x = n.x - w / 2, k = 0.9 + 0.06 * Math.sin(t * 1.2); p.glows(); p.glow(n.x, n.y + n.h * 0.55, n.h * 0.9, [1, 0.8, 0.6], 0.2); p.pic(tex); p.quad(x, n.y - n.h * 0.5, w, n.h * 0.5, [0.7, 0.6, 1], 0.16, [0, 1, 1, 0]); p.quad(x, n.y, w, n.h * (1 + 0.006 * Math.sin(t * 1.6)), [1, 1, 1], k) }
  /** 心の中への入口。糸の渦と光 */
  private rift(t: number) { const g = GATE[save.area]; if (!g || save.q < g.q) return; const p = this.p, on = save.q === g.q, x = g.x, y = 150, a = on ? 1 : 0.3, C: RGB[] = [[0.4, 0.95, 0.95], [0.8, 0.55, 1], [1, 0.75, 0.55]]; p.glows(); p.glow(x, y, 330, [0.45, 0.5, 1], 0.4 * a, 400); p.glow(x, y, 120, [0.03, 0.02, 0.12], -0.85 * a, 210); p.glow(x, y, 60, [0.9, 0.95, 1], 0.5 * a, 130); p.flat(); for (let i = 0; i < 9; i++) { let q = 0, r = 0; for (let j = 0; j <= 20; j++) { const u = j / 20, w = u * 4.6 + i * 0.7 + t * (0.5 + i * 0.05), k = 60 + u * 92 + Math.sin(t + i) * 9, X = x + Math.cos(w) * k * 0.72, Y = y + Math.sin(w) * k * 1.3; if (j) p.seg(q, r, X, Y, 2.4 * (1 - u) + 0.6, 2.4 * (1 - u) + 0.5, C[i % 3], a * (1 - u) * 0.9); q = X; r = Y } } }
  /** 次の間をかくす霧 */
  private veil(cx: number, vw: number) { const p = this.p, f = this.stage.s.fog, D: RGB = [f[0] * 0.5, f[1] * 0.5, f[2] * 0.62]; p.glows(); const put = (x: number, d: number) => { for (let i = 0; i < 6; i++) p.glow(x + d * (330 + i * 260), 120 + (i % 2) * 190, 430, D, -0.96, 760) }; if (this.room < 3) put(DOOR[this.room], 1); if (this.room > 0) put(DOOR[this.room - 1], -1); void cx; void vw }
  private marks(t: number) {
    const p = this.p; if (this.state !== 'walk') return; p.glows(); for (const l of LOOKS[save.area] ?? []) if (this.dive < 0 && l.bit && !save.bits.includes(l.bit)) { const k = 0.5 + 0.5 * Math.sin(t * 2.6); p.glow(l.x, 40, 46, [1, 0.9, 0.6], 0.35 + 0.3 * k); p.glow(l.x, 40, 10, [1, 1, 0.9], 0.9, 26 + 10 * k); p.glow(l.x, 40, 26 + 10 * k, [1, 1, 0.9], 0.9, 8) }
    if (who(save.who).see && this.dive < 0) { const l = (LOOKS[save.area] ?? []).find((q) => q.bit && !save.bits.includes(q.bit)); if (l) { const h = this.hero, d = Math.sign(l.x - h.x); for (let i = 0; i < 4; i++) { const u = (t * 0.7 + i / 4) % 1; p.glow(h.x + d * (60 + u * 240), h.y + 330 + Math.sin(u * 12) * 16, 11 - u * 5, [0.6, 1, 0.85], Math.sin(u * 3.14) * 0.9) } } }
    const a = this.aim(); if (!a) return; const npc = this.dive < 0 && !a.far && save.q % 3 !== 1, y = (npc ? 330 : this.dive >= 0 ? (this.clear ? 470 : 420) : a.far ? 330 : 470) + Math.sin(t * 3) * 14; p.glow(a.x + (npc ? 5 : 0), y + 8, 90, [1, 0.8, 0.45], 0.35); p.flat(); const x = a.x + (npc ? 5 : 0), c: RGB = [1, 0.9, 0.62]; if (a.far) { const d = a.x > 1900 ? 1 : -1; p.seg(x - d * 26, y + 26, x + d * 8, y, 5, 5, c, 1); p.seg(x - d * 26, y - 26, x + d * 8, y, 5, 5, c, 1) } else { p.seg(x - 26, y + 24, x, y - 6, 5, 5, c, 1); p.seg(x + 26, y + 24, x, y - 6, 5, 5, c, 1) }
  }
}
