import { furue } from './totonoe'
import { Vector3 } from 'three'
import type { Vector4 } from 'three'
import { sound } from '@hito/core/audio'
import type { Pose } from '@hito/actors/rig'
import { Walker, sample, turn } from './being'
import type { C3 } from './build'
import { Foe, HUE } from './foe'
import type { El, Shell, Sort } from './foe'
import type { Game } from './game'
import { L } from './look'
import { CHAPTERS } from './story'
import { Dress } from './dress'
import { KUSE, TAME, pose, put } from './kuse'
import { petals } from './katana'
import { NUSHI, SIG, gap, omen, strike as go } from './semi'
import { Kokoro } from './kokoro'
import { Blaze } from './waza'
import type { Blow } from './waza'

const SUN: C3 = [1, 0.72, 0.32], SUN2: C3 = [0.95, 0.3, 0.12], YAMI: C3 = [0.56, 0.42, 1], YAMI2: C3 = [0.14, 0.08, 0.62], SNOW: C3 = [0.8, 0.92, 1], RED: C3 = [1, 0.25, 0.3], GOLD: C3 = [1, 0.62, 0.24]
const COL2 = (e: El): [C3, C3] => (e === 'light' ? [SUN, SUN2] : [YAMI, YAMI2])
/** 連の段。数がつながるほど、波動は大きく、振りは激しくなる */
export const TIER = [0, 8, 20, 40, 70], TNAME = ['', 'そよぎ', 'うねり', 'とどろき', '天つ波']
/** 国ごとの怨霊（設定画の八体の番号）。並びは物語の章と同じ */
export const GHOST = [0, 2, 1, 4, 5, 6, 3, 7]
export const BOSS = (id: number) => CHAPTERS[id]?.boss ?? '終焉'
type Bolt = { o: Blow | null; p: Vector3; yaw: number; v: number; w: number; dmg: number; kb: number; up: number; t: number; l: number; el: El; hit: Set<Foe>; end?: number; soft?: boolean; any?: boolean }
type Shot = { p: Vector3; vx: number; vz: number; t: number; mine: boolean; c: C3; /** 曲がり方。追うか。ふくらむ間 */ w?: number; h?: boolean; b?: number; s?: number }
type Wave = [Sort, number][]
export type Run = { c: [number, number]; r: number; waves: Wave[]; i: number; wait: number; key: string; boss?: boolean; tide: number; done: () => void }
type Shock = { p: Vector3; r: number; max: number; hit: boolean }
const me0 = (g: Game) => g.me.pos
const amp = (p: Pose, k: number, tw: number): Pose => { const o: Pose = { ...p }; for (const n of ['spine', 'armR', 'armL', 'foreR', 'foreL', 'hair', 'skirt'] as const) { const a = p[n]; if (a) o[n] = [a[0] * k, a[1] * k, a[2] * k] } const s = o.spine ?? [0, 0, 0], h = o.head ?? [0, 0, 0]; o.spine = [s[0], s[1] + tw, s[2]]; o.head = [h[0], h[1] - tw * 0.6, h[2]]; return o }

