import { Mesh, Vector3, Vector4 } from 'three'
import { sound } from '@hito/core/audio'
import { U } from '@hito/world/material'
import { applyTone } from '@hito/world/palette'
import { noiseTexture } from '@hito/world/noise'
import { DOG } from '@hito/actors/poses'
import { HUE, Shade, Walker, sample, turn } from './being'
import type { Shell, Sort } from './being'
import { Build } from './build'
import type { C3 } from './build'
import { CR } from './crystal'
import { Dots, rain } from './fx'
import { THEMES, makeLand } from './land'
import type { Land } from './land'
import { L, WORLD, paint } from './look'
import { Pad } from './pad'
import { COL } from './parts'
import { SKIN } from './place'
import type { Place } from './place'
import { GATE, HOMES, deck, makeTown } from './town'
import { Spirit, other } from './spirit'
import type { Side } from './spirit'
import { UI } from './ui'
import { View } from './view'
import { BOND, ENDING, FACES, INTRO, LANDSEE, RIVALS, SIDES, TOWNER, UNSAID } from './words'

const GOLD: C3 = [1, 0.62, 0.24], BLUE: C3 = [0.35, 0.75, 1], KEY = 'vasuto-tomori-1', AIR = [1, 2, 5, 0], wait = (s: number) => new Promise<void>((r) => setTimeout(r, s * 1000))
type Kind = 'share' | 'give' | 'take'
type Save = { lit: number; hold: number; got: boolean[][]; kind: (Kind | null)[]; owe: number; seen: boolean; end: boolean }
const fresh = (): Save => ({ lit: 0, hold: 0, got: [0, 1, 2, 3].map(() => [false, false, false]), kind: [null, null, null, null], owe: 0, seen: false, end: false })
const load = (): Save => { try { const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Save | null; if (s && Array.isArray(s.got) && s.got.length === 4) return { ...fresh(), ...s } } catch { /* はじめから */ } return fresh() }
type Orb = { p: Vector3; state: 'bud' | 'carry' | 'fall' | 'fly'; i: number; t: number; from?: Vector3 }
type Lunge = { from: Vector3; to: Vector3; foe: Shade; t: number; done: boolean }
/** ふたりの技が届く広さ */
const DUO_R = 8.5
type Bolt = { p: Vector3; vx: number; vz: number; t: number; mine: boolean }

