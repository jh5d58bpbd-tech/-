import { Mesh, Vector3, Vector4 } from 'three'
import { sound } from '@hito/core/audio'
import { U } from '@hito/world/material'
import { applyTone } from '@hito/world/palette'
import { noiseTexture } from '@hito/world/noise'
import { DOG } from '@hito/actors/poses'
import { loadSpirit } from '@hito/actors/spirit'
import { Battle, GHOST } from './battle'
import { Walker, sample, turn } from './being'
import { Build } from './build'
import type { C3 } from './build'
import { CR } from './crystal'
import { Dots, rain } from './fx'
import { THEMES, makeLand } from './land'
import type { Land } from './land'
import { L, WORLD, paint } from './look'
import { Pad } from './pad'
import { COL } from './parts'
import { HUE } from './foe'
import type { Foe } from './foe'
import { SKIN } from './place'
import type { Place } from './place'
import { CLOCK, GATE, HOMES, deck, makeTown } from './town'
import { UI } from './ui'
import { View } from './view'
import { FACES, FACE_SAY } from './words'
import { BAKER, CHAPTERS, DREAM, ECLIPSE, EPILOGUE, GIRL, GUIDE, HELP, HOME_END, PROLOGUE, RELEASE, ROAD, STYLES } from './story'
import type { Line, Who } from './story'
import { Shelf } from './shelf'
import { COST, PATHS } from './skill'
import { CINE, GIVE, LEAN, TOWN, VISIT, WORDS } from './meishi'
import { NAMES, SEND, open, pack } from './letter'
import type { Guest } from './letter'
import { Coop } from './coop'
import type { Seat } from './coop'

const GOLD: C3 = [1, 0.62, 0.24], BLUE: C3 = [0.35, 0.75, 1], KEY = 'vasuto-tomori-2', AIR = [1, 2, 3, 0, 4, 5, 6, 7, 7], N = 8, TOWER = 8, wait = (s: number) => new Promise<void>((r) => setTimeout(r, s * 1000))
/** ask は、章の終わりに選んだ寄り添い方。0 声をかける（光）、1 だまって隣にいる（闇）。null は、まだの国 */
type Save = { lit: number; hold: number; got: boolean[][]; ask: (number | null)[]; seen: boolean; end: boolean; /** 集めた想いと、七つの道の段 */ soul: number; skill: number[]; /** 灯りの分け方（0 闇、1 境目、2 光）、もう一度歩いた国の顔、見た名シーン、迎えた旅の人、連れている人 */ give: number[]; walked: number[]; cine: number[]; guests: Guest[]; with: number }
const fresh = (): Save => ({ lit: 0, hold: 0, got: Array.from({ length: N }, () => [false, false, false]), ask: Array(N).fill(null), seen: false, end: false, soul: 0, skill: Array(7).fill(0), give: [], walked: Array(N).fill(0), cine: [], guests: [], with: -1 })
const load = (): Save => { try { const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Save | null; if (s && Array.isArray(s.got) && s.got.length === N && Array.isArray(s.ask)) return { ...fresh(), ...s } } catch { /* はじめから */ } return fresh() }
/** 場面に立つ人。姿の無い人は、灯りだけがいる */
type Actor = { w: Walker | null; name: string; p: Vector3; at: 'A' | 'B' | 'C' }
type Mate = { w: Walker; name: string; cd: number; yours: boolean; guest?: Guest; seat?: Seat; no?: number; ch?: number; dash?: number; dcd?: number }
type Orb = { p: Vector3; state: 'bud' | 'carry' | 'fall' | 'fly'; i: number; t: number; from?: Vector3; to?: Vector3 }

/** その人の、国の戦い方（battle.ts の art） */
const ART: Record<string, number> = { neo: 0, aya: 1, matsu: 2, machi: 2, cosmos: 3 }
const HEART = new Vector3(0, 2.6, 0)