/** 戦い。連、ため、よける、敵の波、ぬし */
export class Battle {
  blaze: Blaze; foes: Foe[] = []; bolts: Bolt[] = []; shots: Shot[] = []; shocks: Shock[] = []; run: Run | null = null; dress: Dress | null = null; private stood = false; private more = 0
  n = 0; best = 0; since = 9; sore = 0; tier = 0; gauge = 0; hearts = 5; bits!: Kokoro; stop = 0; slow = 0; shake = 0; zoom = 0; cd = 0; dashCd = 0; dash = 0; edge = 0
  private chain = -1; private ct = 9; private len = 0.4; private el: El = 'light'; private last: El = 'light'; private lastHit: El | '' = ''; private dir = new Vector3(); private well: { p: Vector3; t: number; dmg: number } | null = null; private later: { t: number; f: () => void; dim?: boolean; any?: boolean; pw?: number }[] = []; private burst = -1; private bt = 0; private tick = 0; private song = 0; private said = 0; private word = 0; private flip = 0; down = 0; private healed = 0
  constructor(public g: Game) { this.blaze = new Blaze(g.view.scene); this.bits = new Kokoro(g.view.scene) }
  /** 心の数。旅がすすむと、五つから八つまでふえる */
  get full() { return 5 + Math.min(3, Math.floor((this.g.done + 1) / 2)) }
  /** 心を、こぼす。へっている時ほど、よく出る */
  private spill(f: Foe) { if (this.g.dream) return; const lack = 1 - this.hearts / this.full, none = !this.bits.list.length, p = f.sort === 'chibi' ? 0.05 + lack * 0.3 : 0.2 + lack * 0.6; if (Math.random() < p || (none && this.hearts <= 2)) this.bits.put(f.pos, f.pos.y) }
  private pickup(dt: number) { const g = this.g; if (!this.bits.list.length) return; for (const p of this.bits.step(dt, [g.me.pos, ...g.mates.filter((m) => m.seat).map((m) => m.w.pos)], this.hearts < this.full && this.down <= 0 && this.lost < 0, (v) => g.fit(v, 0.35), (q) => g.dots.add(q.x + (Math.random() - 0.5) * 0.6, q.y, q.z + (Math.random() - 0.5) * 0.4, 0, 0.9, 0, 0.26, [1, 0.45, 0.5], 0.9))) { this.hearts = Math.min(this.full, this.hearts + 1); this.blaze.ring(g.me.pos, 2.2, [1, 0.5, 0.58], [1, 0.75, 0.6], 0.5); g.dots.burst(p, 16, 3, [1, 0.45, 0.52], 0.34, 2.5); sound.play('listen', 1.5); sound.chime(4); sound.chime(6); g.ui.beat_() } }
  get busy() { return this.burst >= 0 || this.down > 0 || this.lost >= 0 }
  /** 一章のぬしに、いちど倒されているあいだの時間。-1 は、立っている */
  lost = -1; private trial = 0
  /** はじめのぬしには、陰陽なしでは届かない。倒されて、そこで目覚める */
  private fate(dt: number, play: boolean) { const f = this.foes.find((q) => q.big && q.live); if (!f || this.g.land?.id !== 0 || this.g.visit >= 0 || this.know > 3) { this.trial = 0; return } if (play && !f.born) this.trial += dt; if (this.trial > 16 || (this.trial > 3 && f.left < 0.78)) { this.trial = 0; void this.g.awaken(f) } }
  /** 倒れる */
  fell() { const g = this.g; this.lost = 0; this.shots = []; this.shocks = []; this.bolts = []; this.later = []; this.hearts = 0; this.n = this.tier = 0; this.shake = 1.3; sound.play('hurt'); g.ui.flash() }
  /** 目覚めて、立つ */
  wake(f: Foe) { this.lost = -1; this.g.me.act = null; this.hearts = this.full; this.gauge = 1; this.mercy = 1; this.g.safe = 3; f.stun = 4; f.st = 'come' }
  get mult() { return 1 + this.tier * 0.25 }
  /** おぼえた技の数（skill.ts の LEARN） */
  private get know() { return this.g.save.waza }
  /** 連で上がる段の上限。旅が進むほど高くなる */
  private get top() { const k = this.know; return k > 9 ? 4 : k > 8 ? 3 : k > 7 ? 2 : k > 5 ? 1 : 0 }
  /** 仲間の技。ひかえめに描き、力もユキより軽くする */
  aid(f: () => void) { const n = this.later.length; this.blaze.dim = 0.5; f(); this.blaze.dim = 1; for (const q of this.later.slice(n)) q.dim = true }
  sk(i: number) { return this.g.save.skill[i] ?? 0 }
  /** 倒れるたびに、次は少し楽になる。その戦いが終われば、もとにもどる */
  private mercy = 0; /** 前に当てた時刻。つづけて当たる技で、止まりすぎないように */ private beat_ = -9
  /** 灯りを見送るたびに、心がもどるまでの数。はじめの国ほど早い */
  private get mend() { return this.know < 4 ? 3 : this.know < 8 ? 5 : 7 }
  private ui_ = 0; private twice = 0; private wells = 0
  /** 前の国の言葉が、一度だけ届く */
  private echoed = false
  // ---- 人ごとの戦い方（kuse.ts）が使う道具
  /** すこし後で */
  after(t: number, f: () => void) { this.later.push({ t, f, dim: this.blaze.dim < 1, any: this.any, pw: this.pw }) }
  /** どの殻にも届くか。締めの、連の長さぶんの強さ */
  private any = false; private pw = 1
  deal(f: Foe, el: El, dmg: number, dx: number, dz: number, kb: number, up: number) { this.strike(f, el, dmg, dx, dz, kb, up) }
  /** まっすぐな帯で、幻と敵の灯にも届かせる */
  pok_(p: Vector3, y: number, L: number, r: number) { const s = Math.sin(y), c = Math.cos(y); for (let d = 1; d < L; d += 1.6) { const q = { p: new Vector3(p.x + s * d, p.y, p.z + c * d), r }; this.pok.push(q); this.taps.push({ ...q, el: this.el }) } for (const q of this.shots) if (!q.mine) { const x = q.p.x - p.x, z = q.p.z - p.z, v = x * s + z * c; if (v > 0 && v < L && Math.abs(x * c - z * s) < r + 0.3) this.back(q, y) } }
  // ---- 怨霊の攻め（semi.ts）が使う道具
  /** 自分の技とまぜずに、すこし後で */
  wait(t: number, f: () => unknown) { this.later.push({ t, f: () => void f() }) }
  /** 通った所。半秒ごとに、ひとつ */
  path: Vector3[] = []; private pace = 0; private fogs: { p: Vector3; r: number; t: number; d: number }[] = []
  /** 円の中にいたら、打たれる */
  burn(p: Vector3, r: number) { const m = this.g.me.pos, dx = m.x - p.x, dz = m.z - p.z, d = Math.hypot(dx, dz); if (d < r + 0.1) this.hurt(dx / (d || 1), dz / (d || 1)) }
  /** 言葉の泡。0 まっすぐ、1 弧、2 追ってくる */
  awa(f: Foe, a: number, k: number, l: number) { const c = HUE[f.shells[0] ?? 'ink'], v = k === 2 ? 4.4 : 6.6; this.shots.push({ p: new Vector3(f.pos.x + Math.sin(a) * (f.k.r + 0.8), f.pos.y + 1, f.pos.z + Math.cos(a) * (f.k.r + 0.8)), vx: Math.sin(a) * v, vz: Math.cos(a) * v, t: -0.4, mine: false, c: [c[0] * 0.7 + 0.35, c[1] * 0.6 + 0.2, c[2] * 0.7 + 0.3], w: k === 1 ? 0.9 : 0, h: k === 2, b: l, s: 1.7 }) }
  fan(f: Foe, n: number, wide: number, v: number) { for (let i = 0; i < n; i++) this.shoot(f, f.yaw + (n > 1 ? i / (n - 1) - 0.5 : 0) * wide, v) }
  /** 霧。しばらく、床をうばう */
  mistat(p: Vector3, r: number, l: number) { this.g.fit(p, 0.2); const o = this.blaze.put(4, RED, [0.7, 0.1, 0.35], l); o.m.scale.set(r, 1, r); o.m.position.set(p.x, p.y + 0.1, p.z); this.fogs.push({ p, r, t: -l, d: 0 }) }
  private floor(dt: number, play: boolean) {
    if ((this.pace -= dt) <= 0) { this.pace = 0.5; this.path.push(this.g.me.pos.clone()); if (this.path.length > 6) this.path.shift() } for (const f of this.foes) f.fog = false
    this.fogs = this.fogs.filter((q) => { q.t += dt; if (q.t < 0) return true; if ((q.d -= dt) <= 0) { q.d = 0.22; const o = this.blaze.put(4, [0.82, 0.86, 1], [0.6, 0.62, 0.9], 0.5); o.m.scale.set(q.r, 1, q.r); o.m.position.set(q.p.x, q.p.y + 0.12, q.p.z); for (let i = 0; i < 3; i++) { const a = Math.random() * 6.28, r = Math.random() * q.r; this.g.dots.add(q.p.x + Math.sin(a) * r, q.p.y + 0.3, q.p.z + Math.cos(a) * r, 0, 0.7, 0, 0.9, [0.7, 0.75, 1], 0.8) } } for (const f of this.foes) if (f.pos.distanceTo(q.p) < q.r + 0.6) f.fog = true; if (play && this.g.me.pos.distanceTo(q.p) < q.r - 0.15) this.burn(q.p, q.r); return q.t < 3.4 })
  }
  /** 円の中の敵へ、とどける。to があれば、そこへ引きよせる。光なら、敵の灯も打ち返す */
  hit(p: Vector3, r: number, el: El, dmg: number, kb = 4, up = 0, to: Vector3 | null = null) {
    this.pok.push({ p: p.clone(), r }); if (!this.mute) this.taps.push({ p: p.clone(), r, el }); this.around(p, r, (f, dx, dz, d) => { if (to) { const x = to.x - f.pos.x, z = to.z - f.pos.z, l = Math.hypot(x, z) || 1; this.strike(f, el, dmg, x / l, z / l, Math.min(kb, l * 5), up) } else this.strike(f, el, dmg, d < 0.3 ? Math.sin(this.g.me.yaw) : dx, d < 0.3 ? Math.cos(this.g.me.yaw) : dz, kb, up) })
    if (el === 'light') for (const q of this.shots) if (!q.mine && Math.hypot(q.p.x - p.x, q.p.z - p.z) < r) this.back(q, Math.atan2(q.p.x - p.x, q.p.z - p.z))
  }
  private pok: { p: Vector3; r: number }[] = []
  /** 道の仕掛けへの当たり。光か闇か */
  taps: { p: Vector3; r: number; el: El }[] = []
  private back(q: Shot, yaw: number) { q.mine = true; q.t = 0; const t = this.near(q.p), a = t ? Math.atan2(t.pos.x - q.p.x, t.pos.z - q.p.z) : yaw; q.vx = Math.sin(a) * 19; q.vz = Math.cos(a) * 19; q.c = SUN; this.gauge = Math.min(1, this.gauge + 0.02); sound.play('just', 1.2); this.g.teach('back', '敵の灯は、光の技で打ち返せる。') }
  /** 戦いの輪からは出ずに、動く */
  go(w: Walker, p: Vector3) { const R = this.run; w.pos.x = p.x; w.pos.z = p.z; if (R) { const x = p.x - R.c[0], z = p.z - R.c[1], l = Math.hypot(x, z); if (l > R.r) { w.pos.x = R.c[0] + (x / l) * R.r; w.pos.z = R.c[1] + (z / l) * R.r } } this.g.fit(w.pos, 0.34) }
  /** 足を止める、眠らせる */
  hush(p: Vector3, r: number, s: number) { this.around(p, r, (q) => { q.stun = Math.max(q.stun, q.big ? 0.4 : s); if (!q.big) q.st = 'come' }) }
  pull(p: Vector3, r: number, k: number) { this.around(p, r, (f, dx, dz, d) => { if (!f.big) { f.pos.x -= dx * d * k; f.pos.z -= dz * d * k } }) }
  heal(p: Vector3, c: C3, n = 1) { this.blaze.ring(p, 2, c, GOLD, 0.8); this.g.dots.burst(p, 14, 2, c, 0.35, 3); if (this.hearts < this.full && this.down <= 0) this.hearts = Math.min(this.full, this.hearts + n); else this.gauge = Math.min(1, this.gauge + 0.05) }
  guard(s: number) { this.g.safe = Math.max(this.g.safe, s) }
  bless() { if (this.wardCd <= 0) { this.wardCd = 9; this.ward = 3.4; this.g.teach('ward', '灯りの守りが、一度だけ、かばってくれる。') } }
  unveil() { if (this.mist.length) this.clear_(true) }
  drink(p: Vector3, r: number) { this.shots = this.shots.filter((q) => { if (q.mine || q.p.distanceTo(p) > r) return true; this.g.dots.burst(q.p, 6, 2, YAMI, 0.3); this.gauge = Math.min(1, this.gauge + 0.02); return false }) }
  /** ユキ以外の人の、一振り */
  cast(w: Walker, el: El, s: number, f: Foe | null, mine: boolean) { const k = KUSE[w.id]; if (!k) return false; if (f) w.yaw = Math.atan2(f.pos.x - w.pos.x, f.pos.z - w.pos.z); k[el === 'light' ? 'light' : 'dark'](this, { w, s, yaw: w.yaw, f, T: mine ? this.tier : 0, el, mine }); return true }
  private tough = false
  /** 待宵桜。0 光：花びらの灯りで味方を守り、幻を見破る／1 闇：影の花びらで足を止める／2 境目：鈴の音で、怨霊のほんとうの言葉を聞く */
  blade(w: Walker, f: Foe, k: number) {
    const g = this.g, dx = f.pos.x - w.pos.x, dz = f.pos.z - w.pos.z, l = Math.hypot(dx, dz) || 1, yaw = (w.yaw = Math.atan2(dx, dz)), go = Math.max(0, l - f.k.r - 1.5); w.draw(k, 1.7); w.pos.x += (dx / l) * Math.min(go, 4.5); w.pos.z += (dz / l) * Math.min(go, 4.5); g.fit(w.pos, 0.32); const p = f.pos.clone(), me = g.me.pos
    if (k === 0) {
      this.crescent(yaw, 2.1, 1.5, { from: w.pos, v: 18, l: 0.5, el: 'light', roll: 0.5, kb: 5 }); petals.burst(w.pos, 16, 3.4, 0, 0.1); this.blaze.lamp(w.pos, 2.4, [1, 0.62, 0.66], 0.6); for (const q of this.shots) if (!q.mine && q.p.distanceTo(me) < 4.5) { petals.burst(q.p.clone().setY(q.p.y - 1), 5, 1.2, 0, 0.08); q.t = 99 }
      if (this.wardCd <= 0) { this.wardCd = 9; this.ward = 3.4; g.teach('ward', '花びらの灯りが、ユキを一度だけ守る。') } if (this.mist.length) this.clear_(true); sound.play('seal', 1.5)
    } else if (k === 1) {
      this.crescent(yaw, 1.9, 1, { from: w.pos, v: 22, l: 0.45, el: 'dark', roll: -0.6, kb: 0 }); this.later.push({ t: 0.14, f: () => { this.dusk(p, 3, 1.3, 0.9); petals.burst(p, 26, 2.6, 1, 0.12, 2.4); this.blaze.ring(p, 2.7, SNOW, YAMI2, 1.1); this.around(p, 2.6, (q) => { q.stun = Math.max(q.stun, q.big ? 0.6 : 2); if (!q.big) q.st = 'come' }) } }); sound.play('swirl', 1.5)
    } else {
      sound.play('just', 1.7); sound.play('listen', 1.5); for (let i = 0; i < 3; i++) this.later.push({ t: i * 0.22, f: () => this.blaze.ring(f.pos, 1.4 + i * 1.1, [1, 0.86, 0.6], [0.45, 0.4, 1], 0.7) }); petals.burst(p, 10, 1.4, 2, 0.08, 2.2); this.later.push({ t: 0.3, f: () => { if (f.live) this.strike(f, f.shells[0] === 'gold' ? 'dark' : 'light', f.big ? 2.2 : 1.6, dx / l, dz / l, 1, 0, true) } }); if (g.time - this.said > 2.6) { this.said = g.time; g.ui.say('', `鈴の音　「${f.words.replace(/[「」]/g, '')}」`, 3) }
    }
  }
  /** 花びらの守り */
  ward = 0; private wardCd = 0; private turn_ = 0
  // ---- 月の守護者の幻。姿は同じ。ふれると、花びらになって消える
  mist: Foe[] = []
  /** 鈴で幻を見破る人がいるか。月の国では、サクラがそばで鳴らしてくれる */
  private get bell() { return this.g.land?.id === 1 || this.g.mates.some((m) => m.w.id === 'aya') }
  private clear_(seen = false) { for (const m of this.mist) { petals.burst(m.pos, 26, 3, seen ? 0 : 2, 0.12, 2.6); m.drop() } this.mist = []; if (seen) { this.g.ui.tier('見破り'); for (const f of this.foes) if (f.big && f.live) f.stun = Math.max(f.stun, 1.6) } }
  private haunt(f: Foe) { const g = this.g, n = 2 - this.mist.length; for (let i = 0; i < n; i++) { const a = g.me.yaw + (i ? 1.9 : -1.9), m = new Foe(g.me.pos.x + Math.sin(a) * 5, g.me.pos.y, g.me.pos.z + Math.cos(a) * 5, 'big', [...f.shells], f.words, GHOST[1]); g.fit(m.pos, 0.8); m.rush = 0.7; m.add(g.view.scene); this.mist.push(m); this.blaze.pillar(m.pos, 1.4, 3.4, YAMI, YAMI2, 0.6) } if (this.bell) g.teach('mist', '幻がまじった。鈴の輪がひろがるのが、ほんものの守護者。') }
  private haze_(dt: number, play: boolean) {
    this.ward = Math.max(0, this.ward - dt); this.wardCd -= dt; const g = this.g, me = g.me.pos; if (this.ward > 0) { this.turn_ += dt * 2.6; if (Math.random() < 0.8) { const a = this.turn_ + Math.floor(Math.random() * 5) * 1.2566; petals.add(new Vector3(me.x + Math.sin(a) * 1.15, me.y + 0.35 + Math.random() * 0.9, me.z + Math.cos(a) * 1.15), new Vector3(Math.cos(a) * 1.9, 0.12, -Math.sin(a) * 1.9), 0, 0.075, 0.7) } }
    if (!this.mist.length) { this.pok = []; return } const real = this.foes.find((f) => f.big && f.live); if (!real) { this.clear_(); return }
    if (this.bell && Math.floor(g.time / 1.5) !== Math.floor((g.time - dt) / 1.5)) { this.blaze.ring(real.pos, 3.2, [1, 0.86, 0.55], [1, 0.55, 0.6], 0.9); sound.play('just', 1.7) }
    this.mist = this.mist.filter((m) => { const bite = m.step(dt, me, (v, r) => g.fit(v, r), play), hit = this.bolts.some((b) => b.p.distanceTo(m.pos) < b.w * 0.8 + 1.2) || this.pok.some((q) => q.p.distanceTo(m.pos) < q.r + 1.2) || (this.el === 'dark' && this.ct < 0.16 && m.pos.distanceTo(me) < 3.6) || this.burst >= 0; if (!bite && !hit && m.t < 60) return true; petals.burst(m.pos, 26, 3, 2, 0.12, 2.6); this.blaze.ring(m.pos, 2, SNOW, YAMI2, 0.5); sound.play('swirl', 1.8); m.drop(); return false }); this.pok = []
  }
  // ---- 二人目からの技
  aidLight(w: Walker, yaw: number, s: number) { this.crescent(yaw, 1.3 + this.tier * 0.2 + (s === 3 ? 1 : 0), s === 3 ? 1.8 : 0.8, { from: w.pos, roll: (s % 2 ? -1 : 1) * 0.5, up: s === 3 ? 5 : 0, kb: s === 3 ? 9 : 4 }); if (w.id === 'oto') for (const o of [-0.25, 0.25]) this.crescent(yaw + o, 0.9, 0.35, { from: w.pos }); sound.play('pulse', 1.1 + s * 0.1) }
  aidDark(w: Walker, s: number) { const r = 3.4 + (w.id === 'cosmos' ? 0.6 : 0) + (s === 3 ? 1 : 0); sound.play('swirl', 0.8 + s * 0.1); for (let i = 0; i < 2; i++) this.blaze.put(0, YAMI, YAMI2, 0.42, (q, g) => { q.m.position.set(w.pos.x, w.pos.y + 0.5 + i * 0.35, w.pos.z); q.m.rotation.y = (i ? -1 : 1) * g * 6.5; q.m.scale.setScalar(r * (0.7 + g * 0.3)) }); this.around(w.pos, r, (f, dx, dz, d) => this.strike(f, 'dark', s === 3 ? 1.8 : 0.8, -dx, -dz, Math.min(14, d * 4))) }
  /** その人の得意。アカリは闇、オトは光の数 */
  private knack(el: El) { const w = this.g.me.id, a = this.g.save.ask.filter((k) => k === (el === 'light' ? 0 : 1)).length * 0.04 + this.sk(el === 'light' ? 0 : 1) * 0.07 + [el === 'dark' ? 0.14 : 0, 0.05, el === 'light' ? 0.14 : 0][this.g.lean]; return (w === 'cosmos' ? (el === 'dark' ? 1.35 : 0.8) : w === 'oto' ? (el === 'light' ? 0.95 : 0.85) : 1) + a }
  /** 仕掛けどうしは、おこしあわない */
  mute = false
  get fighting() { return !!this.run || this.foes.some((f) => f.live) }
  clear() { this.bits.clear(); this.fogs = []; this.path = []; this.giant = null; this.clear_(); this.ward = 0; this.foes.forEach((f) => f.drop()); this.foes = []; this.dress?.drop(); this.dress = null; this.stood = false; this.bolts = []; this.shots = []; this.shocks = []; this.later = []; this.run = null; this.n = this.tier = 0; this.burst = -1; this.well = null; this.stop = this.slow = this.dash = this.down = 0; this.lost = -1; this.trial = 0; this.hearts = this.full; this.blaze.clear(); this.g.ui.boss(null); this.g.me.spin = this.g.me.lift = this.g.me.tilt = 0 }
  // ---- 敵を出す
  spawn(sort: Sort, x: number, z: number, who = -1) {
    const g = this.g, id = g.land!.id, v = new Vector3(x, 0, z); g.fit(v, 0.6); const v3 = g.visit, a: Shell[] = v3 === 2 && this.flip % 4 ? (this.flip++, ['gold', 'gold']) : v3 === 0 && this.flip % 4 ? (this.flip++, ['ink', 'ink']) : this.flip++ % 2 ? ['gold', 'ink'] : ['ink', 'gold'], sh: Shell[] = sort === 'red' ? ['gold', 'gold'] : sort === 'blue' ? ['ink', 'ink'] : sort === 'chibi' ? [a[0]] : sort === 'big' ? (id === 8 ? [...a, ...a, ...a, ...a] : id === 6 ? [...a, ...a, ...a] : [...a, ...a]) : id === 6 ? [...a, a[0]] : a; if (this.know < 1) sh.fill('ink'); const C = CHAPTERS[id] ?? CHAPTERS[who >= 0 ? GHOST.indexOf(who) : this.word % 8], tough = [0.45, 0.68, 0.82, 0.92][id] ?? 0.9 + Math.min(id, 8) * 0.045
    const f = new Foe(v.x, v.y, v.z, sort, sh, sort === 'red' || sort === 'blue' ? C[sort] : C.unsaid[this.word++ % 6], sort === 'mid' ? (who >= 0 ? who : GHOST[id] ?? GHOST[this.more++ % 8]) : sort === 'big' ? GHOST[id] ?? -1 : -1, tough * (sort === 'big' ? (id === 6 ? 0.7 : id === 8 ? 0.62 : 1) : 1)); f.still = id === 1 && sort !== 'chibi'; f.rush = f.pace = ([0.68, 0.8, 0.88][id] ?? 0.92) + Math.min(id, 8) * 0.012; f.kind = id === 0; if (sort === 'mid') { const m = SIG[id] ?? SIG[this.more++ % 8]; f.ways = this.know < 1 ? ['leap'] : [m, 'leap', m] } f.wall = id === 6 && (sort === 'mid' || sort === 'big')
    if (sort === 'big') { f.ways = NUSHI[id].slice(0, 1); this.dress?.drop(); this.dress = new Dress(id, f); g.view.scene.add(this.dress.g) } f.yaw = Math.atan2(g.me.pos.x - x, g.me.pos.z - z); f.add(g.view.scene); this.foes.push(f); this.blaze.ring(v, f.k.r * 2.2, HUE[sh[0]], YAMI2, 0.6); return f
  }
  begin(c: [number, number], waves: Wave[], key: string, done: () => void, r = 10) { this.echoed = false; this.run = { c, r, waves, i: 0, wait: 0.2, key, tide: 5, done }; this.bits.clear(); if (!this.g.dream) for (const k of key === 'boss' ? [0, 1] : [0]) { const a = 2.2 + k * 3.1, v = new Vector3(c[0] + Math.sin(a) * r * 0.62, 0, c[1] + Math.cos(a) * r * 0.62); this.g.fit(v, 0.4); this.bits.put(v, v.y, true) } sound.play('warn') }
  private wave(R: Run) { const w = R.waves[R.i], n = w.reduce((a, q) => a + q[1], 0), me = this.g.me.pos, to = Math.hypot(R.c[0] - me.x, R.c[1] - me.z) > 1 ? Math.atan2(R.c[0] - me.x, R.c[1] - me.z) : Math.PI, wide = this.know < 5 ? 2.4 : 3.6; let i = 0; for (const [s, k] of w) for (let j = 0; j < k; j++, i++) { const a = to + (n > 1 ? (i / (n - 1) - 0.5) * wide : 0), q = s === 'chibi' ? 6.4 - (i % 2) * 1.3 : 5.4; if (s === 'big') { const f = this.spawn(s, R.c[0], R.c[1] - 4); this.g.ui.tier(BOSS(this.g.land!.id).split('　').pop()!); this.shake = 1; sound.play('heavy'); this.blaze.ring(f.pos, 9, RED, YAMI2, 1); this.gauge = Math.max(this.gauge, 0.35); void this.g.reveal(f) } else { let x = R.c[0] + Math.sin(a) * q, z = R.c[1] + Math.cos(a) * q; const l = Math.hypot(x - me.x, z - me.z); if (l < 4.6) { x += ((x - me.x) / (l || 1)) * (4.6 - l); z += ((z - me.z) / (l || 1)) * (4.6 - l) } const f = this.spawn(s, x, z); f.t = -0.9 - (i % 3) * 0.3 - (this.know < 1 ? 5 : 0); if (s === 'chibi' && !j && this.g.land!.id === 2 && w.some((q) => q[0] === 'mid')) { f.bud = true; f.shells = ['gold', 'ink'] } } } }
  // ---- 当たり
  private aim(far = 13) { const p = this.g.me.pos, yaw = this.g.me.yaw; let b: Foe | null = null, m = 1e9; for (const s of this.mist.length ? [...this.foes, ...this.mist] : this.foes) if (s.live) { const dx = s.pos.x - p.x, dz = s.pos.z - p.z, d = Math.hypot(dx, dz), a = Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - yaw), Math.cos(Math.atan2(dx, dz) - yaw))), q = d + a * 1.7 + (s.shells[0] === (this.el === 'light' ? 'ink' : 'gold') ? 0 : 2.5); if (d < far && q < m) { m = q; b = s } } return b }
  private mk = -1
  private strike(f: Foe, el: El, dmg: number, dx: number, dz: number, kb: number, up = 0, both = false, soft = this.blaze.dim < 1) {
    const G = this.g, tame = this.any; if (!f.live) return; both ||= this.any; dmg *= this.pw
    // 鏡。光は、はね返る。闇で受けとめると、割れる
    if (f.way === 'mirror' && f.st === 'wind' && !tame) { if (el === 'light' && !both) { if ((f.veil -= 0) <= G.time) { f.veil = G.time + 0.22; const a = Math.atan2(G.me.pos.x - f.pos.x, G.me.pos.z - f.pos.z) + (Math.random() - 0.5) * 0.5; this.shoot(f, a, 8); this.blaze.ring(f.pos, 2, [0.8, 0.9, 1], YAMI2, 0.3); sound.play('just', 1.4) } return } if (el === 'dark' && ++f.num > 2) { f.num = 0; f.crack(1.9); G.ui.tier('鏡が ほどけた'); this.blaze.ring(f.pos, 3.4, [0.8, 0.9, 1], YAMI, 0.5) } }
    // 盾。正面は、かたい。うしろか、深いためで
    const front = Math.sin(f.yaw) * dx + Math.cos(f.yaw) * dz < -0.35, solid = f.wall && f.gap <= 0 && f.stun <= 0; if (solid && tame) { f.crack(1.8); G.ui.tier('盾くずし') } else if (solid && front && this.burst < 0) { dmg *= 0.12; kb *= 0.2; up = 0; sound.play('guard', 0.8); G.teach('tate', '意地の盾は、正面がかたい。うしろへ回るか、深くためて、くずす。', 6) } else if (solid) dmg *= 1.6
    // 同じ技ばかりだと、覚えられる。もう片方の技か、ため技、見切りで、ほぐれる
    if (f.sort !== 'chibi' && this.know > 6 && this.burst < 0) { if (tame || this.edge > 0 || el !== f.numEl) f.num = 0; f.numEl = el; if (++f.num > 9 && f.gap <= 0 && !tame) { dmg *= 0.35; if (f.num === 10) { G.teach('oboe', '同じ技を、覚えられた。光と闇をかえるか、ためるか、隙をまつ。', 6); this.blaze.ring(f.pos, 2.4, [0.6, 0.62, 0.75], [0.3, 0.3, 0.45], 0.5); if (!f.big) { const a = f.yaw + (Math.random() < 0.5 ? 1.57 : -1.57); f.push.x += Math.sin(a) * 13; f.push.z += Math.cos(a) * 13; f.ease() } } } }
    // 隙のあいだは、大きくほどける
    if (this.know > 0 && f.sort !== 'chibi' && this.burst < 0) dmg *= f.gap > 0 ? 1.9 : 0.8
    // 仕かける前に、深いためや見切りの一撃を入れると、くずれる
    if (f.st === 'wind' && f.sort !== 'chibi' && (tame || this.edge > 0)) { f.crack(1.7); G.ui.tier('くずし'); sound.play('just', 0.9) }
    const g = this.g, sharp = this.edge > 0 ? 2 : 1, r = f.touch(el, dmg * (1 + this.mercy * 0.3) * (soft ? 0.6 : 1) * this.mult * sharp * (both ? 1 : this.knack(el)), dx * kb, dz * kb, up, both); if (r === 'no') return; const mix = this.lastHit && this.lastHit !== el; this.lastHit = el
    if (r !== 'weak') this.n += mix ? 2 : 1; this.best = Math.max(this.best, this.n); if (r !== 'weak') this.since = 0; if (!both && r !== 'weak') this.gauge = Math.min(1, this.gauge + (0.017 + (mix ? 0.035 : 0)) * (this.g.gift(4) ? 1.4 : 1) * (this.sk(2) > 0 ? 1.35 : 1) * (this.g.lean === 1 ? 1.2 : 1)); const [a, b] = COL2(el), p = f.pos.clone(); p.y += f.air + 0.8 * f.k.size
    const big = dmg > 2, last = this.beat_, pop = r === 'pop' || r === 'calm'; this.beat_ = g.time; this.stop = Math.max(this.stop, pop ? 0.11 : big ? 0.085 : soft || g.time - last < 0.14 ? 0.018 : 0.05); if (pop || big) furue(pop ? 22 : 14); this.shake = Math.min(0.7, this.shake + (pop ? 0.3 : big ? 0.24 : 0.035))
    g.dots.burst(new Vector3(p.x, p.y - 0.7, p.z), r === 'weak' ? 4 : 7 + this.tier * 2, 5 + this.tier, r === 'weak' ? [0.6, 0.6, 0.7] : a, 0.34, 2); this.blaze.lamp(p, 1.6 + this.tier * 0.4, a, 0.25)
    // 当たったしるし。敵の手前に、短い星。強いほど大きく、すぐ消える
    if (g.time - this.mk > 0.03) { this.mk = g.time; const s = r === 'weak' ? 1.1 : big ? 3.1 : 2 + this.tier * 0.1, m = this.blaze.put(20, r === 'weak' ? [0.7, 0.75, 0.9] : a, b, r === 'weak' ? 0.14 : big ? 0.26 : 0.19, () => {}), k = f.k.r * 0.7; m.m.position.set(p.x - dx * k, p.y + 0.1, p.z - dz * k + 0.25); m.m.rotation.set(0.75, this.n * 1.1, 0); m.m.scale.setScalar(s) }
    if (r === 'weak') { sound.play('guard', 0.9); g.teach(`no-${el}`, el === 'light' ? '金の殻に、光は浅い。闇の技なら割れる。' : '藍の殻に、闇は浅い。光の技なら割れる。') } else { sound.play(big ? 'heavy' : 'hit', 0.9 + Math.min(0.7, this.n * 0.01)); sound.body(el === 'dark', big || r === 'pop' || r === 'calm' ? 1 : 0.45 + this.tier * 0.08) } if (g.time - this.song > 0.075) { this.song = g.time; sound.chime([0, 2, 4, 5, 3, 1, 6][this.n % 7]) }
    if (r === 'pop' || r === 'calm') { this.blaze.ring(p, 2.4 * f.k.size + 0.8, a, b, 0.45, 0); g.dots.burst(new Vector3(p.x, p.y - 0.7, p.z), 18, 7, a, 0.42, 3); this.shake += 0.25; sound.play('listen', 1.2); if (f.big) { if (r === 'pop') { this.bits.put(f.pos, f.pos.y); if (this.hearts < 4) this.bits.put(f.pos, f.pos.y) } this.slow = Math.max(this.slow, 0.5); this.blaze.ring(p, 8, SNOW, a, 0.8); if (g.land!.id === 8) g.help(8 - f.shells.length) } }
    if (r === 'calm') { f.t = 0; g.hodoita(); if (f.bud) { g.ui.tier('芽が ひらいた'); for (const q of this.foes) if (q !== f && q.live) { q.crack(2.6); q.hp = Math.min(q.hp, q.max * 0.45) } this.blaze.ring(f.pos, 9, [0.6, 1, 0.6], SUN, 0.8) } if (f.big) { this.slow = 1.2; for (const q of this.foes) if (q !== f && q.live) { q.shells = []; q.st = 'calm'; q.t = 0 } this.shots = []; this.shocks = [] } else if (g.land!.id === 2 && f.sort === 'mid') for (const s of [-1, 1]) this.later.push({ t: 0.35, f: () => { if (this.run) this.spawn('chibi', f.pos.x + s, f.pos.z) } }) }
    const t = Math.min(this.top, TIER.filter((q) => this.n >= q).length - 1); if (t > this.tier) { this.tier = t; g.ui.tier(TNAME[t]); this.blaze.ring(g.me.pos, 3 + t * 1.2, SUN, YAMI, 0.7); sound.play('seal'); g.dots.burst(g.me.pos, 24, 5, SNOW, 0.4, 3) }
  }
  private around(p: Vector3, r: number, f: (s: Foe, dx: number, dz: number, d: number) => void) { for (const s of [...this.foes]) if (s.live) { const dx = s.pos.x - p.x, dz = s.pos.z - p.z, d = Math.hypot(dx, dz); if (d < r + s.k.r * 0.6) f(s, dx / (d || 1), dz / (d || 1), d) } }
  // ---- 光の技。三日月の波動を放つ
  private crescent(yaw: number, w: number, dmg: number, o: { v?: number; kb?: number; up?: number; l?: number; el?: El; roll?: number; off?: number; from?: Vector3; end?: number } = {}) {
    const el = o.el ?? 'light', [a, b] = COL2(el), me = this.g.me, off = o.off ?? 0.7,  l = o.l ?? 0.48, at = o.from ?? me.pos, p = new Vector3(at.x + Math.sin(yaw) * off, at.y + 0.95, at.z + Math.cos(yaw) * off), B: Bolt = { o: null, p, yaw, v: o.v ?? 19, w, dmg: dmg * this.pw, kb: o.kb ?? 4, up: o.up ?? 0, t: 0, l, el, hit: new Set(), end: o.end, soft: this.blaze.dim < 1, any: this.any }, z = Math.min(w, 0.55 + w * 0.5) * (this.blaze.dim < 1 ? 0.8 : 1)
    B.o = this.blaze.put(0, a, b, l, (q, g) => { q.m.position.copy(B.p); q.m.scale.setScalar(z * (0.75 + g * 0.45)) }); B.o.m.rotation.set(0.12, yaw, o.roll ?? 0); B.o.m.position.copy(p); B.o.m.scale.setScalar(z * 0.75); this.bolts.push(B); this.blaze.lamp(p, 1.8 + w * 0.6, a, 0.35)
  }
  private light(s: number, yaw: number) {
    const T = this.tier, me = this.g.me, w = 1.25 + T * 0.34, side = s % 2 ? 1 : -1; sound.play('pulse', 0.85 + s * 0.1 + T * 0.04)
    if (s < 2) { if (this.sk(0) > 0) for (const o of [-0.13, 0.13]) this.crescent(yaw + o, w * 0.95, 0.62, { roll: side * 0.5 + o * 4 }); else this.crescent(yaw, w, 1, { roll: side * 0.5 }); if (me.id === 'oto') for (const o of this.sk(6) > 0 ? [-0.46, -0.24, 0.24, 0.46] : [-0.24, 0.24]) this.crescent(yaw + o, w * 0.6, 0.45, { roll: o * 2 }); if (T >= 2) this.later.push({ t: 0.09, f: () => this.crescent(this.g.me.yaw, w * 0.9, 0.7, { roll: -side * 0.6 }) }) }
    else if (s === 2) { const k = 1 + Math.min(3, 1 + Math.floor(T / 2)); for (let i = -k + 1; i < k; i++) this.crescent(yaw + i * 0.3, w * 0.85, 0.8, { roll: i * 0.3 }); this.blaze.ring(me.pos, 1.8 + T * 0.5, SUN, SUN2, 0.35, 0.8) }
    else { const last = () => this.crescent(this.g.me.yaw, 2.5 + T * 0.6, 3, { v: 22, kb: 11, up: 6.5, l: 0.6, end: this.sk(0) > 1 ? this.sk(0) : 0 }); last(); if (me.id === 'oto' && this.sk(6) > 1) this.later.push({ t: 0.34, f: () => { last(); sound.play('pulse', 1.4) } }); if (T >= 2) this.later.push({ t: 0.1, f: () => this.crescent(this.g.me.yaw, 3 + T * 0.7, 2, { v: 22, kb: 8, l: 0.62, roll: 0.35 }) }); if (T >= 3) for (let i = 0; i < 8; i++) this.crescent(yaw + (i + 0.5) * 0.785, 1.8, 1.2, { v: 15 }); if (this.g.gift(6)) { const q = this.foes.filter((f) => f.live).sort((a, b) => a.pos.distanceTo(me.pos) - b.pos.distanceTo(me.pos)); for (let i = 0; i < 3; i++) this.later.push({ t: 0.16 + i * 0.09, f: () => { const f = q[i % Math.max(1, q.length)]; this.crescent(f ? Math.atan2(f.pos.x - me.pos.x, f.pos.z - me.pos.z) : yaw + (i - 1) * 0.6, 1.5, 1.3, { v: 25, l: 0.6, roll: i % 2 ? 1.2 : -1.2 }) } }) } this.blaze.ring(me.pos, 3 + T, SUN, SUN2, 0.45); this.shake += 0.3 + T * 0.1; this.zoom = 1; sound.play('heavy', 1.2) }
    for (let i = 0; i < 4 + T; i++) this.g.dots.add(me.pos.x + Math.sin(yaw) * 0.7, me.pos.y + 1, me.pos.z + Math.cos(yaw) * 0.7, Math.sin(yaw + (Math.random() - 0.5) * 1.3) * (6 + Math.random() * 8), Math.random() * 2, Math.cos(yaw + (Math.random() - 0.5) * 1.3) * (6 + Math.random() * 8), 0.26, SUN, 0.4)
  }
  // ---- 闇の技。渦で引きよせ、まとめてほどく
  private dark(s: number, yaw: number) {
    const T = this.tier, me = this.g.me, r = 3.5 + T * 0.5 + (this.g.gift(2) ? 0.7 : 0) + (this.sk(1) > 0 ? 0.9 : 0) + (me.id === 'cosmos' ? 0.5 : 0); sound.play('swirl', 0.6 + s * 0.12); const pull = (R: number, dmg: number, k: number) => { const q = new Vector3(me.pos.x + Math.sin(yaw) * 1.7, me.pos.y, me.pos.z + Math.cos(yaw) * 1.7); this.around(me.pos, R, (f) => { const dx = q.x - f.pos.x, dz = q.z - f.pos.z, d = Math.hypot(dx, dz) || 1; this.strike(f, 'dark', dmg, dx / d, dz / d, Math.min(k, d * 5.2)) }) }
    const spin = (R: number, y: number, dirn: number, l = 0.42) => { R *= 0.74; const o = this.blaze.put(0, YAMI, YAMI2, l, (q, g) => { q.m.position.set(me.pos.x, me.pos.y + y, me.pos.z); q.m.rotation.y = yaw + dirn * (g * 6.5 - 2); q.m.scale.setScalar(R * (0.7 + g * 0.3)) }); o.m.rotation.y = yaw }
    this.dusk(me.pos, r + 0.8, 0.45, 0.5)
    if (s < 3) { const R = s === 2 ? r * 1.35 : r; for (let i = 0; i < 1 + (T >= 2 ? 1 : 0) + (s === 2 ? 1 : 0); i++) spin(R * (1 - i * 0.2), 0.5 + i * 0.35, (s % 2 ? 1 : -1) * (i % 2 ? -1 : 1)); pull(R, s === 2 ? 1.5 : 1, 16); if (T >= 2) this.later.push({ t: 0.14, f: () => pull(R, 0.6, 5) }); if (me.id === 'cosmos') { if (this.sk(5) > 0) this.later.push({ t: 0.2, f: () => { spin(R * 1.1, 0.9, s % 2 ? -1 : 1); pull(R, 0.6, 6) } }); if (this.sk(5) > 1) this.shots = this.shots.filter((q) => { if (q.mine || q.p.distanceTo(me.pos) > R + 0.6) return true; this.g.dots.burst(q.p, 6, 2, YAMI, 0.3); this.gauge = Math.min(1, this.gauge + 0.02); return false }) } }
    else { const p = new Vector3(me.pos.x + Math.sin(yaw) * 3.4, me.pos.y, me.pos.z + Math.cos(yaw) * 3.4); this.well = { p, t: 0, dmg: 3 }; this.wells = this.sk(1) > 1 ? 1 : 0; sound.play('gather'); this.zoom = 1 }
    for (let i = 0; i < 8 + T * 2; i++) { const a = Math.random() * 6.28, q = r * (0.6 + Math.random() * 0.5); this.g.dots.add(me.pos.x + Math.sin(a) * q, me.pos.y + 0.3 + Math.random(), me.pos.z + Math.cos(a) * q, -Math.sin(a) * 6 + Math.cos(a) * 5, 0.4, -Math.cos(a) * 6 - Math.sin(a) * 5, 0.34, YAMI, 0.5) }
  }
  private dl = 0.27
  private dk = { p: new Vector3(), r: 0, t: 0, l: 1, k: 0 }
  dusk(p: Vector3, r: number, l: number, k = 1) { this.dk = { p: p.clone(), r, t: 0, l, k } }
  // ---- 押したとき
  input(play: boolean) {
    const g = this.g, P = g.pad, me = g.me; if (!play || !g.land || this.busy) return
    if (this.dashCd <= 0 && P.take('dash')) { const l = Math.hypot(P.x, P.y); this.dir.set(l > 0.2 ? P.x / l : Math.sin(me.yaw), 0, l > 0.2 ? P.y / l : Math.cos(me.yaw)); me.yaw = Math.atan2(this.dir.x, this.dir.z); this.dash = this.dl = KUSE[me.id]?.dash?.[1] ?? 0.27; if (this.sk(3) > 1 && this.twice <= 0) { this.dashCd = 0.16; this.twice = 0.9 } else this.dashCd = 0.5; if (this.sk(3) > 0) this.scent(me.pos.clone()); g.safe = Math.max(g.safe, 0.32); this.ct = 9; this.cd = 0.12; sound.play('dodge'); const near = this.foes.some((f) => f.live && (f.st === 'leap' || (f.st === 'wind' && f.t > f.k.wind * 0.45)) && f.pos.distanceTo(me.pos) < f.k.r + 3.2) || this.shots.some((s) => !s.mine && s.p.distanceTo(me.pos) < 2.6) || this.shocks.some((s) => Math.abs(me.pos.distanceTo(s.p) - s.r) < 1.6); if (near && this.know > 4) this.see(); return }
    if (this.gauge >= 1 && P.take('ult')) { this.gauge = 0; this.burst = 0; this.bt = 0; g.safe = 4; const t = this.aim(16); if (t) me.yaw = Math.atan2(t.pos.x - me.pos.x, t.pos.z - me.pos.z); sound.play('charge'); g.ui.cutin(me.id); if (KUSE[me.id]) g.ui.tier(KUSE[me.id].big); this.slow = 1; return }
    if (this.cd > 0) return; if (this.know < 1) P.take('dark'); const el: El | null = P.take('wave') ? 'light' : P.take('dark') ? 'dark' : null; if (!el) return
    const T = this.tier, K = KUSE[me.id]; this.chain = this.ct < this.len + (K ? 0.55 : 0.42) ? (this.chain + 1) % this.reach : 0; const i = this.chain, N = this.reach, s = (this.s = i === N - 1 && this.know > 6 ? 3 : i % 3); this.el = this.last = el; this.ct = 0; const sp = (1 + T * 0.11) * (K?.fast ?? 1) * (1 + Math.min(0.4, i * (this.sk(7) > 2 ? 0.07 : 0.03))); this.pw = s === 3 ? 1 + (N - 4) * 0.16 : 1; this.len = (s === 3 ? 0.56 : 0.34) / sp; this.cd = (s === 3 ? 0.46 : [0.23, 0.21, 0.27][s]) / sp; const t = this.aim(); if (K) { if (t) { me.yaw = Math.atan2(t.pos.x - me.pos.x, t.pos.z - me.pos.z); const d = t.pos.distanceTo(me.pos), v = d > K.far ? Math.min(12, (d - K.far) * 3 + 3) : K.back && d < K.far * 0.72 ? -K.back : 0; g.kick.set(Math.sin(me.yaw), 0, Math.cos(me.yaw)).multiplyScalar(v) } this.cast(me, el, s, t, true); this.pw = 1; return } if (t) { me.yaw = Math.atan2(t.pos.x - me.pos.x, t.pos.z - me.pos.z); const d = t.pos.distanceTo(me.pos), far = el === 'dark' ? 2.2 : 3.4; g.kick.set(Math.sin(me.yaw), 0, Math.cos(me.yaw)).multiplyScalar(d > far ? Math.min(13, (d - far) * 3 + 4) : d < 1.6 ? -3 : 1.5) } else g.kick.set(Math.sin(me.yaw) * 4, 0, Math.cos(me.yaw) * 4); if (el === 'light') this.light(s, me.yaw); else this.dark(s, me.yaw); this.pw = 1
  }
  /** いまの、連の長さ。旅で五つのび、「連ね」を育てると、さらに三つ */
  get reach() { const k = this.know, n = this.g.save.nobi; return (k > 6 ? 4 : k > 2 ? 3 : 2) + (n > 1 ? 1 : 0) + (n > 3 ? 1 : 0) + (n > 4 ? 1 : 0) + this.sk(7) }
  private s = 0
  // ---- ため。長押しでたまり、はなすと出る
  private hold: { el: El; t: number; lv: number } | null = null
  /** たまる段の上限と、かかる時間 */
  get deep() { const n = this.g.save.nobi; return n < 1 ? 0 : (n > 2 ? 2 : 1) + (n > 2 && this.sk(8) > 2 ? 1 : 0) }
  need(lv: number) { return [0, 0.62, 1.3, 2][lv] * (this.sk(8) > 0 ? 0.75 : 1) }
  get tamed() { return this.hold && this.hold.t > 0.28 ? this.hold : null }
  private tame(dt: number, play: boolean) {
    const g = this.g, P = g.pad, me = g.me, max = this.deep; P.tame = max > 0; if (!max || !play || !g.land || this.busy) { this.hold = null; g.ui.tame(null, 0, 0); return }
    const el: El | null = P.held.has('wave') ? 'light' : P.held.has('dark') && this.know > 0 ? 'dark' : null, h = this.hold
    if (el && (!h || h.el !== el)) { this.hold = { el, t: 0, lv: 0 }; if (h?.lv) this.loose(h.el, h.lv) }
    else if (el && h) {
      h.t += dt; const lv = [3, 2, 1].find((q) => q <= max && h.t >= this.need(q)) ?? 0, [a, b] = COL2(el); if (h.t > 0.28 && this.cd <= 0) { const k = Math.min(1, h.t / this.need(max)); this.ct = 9; for (let i = 0; i < 2; i++) { const q = Math.random() * 6.28, r = 1.4 + Math.random() * 1.2 + h.lv * 0.4; g.dots.add(me.pos.x + Math.sin(q) * r, me.pos.y + 0.2 + Math.random() * 1.3, me.pos.z + Math.cos(q) * r, -Math.sin(q) * r * 2.8, 0.2, -Math.cos(q) * r * 2.8, 0.24 + h.lv * 0.06, i ? a : KUSE[me.id]?.tone ?? b, 0.36) } this.blaze.lamp(me.pos, 0.6 + k * 1.8, a, 0.06); this.orb(me, el, h.t, k, h.lv) }
      if (lv > h.lv) { h.lv = lv; this.blaze.ring(me.pos, 1.8 + lv * 0.7, a, KUSE[me.id]?.tone ?? b, 0.45); this.blaze.pillar(me.pos, 0.5 + lv * 0.15, 2.4 + lv, a, b, 0.4); sound.play('just', 0.9 + lv * 0.25); if (lv === max) g.teach('tame', 'たまった。はなすと、ため技。') }
    } else if (h) { this.hold = null; if (h.lv) this.loose(h.el, h.lv) }
    const q = this.tamed; if (q) g.buki.tame(me, q.lv); g.ui.tame(q?.el ?? null, q ? Math.min(1, q.t / this.need(max)) : 0, q?.lv ?? 0)
  }
  /** 手もとに集まる玉と、まわりをまわる光の弧。たまるほど、大きく速く */
  private spin = 0
  private orb(me: Walker, el: El, t: number, k: number, lv: number) {
    const [a, b] = COL2(el), c = KUSE[me.id]?.tone ?? b, y = me.yaw, x = me.pos.x + Math.sin(y) * 0.45, z = me.pos.z + Math.cos(y) * 0.45, h = me.pos.y + 0.8, q = 0.45 + k * 0.75 + Math.sin(t * 26) * 0.06; this.g.dots.add(x, h, z, 0, 0, 0, q, a, 0.09); this.g.dots.add(x, h, z, 0, 0, 0, q * 0.5, [1, 0.97, 0.9], 0.09)
    if ((this.spin -= 1 / 60) > 0) return; this.spin = 0.15 - k * 0.05; const w = t * 7, r = 1.1 + k * 0.5; for (let i = 0; i < 1 + lv; i++) put(this, 14, el, i % 2 ? b : c, me.pos.clone(), 0, 1, 0.34, (o, g) => { const e = w + i * 2.1 + g * 3; o.m.position.set(me.pos.x, me.pos.y + 0.3 + g * 0.7, me.pos.z); o.m.rotation.y = e; o.m.scale.setScalar(r * (1.15 - g * 0.65)) })
  }
  private loose(el: El, lv: number) { const g = this.g, me = g.me, t = this.aim(15); if (t) me.yaw = Math.atan2(t.pos.x - me.pos.x, t.pos.z - me.pos.z); this.el = this.last = el; this.chain = -1; this.s = 3; this.ct = 0; this.len = 0.62; this.cd = 0.5; this.dash = 0; this.shake += 0.15 * lv; this.zoom = 1; if (lv > 1) g.ui.tier(TAME[me.id]?.name ?? TAME.yuki.name); this.ripen(me, el, lv, t, true); g.buki.hanasu(me, lv, true) }
  /** ため技を出す。二段からは、どの殻にも届く */
  ripen(w: Walker, el: El, lv: number, f: Foe | null, mine: boolean) { if (!mine) this.g.buki.hanasu(w, lv, false); if (f) w.yaw = Math.atan2(f.pos.x - w.pos.x, f.pos.z - w.pos.z); const o = TAME[w.id] ?? TAME.yuki; this.any = lv > 1; this.pw = o.w * (mine ? 1 : 0.6); o.f(this, { w, s: 3, yaw: w.yaw, f, T: mine ? this.tier : 0, el, mine }, lv); this.any = false; this.pw = 1 }
  /** よけた跡に残る灯り。触れた敵へ、はじける */
  private scent(p: Vector3) { const o = this.blaze.ring(p, 1.2, SUN, YAMI, 1.1, 0.4, 0.2); void o; for (let k = 1; k <= 4; k++) this.later.push({ t: k * 0.22, f: () => { this.blaze.lamp(p, 1.6, SUN, 0.25); if (k > 3 || this.foes.some((f) => f.live && f.pos.distanceTo(p) < 1.7 + f.k.r)) { if (!this.pops.has(p)) { this.pops.add(p); setTimeout(() => this.pops.delete(p), 3000); this.blaze.ring(p, 2.8, SUN, SNOW, 0.4); this.blaze.pillar(p, 0.7, 3.4, SUN, SNOW, 0.4); this.g.dots.burst(p, 12, 5, GOLD, 0.35, 2); this.around(p, 2.5, (f, dx, dz) => this.strike(f, this.lastHit === 'light' ? 'dark' : 'light', 1.1, dx, dz, 6, 2, true)) } } } }) }
  private pops = new Set<Vector3>()
  /** 締めの波動のゆくえ。もどってくるか、満ちた月になってはじける */
  private wane(b: Bolt) { const p = new Vector3(b.p.x, this.g.ground(b.p.x, b.p.z), b.p.z); if (b.end! > 2) { this.blaze.ring(p, 4.6, SUN, SNOW, 0.6); this.blaze.ring(p, 3, SNOW, SUN, 0.4, 0.9); this.blaze.pillar(p, 1.5, 5.5, SUN, SNOW, 0.6); this.blaze.lamp(p, 4, SUN, 0.5); this.g.dots.burst(p, 30, 9, GOLD, 0.45, 4); this.shake = Math.min(1.3, this.shake + 0.4); sound.play('heavy', 1.4); this.around(p, 3.8, (f, dx, dz) => this.strike(f, 'light', 1.8, dx, dz, 6, 5)) } const m = this.g.me.pos; this.crescent(Math.atan2(m.x - p.x, m.z - p.z), b.w * 0.85, 1.6, { v: 24, kb: -5, l: Math.min(0.6, p.distanceTo(m) / 24 + 0.08), from: p, off: 0, roll: 0.5 }) }
  /** 見切り。ぎりぎりでよけると、敵の時間がゆるみ、つぎの技が倍になる */
  private see() { const calm = this.g.land!.id === 1; const more = this.g.gift(0) ? 0.5 : 0; this.slow = (calm ? 1.7 : 1.1) + more; this.edge = (calm ? 2.4 : 1.7) + more; this.n += 5; this.since = 0; this.gauge = Math.min(1, this.gauge + 0.12); this.g.ui.tier('見切り'); sound.play('just'); this.blaze.ring(this.g.me.pos, 4.5, SNOW, YAMI, 0.6); this.g.dots.burst(this.g.me.pos, 20, 6, SNOW, 0.35, 2); if (this.sk(3) > 2) for (let i = 0; i < 8; i++) this.crescent(i * 0.785, 1.5, 1.2, { v: 16, el: i % 2 ? 'dark' : 'light', roll: 0.3 }) }
  /** 会話から戻った時。飛んでいた灯と、仕かけの途中を、しずめる */
  calm() { this.fogs = []; this.shots = this.shots.filter((s) => s.mine); this.shocks = []; for (const f of this.foes) f.ease() }
  hurt(dx: number, dz: number) {
    const g = this.g; if (g.safe > 0 || this.busy || g.state !== 'play') return; if (g.me.id === 'machi' && (this.tough = !this.tough)) { g.safe = 1; this.blaze.ring(g.me.pos, 2.4, GOLD, [0.8, 0.5, 0.25], 0.4); this.shake += 0.2; sound.play('guard', 0.6); return } if (this.ward > 0) { this.ward = 0; g.safe = 0.9; petals.burst(g.me.pos, 34, 5, 0, 0.11, 2.6); this.blaze.ring(g.me.pos, 3, [1, 0.7, 0.72], SUN, 0.5); sound.play('guard', 1.4); return } g.safe = this.know < 8 ? 1.9 : 1.4; this.sore = 0.7; g.kick.set(dx * 10, 0, dz * 10); sound.play('hurt'); furue(45); g.ui.flash(); if (g.dream && this.hearts < 2) this.hearts = 2; this.hearts--; if (this.hearts <= 0 && g.gift(7) && !this.stood) { this.stood = true; this.hearts = 1; g.safe = 2.8; g.ui.tier('踏みとどまる'); this.blaze.ring(me0(g), 5, SNOW, SUN, 0.8); this.blaze.pillar(me0(g), 1.4, 5, SNOW, SUN, 1); return } this.stop = 0.1; this.shake = 1; this.n = Math.floor(this.n / 2); this.tier = Math.min(this.top, TIER.filter((q) => this.n >= q).length - 1); this.ct = 9; this.chain = -1
    if (this.hold && this.sk(8) < 2 && g.me.id !== 'ren' && g.me.id !== 'machi') this.hold = null
    if (this.hearts <= 0 && this.trial > 0) { this.trial = 99; this.hearts = 1; return }
    if (this.hearts <= 0) { this.mercy = Math.min(3, this.mercy + 1); this.down = 3; this.n = this.tier = 0; this.slow = 0; sound.play('over'); g.pad.clear(); g.ui.say('', '闇に包まれて、少しだけ休む。……まだ、歩ける。', 3) }
  }
  /** 倒れたら、その波のはじめからやり直す */
  private rise() { this.fogs = []; this.clear_(); this.foes.forEach((f) => f.drop()); this.foes = []; this.shots = []; this.shocks = []; this.bolts = []; this.hearts = this.full; this.gauge = Math.max(this.gauge, 0.5); this.g.safe = 4.5; this.g.ui.boss(null); if (this.run) { this.run.wait = 1.6; this.run.i = Math.max(0, this.run.i); (this.run as Run & { on?: boolean }).on = false } this.blaze.pillar(this.g.me.pos, 1.6, 5, SNOW, SUN, 1.2); sound.play('seal') }
  // ---- 一こま
  step(dt: number, play: boolean): number {
    const g = this.g, me = g.me; if (this.stop > 0) { this.stop -= dt; dt *= 0.06 } this.slow = Math.max(0, this.slow - dt); this.edge -= dt; this.sore = Math.max(0, this.sore - dt * 3); const fd = dt * (this.slow > 0 ? 0.28 : 1) * (play ? 1 : g.reel ? 0.8 : 0.1); this.cd -= dt; this.dashCd -= dt; this.twice -= dt; this.ct += dt; this.since += dt; this.shake = Math.max(0, this.shake - dt * 2.8); this.zoom = Math.max(0, this.zoom - dt * 3)
    if (this.since > (this.fighting ? this.keep : 2) && this.n) { this.n = this.tier = 0 } { const a = this.later; this.later = []; for (const q of a) { if ((q.t -= dt) > 0) { this.later.push(q); continue } if (q.dim) this.blaze.dim = 0.5; this.any = !!q.any; this.pw = q.pw ?? 1; q.f(); this.blaze.dim = 1; this.any = false; this.pw = 1 } }; g.dots.thin = (this.fighting ? 0.45 : 1) * g.view.thin
    if (this.lost >= 0) { this.lost += dt; me.act = sample(me.moves.fall, Math.min(0.8, this.lost)) } else this.fate(dt, play)
    if (this.down > 0) { this.down -= dt; me.act = sample(me.moves.fall, Math.min(0.8, 3 - this.down)); if (this.down <= 0) this.rise() }
    if (this.know < 4) this.gauge = 0
    this.tame(dt, play); this.input(play)
    if (this.dash > 0) { this.dash -= dt; const dv = KUSE[me.id]?.dash?.[0] ?? 17; me.pos.x += this.dir.x * dv * dt; me.pos.z += this.dir.z * dv * dt; if (Math.random() < 0.9) g.dots.add(me.pos.x, me.pos.y + 0.4 + Math.random() * 1.1, me.pos.z, 0, 0.2, 0, 0.5, [0.55, 0.7, 1], 0.4) }
    this.bits.see(!g.reel && !g.tall); if (play) this.pickup(fd); this.floor(fd, play); this.inyo(dt); this.beam(dt, play); this.swirl(dt); this.haze_(fd, play)
    // 波動
    const back: Bolt[] = []; this.bolts = this.bolts.filter((b) => { b.t += dt; b.p.x += Math.sin(b.yaw) * b.v * dt; b.p.z += Math.cos(b.yaw) * b.v * dt; const s = Math.sin(b.yaw), c = Math.cos(b.yaw), w = b.w * (0.75 + (b.t / b.l) * 0.45); for (const f of [...this.foes]) if (f.live && !b.hit.has(f)) { const dx = f.pos.x - b.p.x, dz = f.pos.z - b.p.z, u = dx * c - dz * s, v = dx * s + dz * c; if (Math.abs(u) < w * 0.85 + f.k.r * 0.6 && v > -w * 0.5 - f.k.r - 0.5 && v < w * 0.3 + f.k.r) { b.hit.add(f); this.strike(f, b.el, b.dmg, s, c, b.kb, b.up, !!b.any, b.soft) } } for (const q of this.shots) if (!q.mine && Math.hypot(q.p.x - b.p.x, q.p.z - b.p.z) < w) this.back(q, b.yaw); if (b.t >= b.l) { b.o = null; if (b.end) back.push(b) } return b.t < b.l }); back.forEach((b) => this.wane(b))
    this.shots = this.shots.filter((s) => { s.t += s.mine ? dt : fd; const k = s.mine ? dt : fd; s.p.x += s.vx * k; s.p.z += s.vz * k; if (!s.mine && s.b) { s.b -= k; s.p.x -= s.vx * k; s.p.z -= s.vz * k; if (s.b <= 0) { s.b = 0; s.t = -0.6 } else s.t = -1; } else if (!s.mine && (s.w || s.h)) { const V = Math.hypot(s.vx, s.vz), a = Math.atan2(s.vx, s.vz), a2 = s.h ? turn(a, Math.atan2(me.pos.x - s.p.x, me.pos.z - s.p.z), 1 - Math.exp(-(s.t < 1.6 ? 1.5 : 0) * k)) : a + s.w! * k; s.vx = Math.sin(a2) * V; s.vz = Math.cos(a2) * V } const Z = 1.25 * (s.mine ? 1 : s.s ?? 1) * (s.b ? 0.5 + 0.5 * Math.sin(this.g.time * 14) ** 2 : 1); g.dots.add(s.p.x, s.p.y, s.p.z, 0, 0, 0, Z, s.c, 0.16); if (s.mine) { for (const f of this.foes) if (f.live && Math.hypot(f.pos.x - s.p.x, f.pos.z - s.p.z) < f.k.r + 0.3) { this.strike(f, 'light', f.big ? 0.8 : 2.5, s.vx / 19, s.vz / 19, 6, 0, true); return false } } else if (play && Math.hypot(me.pos.x - s.p.x, me.pos.z - s.p.z) < 0.55) { if (g.safe <= 0) { const l = Math.hypot(s.vx, s.vz); this.hurt(s.vx / l, s.vz / l); return false } } return s.t < 2.6 })
    this.shocks = this.shocks.filter((s) => { s.r += 9.5 * fd; const d = me.pos.distanceTo(s.p); if (play && !s.hit && Math.abs(d - s.r) < 0.45) { s.hit = true; this.hurt((me.pos.x - s.p.x) / (d || 1), (me.pos.z - s.p.z) / (d || 1)) } return s.r < s.max })
    this.dress?.step(fd); if (this.dress?.done) { this.dress.drop(); this.dress = null } this.crowd(fd, play); this.flow(dt, play); this.look(dt, play); this.blaze.step(dt); return dt
  }
  near(p: Vector3) { let b: Foe | null = null, m = 1e9; for (const f of this.foes) if (f.live) { const d = f.pos.distanceTo(p); if (d < m) { m = d; b = f } } return b }
  private crowd(dt: number, play: boolean) {
    // 会話や演出の間は、怨霊も耳をすます。近づかず、仕かけも進まない
    if (!play) { for (const f of this.foes) { if (f.live) f.hold(dt, this.g.me.pos, this.g.fit); else f.step(dt, this.g.me.pos, this.g.fit, false) } this.foes = this.foes.filter((f) => { if (f.st === 'gone' && f.t > 1.55) { f.drop(); return false } return true }); return }
    const g = this.g, me = g.me, L0 = this.foes.filter((f) => f.live); let busy = L0.filter((f) => f.st === 'wind' || f.st === 'leap').length; const cap = Math.max(1, (this.know < 5 ? 1 : this.know < 9 ? 2 : 3) - (this.mercy > 1 ? 1 : 0)); const red = L0.filter((f) => f.sort === 'red').length, blue = L0.filter((f) => f.sort === 'blue').length
    for (const f of [...this.foes]) {
      if (f.sort === 'red' || f.sort === 'blue') f.rush = f.pace * (!red || !blue ? 1.35 : 1); if (f.big) f.rush = f.pace * (f.left < 0.5 ? 1.35 : 1); const was = f.st, bite = f.step(dt, me.pos, g.fit, play && !this.busy && busy < cap)
      if (f.big) { const p = NUSHI[g.land!.id], n = Math.min(p.length, f.lost + 1); if (f.ways.length < n) { f.ways = p.slice(0, n); f.wi = n - 1 } }
      if (f.gap > 0 && !f.seen) { f.seen = true; gap(this, f) } else if (f.gap <= 0) f.seen = false
      if (f.wall && f.gap <= 0 && f.stun <= 0 && f.live && (f.veil -= dt) <= 0) { f.veil = 0.5; const o = this.blaze.put(11, [0.75, 0.86, 1], [0.35, 0.5, 0.75], 0.75, (q) => { q.m.position.set(f.pos.x + Math.sin(f.yaw) * (f.k.r + 0.35), f.pos.y + 0.95 * f.k.size, f.pos.z + Math.cos(f.yaw) * (f.k.r + 0.35)); q.m.rotation.y = f.yaw; if (f.gap > 0 || !f.live) q.t = q.l }); o.m.scale.setScalar(1.05 * f.k.size) }
      if (f.bud && f.live && (f.veil -= dt) <= 0) { f.veil = 2.6; this.blaze.ring(f.pos, 3.4, [0.5, 1, 0.5], [0.15, 0.6, 0.35], 0.8); this.blaze.pillar(f.pos, 0.5, 2.6, [0.6, 1, 0.55], [0.2, 0.6, 0.4], 0.8); g.teach('bud', '緑の芽が、みんなを守っている。先に芽をほどくと、殻がゆるむ。', 6); for (const q of this.foes) if (q !== f && q.live && q.hp < q.max) { q.hp = Math.min(q.max, q.hp + q.max * 0.35); this.blaze.pillar(q.pos, 0.4, 1.8, [0.6, 1, 0.55], [0.2, 0.6, 0.4], 0.5) } }
      if (f.st === 'wind' && was !== 'wind') { busy++; sound.play('warn', 1); this.omen(f) }
      if (f.ev && f.live) this.act(f, f.ev); if (bite && play) { f.wide = 1; const dx = me.pos.x - f.pos.x, dz = me.pos.z - f.pos.z, d = Math.hypot(dx, dz) || 1; this.hurt(dx / d, dz / d) }
      if (f.live && f.t > 0.4) g.teach(f.shells[0], f.shells[0] === 'gold' ? '金の殻は、まぶしさに疲れた心。闇の技で割れる。' : '藍の殻は、閉じこもった心。光の技で割れる。')
      if (f.st === 'calm' && !f.big && f.t > (f.sort === 'chibi' ? 0.55 : 0.8)) this.bye(f)
    }
    // 輪の外へ出たら、内へもどす。外で静まると、手が届かなくなる
    { const R = this.run; if (R) for (const f of this.foes) { if (f.st === 'gone') continue; const x = f.pos.x - R.c[0], z = f.pos.z - R.c[1], l = Math.hypot(x, z), m = R.r - (f.big ? 0.6 : 0); if (l > m) { const k = Math.max(m, l - 14 * dt) / l; f.pos.x = R.c[0] + x * k; f.pos.z = R.c[1] + z * k; g.fit(f.pos, f.k.r * 0.6) } } }
    // 重ならないように、たがいに押しあう
    for (let i = 0; i < L0.length; i++) for (let j = i + 1; j < L0.length; j++) { const a = L0[i], b = L0[j], dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, d = Math.hypot(dx, dz) || 0.01, m = (a.k.r + b.k.r) * 1.08; if (d < m) { const q = ((m - d) / d) * 0.5; a.pos.x -= dx * q; a.pos.z -= dz * q; b.pos.x += dx * q; b.pos.z += dz * q } }
    // 自分と仲間の体には、重ならない
    for (const f of L0) if (f.live && f.st !== 'leap' && !f.air) for (const [w, m] of [[me.pos, f.k.r + 0.62], ...g.mates.map((q) => [q.w.pos, f.k.r + 0.35] as const)] as [Vector3, number][]) { const dx = f.pos.x - w.x, dz = f.pos.z - w.z, d = Math.hypot(dx, dz) || 0.01; if (d < m) { f.pos.x += (dx / d) * (m - d); f.pos.z += (dz / d) * (m - d); g.fit(f.pos, 0.3) } }
    this.foes = this.foes.filter((f) => { if (f.st === 'gone' && f.t > 1.55) { f.drop(); return false } return true })
  }
  /** 仕かける前ぶれを、地面に描く */
  private omen(f: Foe) { const l = f.wait * (this.slow > 0 ? 2.5 : 1); if (f.sort !== 'red' && f.sort !== 'blue' && omen(this, f, l)) return; if (f.sort === 'blue' && this.g.land!.id === 1) { const o = this.blaze.put(17, RED, [0.7, 0.1, 0.35], l, (q) => { q.m.position.set(f.pos.x, f.pos.y + 0.1, f.pos.z); q.m.rotation.y = f.yaw; if (!f.live || f.st !== 'wind') q.t = q.l }); o.m.scale.set(0.9, 1, 12); return } if (f.sort === 'blue') { this.blaze.ring(f.pos, 1.5, RED, YAMI2, l, 0.1, 1); return } const slam = f.way === 'slam', r = slam ? 3 : f.k.r + (f.sort === 'red' ? 1.2 : 0.8), o = this.blaze.put(4, RED, [0.7, 0.1, 0.35], l, (q) => { if (slam) q.m.position.set(f.goal.x, f.goal.y + 0.1, f.goal.z); else q.m.position.set(f.pos.x + Math.sin(f.yaw) * f.k.r, f.pos.y + 0.1, f.pos.z + Math.cos(f.yaw) * f.k.r); if (!f.live || f.st !== 'wind') q.t = q.l }); o.m.scale.set(r, 1, r); o.m.position.set(f.pos.x, f.pos.y + 0.1, f.pos.z) }
  private shoot(f: Foe, a: number, v: number) { const c = HUE[f.shells[0] ?? 'ink']; this.shots.push({ p: new Vector3(f.pos.x + Math.sin(a) * f.k.r, f.pos.y + 0.9, f.pos.z + Math.cos(a) * f.k.r), vx: Math.sin(a) * v, vz: Math.cos(a) * v, t: 0, mine: false, c: [c[0] * 0.7 + 0.3, c[1] * 0.5, c[2] * 0.7 + 0.2] }) }
  private act(f: Foe, w: NonNullable<Foe['ev']>) {
    const g = this.g; if (w === 'wall') { this.shake += 0.5; sound.play('heavy', 0.8); g.dots.burst(f.pos, 18, 6, [1, 0.8, 0.5], 0.4, 3); return } if (go(this, f)) return; if (w === 'shoot' && g.land!.id === 0) { this.fan(f, 5, 1.1, 8); sound.play('pulse', 0.9); return } if (w === 'shoot' && g.land!.id === 1) { const s = Math.sin(f.yaw), c = Math.cos(f.yaw), o = this.blaze.put(2, [0.85, 0.92, 1], [0.4, 0.5, 1], 0.35); o.m.position.set(f.pos.x, f.pos.y + 0.9, f.pos.z); o.m.rotation.y = f.yaw; o.m.scale.set(0.4, 0.4, 12); sound.play('beam', 1.6); const dx = g.me.pos.x - f.pos.x, dz = g.me.pos.z - f.pos.z, v = dx * s + dz * c; if (v > 0 && v < 12 && Math.abs(dx * c - dz * s) < 0.75) this.hurt(s, c); return } if (w === 'shoot' && g.land!.id === 4) { for (const k of [0, 1, 2]) this.awa(f, f.yaw + (k - 1) * 0.5, k, 0.4); return } if (w === 'shoot') { for (const o of f.rush > 1.2 ? [-0.22, 0, 0.22] : [0]) this.shoot(f, f.yaw + o, 8.5); sound.play('pulse', 0.6) }
    if (w === 'shots') { const n = f.left < 0.5 ? 16 : 11; for (let k = 0; k < (f.left < 0.5 ? 3 : 2); k++) this.later.push({ t: 0.02 + k * 0.32, f: () => { if (f.live) { for (let i = 0; i < n; i++) this.shoot(f, f.yaw + ((i + k * 0.5) / n) * 6.283, 6.2); this.blaze.ring(f.pos, 3, RED, YAMI2, 0.4); sound.play('pulse', 0.5) } } }) }
    if (w === 'slam') this.later.push({ t: 0.33, f: () => { if (!f.live) return; const p = f.pos.clone(); this.shocks.push({ p, r: 0.6, max: 7.5, hit: false }); this.blaze.ring(p, 7.5, RED, [0.5, 0.08, 0.3], 0.8, 0.15, 0.08); this.shake = 1.2; sound.play('heavy', 0.7); g.dots.burst(p, 30, 9, [0.9, 0.5, 0.4], 0.5, 2) } })
    if (w === 'call' && this.foes.filter((q) => q.live).length < 7) for (let i = 0; i < 4; i++) { const a = i * 1.571 + g.time; this.spawn((g.land!.id === 1 || g.land!.id === 8) && i < 2 ? 'mid' : 'chibi', f.pos.x + Math.sin(a) * 3.4, f.pos.z + Math.cos(a) * 3.4) }
    if (w === 'blink') { const me = g.me; this.blaze.pillar(f.pos, 1.6, 3.6, YAMI, YAMI2, 0.5); const a = me.yaw + Math.PI + (Math.random() - 0.5); f.pos.x = me.pos.x + Math.sin(a) * 4; f.pos.z = me.pos.z + Math.cos(a) * 4; g.fit(f.pos, 0.8); f.yaw = Math.atan2(me.pos.x - f.pos.x, me.pos.z - f.pos.z); f.t = -0.42; if (g.land!.id === 1) this.haunt(f); this.blaze.pillar(f.pos, 1.6, 3.6, RED, YAMI2, 0.6); sound.play('swirl', 1.5) }
  }
  /** 月の遠吠え。小さな敵の殻を、一枚ほどく */
  clearFog() { if (this.fogs.length) { for (const q of this.fogs) petals.burst(q.p, 14, 3, 2, 0.12, 2); this.fogs = [] } }
  howl(p: Vector3, r: number) { this.around(p, r, (f, dx, dz) => { if (!f.big) this.strike(f, f.shells[0] === 'gold' ? 'dark' : 'light', 6, dx, dz, 4, 6, true) }) }
  /** 見送る。言えなかった言葉を残して、光の柱になって空へ帰る */
  bye(f: Foe) { const g = this.g; f.send(); if (!f.big) this.spill(f); if (!f.big) { const p = f.pos.clone(); p.y += f.air; petals.burst(p, f.sort === 'chibi' ? 9 : 16, 3.4, 0, 0.1, 2.2); this.blaze.ring(p, 1.6 * f.k.size + 0.4, SUN, SNOW, 0.35, 0.6) } g.gain(Math.round(({ chibi: 2, mid: 6, red: 6, blue: 6, big: 40 } as Record<Sort, number>)[f.sort] * (1 + this.tier * 0.2)), f.pos); const s = f.k.size; this.blaze.pillar(f.pos, 0.8 * s, 5 * s + 1, SUN, SNOW, 1.5); for (let i = 0; i < (f.sort === 'chibi' ? 5 : 14); i++) g.dots.add(f.pos.x + (Math.random() - 0.5) * s, f.pos.y + 0.5, f.pos.z + (Math.random() - 0.5) * s, 0, 2 + Math.random() * 2.5, 0, 0.45, GOLD, 1.6, -0.3); sound.play(f.sort === 'chibi' ? 'listen' : 'die', 1.3); if (f.sort !== 'chibi' && g.time - this.said > 2.6) { this.said = g.time; g.ui.say('', `「${f.words.replace(/[「」]/g, '')}」`, 3) } if (++this.healed % this.mend === 0 && this.hearts < this.full) { this.hearts++; this.blaze.ring(g.me.pos, 1.6, [1, 0.5, 0.6], SUN, 0.6) } }
  private flow(dt: number, play: boolean) {
    const R = this.run as (Run & { on?: boolean }) | null, g = this.g; if (!R || !play || this.down > 0) return
    if (!R.on) { if ((R.wait -= dt) <= 0) { R.on = true; this.wave(R); if (R.waves.length > 1) g.ui.goal(`灯りを めぐる 波 ${R.i + 1}/${R.waves.length}`) } }
    else if (!this.foes.some((f) => f.live || f.st === 'calm') && !this.later.length) { if (++R.i >= R.waves.length) { this.run = null; this.mercy = 0; this.slow = 0.6; this.blaze.ring(g.me.pos, 10, SUN, SNOW, 1.2); this.stood = false; sound.play('clear'); g.ui.tier('しずまった'); this.bits.clear(); this.hearts = this.full; R.done() } else { R.on = false; R.wait = 0.7 } }
    if (!this.echoed) { const b = this.foes.find((f) => f.big && f.live && f.left < 0.55); if (b) { this.echoed = true; const w = g.echo; if (w) { g.ui.say('', `前の国の言葉が、届いた。「${w}」`, 4); b.stun = Math.max(b.stun, 2.6); b.st = 'come'; this.shots = []; this.shocks = []; this.gauge = Math.min(1, this.gauge + 0.4); this.hearts = Math.min(this.full, this.hearts + 1); this.blaze.ring(b.pos, 6, SNOW, GOLD, 0.9); this.blaze.pillar(g.me.pos, 1, 6, GOLD, SNOW, 1); sound.play('memory') } } }
    this.field(dt, R)
    // 夕日の海では、潮が場を横切り、敵を押し流す
    if (g.land?.id === 3 && (R.tide -= dt) < 0) { R.tide = 8; const s = Math.random() < 0.5 ? 1 : -1, p = new Vector3(R.c[0] - s * 13, 0, R.c[1]), hit = new Set<Foe>(); sound.play('beam', 0.7); g.teach('tide', '潮が来る。敵を巻きこめる。よけるで、くぐれる。'); let was = 0; const o = this.blaze.put(0, [0.5, 0.95, 1], [0.05, 0.4, 0.75], 2.6, (q, k) => { const d = (k - was) * 2.6; was = k; p.x += s * 10 * d; q.m.position.set(p.x, g.ground(p.x, p.z) + 0.9, p.z); for (const f of this.foes) if (f.live && !hit.has(f) && Math.abs(f.pos.x - p.x) < 1.3) { hit.add(f); this.strike(f, 'light', 2, s, 0, 13, 5, true) } if (Math.abs(g.me.pos.x - p.x) < 0.9 && this.dash <= 0 && k < 0.95) g.kick.x = s * 9 }); o.m.rotation.set(0, s * 1.571, 0); o.m.scale.set(12, 3, 5) }
  }
  private get keep() { return (this.g.gift(1) ? 5.2 : 3.6) + (this.sk(6) > 2 ? 1.6 : 0) }
  /** 国ごとの場。荒野は星が落ち、シジマは輪が広がり、カゲロウは場が白くかすむ */
  private field(dt: number, R: Run) {
    const g = this.g, id = g.land!.id, boss = this.foes.find((f) => f.big && f.live), me = g.me; if (id < 4 || !this.foes.some((f) => f.live) || (R.tide -= dt) > 0) return
    if (id === 4 || (id === 8 && this.more++ % 2)) {
      R.tide = boss ? 2.6 : 4.2; g.teach('star', '赤い輪に、星が落ちる。敵を呼びこめば、巻きこめる。'); for (let i = 0; i < (boss ? 3 : 2); i++) { const a = Math.random() * 6.28, q = i ? 2 + Math.random() * 3.5 : 0, p = new Vector3(me.pos.x + Math.sin(a) * q, 0, me.pos.z + Math.cos(a) * q); p.y = g.ground(p.x, p.z); const o = this.blaze.put(4, RED, [0.7, 0.1, 0.35], 1.05); o.m.scale.set(1.9, 1, 1.9); o.m.position.set(p.x, p.y + 0.1, p.z)
        this.later.push({ t: 1.0 + i * 0.06, f: () => { this.blaze.pillar(p, 0.7, 9, [0.6, 0.8, 1], [0.2, 0.3, 0.9], 0.4); this.blaze.ring(p, 2.4, SNOW, [0.3, 0.4, 1], 0.45); g.dots.burst(p, 16, 7, [0.7, 0.85, 1], 0.4, 3); this.shake = Math.max(this.shake, 0.5); sound.play('heavy', 1.4); this.around(p, 1.9, (f, dx, dz) => this.strike(f, 'light', f.big ? 1.5 : 3, dx, dz, 7, 5, true)); const d = me.pos.distanceTo(p); if (d < 1.75) this.hurt((me.pos.x - p.x) / (d || 1), (me.pos.z - p.z) / (d || 1)) } }) }
    } else if (id === 5 || id === 8) { R.tide = boss ? 4.4 : 6.5; g.teach('wave', '輪が来たら「よける」でくぐる。ぎりぎりなら、見切り。'); const p = boss ? boss.pos.clone() : new Vector3(R.c[0], g.ground(R.c[0], R.c[1]), R.c[1]); for (let k = 0; k < (boss && boss.left < 0.5 ? 3 : 2); k++) this.later.push({ t: 0.55 + k * 0.6, f: () => { this.shocks.push({ p, r: 0.6, max: 9.5, hit: false }); this.blaze.ring(p, 9.5, [0.9, 0.9, 1], [0.25, 0.25, 0.5], 1.0, 0.1, 0.08); sound.play('gather', 0.6 + k * 0.2) } }); this.blaze.ring(p, 1.8, RED, YAMI2, 0.55, 0.1, 1) }
    else if (id === 7) { R.tide = 9; g.teach('blank', '白紙の影が、姿をかくす。モクの声と、足もとの影をたよりに。'); for (const f of this.foes) if (f.live && !f.big) { const a = Math.random() * 6.28, q = 3 + Math.random() * 4; this.blaze.pillar(f.pos, 0.8, 3, SNOW, YAMI2, 0.5); f.pos.x = R.c[0] + Math.sin(a) * q; f.pos.z = R.c[1] + Math.cos(a) * q; g.fit(f.pos, 0.6); this.blaze.pillar(f.pos, 0.8, 3, YAMI, YAMI2, 0.5) } this.dusk(me.pos, 13, 3.2, 0.8) }
  }
  /** 闇の淵。まわりを吸いよせてから、はじける */
  private swirl(dt: number) {
    const w = this.well; if (!w) return; const T = this.tier, was = w.t; w.t += dt; if (Math.floor(was * 8) !== Math.floor(w.t * 8)) { const o = this.blaze.put(0, YAMI, YAMI2, 0.4, (q, g) => { q.m.rotation.y += dt * 13; q.m.scale.setScalar((2.5 + T * 0.2) * (1 - g * 0.75)) }); o.m.position.set(w.p.x, w.p.y + 0.4 + Math.random() * 0.7, w.p.z); o.m.rotation.y = Math.random() * 6.28; o.m.scale.setScalar(3.6) }
    this.dk = { p: w.p, r: 4.6 + T * 0.4, t: 0.3, l: 1, k: 0.55 }; this.around(w.p, 6.4 + T * 0.5, (f, dx, dz, d) => { if (!f.big) { const k = Math.min(1, dt * 5.5); f.pos.x -= dx * d * k; f.pos.z -= dz * d * k; f.stun = Math.max(f.stun, 0.2) } })
    if (w.t > 0.62) { this.well = null; this.dusk(w.p, 5, 0.4); this.around(w.p, 4 + T * 0.4, (f, dx, dz) => this.strike(f, 'dark', w.dmg, dx, dz, 5, 7.5)); this.blaze.ring(w.p, 5 + T * 0.7, YAMI, YAMI2, 0.6); this.blaze.ring(w.p, 3, SNOW, YAMI, 0.35, 0.8); this.blaze.pillar(w.p, 1.5 + T * 0.25, 5 + T, YAMI, YAMI2, 0.7); this.blaze.lamp(w.p, 4, YAMI, 0.6); this.shake += 0.7; if (this.sk(1) > 2) this.around(w.p, 5.5, (f) => { if (!f.big) { f.stun = Math.max(f.stun, 1.8); f.st = 'come' } }); if (this.wells > 0) { this.wells--; const a = this.g.me.yaw + 0.9; this.well = { p: new Vector3(w.p.x + Math.sin(a) * 2.4, w.p.y, w.p.z + Math.cos(a) * 2.4), t: 0.12, dmg: 2 } } sound.play('special'); this.g.dots.burst(w.p, 34, 10, YAMI, 0.5, 4) }
  }
  /** 陰陽のあいだ、モクが光と闇の二色に大きくなり、足もとに陰陽の円がひらく。円が通ると、殻がいっせいに割れる */
  giant: { t: number; r: number; p: Vector3; hit: Set<Foe>; y: number } | null = null
  private inyo(dt: number) {
    const G = this.giant; if (!G) return; const g = this.g, was = G.t; G.t += dt; if (g.state !== 'play') { this.giant = null; return }
    if (!was) { const c = G.p; const o = this.blaze.put(15, [1, 0.76, 0.36], [0.5, 0.4, 1], 3.5, (q, k) => { const s = 3.1 * Math.min(1, k * 7) * (1 + 0.04 * Math.sin(k * 30)); q.m.position.set(c.x, c.y + 2.7, c.z - 3.9); q.m.rotation.set(-0.55, 0, 0); q.m.scale.setScalar(s) }); o.m.position.copy(c); sound.play('howl') }
    const at = this.burst < 0 ? 1 : 0; if (at && !G.y) { G.y = G.t; const c = G.p.copy(g.me.pos).clone(); this.blaze.put(16, [1, 0.76, 0.36], [0.5, 0.4, 1], 1.5, (q, k) => { G.r = 13 * (1 - Math.pow(1 - Math.min(1, k * 1.5), 2.2)); q.m.position.set(c.x, c.y + 0.16, c.z); q.m.scale.set(G.r, 1, G.r) }); this.shake = 1.1; sound.play('special'); sound.play('beam', 0.7); this.slow = Math.max(this.slow, 0.5) }
    if (G.y) for (const f of [...this.foes]) if (f.live && !G.hit.has(f) && f.pos.distanceTo(G.p) < G.r) { G.hit.add(f); const dx = f.pos.x - G.p.x, dz = f.pos.z - G.p.z, d = Math.hypot(dx, dz) || 1; this.burst = 1; this.strike(f, f.shells[0] === 'gold' ? 'dark' : 'light', f.big ? 5 : 9, dx / d, dz / d, 3, 4, true); this.burst = -1; this.blaze.pillar(f.pos, 1, 7, SUN, SNOW, 1.1) }
    if (G.t > (G.y || 9) + 1.5) this.giant = null
  }
  /** 陰陽。光と闇をひとつに束ねた、太い波動 */
  private beam(dt: number, play: boolean) {
    if (this.burst < 0) return; const g = this.g, me = g.me, T = this.tier; if (!this.giant) this.giant = { t: 0, r: 0, p: me.pos.clone(), hit: new Set(), y: 0 }; this.bt += dt; if (play) { const l = Math.hypot(g.pad.x, g.pad.y); if (l > 0.3) me.yaw = turn(me.yaw, Math.atan2(g.pad.x, g.pad.y), 1 - Math.exp(-(this.burst ? 2.6 : 9) * dt)) } g.safe = Math.max(g.safe, 0.4)
    if (this.burst === 0) { const k = Math.min(1, this.bt / 0.85); me.act = me.moves.charge(this.bt, k); this.slow = 0.3; this.dk = { p: me.pos, r: 9 * k + 1, t: 0.3, l: 1, k: 0.9 }; this.shake = Math.max(this.shake, k * 0.35); for (let i = 0; i < 3; i++) { const a = Math.random() * 6.28, r = 2.5 + Math.random() * 2; g.dots.add(me.pos.x + Math.sin(a) * r, me.pos.y + 0.6 + Math.random() * 1.4, me.pos.z + Math.cos(a) * r, -Math.sin(a) * r * 2.6, 0, -Math.cos(a) * r * 2.6, 0.45, i % 2 ? SUN : YAMI, 0.42) } this.blaze.lamp(me.pos, 1 + 3 * k, i2(this.bt), 0.06)
      if (this.bt > 0.85) { this.burst = 1; this.bt = 0; this.tick = 0; this.ui_ = 0; if (KUSE[me.id]) { sound.play('special'); this.shake = 1; this.blaze.ring(me.pos, 6, SUN, YAMI, 0.6); return } const len = 15, w = 0.8 + T * 0.1, mk = (a: C3, b: C3, r: number, tw: number, off: number) => this.blaze.put(2, a, b, 1.25 + T * 0.12, (q, z) => { const j = 1 + Math.sin(g.time * 70 + tw) * 0.07, s = Math.sin(me.yaw), c = Math.cos(me.yaw), sw = Math.sin(g.time * 19 + tw) * off; q.m.position.set(me.pos.x + s * 0.75 + c * sw, me.pos.y + 1.05 + Math.cos(g.time * 19 + tw) * off * 0.6, me.pos.z + c * 0.75 - s * sw); q.m.rotation.set(0, me.yaw, tw); q.m.scale.set(r * j, r * j, len * Math.min(1, z * 9)) }); void [mk(YAMI, YAMI2, w * 0.8, 0, 0.62), mk(SUN, SUN2, w * 0.8, 3.14, 0.62), mk([1, 0.95, 0.85], SUN, w * 0.4, 1, 0)]; sound.play('beam', 1.3); sound.play('special'); this.shake = 1.3; this.blaze.ring(me.pos, 6, SUN, YAMI, 0.6) } return }
    const K = KUSE[me.id]; if (K) { this.dk = { p: me.pos, r: 12, t: 0.3, l: 1, k: 0.35 }; this.shake = Math.max(this.shake, 0.18); const i = this.ui_; me.act = (K.pose && pose(K, i % 3 === 2 ? 2 : i % 2, 0.1 + ((this.bt * 3) % 1), 'light')) || sample(me.moves.hit[i % 3], 0.05 + ((this.bt * 2.4) % 0.4)); if ((this.tick -= dt) <= 0) { this.tick = 0.092; this.ui_++; K.ult(this, { w: me, s: 3, yaw: me.yaw, f: this.near(me.pos), T, el: 'light', mine: true }, i); this.around(me.pos, 9 + T * 0.3, (f, dx, dz) => this.strike(f, this.lastHit === 'light' ? 'dark' : 'light', 1.45, dx, dz, 1.2, 2, true)); this.shots = this.shots.filter((q) => q.mine || q.p.distanceTo(me.pos) > 9) } } else { me.act = me.moves.beam(this.bt); g.kick.set(-Math.sin(me.yaw) * 1.2, 0, -Math.cos(me.yaw) * 1.2); this.shake = Math.max(this.shake, 0.25); this.dk = { p: me.pos, r: 16, t: 0.3, l: 1, k: 0.45 }; const s = Math.sin(me.yaw), c = Math.cos(me.yaw); this.blaze.lamp(new Vector3(me.pos.x + s * 4, me.pos.y, me.pos.z + c * 4), 5, i2(g.time), 0.07); this.blaze.lamp(new Vector3(me.pos.x + s * 9, me.pos.y, me.pos.z + c * 9), 4, SUN, 0.07)
    if ((this.tick -= dt) <= 0) { this.tick = 0.085; const w = 1.3 + T * 0.26; for (const f of [...this.foes]) if (f.live) { const dx = f.pos.x - me.pos.x, dz = f.pos.z - me.pos.z, u = Math.abs(dx * c - dz * s), v = dx * s + dz * c; if (v > -0.5 && v < 15.5 && u < w + f.k.r * 0.7) this.strike(f, this.lastHit === 'light' ? 'dark' : 'light', 1.6, s, c, 3.2, 2.5, true) } this.shots = this.shots.filter((q) => { const dx = q.p.x - me.pos.x, dz = q.p.z - me.pos.z; return Math.abs(dx * c - dz * s) > w + 0.5 || dx * s + dz * c < 0 }); for (let i = 0; i < 2; i++) { const q = Math.random() * 13; g.dots.add(me.pos.x + s * q, me.pos.y + 0.9, me.pos.z + c * q, (Math.random() - 0.5) * 9, Math.random() * 4, (Math.random() - 0.5) * 9, 0.4, i % 2 ? SUN : YAMI, 0.6) } } }
    if (this.bt > 1.25 + T * 0.12) { this.burst = -1; this.ct = 9; g.safe = 0.6; me.act = null; if (this.sk(2) > 1) for (const [k, a, b, el] of [[0, SUN, SUN2, 'light'], [1, YAMI, YAMI2, 'dark']] as [number, C3, C3, El][]) this.later.push({ t: 0.05 + k * 0.24, f: () => { this.blaze.ring(me.pos, 9, a, b, 0.8); this.shake = 1; sound.play('listen', 0.8 + k * 0.3); this.around(me.pos, 8, (f, dx, dz) => this.strike(f, el, 1.6, dx, dz, 7, 4, true)) } }); if (this.sk(2) > 2 && this.hearts < this.full) { this.hearts = Math.min(this.full, this.hearts + 2); this.blaze.ring(me.pos, 2, [1, 0.5, 0.6], SUN, 0.7) } }
  }
  /** 振りと、見え方。段が上がるほど、ひねりと回りと跳びが大きくなる */
  private look(dt: number, play: boolean) {
    const me = this.g.me, T = this.tier, x = this.ct / this.len, K = KUSE[me.id]; let spin = 0, lift = 0, tilt = 0; if (!this.busy) {
      if (this.dash > 0) { me.act = sample(me.moves.dodge, 0.44 - (this.dash / this.dl) * 0.44); tilt = 0.25 } else if (x < 1.25 && K?.pose) { const s = this.s, e = 1 - Math.pow(1 - Math.min(1, x), 3); me.act = pose(K, s, x, this.last); spin = -K.turn[s] * 6.2832 * (1 - e); lift = K.hop[s] * Math.sin(Math.min(1, x) * 3.14) } else if (x < 1.25) { const s = this.s, side = s % 2 ? -1 : 1, h = me.moves.hit, clip = s === 3 ? h[2] : h[s % 2], e = Math.min(1, x), ease = 1 - Math.pow(1 - e, 3), k = 1.08 + T * 0.09, tw = side * (1 - ease * 2) * (20 + T * 11) * (s === 3 ? 0.3 : 1); me.act = amp(sample(clip, 0.08 + x * (s === 3 ? 0.5 : 0.36)), k, tw)
        const turns = s === 3 ? 1 + (T >= 3 ? 1 : 0) : s === 2 ? 1 : this.last === 'dark' ? 1 : T >= 3 ? 1 : 0; spin = turns ? side * 6.2832 * turns * (1 - ease) * -1 : side * (1 - ease) * -(0.7 + T * 0.22); lift = Math.sin(Math.min(1, x) * 3.14) * (s === 3 ? 0.7 + T * 0.2 : s === 2 ? 0.25 + T * 0.1 : T * 0.07); tilt = Math.sin(e * 3.14) * (0.16 + T * 0.05) } else { const h = this.tamed, still = Math.hypot(this.g.pad.x, this.g.pad.y) < 0.2; me.act = h && still ? (K?.pose ? pose(K, 3, 0.05 + Math.sin(h.t * 30) * 0.02 * h.lv, h.el) : me.moves.charge(h.t, Math.min(1, h.t / this.need(this.deep)))) : null } }
    me.spin = spin; me.lift = lift; me.tilt = tilt; void play; const d = this.dk, v = L.uDusk.value as Vector4; if (d.t < d.l) { d.t += dt; v.set(d.p.x, d.p.z, d.r * Math.min(1, 0.35 + d.t * 4), d.k * Math.sin(Math.min(1, 0.12 + d.t / d.l) * 3.14)) } else v.w = 0; this.g.ui.fight(this.n, this.tier, this.gauge, this.hearts, this.full, this.fighting || this.n > 0, Math.max(0, 1 - this.since / this.keep)); this.g.ui.hand(this.ct < this.len + 0.5 ? this.chain + 1 : 0, this.reach, this.fighting); const B = this.foes.find((f) => f.big && f.live); this.g.ui.boss(B ? BOSS(this.g.land!.id) : null, B?.left ?? 0)
  }
}
const i2 = (t: number): C3 => (Math.sin(t * 24) > 0 ? SUN : YAMI)
void Walker