export class Game {
  view: View; ui = new UI(); pad: Pad; save = load(); town!: Place; land: Land | null = null; me = new Walker('yuki'); moku = new Walker('moku', true); spirit = new Spirit(this.moku); rival: Walker | null = null; folk: { w: Walker; name: string; say: string[]; n: number }[] = []; dots = new Dots(); rainy = rain()
  state: 'title' | 'play' | 'busy' = 'title'; orbs: Orb[] = []; shades: Shade[] = []; bolts: Bolt[] = []; act: { label: string; f: () => void } | null = null; time = 0; safe = 0; cool = 0; cast = 9; howl = 9; dogCd = 0; dogWait: Vector3 | null = null; door = 0; latch = false; private doorM: Mesh[] = []; private plates: Mesh[] = []; private step_ = 0; private kick = new Vector3(); private bite = 0; private lunge: Lunge | null = null; private shield = 0; private lastPeel: 'yuki' | 'moku' | null = null; private toldFull = false; private guard = 0; private rfire = 0; private face_ = -1; private taught = new Set<string>(); private rings: { x: number; z: number; t: number }[] = []; private hist: Vector3[] = []; private mv = 0; private spawnB = false; private spawnR = false
  constructor(cv: HTMLCanvasElement) { this.view = new View(cv); this.pad = new Pad(cv, document.querySelector('#knob')!) }
  async open() {
    L.uNz.value = noiseTexture(); U.uNoi.value = L.uNz.value; U.uFogK.value = 0; applyTone(); (U.uBeamA.value as Vector4).w = 0; this.town = makeTown(); this.town.skin = SKIN; const S = this.view.scene; S.add(this.town.root, this.dots.p, this.rainy); this.spirit.addTo(S); this.rainy.visible = false
    for (const t of TOWNER) this.folk.push({ w: new Walker(t.id, false, 1, t.style), name: t.name, say: t.say, n: 0 }); for (const w of [this.me, this.moku, ...this.folk.map((f) => f.w)]) S.add(w.rig.mesh, w.sh)
    TOWNER.forEach((t, i) => { const w = this.folk[i].w; w.pos.set(t.x, this.ground(t.x, t.z), t.z); w.yaw = Math.atan2(-t.x, -t.z) }); await Promise.all([this.me.ready, this.moku.ready])
    this.pad.bind(this.ui.wave, 'wave'); this.pad.bind(this.ui.dark, 'dark'); this.pad.bind(this.ui.dog, 'dog'); this.pad.bind(this.ui.act, 'act'); this.home(true); this.place(0, 7.4, Math.PI); this.title()
  }
  // ---- 場所
  ground(x: number, z: number) { const P = this.land?.P ?? this.town; return this.land ? P.h(x, z) : Math.max(P.h(x, z), deck(x, z)) }
  /** 歩ける所へ押しもどす */
  fit = (v: Vector3, r: number) => { const P = this.land?.P ?? this.town; P.push(v, r); if (this.land) { const f = this.land.inside, e = 0.2; for (let i = 0; i < 3; i++) { const d = f(v.x, v.z) - r * 0.6; if (d >= 0) break; const gx = f(v.x + e, v.z) - f(v.x - e, v.z), gz = f(v.x, v.z + e) - f(v.x, v.z - e), l = Math.hypot(gx, gz) || 1; v.x -= (gx / l) * d * 1.02; v.z -= (gz / l) * d * 1.02 } if (v.z > 31.6) v.z = 31.6 } else { const l = Math.hypot(v.x, v.z), m = 29.6; if (l > m) { v.x *= m / l; v.z *= m / l } if (v.z < GATE.z + 0.8) v.z = GATE.z + 0.8 } v.y = this.ground(v.x, v.z) }
  private place(x: number, z: number, yaw: number) { this.me.pos.set(x, 0, z); this.fit(this.me.pos, 0.35); this.me.yaw = yaw; this.moku.pos.copy(this.me.pos); this.moku.pos.x += 1.1; this.fit(this.moku.pos, 0.3); this.moku.yaw = yaw; this.dogWait = null; this.hist.length = 0; this.view.look(this.me.pos, -1) }
  private lights() { const on = L.uOn.value as Float32Array; on.fill(0); on[0] = 1; on[10] = 0.45 + (0.55 * this.save.lit) / 12; for (let i = 0; i < 9; i++) on[i + 1] = i < this.save.lit ? 1 : 0.0; for (let i = 0; i < 4; i++) on[11 + i] = this.save.kind[i] === 'share' || this.save.kind[i] === 'give' ? 1 : 0; CR.uPow.value = 0.25 + (0.75 * this.save.lit) / 12 }
  home(first = false) {
    this.wipe(); if (this.land) { this.land.P.root.removeFromParent(); this.land.P.root.traverse((o) => { const m = o as Mesh; m.geometry?.dispose() }); this.land.P.lm.tex.dispose(); this.land.P.pt.dispose(); this.land = null } this.lights(); this.town.show(true); this.view.shade(0, 0, 42, SKIN); this.rainy.visible = false; this.folk.forEach((f) => f.w.see(true)); if (!first) this.place(0, GATE.z + 3.2, 0)
    // 分け合った人が、街をたずねてくる
    RIVALS.forEach((r, i) => { const k = this.save.kind[i]; if (k && k !== 'take' && !this.folk.some((f) => f.w.id === r.id)) { const w = new Walker(r.id, false, 1, r.style), [x, z] = [[13.6, -5.2], [-6.6, 9.4], [-11.6, -4.4], [6.4, 9]][i]; w.pos.set(x, this.ground(x, z), z); w.yaw = Math.atan2(-x, -z); this.view.scene.add(w.rig.mesh, w.sh); this.folk.push({ w, name: r.name, say: r.town, n: 0 }) } })
    if (this.save.hold) for (let i = 0; i < this.save.hold; i++) this.orbs.push({ p: this.me.pos.clone(), state: 'carry', i: -1, t: 0 }); sound.air(-1); this.ui.lamps(this.save.lit, this.carry)
  }
  private wipe() { this.lunge = null; this.spirit.clear(); this.shades.forEach((s) => s.drop()); this.shades = []; this.orbs = []; this.bolts = []; this.dots.clear(); this.dots.orbs = []; if (this.rival) { this.rival.rig.mesh.removeFromParent(); this.rival.sh.removeFromParent(); this.rival = null } for (const m of [...this.doorM, ...this.plates]) m.removeFromParent(); this.doorM = []; this.plates = []; this.latch = false; this.door = 0; this.spawnB = this.spawnR = false; this.guard = 0 }
  private enter(id: number) {
    const own = this.own; this.wipe(); const on = L.uOn.value as Float32Array; on.fill(1); on[10] = 0.12; const D = (this.land = makeLand(id)), P = D.P, S = this.view.scene, g = this.save.got[id]; this.town.show(false); this.folk.forEach((f) => f.w.see(false)); S.add(P.root); P.show(true); this.view.shade(P.cx, P.cz, 74, P.skin); this.rainy.visible = D.rain
    const at = (i: number, [x, z]: [number, number]) => { if (!g[i]) this.orbs.push({ p: new Vector3(x, this.ground(x, z) + 1.1, z), state: 'bud', i, t: 0 }) }; at(0, [D.A[0], D.A[1] - 2.5]); at(1, D.B); if (!this.save.kind[id]) { const r = RIVALS[id], w = (this.rival = new Walker(r.id, false, 1, r.style)); w.pos.set(D.C[0] + 1.6, 0, D.C[1] - 1.4); this.fit(w.pos, 0.3); w.yaw = 0; S.add(w.rig.mesh, w.sh) } if (!g[2]) at(2, [D.C[0], D.C[1] - 1.5])
    if (!g[0]) { const w = SIDES[id]; for (const [x, z, k] of [[-4.6, -1.2, 'red'], [-4.2, -4.4, 'red'], [4.4, -1.6, 'blue'], [4, -4.8, 'blue']] as [number, number, Sort][]) { const s = this.haunt(D.A[0] + x, D.A[1] + z, k); s.yaw = k === 'red' ? 1.57 : -1.57 } void w } this.face_ = -1; this.unsaid = Math.floor(Math.random() * 6)
    // 二人の扉
    const mat = paint(WORLD), panel = (s: number) => { const b = new Build(); b.box(3, 2.7, 0.42, { c: COL.iron, k: 6 }, 1, 0.9); for (const y of [0.35, 1.3, 2.25]) b.at(0, y, 0.24, 0, () => b.box(2.8, 0.14, 0.12, { c: [0.24, 0.16, 0.09], k: 6 })); b.at(-s * 1.2, 1.15, 0.26, 0, () => b.lathe([[0.42, 0], [0.42, 0.1], [0.3, 0.1], [0.3, 0]], 16, { c: COL.iron, e: [0.12, 0.7, 0.66] }), 1.5708); const m = new Mesh(b.geo, mat); m.castShadow = true; return m }
    for (const s of [-1, 1]) { const m = panel(s); this.doorM.push(m); S.add(m) } P.hits.push({ x: D.door[0], z: D.door[1], w: 6.4, d: 0.8, ry: 0, on: () => this.door < 0.75 })
    for (const [x, z] of [D.plate, D.inner]) { const b = new Build(); b.lathe([[1.15, 0], [1.15, 0.1], [0.85, 0.14], [0.01, 0.14]], 20, { c: COL.stone, k: 3 }, 1.4); b.at(0, 0.145, 0, 0.4, () => { for (let i = 0; i < 4; i++) b.at(0, 0, 0, i * 1.571, () => { for (const [u, v] of [[-0.14, 0.35], [0.14, 0.35]]) b.at(u, 0, v, 0, () => b.box(0.13, 0.03, 0.2, { c: [0.1, 0.1, 0.1], e: [0.15, 1, 0.95] })) }) }); const m = new Mesh(b.geo, mat); m.position.set(x, this.ground(x, z) - 0.02, z); this.plates.push(m); S.add(m); P.lm.add(x, z, 3.4, [0.1, 0.42, 0.42]) } P.lm.bake(on)
    if (g[1]) this.latch = true; this.place(D.start[0], D.start[1], Math.PI); for (let i = 0; i < own; i++) this.orbs.push({ p: this.me.pos.clone(), state: 'carry', i: -1, t: 0 }); sound.air(AIR[id]); this.ui.lamps(this.save.lit, this.carry); this.doors(9)
  }
  private unsaid = 0; private flip = 0
  private haunt(x: number, z: number, sort: Sort = 'grudge', big = false) { const v = new Vector3(x, 0, z), id = this.land!.id; this.fit(v, 0.6); const a: Shell[] = this.flip++ % 2 ? ['gold', 'ink'] : ['ink', 'gold'], sh: Shell[] = sort === 'red' ? ['gold', 'gold'] : sort === 'blue' ? ['ink', 'ink'] : big ? [...a, ...a] : a, s = new Shade(v.x, v.y, v.z, sort, sh, sort === 'grudge' ? UNSAID[id][this.unsaid++ % 6] : SIDES[id][sort], big); s.add(this.view.scene); this.shades.push(s); return s }
  /** 殻のほどき方を、はじめて会った時にだけ伝える */
  private teach(k: string, t: string, s = 5) { if (this.taught.has(k)) return false; this.taught.add(k); this.ui.say('', t, s); return true }
  private struck(s: Shade, by: Side, x: number, z: number, who: 'yuki' | 'moku' = 'yuki') { const r = s.touch(by, x, z); if (r === 'no') { if (s.live) { sound.play('guard'); this.teach(`no-${by}`, by === 'light' ? '金の殻には、光がまぶしすぎる。闇の技で、休ませよう。' : '藍の殻は、もう闇の中にいる。光の技で、ひらこう。') } return } this.spirit.gain(this.lastPeel && this.lastPeel !== who ? 0.18 : 0.1); this.lastPeel = who; this.dots.burst(s.pos, 16, 3.4, HUE[by === 'light' ? 'ink' : 'gold'], 0.4); sound.play('hit', by === 'light' ? 1.25 : 0.8); if (r === 'calm') { sound.play('listen', 0.9); this.teach('calm', '殻がほどけた。そばへ行って、言葉を聞こう。') } }
  /** 近くで座りこんでいる者の声を聞き、見送る */
  private hear(s: Shade) { s.send(); this.me.yaw = Math.atan2(s.pos.x - this.me.pos.x, s.pos.z - this.me.pos.z); this.ui.say('', s.words, 4.2); if (this.moku.pos.distanceTo(s.pos) < 3) this.spirit.gain(0.12); this.free(s) }
  /** 闇の技。足もとから静けさがひろがり、近くの者を休ませる */
  private hushed() { const p = this.me.pos; this.rings.push({ x: p.x, z: p.z, t: 0 }); sound.play('swirl', 0.6); for (let i = 0; i < 34; i++) { const a = (i / 34) * 6.283; this.dots.add(p.x + Math.sin(a) * 0.5, p.y + 0.25, p.z + Math.cos(a) * 0.5, Math.sin(a) * 7.4, 0.25, Math.cos(a) * 7.4, 0.85, [0.36, 0.28, 1], 0.75) } for (const s of this.shades) { const dx = s.pos.x - p.x, dz = s.pos.z - p.z, d = Math.hypot(dx, dz); if (d < 4.4 && s.st !== 'gone') this.struck(s, 'dark', dx / (d || 1), dz / (d || 1)) } }
  /** 自分のものになった灯り。落とした分も数え、なくさない */
  private get own() { return this.orbs.filter((o) => o.i < 0).length }
  get carry() { return this.orbs.filter((o) => o.state === 'carry').length }
  private keep() { this.save.hold = this.own; try { localStorage.setItem(KEY, JSON.stringify(this.save)) } catch { /* 保存できない端末でも遊べる */ } }
  // ---- 場面
  private async fade(f: () => void | Promise<void>) { this.state = 'busy'; this.pad.on = false; this.pad.clear(); this.ui.hud(false); for (let i = 0; i <= 14; i++) { this.view.fade = i / 14; await wait(0.03) } await f(); await wait(0.25); void (async () => { for (let i = 14; i >= 0; i--) { this.view.fade = i / 14; await wait(0.035) } })() }
  private play() { this.state = 'play'; this.pad.on = true; this.ui.hud(true); this.ui.lamps(this.save.lit, this.carry) }
  title() { this.state = 'title'; this.view.fade = 0; this.view.pitch = 0.36; this.view.far = 1.0; this.ui.title(this.save.seen, () => void this.begin(false), () => void this.begin(true)) }
  private async begin(anew: boolean) {
    sound.home(); sound.air(-1); if (anew) { this.save = fresh(); for (const f of this.folk.splice(TOWNER.length)) { f.w.rig.mesh.removeFromParent(); f.w.sh.removeFromParent() } this.orbs = []; this.lights(); this.town.lm.bake(L.uOn.value as Float32Array) } this.ui.closeTitle(); this.state = 'busy'
    if (!this.save.seen) { await this.ui.lines(INTRO); this.save.seen = true; this.keep() } this.play(); this.hint(); }
  private hint() { const s = this.save, n = this.carry; this.ui.goal(this.land ? (this.left() ? `灯りを さがす` : '門から 街へ 帰る') : n ? '結晶に 灯りを わたす' : s.lit >= 12 ? '灯りの もどった街を 歩く' : '北の門から 旅に出る') }
  private left() { return this.land ? this.save.got[this.land.id].filter((g) => !g).length : 0 }
  private async go(id: number) { await this.fade(() => this.enter(id)); const T = THEMES[id]; this.ui.name(T.name); await wait(0.9); this.play(); this.hint(); await wait(2.4); this.ui.say('', LANDSEE[id], 5) }
  private map() { this.state = 'busy'; this.pad.clear(); this.pad.on = false; sound.play('ui'); this.ui.map(THEMES.map((t, i) => ({ name: t.name, line: t.line, got: this.save.got[i], kind: this.save.kind[i] })), (i) => { if (i < 0) { this.play(); return } void this.go(i) }) }
  private async back() { sound.play('seal'); await this.fade(() => { this.save.hold = this.own; this.home() }); this.ui.name('灯りの街'); await wait(0.6); if (this.save.owe) { const n = this.save.owe; this.save.owe = 0; for (let i = 0; i < n; i++) this.orbs.push({ p: new Vector3(1.4, 1, GATE.z + 5), state: 'fall', i: -1, t: 0 }); this.ui.say('', '門の前に、灯りがひとつ届いていた。ゆずった人からだ。', 6) } this.play(); this.hint(); this.keep() }
  private async offer() {
    this.state = 'busy'; this.pad.on = false; this.pad.clear(); this.act = null; this.ui.hud(false); this.me.yaw = Math.atan2(-this.me.pos.x, -this.me.pos.z); const mine = this.orbs.filter((o) => o.state === 'carry')
    for (const o of mine) { o.state = 'fly'; o.from = o.p.clone(); o.t = 0; sound.play('listen'); await wait(1.25); this.orbs = this.orbs.filter((q) => q !== o); this.save.lit++; const i = this.save.lit - 1; this.lights(); this.dots.burst(new Vector3(0, 2.2, 0), 26, 3, BLUE, 0.5, 2.4); sound.lamp(this.save.lit); if (i < 9) { const h = HOMES[i], on = L.uOn.value as Float32Array; on[i + 1] = 0; this.focus = new Vector3(h.x * 0.8, 0, h.z * 0.8); await wait(1.1); for (let k = 1; k <= 10; k++) { on[i + 1] = k / 10; if (k % 2 === 0) this.town.lm.bake(on); await wait(0.05) } sound.play('seal'); this.ui.say('', `${h.name}に、灯りがもどった。`, 2.6); await wait(1.7) } else { this.town.lm.bake(L.uOn.value as Float32Array); this.ui.say('', '結晶が、いっそう明るくなった。', 2.2); await wait(1.2) } this.ui.lamps(this.save.lit, this.carry); this.keep() }
    this.focus = null; await wait(0.7); this.keep(); if (this.save.lit >= 12 && !this.save.end) { this.save.end = true; this.keep(); await this.finale() } this.play(); this.hint()
  }
  private async finale() { this.focus = new Vector3(0, 0, -6); this.view.pitch = 0.36; this.wide = 1; sound.play('clear'); await this.ui.lines(ENDING(this.save.kind.filter((k) => k && k !== 'take').length)); this.focus = null; this.wide = 0 }
  focus: Vector3 | null = null; wide = 0
  /** 灯りの前の人と話し、三つから選ぶ */
  private async meet() {
    const D = this.land!, r = RIVALS[D.id], w = this.rival!; this.state = 'busy'; this.pad.on = false; this.pad.clear(); this.act = null; this.ui.hud(false); w.yaw = Math.atan2(this.me.pos.x - w.pos.x, this.me.pos.z - w.pos.z); this.me.yaw = w.yaw + Math.PI; await this.ui.talk(r.name, r.meet)
    const k = (['share', 'give', 'take'] as Kind[])[await this.ui.choose([['分け合う', '二人で灯りを守る'], ['ゆずる', 'この灯りは、わたさずに帰る'], ['持ち帰る', '街のために、受けとる']])]
    const orb = this.orbs.find((o) => o.i === 2 && o.state === 'bud')!; await this.ui.talk(r.name, [r[k]])
    if (k === 'share') { this.guard = 1; for (const a of [0, 1.6, 3.1, 4.7]) this.haunt(D.C[0] + Math.sin(a) * 6, D.C[1] + Math.cos(a) * 6, 'grudge', a === 3.1).st = 'come'; sound.play('warn'); this.play(); this.ui.goal('二人で 灯りを 守る'); return }
    this.save.kind[D.id] = k; if (k === 'give') { this.save.got[D.id][2] = true; this.save.owe++; orb.state = 'fly'; orb.from = orb.p.clone(); orb.t = -9; this.orbs = this.orbs.filter((o) => o !== orb); this.dots.burst(orb.p, 20, 1.5, GOLD); sound.play('listen'); this.leave = true } else { this.take(orb); this.leave = true } this.keep(); this.play(); this.hint()
  }
  private leave = false
  private async shared() { const D = this.land!, r = RIVALS[D.id]; this.guard = 0; this.state = 'busy'; this.pad.on = false; this.pad.clear(); this.ui.hud(false); await wait(0.8); const o = this.orbs.find((q) => q.i === 2 && q.state === 'bud'); if (o) { this.dots.burst(o.p, 34, 3, GOLD, 0.5); sound.play('memory'); this.take(o) } this.save.kind[D.id] = 'share'; this.keep(); await wait(0.6); await this.ui.talk(r.name, [r.after]); this.leave = true; this.play(); this.hint() }
  private take(o: Orb) { if (o.i >= 0 && this.land) this.save.got[this.land.id][o.i] = true; o.i = -1; o.state = 'carry'; o.t = 0; this.dots.burst(o.p, 18, 2, GOLD, 0.4); sound.lamp(this.carry); sound.play('seal'); this.keep(); this.ui.lamps(this.save.lit, this.carry); this.hint() }
  // ---- 一こま
  private doors(dt: number) { const D = this.land; if (!D) return; const on = (p: [number, number], v: Vector3) => Math.hypot(v.x - p[0], v.z - p[1]) < 1.35; const a = on(D.plate, this.me.pos) || on(D.plate, this.moku.pos), b = on(D.inner, this.me.pos); if (b && !this.latch) { this.latch = true; this.dogWait = null; sound.play('guard'); this.ui.say('', '歯車がかみ合い、扉がひらいたままになった。', 4) } const open = a || b || this.latch; if (open && this.door < 0.02 && dt < 1) sound.play('heavy'); this.door += ((open ? 1 : 0) - this.door) * (1 - Math.exp(-3.2 * dt)); this.doorM.forEach((m, i) => { const s = i ? 1 : -1; m.position.set(D.door[0] + s * (1.5 + this.door * 2.7), this.ground(D.door[0], D.door[1]) - 0.15, D.door[1]) }); [D.plate, D.inner].forEach((p, i) => { const down = i ? this.latch : a; this.plates[i].position.y += (this.ground(p[0], p[1]) - (down ? 0.1 : 0.02) - this.plates[i].position.y) * Math.min(1, dt * 8) }) }
  private hurt(dx: number, dz: number) { if (this.safe > 0 || this.shielded(dx, dz)) return; this.safe = 1.7; this.kick.set(dx * 7, 0, dz * 7); sound.play('hurt'); this.ui.flash(); const o = this.orbs.filter((q) => q.state === 'carry').pop(); if (o) { o.state = 'fall'; o.t = 0; const v = this.me.pos.clone(); v.x += dx * 2.6; v.z += dz * 2.6; this.fit(v, 0.6); o.from = v; this.ui.say('', '灯りを落とした。近づいて、拾おう。', 2.6); this.keep(); this.ui.lamps(this.save.lit, this.carry) } }
  /** 灯りを持つユキが打たれそうな時、近くのモクが間に入る。しばらくは続けてできない */
  private shielded(dx: number, dz: number) {
    const d = this.moku; if (this.shield > 0 || !this.carry || this.dogWait || d.pos.distanceTo(this.me.pos) > 4) return false
    this.shield = 14; this.safe = 1.2; this.lunge = null; d.pos.set(this.me.pos.x - dx * 0.95, 0, this.me.pos.z - dz * 0.95); this.fit(d.pos, 0.28); d.yaw = Math.atan2(-dx, -dz); this.spirit.strike()
    for (const s of this.shades) if (s.live && s.pos.distanceTo(d.pos) < 2.6) { s.stun = 1.6; s.push.set(-dx * 8, 0, -dz * 8) }
    this.dots.burst(d.pos, 22, 3.6, HUE[this.spirit.side === 'light' ? 'gold' : 'ink'], 0.4); sound.play('just'); this.teach('guard', BOND.guard, 3); return true
  }
  private fire(p: Vector3, yaw: number, mine: boolean) { this.bolts.push({ p: new Vector3(p.x + Math.sin(yaw) * 0.6, p.y + 1, p.z + Math.cos(yaw) * 0.6), vx: Math.sin(yaw) * 17, vz: Math.cos(yaw) * 17, t: 0, mine }); sound.play('pulse', mine ? 1 : 1.3) }
  private aim(p: Vector3, yaw: number, far: number, cone = 1.2) { let b: Shade | null = null, m = 1e9; for (const s of this.shades) if (s.live) { const dx = s.pos.x - p.x, dz = s.pos.z - p.z, d = Math.hypot(dx, dz), a = Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - yaw), Math.cos(Math.atan2(dx, dz) - yaw))); if (d < far && (a < cone || d < 2.5) && d + a * 3 < m) { m = d + a * 3; b = s } } return b }
  private casting = 0
  step(dt: number) {
    this.time += dt; L.uT.value = this.time; U.uTime.value = this.time; const me = this.me, P = this.pad, play = this.state === 'play'; P.read(); this.safe -= dt; this.cool -= dt; this.cast += dt; this.howl += dt; this.dogCd -= dt
    // 歩く
    let vx = 0, vz = 0; if (play) { vx = P.x * 5.4; vz = P.y * 5.4 } if (this.spirit.together) vx = vz = 0; const sp = Math.hypot(vx, vz), slow = this.cast < 0.34 ? 0.25 : 1; if (sp > 0.2) me.yaw = turn(me.yaw, Math.atan2(vx, vz), 1 - Math.exp(-13 * dt)); this.mv += (sp * slow - this.mv) * (1 - Math.exp(-12 * dt)); const bx = me.pos.x, bz = me.pos.z; me.pos.x += (sp > 0.2 ? Math.sin(me.yaw) * this.mv : 0) * dt + this.kick.x * dt; me.pos.z += (sp > 0.2 ? Math.cos(me.yaw) * this.mv : 0) * dt + this.kick.z * dt; this.kick.multiplyScalar(Math.exp(-7 * dt)); this.fit(me.pos, 0.36); me.v = Math.min(this.mv, Math.hypot(me.pos.x - bx, me.pos.z - bz) / Math.max(dt, 1e-3) + 0.4) * (sp > 0.2 ? 1 : 0)
    if ((this.step_ += me.v * dt) > 2.4) this.step_ = 0
    if (play && !this.spirit.together && P.take('wave') && this.cool <= 0 && this.land) { const t = this.aim(me.pos, me.yaw, 11, 1.4); if (t) me.yaw = Math.atan2(t.pos.x - me.pos.x, t.pos.z - me.pos.z); this.fire(me.pos, me.yaw, true); this.pair('light'); this.cool = 0.36; this.cast = 0; this.casting = 0 }
    if (play && !this.spirit.together && P.take('dark') && this.cool <= 0 && this.land) { this.hushed(); this.pair('dark'); this.cool = 0.62; this.cast = 0; this.casting = 1 }
    this.rings = this.rings.filter((q) => (q.t += dt) < 0.9); { const q = this.rings[0], v = L.uDusk.value as Vector4; if (q) v.set(q.x, q.z, 4.8 * Math.min(1, q.t * 3.2), Math.sin(Math.min(1, q.t / 0.9) * 3.14)); else v.w = 0 }
    me.act = this.spirit.together ? sample(me.moves.manto, 0.1 + this.duoT) : this.cast < 0.42 ? sample(me.moves.hit[this.casting ? 2 : 0], 0.1 + this.cast) : null; me.step(dt); me.rig.mesh.material.uniforms.uHit.value = Math.max(0, this.safe - 1.4) * 2
    this.dog(dt, play)
    // 波動
    this.bolts = this.bolts.filter((b) => { b.t += dt; b.p.x += b.vx * dt; b.p.z += b.vz * dt; this.dots.add(b.p.x, b.p.y, b.p.z, 0, 0, 0, b.mine ? 1.5 : 1.1, b.mine ? [1, 0.82, 0.5] : [1, 0.5, 0.6], 0.2); if (Math.random() < 0.6) this.dots.add(b.p.x, b.p.y, b.p.z, (Math.random() - 0.5) * 2, Math.random() * 1.5, (Math.random() - 0.5) * 2, 0.3, [0.8, 0.9, 1], 0.5); for (const s of this.shades) if (s.live && Math.hypot(s.pos.x - b.p.x, s.pos.z - b.p.z) < (s.big ? 1.15 : 0.85)) { const l = Math.hypot(b.vx, b.vz); this.struck(s, 'light', b.vx / l, b.vz / l); return false } return b.t < 0.62 })
    let near = 0; { const n = (k: Sort) => this.shades.filter((s) => s.sort === k && s.live).length, a = n('red'), b = n('blue'); if (a + b && this.shades.some((s) => s.sort !== 'grudge' && !s.live)) { const one = !a || !b; for (const s of this.shades) if (s.sort !== 'grudge') s.rush = one ? 1.45 : 1; if (one && play) this.teach('one', '片方だけを止めると、もう片方が勢いづく。', 4) } } for (const s of this.shades) { const b = s.step(play ? dt : dt * 0.15, me.pos, this.fit); if (s.live && Math.hypot(s.pos.x - me.pos.x, s.pos.z - me.pos.z) < 9) { near++; if (play && s.st !== 'rest') this.teach(s.shells[0], s.shells[0] === 'gold' ? '金の殻は、まぶしさに疲れた心。闇の技で、休ませよう。' : '藍の殻は、閉じこもった心。光の技で、ひらこう。') } if (b && play && s.live) { const dx = me.pos.x - s.pos.x, dz = me.pos.z - s.pos.z, d = Math.hypot(dx, dz) || 1; this.hurt(dx / d, dz / d) } } this.shades = this.shades.filter((s) => { if (s.st === 'gone' && s.t > 1.65) { s.drop(); return false } return true }); sound.heat = Math.min(1, near * 0.3); sound.tick()
    if (this.land) this.trip(dt, play); else if (play) this.stroll()
    for (const f of this.folk) if (!this.land) { const w = f.w, d = Math.hypot(w.pos.x - me.pos.x, w.pos.z - me.pos.z); if (d < 4) w.yaw = turn(w.yaw, Math.atan2(me.pos.x - w.pos.x, me.pos.z - w.pos.z), 1 - Math.exp(-4 * dt)); if (Math.hypot(w.pos.x - this.view.at.x, w.pos.z - this.view.at.z) < 24) w.step(dt) }
    this.glow(dt); this.ui.action(play ? this.act?.label ?? null : null); if (play && P.take('act') && this.act) { const f = this.act.f; this.act = null; f() }
    // 見る
    const V = this.view, T = this.state === 'title'; const want = T ? 0.30 : this.wide ? 0.30 : 0.8; V.pitch += (want - V.pitch) * (1 - Math.exp(-(T ? 9 : 1.5) * dt)); V.far += ((T ? 1.3 : this.wide ? 2 : this.spirit.together ? 0.7 : this.state === 'busy' && !this.focus && this.land ? 0.8 : 1) - V.far) * (1 - Math.exp(-(this.spirit.together ? 3.2 : 1.6) * dt)); const tgt = T ? new Vector3(Math.sin(this.time * 0.07) * 1.2, 1.5, 3) : this.focus ?? me.pos; V.look(tgt, T ? -1 : dt, this.focus || T ? [0, 0] : [Math.sin(me.yaw) * me.v * 0.22, Math.cos(me.yaw) * me.v * 0.16 - (V.port ? 0.9 : this.land ? 2.3 : 1.2)]); (L.uMan.value as Vector3).copy(me.pos).setY(me.pos.y + 0.8); (U.uHero.value as Vector3).copy(me.pos)
  }
  /** 心がほどけて、持っていた小さな灯りが空へ返る */
  private free(s: Shade) { this.dots.burst(s.pos, 30, 2.6, GOLD, 0.45, 2.6); for (let i = 0; i < 5; i++) this.dots.add(s.pos.x, s.pos.y + 0.8, s.pos.z, (Math.random() - 0.5) * 0.8, 1.4 + Math.random(), (Math.random() - 0.5) * 0.8, 0.7, GOLD, 2.6, -0.3); sound.play('die') }
  /** ユキの技と反対の側を、モクが受けもつ */
  private pair(by: Side) { this.spirit.side = other(by); if (this.shades.some((s) => s.live && s.pos.distanceTo(this.me.pos) < 10)) this.teach(`pair-${by}`, BOND[by], 4.5) }
  private duoT = 9; private duoHit = new Set<Shade>()
  /** ふたりの技。大きな光のモクが立ち、金と藍の輪がひろがって、届いた者の殻を二枚ずつほどく */
  private unite() {
    const me = this.me, d = this.moku; this.duoT = 0; this.duoHit.clear(); this.toldFull = false; this.lunge = null; this.safe = 2.4; this.howl = 0; this.dogCd = 3; this.lastPeel = null
    d.pos.set(me.pos.x + 0.95, 0, me.pos.z - 0.35); this.fit(d.pos, 0.28); d.yaw = 0.25; this.spirit.unite(me.pos, DUO_R / 0.96); sound.play('gather'); sound.play('howl')
  }
  private uniting(dt: number) {
    const was = this.duoT; this.duoT += dt; if (was < 0.55 && this.duoT >= 0.55) { sound.play('beam', 0.9); sound.play('seal') } if (this.duoT < 0.55 || was > 1.9) return
    const q = Math.min(1, ((this.duoT - 0.55) / 1.35) * 1.5), front = DUO_R * (1 - Math.pow(1 - q, 2.4)), p = this.me.pos
    if (q < 1) for (let i = 0; i < 5; i++) { const a = Math.random() * 6.283; this.dots.add(p.x + Math.sin(a) * front, p.y + 0.3, p.z + Math.cos(a) * front, Math.sin(a) * 1.5, 1.2 + Math.random(), Math.cos(a) * 1.5, 0.42, i % 2 ? HUE.gold : HUE.ink, 0.9) }
    for (const s of this.shades) { if (!s.live || this.duoHit.has(s)) continue; const dx = s.pos.x - p.x, dz = s.pos.z - p.z, l = Math.hypot(dx, dz); if (l > front) continue; this.duoHit.add(s); for (let i = 0; i < 2 && s.live; i++) this.struck(s, s.shells[0] === 'gold' ? 'dark' : 'light', dx / (l || 1), dz / (l || 1)); this.spirit.bond = 0 }
  }
  /** モクの殻ほどき。とびこんで、すれちがいざまに一枚。最後の一枚はユキに残す */
  private leap(dt: number) {
    const q = this.lunge!, d = this.moku, len = 0.46; q.t += dt; const k = Math.min(1, q.t / len), e = k * k * (3 - 2 * k); d.pos.lerpVectors(q.from, q.to, e); this.fit(d.pos, 0.28); d.act = sample(DOG.leap, k * 0.5)
    if (!q.done && k > 0.5) { q.done = true; const s = q.foe; if (s.live) { const dx = Math.sin(d.yaw), dz = Math.cos(d.yaw), side = this.spirit.side, fits = (s.shells[0] === 'gold') === (side === 'dark'); if (fits && s.shells.length > 1) this.struck(s, side, dx, dz, 'moku'); else { s.stun = 1.2; s.hit = 0.6; s.push.set(dx * 4, 0, dz * 4); sound.play('hit', 1.6); this.dots.burst(s.pos, 8, 2, HUE[side === 'light' ? 'gold' : 'ink'], 0.3); if (fits) this.teach('last', BOND.last, 3) } } }
    if (k >= 1) this.lunge = null
  }
  private dog(dt: number, play: boolean) {
    const d = this.moku, me = this.me, W = this.dogWait, S = this.spirit; this.shield -= dt; this.bite -= dt; this.uniting(dt); this.ui.dogReady(this.dogCd <= 0 || S.full, !!W, S.full && !!this.land)
    if (S.full && this.land && !this.toldFull && play) { this.toldFull = true; sound.play('listen', 1.2); this.ui.say('', BOND.full(this.pad.touch), 4) }
    if (play && !S.together && this.pad.take('dog')) { if (W) { this.dogWait = null; sound.play('ui') } else if (S.full && this.land) this.unite(); else if (this.dogCd <= 0) this.bark() }
    const foes = this.land ? this.shades.filter((s) => s.live && s.pos.distanceTo(me.pos) < 11) : []; S.step(dt, !this.land ? 0 : foes.length ? 1 : S.full ? 0.75 : 0.4, this.view.cam)
    if (S.together) { d.v = 0; d.act = this.duoT < 0.6 ? DOG.howl(this.duoT) : { ...DOG.stand(this.time), head: [-34, 0, 0], hair: [10, 0, 0], skirt: [-30, Math.sin(this.time * 9) * 20, 0] }; d.step(dt); return }
    if (this.lunge) { this.leap(dt); d.step(dt); return }
    // 殻の色が合う者を先に。いなければ、いちばん近い者の足を止める
    const free = play && !W && this.howl >= 1.3, fit = (s: Shade) => ((s.shells[0] === 'gold') === (S.side === 'dark') ? (s.shells.length > 1 ? 0 : 3) : 5), foe = free && this.bite < 0.7 ? foes.filter((s) => s.st !== 'rest' && s.pos.distanceTo(me.pos) < 8).sort((a, b) => fit(a) + a.pos.distanceTo(d.pos) - fit(b) - b.pos.distanceTo(d.pos))[0] ?? null : null
    if (foe && this.bite <= 0) { const x = foe.pos.x - d.pos.x, z = foe.pos.z - d.pos.z, l = Math.hypot(x, z); if (l < 4.6 && l > 0.6) { const to = d.pos.clone(); to.x += (x / l) * (l + 1.5); to.z += (z / l) * (l + 1.5); d.yaw = Math.atan2(x, z); this.bite = 2; this.lunge = { from: d.pos.clone(), to, foe, t: 0, done: false }; S.strike(); sound.play('dodge', 1.3); return } }
    // 戦いが終わったら、座りこんだ者のそばに寄りそう
    const calm = free && !foes.length && this.land ? this.shades.find((s) => s.st === 'calm' && s.pos.distanceTo(me.pos) < 7) ?? null : null
    let tx = me.pos.x - Math.cos(me.yaw) * 1.15 - Math.sin(me.yaw) * 0.5, tz = me.pos.z + Math.sin(me.yaw) * 1.15 - Math.cos(me.yaw) * 0.5, stop = 0.35; if (foe) { tx = foe.pos.x; tz = foe.pos.z; stop = 3 } else if (calm) { tx = calm.pos.x + 0.95; tz = calm.pos.z + 0.35; stop = 0.2 } if (W) { tx = W.x; tz = W.z; stop = 0.12 }
    // 道なりについて来る。まっすぐ行けない所では、歩いた跡をたどる
    const far = Math.hypot(me.pos.x - d.pos.x, me.pos.z - d.pos.z); const h = this.hist; if (!h.length || h[h.length - 1].distanceTo(me.pos) > 0.8) { h.push(me.pos.clone()); if (h.length > 90) h.shift() } if (!W && !foe && !calm && far > 4.5) { let b = 0; h.forEach((q, i) => { if (q.distanceTo(d.pos) < 1.6) b = i }); const q = h[Math.min(h.length - 1, b + 2)]; if (q) { tx = q.x; tz = q.z } }
    const dx = tx - d.pos.x, dz = tz - d.pos.z, l = Math.hypot(dx, dz); let v = this.howl < 1.3 ? 0 : l > stop ? Math.min(7.4, W || foe || calm ? Math.min(6, 1 + (l - stop) * 4) : (l - stop) * 3.2 + (me.v > 0.5 ? me.v * 0.7 : 0)) : 0; if (v < 0.35) v = 0; if (v) { d.yaw = turn(d.yaw, Math.atan2(dx, dz), 1 - Math.exp(-11 * dt)); const m = Math.min(v * dt, l); d.pos.x += (dx / l) * m; d.pos.z += (dz / l) * m } else if (calm) d.yaw = turn(d.yaw, Math.atan2(calm.pos.x - d.pos.x, calm.pos.z - d.pos.z), 1 - Math.exp(-6 * dt)); this.fit(d.pos, 0.28); d.v += (v - d.v) * (1 - Math.exp(-12 * dt))
    if (!W && far > 17) { d.pos.copy(me.pos); d.pos.x += 1; this.fit(d.pos, 0.28); this.dots.burst(d.pos, 16, 1.5, [0.7, 0.5, 1], 0.4) } d.act = this.howl < 1.3 ? DOG.howl(this.howl) : null; d.step(dt, !!W || (!!calm && !v) || (me.v < 0.1 && l < 0.6))
  }
  /** 遠吠え。まわりの者の足を止め、はなす */
  private bark() {
    const d = this.moku; this.dogCd = 9; this.howl = 0; sound.play('howl'); this.spirit.strike(); for (const s of this.shades) if (s.live && Math.hypot(s.pos.x - d.pos.x, s.pos.z - d.pos.z) < 8) { s.stun = 2.6; s.hit = 1; s.st = 'come'; const a = Math.atan2(s.pos.x - d.pos.x, s.pos.z - d.pos.z); s.push.set(Math.sin(a) * 6, 0, Math.cos(a) * 6) } for (let i = 0; i < 36; i++) { const a = (i / 36) * 6.28; this.dots.add(d.pos.x, d.pos.y + 0.5, d.pos.z, Math.sin(a) * 9, 0.3, Math.cos(a) * 9, 0.55, [0.7, 0.5, 1], 0.9) }
  }
  private stroll() {
    const p = this.me.pos; this.act = null; const f = this.folk.find((q) => Math.hypot(q.w.pos.x - p.x, q.w.pos.z - p.z) < 2.3); if (this.carry && Math.hypot(p.x, p.z) < 7.6) this.act = { label: '灯りをわたす', f: () => void this.offer() }; else if (p.z < GATE.z + 4.2 && Math.abs(p.x) < 3.4) this.act = { label: '旅に出る', f: () => this.map() }; else if (f) this.act = { label: '話す', f: () => { void (async () => { this.state = 'busy'; this.pad.on = false; this.pad.clear(); this.ui.hud(false); this.me.yaw = Math.atan2(f.w.pos.x - p.x, f.w.pos.z - p.z); await this.ui.talk(f.name, [f.say[f.n++ % f.say.length]]); this.play(); this.hint() })() } }
  }
  private trip(dt: number, play: boolean) {
    const D = this.land!, p = this.me.pos; this.doors(dt); this.act = null; const g = this.save.got[D.id]; { const f = Math.hypot(p.x - D.A[0], p.z - D.A[1]) < 10 ? 0 : p.z < D.door[1] - 4 && p.z > D.B[1] - 9 ? 1 : Math.hypot(p.x - D.C[0], p.z - D.C[1]) < 12 ? 2 : -1; if (f >= 0 && f !== this.face_ && play) { this.face_ = f; if (!this.taught.has(`f${D.id}${f}`)) { this.taught.add(`f${D.id}${f}`); this.ui.name(FACES[D.id][f][0]); this.ui.say('', FACES[D.id][f][1], 4.6) } } } if (!g[1] && !this.spawnB && Math.hypot(p.x - D.B[0], p.z - D.B[1]) < 8) { this.spawnB = true; this.haunt(D.B[0] - 3, D.B[1] - 3); this.haunt(D.B[0] + 3, D.B[1] - 2.6); this.haunt(D.B[0], D.B[1] - 5, 'grudge', true); sound.play('warn') }
    // 帰り道に、もう一度だけ影が出る
    if (g.every(Boolean) && !this.spawnR && p.z > -22 && p.z < -10) { this.spawnR = true; for (const x of [-2, 2]) this.haunt(D.A[0] + x, D.A[1] + 1).st = 'come' }
    if (this.guard) { if (this.rival) { this.rfire -= dt; const t = this.shades.filter((s) => s.live && s.shells[0] === 'ink' && s.pos.distanceTo(this.rival!.pos) < 9)[0]; if (t && play) { this.rival.yaw = turn(this.rival.yaw, Math.atan2(t.pos.x - this.rival.pos.x, t.pos.z - this.rival.pos.z), 1 - Math.exp(-8 * dt)); if (this.rfire <= 0) { this.rfire = 1.5; this.fire(this.rival.pos, this.rival.yaw, false) } } this.rival.act = this.rfire > 1.05 ? sample(this.rival.moves.hit[0], 0.1 + 1.5 - this.rfire) : null } if (play && !this.shades.length) void this.shared() }
    if (this.rival) { const w = this.rival; if (this.leave) { w.act = null; w.yaw = turn(w.yaw, Math.PI, 1 - Math.exp(-3 * dt)); w.v = 2.2; w.pos.z -= 2.2 * dt; if (Math.random() < 0.5) this.dots.add(w.pos.x + (Math.random() - 0.5), w.pos.y + Math.random() * 1.6, w.pos.z, 0, 0.8, 0, 0.4, GOLD, 1, 0); if (w.pos.z < D.C[1] - 6) { this.dots.burst(w.pos, 24, 1.5, GOLD, 0.4); w.rig.mesh.removeFromParent(); w.sh.removeFromParent(); this.rival = null; this.leave = false } } w.step(dt); if (play && !this.guard && !this.leave && Math.hypot(w.pos.x - p.x, w.pos.z - p.z) < 3.3) { this.act = { label: '話す', f: () => void this.meet() }; return } }
    if (!play) return; { const s = this.shades.find((q) => q.st === 'calm' && Math.hypot(q.pos.x - p.x, q.pos.z - p.z) < 3); if (s) { this.act = { label: '聞く', f: () => this.hear(s) }; return } } for (const o of this.orbs) if (o.state === 'bud' && !(o.i === 2 && (this.rival || this.guard)) && Math.hypot(o.p.x - p.x, o.p.z - p.z) < 2) { const foes = this.shades.some((s) => s.st !== 'gone' && Math.hypot(s.pos.x - o.p.x, s.pos.z - o.p.z) < 9); this.act = foes ? { label: 'まだ とれない', f: () => this.ui.say('', 'みんなの言葉を聞いてから、灯りを受けとろう。', 3) } : { label: 'ひろう', f: () => this.take(o) }; return }
    if (!this.latch && !this.dogWait && Math.hypot(p.x - D.plate[0], p.z - D.plate[1]) < 2.6) { this.act = { label: 'モクに たのむ', f: () => { this.dogWait = new Vector3(D.plate[0], 0, D.plate[1]); sound.play('ui'); this.ui.say('', 'モクが石の上で待っている。いまのうちに、扉のむこうへ。', 4) } }; return }
    if (p.z > 28.6 && Math.abs(p.x) < 3.2) this.act = { label: '街へ帰る', f: () => void this.back() }
  }
  /** 灯り。拾ったものは、列になってついてくる */
  private glow(dt: number) {
    let n = 0; const me = this.me, c = this.orbs.filter((o) => o.state === 'carry').length; for (const o of this.orbs) { o.t += dt; if (o.state === 'carry') { const a = me.yaw + Math.PI + (n - (c - 1) / 2) * 0.62, r = 0.95, k = 1 - Math.exp(-(6 - n * 0.7) * dt); o.p.x += (me.pos.x + Math.sin(a) * r - o.p.x) * k; o.p.z += (me.pos.z + Math.cos(a) * r - o.p.z) * k; o.p.y += (me.pos.y + 1.55 + Math.sin(this.time * 2 + n * 1.7) * 0.12 - o.p.y) * k; n++; if (Math.random() < 0.12) this.dots.add(o.p.x, o.p.y, o.p.z, 0, -0.2, 0, 0.25, GOLD, 0.9) }
      else if (o.state === 'fall') { if (o.from) { o.p.x += (o.from.x - o.p.x) * Math.min(1, dt * 7); o.p.z += (o.from.z - o.p.z) * Math.min(1, dt * 7) } o.p.y = this.ground(o.p.x, o.p.z) + 0.6 + Math.abs(Math.sin(this.time * 3)) * 0.2; if (this.state === 'play' && o.t > 0.8 && Math.hypot(o.p.x - me.pos.x, o.p.z - me.pos.z) < 1.4) { o.state = 'carry'; sound.play('listen', 1.3); this.ui.lamps(this.save.lit, this.carry); this.keep(); this.hint() } }
      else if (o.state === 'fly' && o.from) { const t = Math.min(1, o.t / 1.2), e = t * t * (3 - 2 * t); o.p.set(o.from.x * (1 - e), o.from.y * (1 - e) + 2.6 * e + Math.sin(e * 3.14) * 2.2, o.from.z * (1 - e)); this.dots.add(o.p.x, o.p.y, o.p.z, 0, 0, 0, 0.6, GOLD, 0.6) }
      else if (Math.random() < 0.1) this.dots.add(o.p.x + (Math.random() - 0.5), o.p.y - 0.4, o.p.z + (Math.random() - 0.5), 0, 0.7, 0, 0.3, GOLD, 1.4) }
    const pip = this.shades.filter((s) => s.live).flatMap((s) => s.shells.map((c, i) => ({ p: new Vector3(s.pos.x + (i - (s.shells.length - 1) / 2) * 0.34, s.pos.y + (s.big ? 2.9 : s.sort === 'grudge' ? 2.05 : 2.0), s.pos.z), s: i ? 0.42 : 0.7, c: HUE[c] }))); this.dots.orbs = this.orbs.map((o) => ({ p: o.p, s: o.state === 'bud' ? 2.6 + Math.sin(this.time * 2) * 0.25 : 1.35, c: (o.state === 'bud' ? [0.9, 0.5, 0.18] : [0.75, 0.42, 0.16]) as C3 })).concat(pip); (L.uHand.value as Vector4).set(me.pos.x, me.pos.y, me.pos.z, 0.13 + 0.17 * n); (U.uRimK as { value: number }).value = 1
    // 空気。街では結晶からのぼる粒と花びら、国ではその国の光
    const q = this.view.at; if (!this.land) { if (Math.random() < dt * 9) { const a = Math.random() * 6.28, r = Math.random() * 2.2; this.dots.add(Math.cos(a) * r, 0.8 + Math.random() * 3, Math.sin(a) * r, 0, 0.6 + Math.random() * 0.5, 0, 0.2 + Math.random() * 0.25, [0.5, 0.75, 1], 3.4, -0.05) } } const m: C3 = this.land ? this.land.motes : [0.9, 0.42, 0.55]; if (Math.random() < dt * 7) this.dots.add(q.x + (Math.random() - 0.5) * 20, q.y + 0.5 + Math.random() * 3.5, q.z + (Math.random() - 0.5) * 18, 0.5 + Math.random() * 0.5, this.land ? 0.15 : -0.25, 0.2, 0.16 + Math.random() * 0.16, m, 4.5)
    this.dots.step(dt)
  }
  draw(dt: number) { this.view.draw(dt) }
}