export class Game {
  view: View; ui = new UI(); pad: Pad; save = load(); town!: Place; land: Land | null = null; me = new Walker('yuki'); moku = new Walker('moku', true); folk: { w: Walker | null; p: Vector3; name: string; say: () => string[]; n: number }[] = []; cast: Actor[] = []; mates: Mate[] = []; private lead = this.me; private shelf = new Shelf(); dots = new Dots(); rainy = rain()
  state: 'title' | 'play' | 'busy' = 'title'; orbs: Orb[] = []; bt: Battle; private fought = new Set<string>(); act: { label: string; f: () => void } | null = null; time = 0; safe = 0; howl = 9; dogCd = 0; dogWait: Vector3 | null = null; door = 0; latch = false; private doorM: Mesh[] = []; private plates: Mesh[] = []; private step_ = 0; kick = new Vector3(); private bite = 0; private face_ = -1; private taught = new Set<string>(); private hist: Vector3[] = []; private mv = 0; 
  constructor(cv: HTMLCanvasElement) { this.view = new View(cv); this.pad = new Pad(cv, document.querySelector('#knob')!); this.bt = new Battle(this) }
  async open() {
    L.uNz.value = noiseTexture(); U.uNoi.value = L.uNz.value; U.uFogK.value = 0; applyTone(); (U.uBeamA.value as Vector4).w = 0; this.town = makeTown(); this.town.skin = SKIN; const S = this.view.scene; S.add(this.town.root, this.dots.p, this.rainy); this.rainy.visible = false
    for (const w of [this.me, this.moku]) S.add(w.rig.mesh, w.sh); S.add(this.shelf.g); await Promise.all([this.me.ready, this.moku.ready])
    this.pad.bind(this.ui.wave, 'wave'); this.pad.bind(this.ui.dark, 'dark'); this.pad.bind(this.ui.dog, 'dog'); this.pad.bind(this.ui.act, 'act'); this.pad.bind(this.ui.dash, 'dash'); this.pad.bind(this.ui.ult, 'ult'); this.pad.bind(this.ui.swap, 'swap'); this.pad.bind(this.ui.grow, 'grow'); this.home(true); this.place(0, 7.4, Math.PI); this.title()
  }
  // ---- 場所
  ground(x: number, z: number) { const P = this.land?.P ?? this.town; return this.land ? P.h(x, z) : Math.max(P.h(x, z), deck(x, z)) }
  /** 歩ける所へ押しもどす */
  fit = (v: Vector3, r: number) => { const P = this.land?.P ?? this.town; P.push(v, r); if (this.land) { const f = this.land.inside, e = 0.2; for (let i = 0; i < 3; i++) { const d = f(v.x, v.z) - r * 0.6; if (d >= 0) break; const gx = f(v.x + e, v.z) - f(v.x - e, v.z), gz = f(v.x, v.z + e) - f(v.x, v.z - e), l = Math.hypot(gx, gz) || 1; v.x -= (gx / l) * d * 1.02; v.z -= (gz / l) * d * 1.02 } if (v.z > 31.6) v.z = 31.6 } else { const l = Math.hypot(v.x, v.z), m = 29.6; if (l > m) { v.x *= m / l; v.z *= m / l } if (v.z < GATE.z + 0.8) v.z = GATE.z + 0.8 } v.y = this.ground(v.x, v.z) }
  private place(x: number, z: number, yaw: number) { this.me.pos.set(x, 0, z); this.fit(this.me.pos, 0.35); this.me.yaw = yaw; this.moku.pos.copy(this.me.pos); this.moku.pos.x += 1.1; this.fit(this.moku.pos, 0.3); this.moku.yaw = yaw; this.dogWait = null; this.hist.length = 0; this.view.look(this.me.pos, -1) }
  private lights() { const on = L.uOn.value as Float32Array, n = this.save.lit; on.fill(0); on[0] = 1; on[10] = (0.45 + (0.55 * n) / N) * (this.save.give?.length && this.mood === 0 ? 0.4 : 1); for (let i = 0; i < 9; i++) on[i + 1] = i < n || this.save.end ? 1 : 0; for (let i = 0; i < 4; i++) on[11 + i] = n > i * 2 + 1 ? 1 : 0; CR.uPow.value = 0.25 + (0.75 * n) / N }
  /** 終えた章の数。八つの国は、物語の順にひらく */
  get done() { const i = this.save.ask.findIndex((k) => k === null); return i < 0 ? N : i }
  /** 旅の途中で受けとったものは、力になる */
  gift(i: number) { return this.save.ask[i] !== null && this.save.ask[i] !== undefined }
  // ---- 光と闇のあいだの、どこに寄っているか
  /** 育て方と、寄り添い方で決まる、ユキの顔。0 闇、1 境目、2 光 */
  get lean() { const s = this.save, l = s.skill[0] + s.ask.filter((k) => k === 0).length, d = s.skill[1] + s.ask.filter((k) => k === 1).length, q = (l - d) / Math.max(4, l + d); return q > 0.22 ? 2 : q < -0.22 ? 0 : 1 }
  /** 灯りの分け方で決まる、街の顔 */
  get mood() { const g = this.save.give, n = [0, 1, 2].map((k) => g.filter((x) => x === k).length), m = Math.max(...n); return !m ? 1 : n[1] === m ? 1 : n[2] === m && n[0] === m ? 1 : n.indexOf(m) }
  /** 前の国でほどいた言葉 */
  get echo() { const i = this.land!.id - 1; return i >= 0 && this.gift(i) ? CHAPTERS[i].unsaid[5].replace(/[「」]/g, '') : '' }
  /** もう一度歩いている国の顔。-1 は、物語のとおり */
  visit = -1; private ended = false
  private over() { const D = this.land!; return this.visit >= 0 ? this.ended : D.id < N && this.save.got[D.id][2] }
  private person(id: string, x: number, z: number, yaw = 0) { const w = new Walker(id, id === 'cat', id === 'cat' ? 0.5 : 1, STYLES[id]); w.pos.set(x, 0, z); this.fit(w.pos, 0.3); w.yaw = yaw; this.view.scene.add(w.rig.mesh, w.sh); return w }
  private gone(w: Walker) { w.rig.mesh.removeFromParent(); w.sh.removeFromParent() }
  /** 街にいる人。旅が進むと、ふえていく */
  private people() {
    const have = new Set(this.folk.map((f) => f.name)), add = (id: string | null, name: string, x: number, z: number, say0: () => string[]) => { if (have.has(name)) return; const k = this.folk.length, say = () => (this.save.give.length ? [...say0(), TOWN[this.mood].say[k % 2]] : say0()); this.folk.push({ w: id ? this.person(id, x, z, Math.atan2(-x, -z)) : null, p: new Vector3(x, this.ground(x, z), z), name, say, n: 0 }) }
    this.save.guests.forEach((g, i) => { const a = 2.2 + i * 0.62; add(g.id, `旅の${NAMES[g.id]}${i ? `・${i + 1}` : ''}`, Math.sin(a) * 13.4, Math.cos(a) * 13.4, () => [...g.trail].reverse().map(([w, f], j) => `${['前の街の人が、言ってくれた。', 'その前の人の言葉も、残ってる。', 'もっと前の、灯りの跡。', 'かすれた声が、まだきこえる。', 'いちばんはじめの、ひとこと。'][j]}「${WORDS[w]}」　${['藍色', '夕暮れ色', '金色'][f]}の灯りの跡がある。`)) })
    add('neo', 'ミライ', 3.6, -22.4, () => GUIDE(this.done)); add(null, 'パン屋の老人', -8.2, -17.6, () => [BAKER(this.done)]); if (this.gift(3)) add('cosmos', 'アカリ', 13.6, -5.2, () => ['この街、石なのに、水の音がするのね。', '帰る場所の灯りって、遠くからでもわかるの。']); if (this.gift(5)) add('oto', 'オト', 6.4, 9, () => ['いま、鐘の音に合わせて、つづきを作ってる。', '結晶、ちゃんと歌ってる。きこえる？'])
    if (this.save.end) { add('aya', 'サクラ', -6.6, 9.4, () => ['おかえりなさい。お茶が、入っていますよ。']); add('matsu', 'ウキヨ', -11.6, -4.4, () => ['空けておいた席に、あなたを描いたの。']); add('machi', 'マチオ', 9.8, 1.8, () => ['頭の街のみんなが、手をふってるよ。見えるかい。']); add('hoshi', 'ソラ', -4.8, 13.4, () => ['ここからでも、よく見えるな。……返事が、来たんだ。']); add('cat', 'ネコ', 2.6, 5.2, () => ['（しずかに、喉を鳴らした）']) }
  }
  home(first = false) {
    this.wipe(); this.unland(); this.visit = -1; this.lights(); this.town.show(true); { const f = this.save.give.length ? this.mood : 1; this.view.shade(0, 0, 42, f === 1 ? SKIN : { ...SKIN, hemi: f ? ['#a08fe0', '#5a2f4a', 1.05] : ['#6078d8', '#1f2350', 0.8], sun: f ? ['#ffc8b8', 1.3, SKIN.sun[2]] : ['#9ab4ff', 1.5, SKIN.sun[2]] }); const m = L.uMist.value as { multiplyScalar: (k: number) => void; r: number }; if (f === 2) m.r *= 2.2; if (!f) m.multiplyScalar(0.7) } this.rainy.visible = false; this.folk.forEach((f) => f.w?.see(true)); if (!first) this.place(0, GATE.z + 3.2, 0)
    this.people(); this.shelf.show(this.save.ask.map((k) => k !== null)); this.shelf.g.visible = true; this.shelf.g.position.y = 0
    if (this.save.hold) for (let i = 0; i < this.save.hold; i++) this.orbs.push({ p: this.me.pos.clone(), state: 'carry', i: -1, t: 0 }); sound.air(-1); this.ui.lamps(this.save.lit, this.carry)
  }
  private unland() { if (this.land) { this.land.P.root.removeFromParent(); this.land.P.root.traverse((o) => { const m = o as Mesh; m.geometry?.dispose() }); this.land.P.lm.tex.dispose(); this.land.P.pt.dispose(); this.land.P.ao.dispose(); this.land = null } }
  private wipe() { this.bt.clear(); this.fought.clear(); this.orbs = []; this.dots.clear(); this.dots.orbs = []; this.leave(); for (const c of this.cast) if (c.w) this.gone(c.w); this.cast = []; for (const m of [...this.doorM, ...this.plates]) m.removeFromParent(); this.doorM = []; this.plates = []; this.latch = false; this.door = 0 }
  // ---- 技の成長
  private motes: { p: Vector3; v: Vector3; t: number; n: number }[] = []
  /** ほどけた怨霊の想いが、灯りの粒になって集まってくる */
  gain(n: number, p: Vector3) { const k = Math.min(6, 1 + Math.floor(n / 4)); for (let i = 0; i < k; i++) { const a = Math.random() * 6.28; this.motes.push({ p: p.clone().setY(p.y + 0.9), v: new Vector3(Math.sin(a) * 4, 3 + Math.random() * 3, Math.cos(a) * 4), t: 0, n: i ? Math.floor(n / k) : n - Math.floor(n / k) * (k - 1) }) } }
  private gather(dt: number) { const m = this.me.pos; this.motes = this.motes.filter((o) => { o.t += dt; const h = new Vector3(m.x, m.y + 1, m.z).sub(o.p), d = h.length(); if (o.t > 0.35) o.v.lerp(h.multiplyScalar((9 + o.t * 9) / (d || 1)), 1 - Math.exp(-7 * dt)); else o.v.y -= 9 * dt; o.p.addScaledVector(o.v, dt); this.dots.add(o.p.x, o.p.y, o.p.z, 0, 0, 0, 0.55, [1, 0.75, 0.45], 0.28); if (o.t > 0.35 && (d < 0.7 || o.t > 2.5)) { this.save.soul += o.n; sound.play('listen', 1.9); this.ui.soul(this.save.soul, this.can); return false } return true }) }
  /** 道がひらいているか */
  private opened(i: number) { return this.done >= PATHS[i].when }
  private get can() { return PATHS.some((_, i) => this.opened(i) && this.save.skill[i] < 3 && this.save.soul >= COST[this.save.skill[i]]) }
  /** 技を育てる画面 */
  private grow() { if (this.bt.fighting || this.bt.run) return; const s = this.save; this.state = 'busy'; this.pad.clear(); this.pad.on = false; this.ui.hud(false); sound.play('ui'); const show = (at: number) => this.ui.tree(PATHS.map((p, i) => ({ ...p, lv: s.skill[i], open: this.opened(i), cost: COST[s.skill[i]] ?? 0, can: this.opened(i) && s.skill[i] < 3 && s.soul >= COST[s.skill[i]] })), s.soul, LEAN[this.lean], this.lean, at, (i) => { if (i < 0) { this.play(); return } s.soul -= COST[s.skill[i]]; s.skill[i]++; this.keep(); sound.play('seal'); sound.chime(s.skill[i] * 2); this.bt.blaze.ring(this.me.pos, 5, GOLD, BLUE, 0.9); this.bt.blaze.pillar(this.me.pos, 1, 5, GOLD, BLUE, 1.1); show(i) }); show(-1) }
  /** 仲間と別れ、ユキに戻る */
  private leave() { if (this.me !== this.lead) { this.lead.pos.copy(this.me.pos); this.lead.yaw = this.me.yaw; this.mates.push({ w: this.me, name: '', cd: 0, yours: true }); this.mates = this.mates.filter((m) => m.w !== this.lead); this.me = this.lead } for (const m of this.mates) this.gone(m.w); this.mates = [] }
  private enter(id: number, visit = -1) {
    const own = this.own; this.wipe(); this.unland(); this.visit = visit; this.ended = false; for (const i of id < N ? [GHOST[id]] : GHOST) void loadSpirit(i).catch(() => {}); const on = L.uOn.value as Float32Array; on.fill(1); on[10] = 0.12; const D = (this.land = makeLand(id)), P = D.P, S = this.view.scene, g = visit >= 0 ? [false, false, false] : this.save.got[id] ?? [false, false, false]; this.town.show(false); this.shelf.g.visible = false; this.folk.forEach((f) => f.w?.see(false)); S.add(P.root); P.show(true); this.view.shade(P.cx, P.cz, 74, P.skin); this.rainy.visible = D.rain
    if (visit === 0) { (L.uMist.value as { multiplyScalar: (k: number) => void }).multiplyScalar(0.45); this.view.hemi.intensity *= 0.62; this.view.sun.intensity *= 0.7 } if (visit === 2) { this.view.hemi.intensity *= 1.2; this.view.sun.intensity *= 1.25 }
    if (id < N && !g[2] && visit < 0) { const C = CHAPTERS[id], put = (at: 'A' | 'B' | 'C', who: Who[], [x, z]: [number, number], dx: number) => who.forEach((o, i) => { const X = x + dx + i * 1.7, w = o.id ? this.person(o.id, X, z) : null, p = w ? w.pos : new Vector3(X, 0, z); if (!w) { this.fit(p, 0.3) } this.cast.push({ w, name: o.name, p, at }) }); if (!g[0]) put('A', C.a.who, [D.A[0], D.A[1] - 1.6], -1.4); if (!g[1]) put('B', C.b.who, [D.B[0], D.B[1] - 1.8], 0.4); put('C', C.c.who, [D.C[0], D.C[1] + 5.4], 1.8) }
    if (id === TOWER) this.cast.push({ w: this.person('yuki', D.B[0], D.B[1] - 3.4), name: '少女', p: new Vector3(D.B[0], 0, D.B[1] - 3.4), at: 'B' })
    this.face_ = -1
    // 二人の扉
    const mat = paint(WORLD), panel = (s: number) => { const b = new Build(); b.box(3, 2.7, 0.42, { c: COL.iron, k: 6 }, 1, 0.9); for (const y of [0.35, 1.3, 2.25]) b.at(0, y, 0.24, 0, () => b.box(2.8, 0.14, 0.12, { c: [0.24, 0.16, 0.09], k: 6 })); b.at(-s * 1.2, 1.15, 0.26, 0, () => b.lathe([[0.42, 0], [0.42, 0.1], [0.3, 0.1], [0.3, 0]], 16, { c: COL.iron, e: [0.12, 0.7, 0.66] }), 1.5708); const m = new Mesh(b.geo, mat); m.castShadow = true; return m }
    for (const s of [-1, 1]) { const m = panel(s); this.doorM.push(m); S.add(m) } P.hits.push({ x: D.door[0], z: D.door[1], w: 6.4, d: 0.8, ry: 0, on: () => this.door < 0.75 })
    for (const [x, z] of [D.plate, D.inner]) { const b = new Build(); b.lathe([[1.15, 0], [1.15, 0.1], [0.85, 0.14], [0.01, 0.14]], 20, { c: COL.stone, k: 3 }, 1.4); b.at(0, 0.145, 0, 0.4, () => { for (let i = 0; i < 4; i++) b.at(0, 0, 0, i * 1.571, () => { for (const [u, v] of [[-0.14, 0.35], [0.14, 0.35]]) b.at(u, 0, v, 0, () => b.box(0.13, 0.03, 0.2, { c: [0.1, 0.1, 0.1], e: [0.15, 1, 0.95] })) }) }); const m = new Mesh(b.geo, mat); m.position.set(x, this.ground(x, z) - 0.02, z); this.plates.push(m); S.add(m); P.lm.add(x, z, 3.4, [0.1, 0.42, 0.42]) } P.lm.bake(on)
    if (g[1]) this.latch = true; this.place(D.start[0], D.start[1], Math.PI); for (let i = 0; i < (id === TOWER ? N : own); i++) this.orbs.push({ p: this.me.pos.clone(), state: 'carry', i: id === TOWER ? -2 : -1, t: 0 }); const say = (n: string, q: string) => { if (visit < 0 && id < N && CHAPTERS[id].a.who.concat(CHAPTERS[id].c.who).some((o) => o.id === q)) return; this.join(this.person(q, this.me.pos.x + 1, this.me.pos.z + 1.4, Math.PI), n, true) }; if (this.gift(3)) say('アカリ', 'cosmos'); if (this.gift(5)) say('オト', 'oto'); if (visit === 2) for (const o of [...CHAPTERS[id].a.who, ...CHAPTERS[id].c.who]) if (o.id && o.id !== 'cat') this.join(this.person(o.id, this.me.pos.x - 1.4, this.me.pos.z + 1.2, Math.PI), o.name); { const q = this.save.guests[this.save.with]; if (q && !this.cast.some((c) => c.w?.id === q.id)) { const w = this.person(q.id, this.me.pos.x - 1, this.me.pos.z + 1.6, Math.PI); this.mates.push({ w, name: `旅の${NAMES[q.id]}`, cd: 1, yours: false, guest: q }) } } for (const s of this.coop.seats) this.sit(s); if (id === 5 && !g[2] && visit < 0) sound.hush(); else sound.air(AIR[id]); this.ui.lamps(this.save.lit, this.carry); this.doors(9)
  }
  /** 殻のほどき方を、はじめて会った時にだけ伝える */
  teach(k: string, t: string, s = 5) { if (this.taught.has(k)) return false; this.taught.add(k); this.ui.say('', t, s); return true }
  /** 自分のものになった灯り。落とした分も数え、なくさない */
  private get own() { return this.orbs.filter((o) => o.i === -1).length }
  get carry() { return this.orbs.filter((o) => o.state === 'carry').length }
  private keep() { this.save.hold = this.own; try { localStorage.setItem(KEY, JSON.stringify(this.save)) } catch { /* 保存できない端末でも遊べる */ } }
  // ---- 場面
  private async fade(f: () => void | Promise<void>) { this.state = 'busy'; this.pad.on = false; this.pad.clear(); this.ui.hud(false); for (let i = 0; i <= 14; i++) { this.view.fade = i / 14; await wait(0.03) } await f(); await wait(0.25); void (async () => { for (let i = 14; i >= 0; i--) { this.view.fade = i / 14; await wait(0.035) } })() }
  private play() { this.state = 'play'; this.pad.on = true; this.ui.hud(true); this.ui.party(this.mates.some((m) => m.yours)); this.ui.lamps(this.save.lit, this.carry); this.ui.soul(this.save.soul, this.can) }
  title() { this.state = 'title'; this.view.fade = 0; this.view.pitch = 0.36; this.view.far = 1.0; this.ui.title(this.save.seen, () => void this.begin(false), () => void this.begin(true)) }
  private async begin(anew: boolean) {
    sound.home(); sound.air(-1); if (anew) { this.save = fresh(); for (const f of this.folk.splice(0)) if (f.w) this.gone(f.w); this.people(); this.shelf.show([]); this.orbs = []; this.lights(); this.town.lm.bake(L.uOn.value as Float32Array) } this.ui.closeTitle(); this.state = 'busy'
    if (!this.save.seen) { sound.play('seal'); await this.ui.scene(PROLOGUE, true); this.save.seen = true; this.keep(); await this.cine(0); await this.cine(1) } this.play(); this.hint(); }
  private hint() { const s = this.save, n = this.carry; this.ui.goal(this.land ? (this.visit >= 0 ? (this.ended ? '街へ 帰る' : `${FACES[this.visit]}を 歩く`) : this.land.id === TOWER ? '塔の奥へ' : this.left() ? `${CHAPTERS[this.land.id].mind}の怨霊を さがす` : '灯りを もって 街へ 帰る') : n ? '結晶に 灯りを わたす' : s.end ? '灯りの もどった街を 歩く' : this.done >= N ? '北の門から 古代塔へ' : '北の門から 旅に出る') }
  private left() { return this.land && this.land.id < N && this.visit < 0 ? this.save.got[this.land.id].filter((g) => !g).length : 0 }
  private async go(id: number, visit = -1) {
    const one = (i: number) => !this.save.cine.includes(i); if (id === 0 && visit < 0 && one(3)) { if (one(2)) await this.cine(2); await this.cine(3); await this.cine(4) } if (id === 1 && visit < 0 && one(9)) await this.cine(9)
    await this.fade(() => this.enter(id, visit)); if (visit >= 0) { this.ui.name(THEMES[id].name); await wait(1.2); this.ui.name(FACES[visit]); await wait(1); this.play(); this.hint(); return } const T = THEMES[id], C = CHAPTERS[id]; this.ui.name(C ? C.no : '第九章'); await wait(1.2); this.ui.name(T.name); await wait(1.4); if (C && !this.save.got[id][0]) await this.talk(C.see); else if (!C) await this.talk(ROAD[0]); this.play(); this.hint() }
  private map() { this.state = 'busy'; this.pad.clear(); this.pad.on = false; this.ui.hud(false); sound.play('ui'); const d = this.done; this.ui.map(THEMES.map((t, i) => ({ no: CHAPTERS[i]?.no ?? '第九章・第十章', name: t.name, line: t.line, got: this.save.got[i] ?? [], open: i <= d, next: i === d && !this.save.end })), (i) => { if (i < 0) { this.play(); return } if (i < d && i < N) { const w = this.save.walked[i]; void this.ui.choose(VISIT.map(([a, b], k) => [a + (w & (1 << (2 - k)) ? '　歩いた' : ''), b] as [string, string]).concat([['やめる', 'いまは、街にいる']])).then((k) => (k > 2 ? this.play() : void this.go(i, 2 - k))); return } void this.go(i) }) }
  // ---- 名シーン
  private shot: { at: Vector3; pitch: number; far: number; walk: boolean } | null = null; private extras: Walker[] = []; private spark: Vector3 | null = null
  /** 名シーンを一つ演じる。again は、絵巻でもう一度見るとき */
  private async cine(i: number, again = false) {
    const C = CINE[i], back = { p: this.me.pos.clone(), yaw: this.me.yaw }; this.act = null; await this.fade(() => {
      if (C.land >= 0 && this.land?.id !== C.land) { this.enter(C.land); for (const c of this.cast) if (c.w) this.gone(c.w); this.cast = [] } this.ui.boss(null); const D = this.land, [ox, oz] = !C.from || !D ? [0, 0] : C.from === 'fire' ? D.fire : D.start; for (const c of this.cast) c.w?.see(false); for (const m of this.mates) m.w.see(false)
      this.place(ox + C.me[0], oz + C.me[1], C.me[2]); if (C.dog) { this.moku.pos.set(ox + C.dog[0], 0, oz + C.dog[1]); this.fit(this.moku.pos, 0.3) } for (const [id, x, z, y] of C.who ?? []) { const w = this.person(id, ox + x, oz + z, y); w.rig.mesh.frustumCulled = false; this.extras.push(w) } this.spark = C.voice ? new Vector3(ox + C.voice[0], this.ground(ox + C.voice[0], oz + C.voice[1]) + 1.1, oz + C.voice[1]) : null
      const at = new Vector3(ox + C.cam[0], 0, oz + C.cam[2]); at.y = this.ground(at.x, at.z) + C.cam[1]; this.shot = { at, pitch: C.cam[3], far: C.cam[4] * (this.view.port ? 1.18 : 1), walk: !!C.walk }; this.view.pitch = C.cam[3]; this.view.far = this.shot.far; this.view.look(at, -1); this.wide = 0; this.focus = null
    }); this.ui.name(C.title); await wait(1.1); await this.ui.scene(C.lines, true); if (!this.save.cine.includes(i)) this.save.cine.push(i); if (!again) this.keep()
    await this.fade(() => { for (const w of this.extras) this.gone(w); this.extras = []; this.shot = null; this.spark = null; this.view.pitch = 0.8; this.view.far = 0.86; for (const c of this.cast) c.w?.see(true); for (const m of this.mates) m.w.see(true); if (again && C.land >= 0) { this.home() } else if (C.from === 'fire' || C.land < 0) this.place(back.p.x, back.p.z, back.yaw); else this.view.look(this.me.pos, -1) }); this.state = 'busy'
  }
  /** 時計塔の下。名シーンの絵巻、ほどいた言葉、旅の手紙 */
  private async tower() {
    const s = this.save, back = () => { this.play(); this.hint() }; this.state = 'busy'; this.pad.clear(); this.pad.on = false; this.ui.hud(false); sound.play('ui')
    const k = await this.ui.choose([['絵巻をひらく', `名シーン　${s.cine.length}／${CINE.length}`], ['言の葉を読む', 'ほどいた怨霊が、街に残した言葉'], ['旅の手紙', '育てた人を、ほかの人の街へ送る。むかえる'], ['とじる', '']])
    if (k === 0) { const a = [...s.cine].sort((x, y) => x - y); if (!a.length) { await this.talk([['', '絵巻は、まだ白い。']]); back(); return } const q = await this.ui.choose([...a.map((i) => [CINE[i].title, '序章と旅立ち'] as [string, string]), ['とじる', '']]); if (q < a.length) await this.cine(a[q], true); back() }
    else if (k === 1) { const a = CHAPTERS.slice(0, this.done); await this.talk(a.length ? [['', '風に、言の葉がゆれている。'], ...a.map((c) => [c.mind, `「${c.unsaid[5].replace(/[「」]/g, '')}」`] as Line), ['', 'この言葉は、次の国で、ユキを助けてくれる。']] : [['', 'まだ、言の葉はない。']]); back() }
    else if (k === 2) await this.post(back); else back()
  }
  private async post(back: () => void) {
    const s = this.save, can = SEND.filter((id) => id === 'yuki' || id === 'neo' || (id === 'aya' && this.gift(1)) || ((id === 'matsu' || id === 'machi') && this.gift(2)) || (id === 'cosmos' && this.gift(3)) || (id === 'hoshi' && this.gift(4)) || (id === 'oto' && this.gift(5))), g = s.guests
    const k = await this.ui.choose([['送る', '育てた人の写しを、合い言葉にする'], ['むかえる', '届いた合い言葉を、入れる'], ...(g.length ? [['いっしょに歩く人', s.with >= 0 ? `いまは、旅の${NAMES[g[s.with].id]}` : 'いまは、だれもいない'] as [string, string]] : []), ['とじる', '']])
    if (k === 0) { const a: { t: [string, string]; g: Guest }[] = [...can.map((id) => ({ t: [NAMES[id], 'この街で育った人'] as [string, string], g: { id, lv: [s.skill[0], s.skill[1], id === 'cosmos' ? s.skill[5] : id === 'oto' ? s.skill[6] : s.skill[2]], no: Math.floor(Math.random() * 256), trail: [] } as Guest })), ...g.map((q) => ({ t: [`旅の${NAMES[q.id]}`, `灯りの跡　${q.trail.length}人ぶん`] as [string, string], g: q }))], i = await this.ui.choose([...a.map((q) => q.t), ['とじる', '']]); if (i >= a.length) { back(); return } const w = await this.ui.choose(WORDS.map((q) => [q, ''] as [string, string])); await this.ui.letter(pack({ ...a[i].g, trail: [...a[i].g.trail, [w, this.lean]] }), `旅の${NAMES[a[i].g.id]}。「${WORDS[w]}」`); back() }
    else if (k === 1) { const q = await this.ui.receive((t) => { const o = open(t); return !o ? '合い言葉が、ちがうようです。' : g.some((x) => pack(x) === pack(o)) ? 'その人は、もう街にいます。' : g.length >= 6 ? '宿が、いっぱいです。' : '' }); if (q) { const o = open(q)!; g.push(o); s.with = g.length - 1; this.keep(); this.people(); sound.play('seal'); const f = this.folk[this.folk.length - 1]; this.focus = f.p.clone(); this.dots.burst(f.p, 40, 3, GOLD, 0.45); await this.talk([['', `旅の${NAMES[o.id]}が、街に着いた。`], ['', `前の人の言葉を、持っている。「${WORDS[o.trail[o.trail.length - 1][0]]}」`], ['', 'つぎの旅から、いっしょに歩いてくれる。']]); this.focus = null } back() }
    else if (k === 2 && g.length) { const i = await this.ui.choose([...g.map((q) => [`旅の${NAMES[q.id]}`, `「${WORDS[q.trail[q.trail.length - 1][0]]}」`] as [string, string]), ['だれも連れない', '']]); s.with = i < g.length ? i : -1; this.keep(); back() } else back()
  }
  /** 場面の言葉。話す人のほうを向く */
  private async talk(a: Line[]) { this.state = 'busy'; this.pad.on = false; this.pad.clear(); this.act = null; this.ui.hud(false); const p = this.me.pos; await this.ui.scene(a, false, (who) => { const c = this.cast.filter((q) => q.name === who).sort((x, y) => x.p.distanceTo(p) - y.p.distanceTo(p))[0] ?? this.mates.map((m) => ({ w: m.w, name: m.name, p: m.w.pos })).find((q) => q.name === who); if (c && c.p.distanceTo(p) < 14) { this.me.yaw = Math.atan2(c.p.x - p.x, c.p.z - p.z); if (c.w) c.w.yaw = this.me.yaw + Math.PI } }) }
  private async back() { sound.play('seal'); await this.fade(() => { this.save.hold = this.own; this.home() }); this.ui.name(this.save.give.length ? TOWN[this.mood].name : '灯りの街'); await wait(0.6); { const g = TOWN[this.mood].greet; this.ui.say('', `ミライ「${g[this.save.lit % 3]}」`, 4) } sound.play('listen'); this.play(); this.hint(); this.keep() }
  private async offer() {
    this.state = 'busy'; this.pad.on = false; this.pad.clear(); this.act = null; this.ui.hud(false); this.me.yaw = Math.atan2(-this.me.pos.x, -this.me.pos.z); const mine = this.orbs.filter((o) => o.state === 'carry')
    for (const o of mine) { this.focus = new Vector3(0, 0, -2); const v = 2 - (await this.ui.choose(GIVE)); this.save.give.push(v); o.state = 'fly'; o.from = o.p.clone(); o.t = 0; sound.play('listen'); await wait(1.25); this.orbs = this.orbs.filter((q) => q !== o); this.save.lit++; const i = this.save.lit - 1; this.lights(); this.dots.burst(new Vector3(0, 2.2, 0), 26, 3, BLUE, 0.5, 2.4); sound.lamp(this.save.lit); if (i < 9) { const h = HOMES[i], on = L.uOn.value as Float32Array; on[i + 1] = 0; this.focus = new Vector3(h.x * 0.8, 0, h.z * 0.8); await wait(1.1); for (let k = 1; k <= 10; k++) { on[i + 1] = k / 10; if (k % 2 === 0) this.town.lm.bake(on); await wait(0.05) } sound.play('seal'); this.ui.say('', `${h.name}に、灯りがもどった。`, 2.6); await wait(1.7); this.party(v); this.ui.say('', TOWN[v].gift, 3); await wait(2.4) } else { this.town.lm.bake(L.uOn.value as Float32Array); await wait(1.2) } this.ui.lamps(this.save.lit, this.carry); this.keep() }
    this.focus = null; await wait(0.7); this.keep(); const n = this.save.lit, L_: Line[] = []; if (n > 1) L_.push(['', CHAPTERS[n - 2].letter]); if (n === N) L_.push(['', CHAPTERS[N - 1].letter], ['', '地図のまん中に、暗い塔の印が浮かんだ。'], ['ユキ', '八つの灯りを、返しに行こう。']); if (L_.length) { L_.unshift(['', '時計塔の下に、手紙が届いていた。']); await this.talk(L_) } this.people(); this.play(); this.hint()
  }
  /** 分けた灯りで、街の夜がかわる。祭りは花火、食卓は湯気、休む夜は、のぼる小さな灯り */
  private party(f: number) { if (f === 2) for (let i = 0; i < 5; i++) setTimeout(() => { if (!this.land) this.hanabi() }, i * 420); else if (f === 0) for (let i = 0; i < 40; i++) this.dots.add((Math.random() - 0.5) * 22, 0.4 + Math.random() * 2, (Math.random() - 0.5) * 22, 0, 0.5 + Math.random() * 0.4, 0, 0.4, [0.5, 0.55, 1], 5, -0.02); else for (const h of HOMES.slice(0, this.save.lit)) for (let i = 0; i < 6; i++) this.dots.add(h.x * 0.86 + Math.random(), 3 + Math.random(), h.z * 0.86, 0.2, 0.7, 0, 0.5, [0.75, 0.6, 0.45], 3.5, -0.03) }
  private hanabi() { const a = this.view.at, x = a.x + (Math.random() - 0.5) * 16, z = a.z - 9 - Math.random() * 8, y = 5 + Math.random() * 4, c = ([[1, 0.6, 0.25], [1, 0.4, 0.55], [0.5, 0.75, 1], [0.8, 0.6, 1]] as C3[])[Math.floor(Math.random() * 4)]; for (let i = 0; i < 46; i++) { const u = Math.random() * 6.28, v = Math.acos(Math.random() * 2 - 1), s = 4.6; this.dots.add(x, y, z, Math.sin(v) * Math.cos(u) * s, Math.cos(v) * s, Math.sin(v) * Math.sin(u) * s, 0.42, i % 5 ? c : [1, 0.95, 0.8], 1.5, 1.2) } this.bt.blaze.lamp(new Vector3(x, 1, z), 3, c, 0.7); sound.play('hit', 0.5) }
  /** 塔から帰ったあと。終章と、その後 */
  private async finale() { this.save.end = true; this.keep(); await this.fade(() => { this.home(); this.place(0, 7.4, Math.PI) }); this.state = 'busy'; this.focus = new Vector3(0, 0, -6); this.wide = 1; sound.play('clear'); await wait(1); this.ui.name('終章　月の帰り道'); await wait(3.4); await this.ui.scene(HOME_END, true); for (let i = 0; i < 4; i++) { sound.play('seal'); await wait(0.7) } const a = this.save.ask; this.ui.name('窓辺の小さな灯り'); await wait(3); await this.ui.scene(EPILOGUE(a.filter((k) => k === 0).length, a.filter((k) => k === 1).length), true); this.ui.name('VASUTO　月の帰り道'); await wait(3.5); this.focus = null; this.wide = 0; this.play(); this.hint() }
  focus: Vector3 | null = null; wide = 0
  // ---- 仲間
  private join(w: Walker, name: string, yours = false) { if (!this.mates.some((m) => m.w.id === w.id && !m.guest)) this.mates.push({ w, name, cd: Math.random(), yours }); else this.gone(w) }
  /** 交代。いま歩いている人と、つぎの仲間が入れかわる */
  private swap() { const i = this.mates.findIndex((m) => m.yours && !m.seat); if (i < 0 || this.bt.busy) return; const m = this.mates.splice(i, 1)[0], old = this.me; old.act = null; old.spin = old.lift = old.tilt = 0; old.rig.mesh.material.uniforms.uHit.value = 0; const a = old.pos.clone(), b = m.w.pos.clone(), y = old.yaw; this.mates.push({ w: old, name: old === this.lead ? 'ユキ' : ({ cosmos: 'アカリ', oto: 'オト' } as Record<string, string>)[old.id], cd: 0.6, yours: true }); this.me = m.w; m.w.act = null; m.w.pos.copy(a); m.w.yaw = y; old.pos.copy(b); this.safe = Math.max(this.safe, 0.5); sound.play('dodge', 1.3); this.bt.blaze.ring(this.me.pos, 2.4, GOLD, BLUE, 0.45); this.dots.burst(this.me.pos, 14, 3, GOLD, 0.35); this.ui.say('', `${m.name}に 交代`, 1.4) }
  private squad(dt: number, play: boolean) {
    const me = this.me; this.mates.forEach((m, i) => {
      if (m.seat) { this.drive(m, dt, play); return } const w = m.w, e = i % 2 ? -1 : 1, back = 1.5 + Math.floor(i / 2) * 1.1, foe = this.bt.foes.filter((s) => s.live && !s.born && s.pos.distanceTo(w.pos) < 11).sort((a, b) => a.pos.distanceTo(w.pos) - b.pos.distanceTo(w.pos))[0]; m.cd -= dt
      let tx = me.pos.x - Math.sin(me.yaw) * back + Math.cos(me.yaw) * e * 1.5, tz = me.pos.z - Math.cos(me.yaw) * back - Math.sin(me.yaw) * e * 1.5, stop = 0.7; if (foe) { const a = Math.atan2(w.pos.x - foe.pos.x, w.pos.z - foe.pos.z) + e * 0.25; tx = foe.pos.x + Math.sin(a) * 5; tz = foe.pos.z + Math.cos(a) * 5; stop = 0.9 }
      const dx = tx - w.pos.x, dz = tz - w.pos.z, l = Math.hypot(dx, dz), far = w.pos.distanceTo(me.pos); let v = l > stop ? Math.min(foe ? 4.4 : 6.9, (l - stop) * 3 + 0.8) : 0; if (m.cd > 1.25 || this.bt.down > 0) v = 0; if (far > 16) { w.pos.copy(me.pos); w.pos.x += e * 1.4; this.fit(w.pos, 0.3); this.dots.burst(w.pos, 12, 1.5, GOLD, 0.35) }
      if (v) { w.yaw = turn(w.yaw, Math.atan2(dx, dz), 1 - Math.exp(-10 * dt)); w.pos.x += (dx / l) * Math.min(v * dt, l); w.pos.z += (dz / l) * Math.min(v * dt, l) } else if (foe) w.yaw = turn(w.yaw, Math.atan2(foe.pos.x - w.pos.x, foe.pos.z - w.pos.z), 1 - Math.exp(-9 * dt)); for (const o of [me.pos, ...this.mates.filter((q) => q !== m).map((q) => q.w.pos)]) { const x = w.pos.x - o.x, z = w.pos.z - o.z, q = Math.hypot(x, z) || 0.01; if (q < 1) { w.pos.x += (x / q) * (1 - q) * 0.2; w.pos.z += (z / q) * (1 - q) * 0.2 } } this.fit(w.pos, 0.32); w.v += (v - w.v) * (1 - Math.exp(-11 * dt))
      if (play && foe && m.cd <= 0) { m.cd = 1.7 + Math.random() * 0.4; m.ch = (m.ch ?? 0) + 1; if (ART[w.id] !== undefined) this.bt.art(w, foe, ART[w.id], m.ch); if (ART[w.id] === undefined || (w.id === 'cosmos' && this.save.skill[5] > 2)) { const y = Math.atan2(foe.pos.x - w.pos.x, foe.pos.z - w.pos.z); w.yaw = y; for (const o of (m.guest && m.guest.lv[0] + m.guest.lv[1] + m.guest.lv[2] > 3) || (w.id === 'cosmos' && this.save.skill[5] > 2) || (w.id === 'oto' && this.save.skill[6] > 2) ? [-0.2, 0, 0.2] : [0]) this.bt.shots.push({ p: w.pos.clone().setY(w.pos.y + 1), vx: Math.sin(y + o) * 19, vz: Math.cos(y + o) * 19, t: 0, mine: true, c: m.guest ? ([[0.6, 0.45, 1], [1, 0.6, 0.5], [1, 0.8, 0.4]] as C3[])[m.guest.trail[m.guest.trail.length - 1][1]] : w.id === 'cosmos' ? [0.7, 0.45, 1] : BLUE }); sound.play('pulse', 1.3) } } w.act = m.cd > 1.25 && foe ? sample(w.moves.hit?.[0] ?? me.moves.hit[0], 0.1 + 1.7 - m.cd) : null; w.step(dt)
    })
  }
  // ---- いっしょに遊ぶ人。一台の画面で、四人まで
  coop = new Coop()
  private players(play: boolean) {
    this.coop.poll(this.pad, play, (k) => { const b = [...document.querySelectorAll<HTMLElement>('#title button, #pick button, #map button, #tree button, #letter button')].filter((q) => q.offsetParent && !(q as HTMLButtonElement).disabled); if (k === 'ok') { if (b.length) (b.includes(document.activeElement as HTMLElement) ? (document.activeElement as HTMLElement) : b[0]).click(); else dispatchEvent(new PointerEvent('pointerup')) } else if (b.length) b[(b.indexOf(document.activeElement as HTMLElement) + (k === 'up' ? -1 : 1) + b.length) % b.length].focus() }, (inn) => {
      if (inn) { const s = this.coop.seats[this.coop.seats.length - 1]; if (this.land) this.sit(s); else this.ui.say('', `${this.coop.seats.length + 1}人目が入った。つぎの旅から、いっしょに歩ける。`, 3); sound.play('seal') } else { this.mates = this.mates.filter((m) => { if (!m.seat || this.coop.seats.includes(m.seat)) return true; m.seat = undefined; if (m.yours || m.guest) return true; this.gone(m.w); return false }); this.ui.say('', '一人、火のそばで休む。', 2) } this.ui.seats(this.names())
    })
  }
  private names() { return this.coop.seats.map((s, i) => `${i + 2}P　${this.mates.find((m) => m.seat === s)?.name ?? '旅の支度'}`) }
  /** パッドの人に、仲間を一人あずける。いなければ、まだ会っていなくても力を貸してくれる */
  private sit(s: Seat) { let m = this.mates.find((q) => !q.seat); if (!m) { const id = ['neo', 'cosmos', 'oto', 'hoshi'].find((q) => q !== this.me.id && !this.mates.some((o) => o.w.id === q))!; m = { w: this.person(id, this.me.pos.x + 1.2, this.me.pos.z + 0.8, Math.PI), name: NAMES[id], cd: 0, yours: false }; this.mates.push(m) } m.seat = s; m.no = this.coop.seats.indexOf(s) + 2; this.ui.seats(this.names()); this.dots.burst(m.w.pos, 24, 3, GOLD, 0.4) }
  private drive(m: Mate, dt: number, play: boolean) {
    const s = m.seat!, w = m.w, B = this.bt; m.cd -= dt; m.dcd = (m.dcd ?? 0) - dt; m.dash = Math.max(0, (m.dash ?? 0) - dt); const l = play ? Math.hypot(s.x, s.y) : 0; if (l > 0.2) w.yaw = turn(w.yaw, Math.atan2(s.x, s.y), 1 - Math.exp(-13 * dt)); if (play && s.dash && m.dcd <= 0) { m.dash = 0.25; m.dcd = 0.55; sound.play('dodge') } s.dash = false
    const v = m.dash ? 17 : l * 6.3 * (m.cd > 0 ? 0.4 : 1); w.pos.x += Math.sin(w.yaw) * v * dt; w.pos.z += Math.cos(w.yaw) * v * dt; if (B.run) { const x = w.pos.x - B.run.c[0], z = w.pos.z - B.run.c[1], q = Math.hypot(x, z); if (q > B.run.r) { w.pos.x = B.run.c[0] + (x / q) * B.run.r; w.pos.z = B.run.c[1] + (z / q) * B.run.r } } this.fit(w.pos, 0.34); w.v += ((m.dash ? 6 : v) - w.v) * (1 - Math.exp(-12 * dt))
    if (w.pos.distanceTo(this.me.pos) > 13) { w.pos.copy(this.me.pos); w.pos.x += 1.2; this.fit(w.pos, 0.3); this.dots.burst(w.pos, 16, 2, GOLD, 0.35) }
    if (play && m.cd <= 0 && (s.wave || s.dark) && B.down <= 0) { m.ch = m.cd > -0.45 ? ((m.ch ?? -1) + 1) % 4 : 0; m.cd = m.ch === 3 ? 0.55 : 0.28; const f = B.foes.filter((q) => q.live && q.pos.distanceTo(w.pos) < 12).sort((a, b) => a.pos.distanceTo(w.pos) - b.pos.distanceTo(w.pos))[0]; if (f) w.yaw = Math.atan2(f.pos.x - w.pos.x, f.pos.z - w.pos.z); if (m.ch === 3 && f && ART[w.id] !== undefined) B.art(w, f, ART[w.id], s.dark ? 1 : 2); else if (s.wave) B.aidLight(w, w.yaw, m.ch); else B.aidDark(w, m.ch) }
    w.act = m.cd > 0 ? sample(w.moves.hit?.[(m.ch ?? 0) % (w.moves.hit?.length || 1)] ?? this.lead.moves.hit[0], (m.ch === 3 ? 0.55 : 0.28) - m.cd) : null; w.step(dt); if (Math.random() < 0.5) { const a = Math.random() * 6.28, c = ([[1, 0.5, 0.6], [0.5, 1, 0.7], [0.5, 0.7, 1]] as C3[])[(m.no ?? 2) - 2]; this.dots.add(w.pos.x + Math.sin(a) * 0.55, w.pos.y + 0.08, w.pos.z + Math.cos(a) * 0.55, 0, 0.1, 0, 0.22, c, 0.5) }
  }
  /** 画面のまん中。みんなが入るように */
  private middle() { const a = this.mates.filter((m) => m.seat); if (!a.length) return this.me.pos; const p = this.me.pos.clone().multiplyScalar(2); a.forEach((m) => p.add(m.w.pos)); return p.multiplyScalar(1 / (a.length + 2)) }
  private spread() { return this.mates.reduce((a, m) => (m.seat ? Math.max(a, m.w.pos.distanceTo(this.me.pos)) : a), 0) }
  // ---- 章の場面
  private near(at: string) { return this.cast.filter((c) => c.at === at) }
  /** その場の人を、仲間に入れる。姿のない人は、灯りのまま見守る */
  private enlist(at: string) { for (const c of this.near(at)) if (c.w && !c.w.four) { this.join(c.w, c.name); this.cast = this.cast.filter((q) => q !== c) } }
  private part(at: string) { for (const c of this.near(at)) { this.dots.burst(c.p, 14, 1.5, GOLD, 0.4); if (c.w) this.gone(c.w) } this.cast = this.cast.filter((c) => c.at !== at) }
  private async open_(at: 'A' | 'B' | 'C', a: Line[], f: () => void) { const c = this.near(at)[0]; if (c) this.focus = c.p.clone().lerp(this.me.pos, 0.5); await this.talk(a); this.focus = null; if (at === 'C') this.enlist('C'); this.play(); f() }
  /** 思い出の欠片。戦いがしずまると、自分から近づいてくる */
  private piece(i: number, t: string) { const D = this.land!; if (D.id < N) this.save.got[D.id][i] = true; this.keep(); this.bt.gauge = Math.min(1, this.bt.gauge + 0.3); this.dots.burst(this.me.pos, 30, 3, GOLD, 0.45); sound.play('memory'); setTimeout(() => { if (this.land === D && !this.bt.run) this.ui.say('', `思い出の欠片。${t}`, 5) }, 1300); this.part(i ? 'B' : 'A'); this.hint() }
  /** ぬしの前で、わけを聞く。声をかけるか、だまって隣にいるか */
  private async hear(s: Foe) {
    const D = this.land!, C = CHAPTERS[D.id]; this.act = null; sound.play('memory'); this.me.yaw = Math.atan2(s.pos.x - this.me.pos.x, s.pos.z - this.me.pos.z); if (D.id === TOWER) { await this.release(s); return } if (this.visit >= 0) { await this.calmed(s); return }
    this.focus = s.pos.clone().lerp(this.me.pos, 0.5); await this.talk(C.c.hear); const k = await this.ui.choose(C.c.ask.map(([a, b]) => [a, b === '光' ? '光。言葉で、ともす' : '闇。だまって、そばにいる'])); await this.talk(C.c.ask[k][2]); if (D.id === 5) { sound.home(); sound.air(AIR[5]) } this.bt.bye(s); this.state = 'play'; await wait(1.5)
    this.save.ask[D.id] = k; this.save.got[D.id] = [true, true, true]; const o: Orb = { p: s.pos.clone().setY(s.pos.y + 1.4), state: 'carry', i: -1, t: 0 }; this.orbs.push(o); this.dots.burst(o.p, 40, 4, GOLD, 0.5); sound.lamp(this.carry); sound.play('clear'); this.keep(); await wait(1.2)
    await this.talk([...C.c.end, ['', `${C.gift.from}から「${C.gift.name}」を受けとった。`], ['', `${C.gift.power}。`], ...(D.id === 0 && !this.save.skill.some(Boolean) ? [['', '集まった想いで、技を育てられる。'] as Line, ['', 'いつでも「技」のボタンから。'] as Line] : [])]); this.focus = null; this.mates = this.mates.filter((m) => { if (m.yours || m.guest || m.seat) return true; if ((D.id === 3 && m.w.id === 'cosmos') || (D.id === 5 && m.w.id === 'oto')) { m.yours = true; return true } this.dots.burst(m.w.pos, 20, 1.5, GOLD, 0.4); this.gone(m.w); return false }); this.part('C'); this.play(); this.hint()
  }
  /** 顔をかえて歩いた国の、おわり */
  private async calmed(s: Foe) {
    const D = this.land!, C = CHAPTERS[D.id], b = 1 << this.visit, S = this.save, first = !(S.walked[D.id] & b); this.focus = s.pos.clone().lerp(this.me.pos, 0.5); await this.talk([[C.mind, `「${C.unsaid[Math.floor(Math.random() * 5)].replace(/[「」]/g, '')}」`], ['', ['暗がりの中で、ユキはとなりに座った。', '赤い旗と青い旗が、同じ風にゆれた。', 'まぶしさが、やわらかな灯りに変わっていく。'][this.visit]]]); this.bt.bye(s); this.state = 'play'; this.gain(first ? 60 : 20, s.pos); await wait(1.4); S.walked[D.id] |= b; this.ended = true
    if (first && S.walked[D.id] === 7) { this.gain(100, this.me.pos); await this.talk([['', `${THEMES[D.id].name}の、三つの顔を歩いた。`], ['', '光も、闇も、そのあいだも。ぜんぶで、ひとつの国。']]) } this.keep(); this.focus = null; this.play(); this.hint()
  }
  /** 終焉の殻が割れるたび、旅で出会った人の力が届く */
  help(k: number) { const [n, t] = HELP[k - 1] ?? HELP[7]; this.ui.say('', `${n}。${t}`, 3.4); this.bt.hearts = Math.min(5, this.bt.hearts + 1); this.bt.gauge = Math.min(1, this.bt.gauge + 0.34); this.bt.blaze.ring(this.me.pos, 5, GOLD, BLUE, 0.9); this.bt.blaze.pillar(this.me.pos, 1, 6, GOLD, BLUE, 1); sound.play('memory') }
  private async eclipse() { await this.talk(ECLIPSE); while ((await this.ui.choose(DREAM.ask)) === 0) await this.talk(DREAM.stay); await this.talk(DREAM.go); this.play(); this.bt.begin(this.land!.C, [[['big', 1]]], 'C', () => {}, 9.2) }
  /** 八つの灯りを、ひとつに重ねず、それぞれの土地へ放つ */
  private async release(s: Foe) {
    this.focus = s.pos.clone().lerp(this.me.pos, 0.5); this.wide = 1; await this.talk(RELEASE.slice(0, 1)); const L_ = this.orbs.filter((o) => o.i === -2); for (const [i, o] of L_.entries()) { const a = (i / 8) * 6.283; o.state = 'fly'; o.t = 0; o.from = o.p.clone(); o.to = new Vector3(o.p.x + Math.sin(a) * 26, 14, o.p.z + Math.cos(a) * 26); sound.lamp(i + 1); sound.play('listen', 0.8 + i * 0.07); await wait(0.42) } await wait(0.9); this.orbs = this.orbs.filter((o) => o.i !== -2); this.bt.bye(s); this.state = 'play'; await wait(1.6); await this.talk(RELEASE.slice(1)); await wait(0.4); this.focus = null; this.wide = 0; await this.finale()
  }
  // ---- 一こま
  private doors(dt: number) { const D = this.land; if (!D) return; const on = (p: [number, number], v: Vector3) => Math.hypot(v.x - p[0], v.z - p[1]) < 1.35; const a = on(D.plate, this.me.pos) || on(D.plate, this.moku.pos), b = on(D.inner, this.me.pos); if (b && !this.latch) { this.latch = true; this.dogWait = null; sound.play('guard'); this.ui.say('', '歯車がかみ合い、扉がひらいたままになった。', 4) } const open = a || b || this.latch; if (open && this.door < 0.02 && dt < 1) sound.play('heavy'); this.door += ((open ? 1 : 0) - this.door) * (1 - Math.exp(-3.2 * dt)); this.doorM.forEach((m, i) => { const s = i ? 1 : -1; m.position.set(D.door[0] + s * (1.5 + this.door * 2.7), this.ground(D.door[0], D.door[1]) - 0.15, D.door[1]) }); [D.plate, D.inner].forEach((p, i) => { const down = i ? this.latch : a; this.plates[i].position.y += (this.ground(p[0], p[1]) - (down ? 0.1 : 0.02) - this.plates[i].position.y) * Math.min(1, dt * 8) }) }
  step(dt: number) {
    this.time += dt; L.uT.value = this.time; U.uTime.value = this.time; const me = this.me, P = this.pad, play = this.state === 'play'; P.read(); dt = this.bt.step(dt, play); this.safe -= dt; this.howl += dt; this.dogCd -= dt
    // 歩く
    let vx = 0, vz = 0; if (play && !this.bt.busy) { vx = P.x * 6.3; vz = P.y * 6.3 } if (this.shot?.walk) vz = -1.5; const sp = Math.hypot(vx, vz), slow = me.act ? 0.3 : 1; if (sp > 0.2) me.yaw = turn(me.yaw, Math.atan2(vx, vz), 1 - Math.exp(-13 * dt)); this.mv += (sp * slow - this.mv) * (1 - Math.exp(-12 * dt)); const bx = me.pos.x, bz = me.pos.z; me.pos.x += (sp > 0.2 ? Math.sin(me.yaw) * this.mv : 0) * dt + this.kick.x * dt; me.pos.z += (sp > 0.2 ? Math.cos(me.yaw) * this.mv : 0) * dt + this.kick.z * dt; this.kick.multiplyScalar(Math.exp(-7 * dt)); this.fit(me.pos, 0.36); { const R = this.bt.run; if (R) { const x = me.pos.x - R.c[0], z = me.pos.z - R.c[1], l = Math.hypot(x, z); if (l > R.r) { me.pos.x = R.c[0] + (x / l) * R.r; me.pos.z = R.c[1] + (z / l) * R.r; this.fit(me.pos, 0.36) } } } me.v = Math.min(this.mv, Math.hypot(me.pos.x - bx, me.pos.z - bz) / Math.max(dt, 1e-3) + 0.4) * (sp > 0.2 ? 1 : 0)
    if ((this.step_ += me.v * dt) > 2.4) this.step_ = 0
    { const e = !this.bt.fighting; me.easy = e; for (const m of this.mates) m.w.easy = e; for (const w of this.extras) w.easy = true; for (const f of this.folk) if (f.w) f.w.easy = true; for (const c of this.cast) if (c.w) c.w.easy = true }
    me.step(dt); me.rig.mesh.material.uniforms.uHit.value = this.bt.sore
    this.gather(dt); if (play && P.take('grow')) this.grow(); this.players(play); for (const w of this.extras) { if (this.shot?.walk) { w.v = 1.5; w.pos.z -= 1.5 * dt; w.pos.y = this.ground(w.pos.x, w.pos.z) } w.step(dt) } if (this.spark && Math.random() < 0.4) this.dots.add(this.spark.x + (Math.random() - 0.5) * 0.4, this.spark.y, this.spark.z, 0, 0.5, 0, 0.25, GOLD, 1.1); if (play && P.take('swap')) this.swap(); this.squad(dt, play); this.dog(dt, play)
    sound.heat = this.bt.fighting ? Math.min(1, 0.45 + this.bt.tier * 0.15) : 0; sound.bright = this.bt.tier / 4; sound.tick()
    if (this.land) this.trip(dt, play); else if (play) this.stroll()
    for (const f of this.folk) if (!this.land) { const w = f.w; if (!w) { if (Math.random() < 0.12) this.dots.add(f.p.x + (Math.random() - 0.5) * 0.5, f.p.y + 0.6, f.p.z, 0, 0.6, 0, 0.25, GOLD, 1.2); continue } const d = Math.hypot(w.pos.x - me.pos.x, w.pos.z - me.pos.z); if (d < 4) w.yaw = turn(w.yaw, Math.atan2(me.pos.x - w.pos.x, me.pos.z - w.pos.z), 1 - Math.exp(-4 * dt)); if (Math.hypot(w.pos.x - this.view.at.x, w.pos.z - this.view.at.z) < 24) w.step(dt) }
    this.glow(dt); this.ui.action(play ? this.act?.label ?? null : null); if (play && P.take('act') && this.act) { const f = this.act.f; this.act = null; f() }
    // 見る
    const V = this.view, T = this.state === 'title'; const SH = this.shot, want = SH ? SH.pitch : T ? 0.30 : this.wide ? 0.30 : 0.8; V.pitch += (want - V.pitch) * (1 - Math.exp(-(T ? 9 : 1.5) * dt)); V.far += ((SH ? SH.far * 0.94 : T ? 1.3 : this.wide ? 2 : this.state === 'busy' && !this.focus && this.land ? 0.72 : this.bt.busy ? 0.82 : (this.bt.run ? 0.98 : 0.86) + this.spread() * 0.035) - V.far) * (1 - Math.exp(-1.6 * dt)); const tgt = SH ? SH.at : T ? new Vector3(Math.sin(this.time * 0.07) * 1.2, 1.5, 3) : this.focus ?? this.middle(); V.look(tgt, T ? -1 : dt, SH || this.focus || T ? [0, 0] : [Math.sin(me.yaw) * me.v * 0.22, Math.cos(me.yaw) * me.v * 0.16 - (V.port ? 0.9 : this.land ? 1.7 : 1.2)]); V.jolt(this.bt.shake, this.bt.zoom, this.time); (L.uMan.value as Vector3).copy(me.pos).setY(me.pos.y + 0.8); (U.uHero.value as Vector3).copy(me.pos)
  }
  private dog(dt: number, play: boolean) {
    const d = this.moku, me = this.me, W = this.dogWait; this.ui.dogReady(this.dogCd <= 0, !!W); if (play && this.pad.take('dog')) { if (W) { this.dogWait = null; sound.play('ui') } else if (this.dogCd <= 0) { const lv = this.save.skill[4]; this.dogCd = lv ? 6.5 : 9; this.howl = 0; if (lv > 1 && this.bt.hearts < 5) { this.bt.hearts++; this.bt.blaze.ring(me.pos, 1.6, [1, 0.5, 0.6], GOLD, 0.6) } if (lv > 2) this.bt.howl(d.pos, 13); sound.play('howl'); for (const s of this.bt.foes) if (s.live && Math.hypot(s.pos.x - d.pos.x, s.pos.z - d.pos.z) < (this.save.skill[4] ? 13 : 9)) { s.stun = 2.4; s.hit = 1; s.st = 'come'; if (!s.big) { s.vy = 8; s.air = 0.02 } const a = Math.atan2(s.pos.x - d.pos.x, s.pos.z - d.pos.z); s.push.set(Math.sin(a) * 6, 0, Math.cos(a) * 6) } for (let i = 0; i < 36; i++) { const a = (i / 36) * 6.28; this.dots.add(d.pos.x, d.pos.y + 0.5, d.pos.z, Math.sin(a) * 9, 0.3, Math.cos(a) * 9, 0.55, [0.7, 0.5, 1], 0.9) } } }
    let tx = me.pos.x - Math.cos(me.yaw) * 1.15 - Math.sin(me.yaw) * 0.5, tz = me.pos.z + Math.sin(me.yaw) * 1.15 - Math.cos(me.yaw) * 0.5, stop = 0.35; this.bite -= dt; const foe = !W && this.bite < 0.5 && play ? this.bt.foes.filter((s) => s.live && s.pos.distanceTo(d.pos) < 6.5).sort((a, b) => a.pos.distanceTo(d.pos) - b.pos.distanceTo(d.pos))[0] : null; if (foe) { tx = foe.pos.x; tz = foe.pos.z; stop = 0.9 } if (W) { tx = W.x; tz = W.z; stop = 0.12 }
    // 道なりについて来る。まっすぐ行けない所では、歩いた跡をたどる
    const far = Math.hypot(me.pos.x - d.pos.x, me.pos.z - d.pos.z); const h = this.hist; if (!h.length || h[h.length - 1].distanceTo(me.pos) > 0.8) { h.push(me.pos.clone()); if (h.length > 90) h.shift() } if (!W && !foe && far > 4.5) { let b = 0; h.forEach((q, i) => { if (q.distanceTo(d.pos) < 1.6) b = i }); const q = h[Math.min(h.length - 1, b + 2)]; if (q) { tx = q.x; tz = q.z } }
    const dx = tx - d.pos.x, dz = tz - d.pos.z, l = Math.hypot(dx, dz); let v = this.howl < 1.3 ? 0 : l > stop ? Math.min(7.4, W || foe ? 6 : (l - stop) * 3.2 + (me.v > 0.5 ? me.v * 0.7 : 0)) : 0; if (v < 0.35) v = 0; if (v) { d.yaw = turn(d.yaw, Math.atan2(dx, dz), 1 - Math.exp(-11 * dt)); const m = Math.min(v * dt, l); d.pos.x += (dx / l) * m; d.pos.z += (dz / l) * m } this.fit(d.pos, 0.28); d.v += (v - d.v) * (1 - Math.exp(-12 * dt)); if (foe && l < 1.25 && this.bite <= 0) { this.bite = 2.4; foe.stun = Math.max(foe.stun, foe.big ? 0 : 1); foe.hit = 1; if (!foe.big) foe.vy = 5, foe.air = 0.02; sound.play('hit', 1.6); this.dots.burst(foe.pos, 8, 2, [0.7, 0.5, 1], 0.3) }
    if (!W && far > 17) { d.pos.copy(me.pos); d.pos.x += 1; this.fit(d.pos, 0.28); this.dots.burst(d.pos, 16, 1.5, [0.7, 0.5, 1], 0.4) } d.act = this.howl < 1.3 ? DOG.howl(this.howl) : null; d.step(dt, !!W || (me.v < 0.1 && l < 0.6))
  }
  private stroll() {
    if (this.save.give.length && this.mood === 2 && Math.random() < 0.004) this.hanabi()
    const p = this.me.pos; this.act = null; const f = this.folk.find((q) => Math.hypot(q.p.x - p.x, q.p.z - p.z) < 2.3); if (this.carry && Math.hypot(p.x, p.z) < 7.6) this.act = { label: '灯りをわたす', f: () => void this.offer() }; else if (p.z < GATE.z + 4.2 && Math.abs(p.x) < 3.4) this.act = { label: '旅に出る', f: () => this.map() }; else if (Math.hypot(p.x - CLOCK[0], p.z - CLOCK[1]) < 4.6 && this.save.seen) this.act = { label: '時計塔の下', f: () => void this.tower() }; else if (f) this.act = { label: '話す', f: () => { void (async () => { this.state = 'busy'; this.pad.on = false; this.pad.clear(); this.ui.hud(false); this.me.yaw = Math.atan2(f.p.x - p.x, f.p.z - p.z); const a = f.say(); await this.ui.scene([[f.name, a[f.n++ % a.length]]]); this.play(); this.hint() })() } }
  }
  private trip(dt: number, play: boolean) {
    const D = this.land!, p = this.me.pos; this.doors(dt); this.act = null; { const f = Math.hypot(p.x - D.A[0], p.z - D.A[1]) < 10 ? 0 : p.z < D.door[1] - 4 && p.z > D.B[1] - 9 ? 1 : Math.hypot(p.x - D.C[0], p.z - D.C[1]) < 12 ? 2 : -1; if (f >= 0 && f !== this.face_ && play && this.visit < 0) { this.face_ = f; if (!this.taught.has(`f${D.id}${f}`)) { this.taught.add(`f${D.id}${f}`); if (!this.bt.run) this.ui.say('', `${FACES[f]}。${FACE_SAY[D.id][f]}`, 4.6) } } }
    for (const c of this.cast) if (c.w) { if (c.p !== c.w.pos) c.p.copy(c.w.pos); if (c.p.distanceTo(p) < 26) c.w.step(dt, true); if (c.name === '少女' && Math.random() < 0.3) this.dots.add(c.p.x + (Math.random() - 0.5), c.p.y + Math.random() * 1.7, c.p.z, 0, 0.5, 0, 0.3, BLUE, 1.4) } else if (Math.random() < 0.2) this.dots.add(c.p.x + (Math.random() - 0.5) * 0.4, c.p.y + 0.9, c.p.z + (Math.random() - 0.5) * 0.4, 0, 0.6, 0, 0.25, GOLD, 1.3)
    if (play) this.meetFoes(p); if (!play || this.state !== 'play') return
    { const s = this.bt.foes.find((q) => q.big && q.st === 'calm' && Math.hypot(q.pos.x - p.x, q.pos.z - p.z) < 4.5); if (s) { this.act = { label: D.id === TOWER ? '灯りを 返す' : '聞く', f: () => void this.hear(s) }; return } }
    if (!this.latch && !this.dogWait && Math.hypot(p.x - D.plate[0], p.z - D.plate[1]) < 2.6) { this.act = { label: 'モクに たのむ', f: () => { this.dogWait = new Vector3(D.plate[0], 0, D.plate[1]); sound.play('ui'); this.ui.say('', 'モクが石の上で待っている。いまのうちに、扉のむこうへ。', 4) } }; return }
    if ((this.over() || (p.z > 28.6 && Math.abs(p.x) < 3.2)) && !this.bt.fighting) this.act = { label: '街へ帰る', f: () => void this.back() }
  }
  /** 道をすすむと、人に会い、怨霊が波になって押しよせる */
  private meetFoes(p: Vector3) {
    const D = this.land!, B = this.bt, id: number = D.id; if (B.run || B.foes.length || this.over()) return; const g = this.save.got[id] ?? [false, false, false], m = id === 0 ? 3 : id === 1 ? -1 : 0, x = id > 3 ? 1 : 0, mid = (z: number) => D.seeds.reduce((a, b) => (Math.abs(b[1] - z) < Math.abs(a[1] - z) ? b : a)), go = (k: string, c: [number, number], near: number, f: () => void) => { if (this.state !== 'play' || this.fought.has(k) || Math.hypot(p.x - c[0], p.z - c[1]) > near) return; this.fought.add(k); f() }, war = (k: string, c: [number, number], w: Parameters<Battle['begin']>[1], f: () => void = () => {}, r = 9) => B.begin(c, w, k, () => { this.hint(); f() }, r), S = mid(17), R = mid((D.B[1] + D.C[1]) / 2)
    if (id === TOWER) { go('A', D.A, 6.5, () => void this.open_('A', ROAD[1], () => war('A', D.A, [[['mid', 2], ['chibi', 4]], [['mid', 3], ['chibi', 3]]], () => this.piece(0, '四つの感情が、灯りのまわりを静かに回っている。')))); go('B', D.B, 5.5, () => void this.open_('B', ROAD[2], () => war('B', D.B, [[['mid', 3], ['chibi', 4]], [['mid', 3], ['red', 1], ['blue', 1]]], () => void (async () => { this.state = 'busy'; this.pad.clear(); await wait(1.4); await this.talk(GIRL); this.play(); this.hint() })()))); go('C', D.C, 7, () => void this.eclipse()); return }
    const C = CHAPTERS[id]
    if (this.visit >= 0) { const v = this.visit, k = (n: number, q: number): Parameters<Battle['begin']>[1][0] => (v === 1 ? [['red', q + 1], ['blue', q + 1], ['chibi', n - 3]] : [['chibi', n], ['mid', q]]); go('S', S, 6, () => war('S', S, [k(6, 1)], undefined, 8)); go('A', D.A, 6, () => war('A', D.A, [k(6, 1), k(5, 2)])); go('B', D.B, 6, () => war('B', D.B, [k(6, 2), k(5, 2)])); go('R', R, 5, () => war('R', R, [k(7, 1)], undefined, 8)); go('C', D.C, 7.6, () => war('C', D.C, [k(7, 2), [['big', 1]]], undefined, 9.2)); return }
    if (id === 0 && !g[1] && !this.save.cine.includes(7) && this.fought.has('B0') === false) go('B0', D.B, 9, () => void (async () => { await this.cine(7); await this.cine(8); this.play(); this.hint() })())
    if (!g[0]) { go('S', S, 6, () => { const w = () => war('S', S, [[['chibi', 5 + m]]], () => { if (id === 0 && !this.save.cine.includes(6)) void (async () => { this.state = 'busy'; this.pad.clear(); await wait(1.3); await this.cine(6); this.save.soul = Math.max(this.save.soul, COST[0]); this.play(); this.hint(); this.ui.say('', '集まった想いで、技をひとつ育てられる。「技」のボタンから。', 6) })() }, 8); if (id === 0 && !this.save.cine.includes(5)) void this.cine(5).then(() => { this.play(); w() }); else w() }); go('A', D.A, 6, () => void this.open_('A', C.a.pre, () => war('A', D.A, [[['chibi', 5 + m], ['mid', 1]], [['red', 2], ['blue', 2]], [['chibi', 4 + m], ['mid', 2 + x]]], () => this.piece(0, C.a.piece)))) }
    if (!g[1]) go('B', D.B, 6, () => void this.open_('B', C.b.pre, () => war('B', D.B, [[['chibi', 5 + m], ['mid', 1 + x]], [['mid', 2], ['red', 1], ['blue', 1]]], () => this.piece(1, C.b.piece))))
    go('R', R, 5, () => war('R', R, [[['chibi', 5 + m], ['mid', 1], ['blue', 1 + x]]], undefined, 8)); go('C', D.C, 7.6, () => void this.open_('C', C.c.pre, () => war('C', D.C, [[['chibi', 6 + m], ['mid', 1 + x]], [['big', 1]]], undefined, 9.2)))
  }
  /** 灯り。拾ったものは、列になってついてくる */
  private glow(dt: number) {
    let n = 0; const me = this.me, c = this.orbs.filter((o) => o.state === 'carry').length; for (const o of this.orbs) { o.t += dt; if (o.state === 'carry') { const a = me.yaw + Math.PI + (n - (c - 1) / 2) * 0.62, r = 0.95, k = 1 - Math.exp(-(6 - n * 0.7) * dt); o.p.x += (me.pos.x + Math.sin(a) * r - o.p.x) * k; o.p.z += (me.pos.z + Math.cos(a) * r - o.p.z) * k; o.p.y += (me.pos.y + 1.55 + Math.sin(this.time * 2 + n * 1.7) * 0.12 - o.p.y) * k; n++; if (Math.random() < 0.12) this.dots.add(o.p.x, o.p.y, o.p.z, 0, -0.2, 0, 0.25, GOLD, 0.9) }
      else if (o.state === 'fall') { if (o.from) { o.p.x += (o.from.x - o.p.x) * Math.min(1, dt * 7); o.p.z += (o.from.z - o.p.z) * Math.min(1, dt * 7) } o.p.y = this.ground(o.p.x, o.p.z) + 0.6 + Math.abs(Math.sin(this.time * 3)) * 0.2; if (this.state === 'play' && o.t > 0.8 && Math.hypot(o.p.x - me.pos.x, o.p.z - me.pos.z) < 1.4) { o.state = 'carry'; sound.play('listen', 1.3); this.ui.lamps(this.save.lit, this.carry); this.keep(); this.hint() } }
      else if (o.state === 'fly' && o.from) { const t = Math.min(1, o.t / 1.2), e = t * t * (3 - 2 * t); const to = o.to ?? HEART; o.p.lerpVectors(o.from, to, e); o.p.y += Math.sin(e * 3.14) * 2.2; this.dots.add(o.p.x, o.p.y, o.p.z, 0, 0, 0, 0.6, GOLD, 0.6) }
      else if (Math.random() < 0.1) this.dots.add(o.p.x + (Math.random() - 0.5), o.p.y - 0.4, o.p.z + (Math.random() - 0.5), 0, 0.7, 0, 0.3, GOLD, 1.4) }
    const pip = this.bt.foes.filter((s) => s.live && s.sort !== 'chibi' && !s.big).flatMap((s) => s.shells.map((c, i) => ({ p: new Vector3(s.pos.x + (i - (s.shells.length - 1) / 2) * 0.34, s.pos.y + s.air + s.k.tall + 0.35, s.pos.z), s: i ? 0.42 : 0.7, c: HUE[c] }))); this.dots.orbs = this.orbs.map((o) => ({ p: o.p, s: o.state === 'bud' ? 2.6 + Math.sin(this.time * 2) * 0.25 : 1.35, c: (o.state === 'bud' ? [0.9, 0.5, 0.18] : [0.75, 0.42, 0.16]) as C3 })).concat(pip, this.spark ? [{ p: this.spark, s: 2.4, c: [0.95, 0.6, 0.28] as C3 }] : [], [...(this.land ? this.cast.filter((c) => !c.w && c.p.distanceTo(me.pos) < 24).map((c) => c.p) : this.folk.filter((f) => !f.w).map((f) => f.p))].map((q, i) => ({ p: new Vector3(q.x, q.y + 1.15 + Math.sin(this.time * 1.7 + i) * 0.1, q.z), s: 2, c: [0.95, 0.6, 0.28] as C3 }))); (L.uHand.value as Vector4).set(me.pos.x, me.pos.y, me.pos.z, 0.26 + 0.15 * Math.min(4, n)); (U.uRimK as { value: number }).value = 1
    // 空気。街では結晶からのぼる粒と花びら、国ではその国の光
    const q = this.view.at; if (!this.land) { if (Math.random() < dt * 9) { const a = Math.random() * 6.28, r = Math.random() * 2.2; this.dots.add(Math.cos(a) * r, 0.8 + Math.random() * 3, Math.sin(a) * r, 0, 0.6 + Math.random() * 0.5, 0, 0.2 + Math.random() * 0.25, [0.5, 0.75, 1], 3.4, -0.05) } } const m: C3 = this.land ? this.land.motes : [0.9, 0.42, 0.55]; if (Math.random() < dt * 7) this.dots.add(q.x + (Math.random() - 0.5) * 20, q.y + 0.5 + Math.random() * 3.5, q.z + (Math.random() - 0.5) * 18, 0.5 + Math.random() * 0.5, this.land ? 0.15 : -0.25, 0.2, 0.16 + Math.random() * 0.16, m, 4.5)
    this.dots.step(dt)
  }
  draw(dt: number) { this.view.draw(dt) }
}
