import { BufferGeometry, Quaternion, Vector3 } from 'three'
import { Rig } from '../actors/rig'
import { quiet } from './npc'
import { moves, sample } from '../actors/moves'
import type { Moves } from '../actors/moves'
import { SEE, STYLE, TURN, cadence, gait, ground, lookback, mix, seeoff } from '../actors/gait'
import type { Pose } from '../actors/rig'
import { chosen, dress } from './cast'
import type { Cast } from './cast'
import { SIGIL, Trail } from '../fx/effects'
import { AURA, Wave } from '../fx/wave'
import type { Game } from './game'
import type { Enemy } from './enemy'
import type { Mover } from './physics'

type RGB3 = [number, number, number]
const PETAL: RGB3[] = [[1.5, 0.55, 0.8], [1.4, 0.8, 0.75], [1.5, 0.35, 0.6]], CHARM: RGB3[] = [[1.5, 0.5, 0.25], [1.4, 0.25, 0.45]]

type State = 'move' | 'attack' | 'dodge' | 'guard' | 'hurt' | 'special' | 'dead' | 'charge' | 'beam' | 'listen'
const NEXT = [0.27, 0.28, 0.5], HIT: [number, number][] = [[0.1, 0.24], [0.1, 0.24], [0.2, 0.34]], DMG = [12, 13, 24], ROLL = [-0.7, -0.22, -1.45]
/** 波動。放つ時刻、強さ、届く長さ */
const SHOT = [0.1, 0.1, 0.22], WDMG = [13, 13, 25], REACH = [8.5, 8.5, 10], FULL = 0.95
/** 渦。開く時刻、強さ、広さ。一体への強さは控えめで、まとめて届く */
const OPEN = [0.15, 0.15, 0.32], SDMG = [9, 9, 17], WIDE = [2, 2, 3], SLOW = 1.2
/** 花びらを散らす人。ほかの人は、自分の色の光を散らす */
const BLOOM = ['yuki', 'matsu']
export const turn = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k

export class Player {
  cast: Cast; rig: Rig; pos = new Vector3(); view = new Vector3(); private was = new Vector3(); private yaw0 = Math.PI; yaw = Math.PI; hp = 100; max = 100; ki = 0; state: State = 'move'; t = 0; combo = 0; trail: Trail; m: Mover; speed = 0; hurtSum = 0; private vy = 0; private phase = 0; private clock = 0; private done = new Set<Enemy>(); private dir = new Vector3(); private hitGlow = 0; private rested = 9; private blade = new Vector3(); private tip = new Vector3(); private lastHit = 0; combos = 0; wave: Wave; power = 0; private tick = 0; private hand = new Vector3(); private hand2 = new Vector3(); private ray = new Vector3(0, 0, 1)
  get style() { return this.cast.style }
  private S!: Moves; private hue: RGB3[] = []; private leaf: RGB3[] = PETAL; private lk: 0 | 1 = 1; private q = 1
  constructor(private g: Game, at: Vector3) { this.cast = chosen(); this.rig = new Rig(new BufferGeometry()); this.wear(this.cast); this.pos.copy(at); g.scene.add(this.rig.mesh); this.trail = new Trail(g.scene, false); this.wave = new Wave(g.scene); this.m = g.ph.mover(at, 0.28, 0.59) }
  /** 人物を着替える。動きと技はそのまま */
  wear(c: Cast) { const d = dress(c); this.cast = c; const T = c.tune, bl = BLOOM.includes(c.id); this.S = moves(c.id, c.style); this.G = STYLE[c.id] ?? STYLE.yuki; this.hue = T.hue; this.q = T.rate; this.leaf = bl ? PETAL : T.hue; this.lk = bl ? 1 : 0; this.max = T.tough; this.hp = Math.min(this.hp, this.max); this.rig.wear(d); this.rig.root.scale.setScalar(c.scale); this.wave?.clear() }
  get turning() { return this.act === 'turn' ? this.way : 0 }
  /** 止まったときの余韻。ひざで受けて、ゆっくり戻る */
  private dip = [0, 0]; private top = 0
  private G = STYLE.yuki; private real = 0; private still = 0; private way = 1
  /** 小さな芝居。see は見送り、turn はふり返り */
  private act: '' | 'see' | 'turn' = ''; private actT = 0
  see() { if (this.state !== 'move') this.set('move'); this.speed = 0; this.act = 'see'; this.actT = 0 }
  /** 選ぶ画面で動きを見せる。姿勢と、足の追いつく速さを返す */
  show(k: string, t: number): Pose { const S = this.S, B = this.rig.binds, v = k === '走る' ? this.cast.speed : 1.5, f = (q: Pose) => ground(B, q, this.G.robe); if (k === '歩く' || k === '走る') return gait(B, t * cadence(v / this.cast.scale, this.G) * Math.PI * 2, v / this.cast.scale, this.G); if (k === 'ほどく') { const c = S.hit[Math.floor(t / 1.15) % 3]; return f(sample(c, t % 1.15)) } if (k === '聞く') return f(S.listen(t, 0.5 + 0.5 * Math.sin(t))); if (k === '見送る') return f(seeoff(t % (SEE + 0.6))); if (k === '振り返る') return f(lookback(t % (TURN + 0.5), 1)); return f(S.idle(t)) }
  gain(n: number) { if (this.state !== 'special') this.ki = Math.min(100, this.ki + n) }
  reset(at: Vector3) { this.pos.copy(at); this.was.copy(at); this.view.copy(at); this.yaw0 = Math.PI; this.m.body.setTranslation({ x: at.x, y: at.y + 0.87, z: at.z }, true); this.yaw = Math.PI; this.hp = this.max; this.ki = 0; this.set('move'); this.wave.clear(); this.power = 0; this.vy = 0; this.hurtSum = 0; this.combos = 0 }
  private set(s: State) { this.state = s; this.t = 0 }
  get alive() { return this.state !== 'dead' }
  /** 回避の出だしは無敵 */
  get ghost() { return (this.state === 'dodge' && this.t < 0.34) || this.state === 'special' }
  private aim(range: number) { let b: Enemy | null = null, q = 1e9; const f = this.dir.lengthSq() > 0.01 ? Math.atan2(this.dir.x, this.dir.z) : this.yaw; for (const e of this.g.enemies) { if (!e.alive) continue; const dx = e.pos.x - this.pos.x, dz = e.pos.z - this.pos.z, d = Math.hypot(dx, dz); if (d > range || Math.abs(e.pos.y - this.pos.y) > 2) continue; const a = Math.abs(turn(0, Math.atan2(dx, dz) - f, 1)), s = d + a * 2.2; if (s < q) { q = s; b = e } } return b }
  private swing() {
    this.combo = this.state === 'attack' ? (this.combo + 1) % 3 : 0; this.set('attack'); this.done.clear(); const w = this.style !== 'sword', e = this.aim(w ? 10 : 6); this.target = e; if (e) this.yaw = Math.atan2(e.pos.x - this.pos.x, e.pos.z - this.pos.z); else if (this.dir.lengthSq() > 0.01) this.yaw = Math.atan2(this.dir.x, this.dir.z); if (!w) this.g.snd.play('swing', [1, 1.12, 0.82][this.combo]); this.arced = false
  }
  private target: Enemy | null = null; private arced = false
  /** 相手の足もとに渦を開く。触れた思いの数だけ、少し癒える */
  private swirl(k: number) {
    const g = this.g, e = this.target, d = this.point(e), r = WIDE[k] * this.cast.tune.wide; let l = e?.alive ? Math.min(7.5, Math.hypot(e.pos.x - this.pos.x, e.pos.z - this.pos.z)) : 2.4; l = Math.min(l, g.ph.sweep(this.chest(), d, l, 0.2)); const at = new Vector3(this.pos.x + Math.sin(this.yaw) * l, (e?.alive ? e.pos.y : this.pos.y) + 0.08, this.pos.z + Math.cos(this.yaw) * l)
    g.snd.play('swirl', [1, 1.12, 0.75][k]); g.fx.sigil(SIGIL.spiral, at, r * 1.35, k === 2 ? 1.15 : 0.8, { flat: true }); g.fx.sigil(SIGIL.spiral, new Vector3(at.x, at.y + 1.1, at.z), r * 0.75, 0.6, { q: this.face() }); g.fx.burst(at.x, at.y + 0.3, at.z, k === 2 ? 34 : 18, 3.4, this.hue, { ring: r * 0.7, life: 1, g: -2.4, size: 0.12 }); const h = this.chest(0.6); g.fx.burst(h.x, h.y, h.z, 6, 2, this.hue, { size: 0.1 })
    this.mend(this.within(at, r + 0.35, SDMG[k], k === 2) * (k === 2 ? 2.4 : 1.2))
  }
  private within(at: Vector3, r: number, dmg: number, heavy: boolean, soft = false) { let n = 0; for (const e of this.g.enemies) if (e.alive && Math.hypot(e.pos.x - at.x, e.pos.z - at.z) < r && Math.abs(e.pos.y - at.y) < 2) { this.land(e, dmg, heavy, soft || n > 0, at); if (heavy && !n) this.g.pal.follow(e); n++ } return n }
  private mend(n: number) { n *= this.cast.tune.heal; if (n <= 0 || this.hp >= this.max) return; this.heal(n); const p = this.pos; this.g.fx.burst(p.x, p.y + 0.4, p.z, Math.min(16, 4 + n), 1.2, [[0.4, 1.6, 1.3], [1.5, 1.1, 0.5]], { ring: 0.6, life: 1.1, g: -2, size: 0.12 }) }
  /** まわりの声をまとめて聞く。聞けた数だけ力が戻る */
  private hear(c: number) { const g = this.g, r = (2.8 + 3.8 * c) * this.cast.tune.wide, at = new Vector3(this.pos.x, this.pos.y + 0.08, this.pos.z), n = this.within(at, r, 7 + 15 * c, c > 0.95); g.snd.play('listen', 1 + c * 0.2); g.fx.sigil(SIGIL.spiral, at, r * 1.2, 1.3, { flat: true }); g.fx.sigil(SIGIL.ring, at, r, 0.7, { flat: true }); g.fx.burst(at.x, at.y + 1, at.z, 24 + 30 * c, 6, this.hue, { life: 1, g: -0.8, size: 0.12 }); this.mend(Math.min(18, n * (3 + 5 * c))); if (c > 0.95) for (const e of g.enemies) if (e.alive && Math.hypot(e.pos.x - at.x, e.pos.z - at.z) < r) e.stun(1) }
  private sw = [0, 0, 0, 0]
  /** 選ぶ場面の立ち姿と、髪をなびかせる合図 */
  rest(t: number): Pose { return ground(this.rig.binds, this.S.idle(t), this.G.robe) }
  look(y: number) { this.yaw = this.yaw0 = y }
  /** 場所だけを移す。体力と、ためた灯は変えない */
  stand(at: Vector3) { const h = this.hp, k = this.ki, s = this.hurtSum; this.reset(at); this.hp = h; this.ki = k; this.hurtSum = s; this.speed = 0; this.glance = false }
  /** 終わりの場面で、静かにふり返る */
  glance = false
  stir(k: number) { this.sw[1] += (Math.random() < 0.5 ? -1 : 1) * k * 8; this.sw[3] += k * 6 }
  /** 編み込みと帯は、体の動きに少し遅れて揺れる */
  private gust = new Vector3(); private lean = [0, 0, 0, 0]; private spd = 0
  /** 体の慣性。走りだす前に沈み、止まるときは起き、曲がるときは内へ傾く */
  private sway(p: Pose, dt: number) {
    const L = this.lean, acc = (this.speed - this.spd) / dt; this.spd = this.speed; const on = this.state === 'move' ? 1 : 0, vy = turn(0, this.yaw - this.yaw0, 1) / dt, a = on * Math.max(-11, Math.min(12, acc * 0.42)), b = on * Math.max(-10, Math.min(10, -vy * this.speed * 0.42))
    for (const [i, to] of [[0, a], [2, b]]) { L[i + 1] += ((to - L[i]) * 95 - L[i + 1] * 13) * dt; L[i] += L[i + 1] * dt } if (!on) return; const s = p.spine ?? [0, 0, 0], h = p.head ?? [0, 0, 0], q = p.hips ?? [0, 0, 0]; p.spine = [s[0] + L[0], s[1], s[2] + L[2] * 1.05]; p.hips = q; p.head = [h[0] - L[0] * 0.7, h[1], h[2] - L[2] * 0.8]; 
  }
  private trail2(p: Pose, dt: number) { this.sway(p, dt); const s = this.sw, vy = turn(0, this.yaw - this.yaw0, 1) / dt, sp = this.pos.distanceTo(this.was) / dt, a = Math.max(-34, Math.min(34, -vy * 5)), b = Math.min(30, sp * 3.2); for (const [i, to] of [[0, a], [2, b]]) { s[i + 1] += ((to - s[i]) * 70 - s[i + 1] * 8) * dt; s[i] += s[i + 1] * dt } const h = p.hair ?? [0, 0, 0]; p.hair = [h[0] * 0.6 + s[2] * 0.7, h[1] + s[0], s[0] * 0.35]; p.saya = [s[2] * 1.1 + Math.sin(this.clock * 2.1) * 2.5, 0, -s[0] * 0.5 + Math.sin(this.clock * 1.7) * 2] }
  /** 狙う向き。相手がいれば高さも合わせる */
  private point(e: Enemy | null) { const d = e?.alive ? Math.hypot(e.pos.x - this.pos.x, e.pos.z - this.pos.z) : 0, p = d > 0.5 ? Math.max(-0.35, Math.min(0.35, Math.atan2(e!.pos.y - this.pos.y, d))) : 0; return this.ray.set(Math.sin(this.yaw) * Math.cos(p), Math.sin(p), Math.cos(this.yaw) * Math.cos(p)) }
  private chest(o = 0.25) { return new Vector3(this.pos.x + Math.sin(this.yaw) * o, this.pos.y + 1.2, this.pos.z + Math.cos(this.yaw) * o) }
  private face() { return new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), this.yaw) }
  /** 手のひらから波を一つ飛ばす */
  private shoot(k: number) { const g = this.g, d = this.point(this.target), at = this.chest(), h = this.chest(0.75), far = g.ph.sweep(at, d, REACH[k], 0.2); this.wave.fire(at, d, far, WDMG[k], k === 2, this.target); g.snd.play('pulse', [1, 1.14, 0.72][k]); g.fx.sigil(SIGIL.hit, h, k === 2 ? 1.5 : 0.9, 0.34, { q: this.face() }); g.fx.burst(h.x, h.y, h.z, k === 2 ? 18 : 9, 3, this.leaf, { kind: this.lk, size: 0.2, life: 1.3, g: 0.8, up: 0.6, dir: d }); if (k === 2) { g.fx.sigil(SIGIL.ring, new Vector3(this.pos.x, this.pos.y + 0.07, this.pos.z), 2.4, 0.5, { flat: true }); g.cam.shake(0.18) } }
  /** 太い波が触れている相手をほどく */
  private sear(from: Vector3, len: number, rad: number, dmg: number, last: boolean) { const d = this.ray; for (const e of this.g.enemies) { if (!e.alive) continue; const x = e.pos.x - from.x, y = e.pos.y + 1.2 - from.y, z = e.pos.z - from.z, a = x * d.x + y * d.y + z * d.z; if (a < -0.6 || a > len + 0.5) continue; if (Math.hypot(x - d.x * a, z - d.z * a) < rad + 0.5 && Math.abs(y - d.y * a) < 1.9) { this.land(e, dmg, last, true); if (last) this.g.pal.follow(e) } } }
  step(dt: number) {
    const g = this.g, I = g.input; this.yaw0 = this.yaw; this.t += dt; this.clock += dt; this.rested += dt; this.lastHit += dt; if (this.lastHit > 2.4) this.combos = 0
    const calm = this.act === 'see' && !!g.cine.now /* 正面から見送る間は、足を止める */, [ax, ay] = g.playing && this.alive && !calm ? I.axis() : [0, 0], c = g.cam.yaw; this.dir.set(-Math.sin(c) * ay + Math.cos(c) * ax, 0, -Math.cos(c) * ay - Math.sin(c) * ax); const mag = Math.min(1, this.dir.length())
    let vx = 0, vz = 0; const fwd = (v: number) => { vx += Math.sin(this.yaw) * v; vz += Math.cos(this.yaw) * v }, busy = this.state !== 'move' && this.state !== 'guard'
    if (g.playing && this.alive && !calm && this.state !== 'special') {
      const canCut = this.state === 'attack' ? this.t > 0.05 : this.state !== 'dodge' && this.state !== 'hurt'
      if (canCut && this.ki >= 100 && I.take('special')) this.special()
      else if (canCut && I.take('dodge')) { this.set('dodge'); if (mag > 0.1) this.yaw = Math.atan2(this.dir.x, this.dir.z); else this.yaw += 0; this.back = mag <= 0.1; g.snd.play('dodge'); g.fx.burst(this.pos.x, this.pos.y + 0.9, this.pos.z, 16, 2.4, this.leaf, { kind: this.lk, size: 0.2, life: 1.1, g: 0.5 }); g.fx.sigil(SIGIL.ring, new Vector3(this.pos.x, this.pos.y + 0.06, this.pos.z), 1.7, 0.4, { flat: true }) }
      else if (this.state === 'attack' ? this.t > NEXT[this.combo] * this.q * (this.style === 'spiral' ? SLOW : 1) && I.take('attack') : (!busy || (this.state === 'dodge' && this.t > 0.28)) && I.take('attack')) this.swing()
      else if (this.state === 'move' && I.held.has('guard')) { this.set('guard'); if (this.style === 'spiral') { g.snd.play('swirl', 1.5); for (const y of [0.1, 1.5]) g.fx.sigil(SIGIL.ring, new Vector3(this.pos.x, this.pos.y + y, this.pos.z), 1.9, 0.6, { flat: true }); g.fx.sigil(SIGIL.spiral, new Vector3(this.pos.x, this.pos.y + 0.09, this.pos.z), 1.9, 1.2, { flat: true, follow: this.view }) } else g.fx.sigil(SIGIL.charm, new Vector3(this.pos.x, this.pos.y + 0.08, this.pos.z), 1.9, 1.1, { flat: true, v: 0, follow: this.view }); const e = this.aim(9); if (e) this.yaw = Math.atan2(e.pos.x - this.pos.x, e.pos.z - this.pos.z) }
      else if (this.state === 'guard' && !I.held.has('guard') && this.t > 0.16) this.set('move')
    }
    if (this.glance) this.yaw = turn(this.yaw, 0.42, 1 - Math.exp(-1.7 * dt)); let pose, rate = 14, step = 0; const wv = this.style === 'wave', S = this.S, q = this.q, at_ = this.t / q
    if (this.state !== 'charge') this.wave.hold(0); if (this.state !== 'beam' && this.state !== 'special') this.wave.beam(this.pos, this.ray, 0, 0, 0)
    if (this.state === 'move') {
      const roam = this.cast.tune.roam > 1 && !g.nearest(13) ? this.cast.tune.roam : 1, want = mag * this.cast.speed * roam; if (this.cast.tune.roam > 1) this.seek(dt); const off = mag > 0.05 ? Math.abs(turn(0, Math.atan2(this.dir.x, this.dir.z) - this.yaw, 1)) : 0, go = want * (1 - 0.88 * Math.min(1, Math.max(0, off - 0.5) / 1.5)); /* 大きく向きを変えるときは、一度足がゆるむ */ this.speed += (go - this.speed) * (1 - Math.exp(-(go > this.speed ? 8.5 : 10) * dt)); if (mag > 0.05) { const d = turn(0, Math.atan2(this.dir.x, this.dir.z) - this.yaw, 1) * (1 - Math.exp(-13 * dt)), top = 9.5 * dt; this.yaw += Math.max(-top, Math.min(top, d)) } fwd(this.speed)
      // 足は、ほんとうに進んだ分だけ送る。壁で止まれば足も止まる
      const gone = Math.hypot(this.pos.x - this.was.x, this.pos.z - this.was.z) / dt, v0 = Math.min(this.speed, gone + 1.2); this.real += (v0 - this.real) * (1 - Math.exp(-30 * dt)); const v = this.real / this.cast.scale, w = Math.min(1, this.real / 0.9); if (w < 0.02) this.phase = this.still % 2 < 1 ? 0.6 : 3.7; this.phase += cadence(v, this.G) * Math.PI * 2 * dt; const G = gait(this.rig.binds, this.phase, v, this.G)
      if (mag > 0.05 || g.nearest(10) || !g.playing) { this.still = 0; if (this.act === 'turn' || mag > 0.05) this.act = '' } else this.still += dt; if (this.still > 7 && !this.act) { this.still = -9; this.act = 'turn'; this.actT = 0; this.way = Math.random() < 0.5 ? 1 : -1 }
      pose = mix(S.idle(this.clock), G, w); rate = 16; step = 16 + 500 * w * Math.min(1, this.t / 0.18); if (this.act) { this.actT += dt; pose = this.act === 'see' ? seeoff(this.actT) : mix(S.idle(this.clock), lookback(this.actT, this.way), Math.min(1, this.actT * 4, (TURN - this.actT) * 2)); rate = 9; if (this.actT > (this.act === 'see' ? SEE : TURN)) this.act = '' } { const q = this.dip; this.top = Math.max(this.real, this.top - dt * 9); if (this.top > 2.4 && this.real < 1) { q[1] -= this.top * 0.075; this.top = 0 } q[1] += (-q[0] * 120 - q[1] * 13) * dt; q[0] += q[1] * dt; if (w < 1) pose = { ...pose, y: (pose.y ?? 0) + Math.min(0, q[0]) } } if (w < 1) pose = mix(ground(this.rig.binds, pose, this.G.robe), pose, w)
    } else if (this.state === 'attack' && wv) {
      const k = this.combo, cl = S.hit[k]; pose = sample(cl, at_); rate = 34; this.speed = 0; if (at_ > SHOT[k] && at_ < SHOT[k] + 0.1) fwd(k === 2 ? -2.6 : -1); if (!this.arced && at_ > SHOT[k]) { this.arced = true; this.shoot(k) }
      // 押したままなら、次の波をためる
      if (this.arced && at_ > 0.3 && I.held.has('attack') && g.playing) { this.set('charge'); this.power = 0; g.snd.play('gather'); g.fx.sigil(SIGIL.charm, new Vector3(this.pos.x, this.pos.y + 0.08, this.pos.z), 2.1, 1.6, { flat: true, v: 1, follow: this.view }) } else if (at_ > cl.len) this.set('move')
    } else if (this.state === 'attack' && this.style === 'spiral') {
      const k = this.combo, cl = S.hit[k]; pose = sample(cl, at_); rate = 26; this.speed = 0; if (!this.arced && at_ > OPEN[k]) { this.arced = true; this.swirl(k) }
      if (this.arced && this.t > 0.36 && I.held.has('attack') && g.playing) { this.set('listen'); this.power = 0; g.snd.play('gather', 1); g.fx.sigil(SIGIL.charm, new Vector3(this.pos.x, this.pos.y + 0.08, this.pos.z), 2.4, 1.9, { flat: true, v: 0, follow: this.view }) } else if (at_ > cl.len) this.set('move')
    } else if (this.state === 'listen') {
      const was = this.power; this.power = Math.min(1, this.t / 1.15 / q); pose = S.listen(this.t, this.power); rate = 14; vx = this.dir.x * 2.3; vz = this.dir.z * 2.3; this.speed = 0
      if (Math.random() < 0.7) { const a = Math.random() * 6.283, r = 2 + this.power * 3; g.fx.burst(this.pos.x + Math.cos(a) * r, this.pos.y + 0.4 + Math.random(), this.pos.z + Math.sin(a) * r, 1, 3, [this.hue[(Math.random() * 4) | 0]], { life: 0.9, g: -0.6, size: 0.12, dir: new Vector3(-Math.cos(a) - Math.sin(a) * 0.6, 0.1, -Math.sin(a) + Math.cos(a) * 0.6) }) } if (was < 1 && this.power === 1) { g.snd.play('seal'); g.cam.shake(0.12) }
      if (!I.held.has('attack') || this.t > 4) { this.hear(this.power); this.set('move') }
    } else if (this.state === 'charge') {
      const was = this.power; this.power = Math.min(1, this.t / FULL / q); const e = this.aim(14); this.target = e; if (e) this.yaw = turn(this.yaw, Math.atan2(e.pos.x - this.pos.x, e.pos.z - this.pos.z), 1 - Math.exp(-10 * dt)); else if (mag > 0.05) this.yaw = turn(this.yaw, Math.atan2(this.dir.x, this.dir.z), 1 - Math.exp(-6 * dt)); vx = this.dir.x * 2.1; vz = this.dir.z * 2.1; this.speed = 0; pose = S.charge(this.t, this.power); rate = 20; this.wave.hold(0.12 + this.power * 0.88)
      if (Math.random() < 0.8) { const a = Math.random() * 6.283, r = 1.5 + Math.random(), c = this.chest(0.55), x = Math.cos(a) * r, y = Math.sin(a) * r * 0.8; g.fx.burst(c.x + x * Math.cos(this.yaw), c.y + y, c.z - x * Math.sin(this.yaw), 1, 3.6, [AURA[(Math.random() * 4) | 0]], { life: 0.5, g: 0, size: 0.12, dir: new Vector3((-x * Math.cos(this.yaw)) / r, -y / r, (x * Math.sin(this.yaw)) / r) }) }
      if (was < 1 && this.power === 1) { g.snd.play('seal'); g.fx.sigil(SIGIL.mandala, this.chest(0.6), 1.5, 0.9, { q: this.face() }); g.cam.shake(0.2) }
      if (!I.held.has('attack') || this.t > 4) { if (this.power > 0.12) { this.set('beam'); this.tick = 0; g.snd.play('beam', 0.45 + this.power * 0.55); const h = this.chest(0.8); g.fx.sigil(SIGIL.charm, h, 1 + this.power, 0.9, { q: this.face(), v: 1 }); g.fx.sigil(SIGIL.ring, new Vector3(this.pos.x, this.pos.y + 0.07, this.pos.z), 2 + this.power * 2, 0.6, { flat: true }); g.fx.burst(h.x, h.y, h.z, 20 + this.power * 26, 5, this.leaf, { kind: this.lk, size: 0.24, life: 1.6, g: 0.5, up: 0.8, dir: this.point(this.target) }) } else this.set('move') }
    } else if (this.state === 'beam') {
      const c = this.power, len = 0.3 + 0.75 * c; pose = S.beam(this.t); rate = 32; this.speed = 0; const e = this.target; if (e?.alive) this.yaw = turn(this.yaw, Math.atan2(e.pos.x - this.pos.x, e.pos.z - this.pos.z), 1 - Math.exp(-5 * dt)); fwd(-0.9)
      const from = this.chest(0.72), d = this.point(e), far = Math.max(1, g.ph.sweep(this.chest(0), d, 15, 0.25) - 0.6), rad = (0.38 + 0.5 * c) * this.cast.tune.wide; this.wave.beam(from, d, far, rad, this.t < len ? 1 : 0); g.cam.shake(0.05 * c)
      if (Math.random() < 0.8) { const a = Math.random() * far; g.fx.burst(from.x + d.x * a, from.y + d.y * a, from.z + d.z * a, 1, 2.6, this.leaf, { kind: Math.random() < 0.8 ? this.lk : 2, size: 0.24, life: 1.2, g: 0.6, dir: d }) } if (Math.random() < 0.5) g.fx.burst(from.x + d.x * far, from.y + d.y * far, from.z + d.z * far, 3, 5, AURA, { size: 0.12 })
      if (this.t < len && this.t > this.tick) { this.tick += 0.13; this.sear(from, far, rad, 5 + 4 * c, this.t + 0.13 >= len) } if (this.t > len + 0.2) this.set('move')
    } else if (this.state === 'attack') {
      const k = this.combo, cl = S.hit[k]; pose = sample(cl, at_); rate = 34; const d = this.target ? Math.hypot(this.target.pos.x - this.pos.x, this.target.pos.z - this.pos.z) : 9, a = HIT[k][0]; if (at_ > a - 0.06 && at_ < a + 0.1) fwd(d < 1.25 ? 0 : k === 2 ? 9 : 7.5); this.speed = 0
      if (!this.arced && at_ > a) { this.arced = true; const q = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), this.yaw).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), ROLL[k])).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -Math.PI / 2)).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), -Math.PI / 2)); if (k === 1) q.multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), Math.PI)); g.fx.sigil(SIGIL.arc, new Vector3(this.pos.x + Math.sin(this.yaw) * 0.35, this.pos.y + 1.15, this.pos.z + Math.cos(this.yaw) * 0.35), k === 2 ? 2.7 : 2.3, 0.3, { q }); const f = new Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw)), x = this.pos.x + f.x * 1.2, z = this.pos.z + f.z * 1.2; g.fx.burst(x, this.pos.y + 1.1, z, k === 2 ? 14 : 8, 2.6, this.leaf, { kind: this.lk, size: 0.2, life: 1.5, g: 0.9, up: 0.7, dir: f }); if (k === 2) g.fx.sigil(SIGIL.ring, new Vector3(x, this.pos.y + 0.07, z), 2.2, 0.5, { flat: true }) }
      if (at_ > HIT[k][0] && at_ < HIT[k][1]) for (const e of g.enemies) if (e.alive && !this.done.has(e) && this.reach(e, k === 2 ? 2.9 : 2.6, 1.25)) { this.done.add(e); this.land(e, DMG[k], k === 2); if (k === 2) g.pal.follow(e) }
      if (at_ > cl.len) this.set('move')
    } else if (this.state === 'dodge') { pose = sample(S.dodge, this.t); rate = 40; fwd((this.back ? -1 : 1) * 12.5 * Math.pow(Math.max(0, 1 - this.t / 0.46), 0.7)); this.speed = 5; if (Math.random() < 0.6) g.fx.burst(this.pos.x, this.pos.y + 0.8, this.pos.z, 2, 0.5, [[0.1, 0.9, 1.4], [1.2, 0.1, 0.9]], { life: 0.5, g: 0, size: 0.13 }); if (this.t > 0.44) this.set('move')
    } else if (this.state === 'guard') { const k = Math.max(0, 1 - this.rested * 4); pose = S.guard(this.clock, k); rate = 24; this.speed = 0; vx = this.dir.x * 1.7 - Math.sin(this.yaw) * k * 3; vz = this.dir.z * 1.7 - Math.cos(this.yaw) * k * 3; const e = this.aim(9); if (e) this.yaw = turn(this.yaw, Math.atan2(e.pos.x - this.pos.x, e.pos.z - this.pos.z), 1 - Math.exp(-10 * dt))
    } else if (this.state === 'hurt') { pose = sample(S.hurt, this.t); rate = 30; fwd(-5 * Math.max(0, 1 - this.t / 0.26)); this.speed = 0; if (this.t > 0.36) this.set('move')
    } else if (this.state === 'special') { pose = sample(S.manto, this.t); rate = 26; if (wv) this.great(); else if (this.t > 0.6 && this.t < 1.1) this.yaw += dt * 25; if (this.t > (this.style === 'spiral' ? S.manto.len : 2.1)) this.set('move')
    } else { pose = sample(S.fall, this.t); rate = 12 }
    if (this.state === 'move' || this.state === 'dodge') { const l = Math.hypot(vx, vz), gone = Math.hypot(this.pos.x - this.was.x, this.pos.z - this.was.z) / dt; if (l > 1.5 && gone < l * 0.5) { if (!this.slip || this.slipT <= 0) { this.slip = g.ph.round(this.pos, vx, vz, l); this.slipT = 0.12 } } else if (this.slipT <= 0) this.slip = 0; this.slipT -= dt; if (this.slip) { const k = this.slip * 0.95, x = vx, z = vz; vx = x * 0.45 + z * k; vz = z * 0.45 - x * k } }
    this.vy = Math.max(-20, this.vy - 24 * dt); if (g.ph.move(this.m, vx * dt, this.vy * dt, vz * dt, this.ghost)) this.vy = -1
    if (this.g.state === 'talk' || this.g.state === 'verse' || this.g.state === 'clear') { pose = quiet(this.clock); rate = 7 } if (this.state !== 'move' || g.state !== 'play') pose = ground(this.rig.binds, pose, this.G.robe); this.trail2(pose, dt)
    this.rig.pose(pose, rate, dt, step || rate); this.wave.step(dt, g)
  }
  /** 満灯の大波。最初のひと息で灯を結び、そのあと前へ放ち続ける */
  private great() { const g = this.g, t = this.t; if (t < 0.6) { this.wave.hold(Math.min(1, t / 0.5) * 0.85); return } this.wave.hold(0); const from = this.chest(0.75), d = this.point(this.target), far = Math.max(1.5, g.ph.sweep(this.chest(0), d, 24, 0.3) - 0.4); this.wave.beam(from, d, far, 1.25, t < 1.62 ? 1 : 0); if (t < 1.62 && t > this.tick) { this.tick = t + 0.14; this.sear(from, far, 1.5, 8, false); for (let i = 0; i < 4; i++) { const a = Math.random() * far; g.fx.burst(from.x + d.x * a, from.y + d.y * a, from.z + d.z * a, 3, 4, i % 2 ? this.leaf : CHARM, { kind: i % 2 ? this.lk : 2, size: 0.3, life: 1.8, g: 0.5, up: 0.8 }) } } }
  /** 音のひとの耳。近くに相手がいないとき、いちばん近い気配から音の輪が届く */
  private ear = 2
  private seek(dt: number) { const g = this.g; this.ear -= dt; if (this.ear > 0 || !g.playing || g.nearest(13)) return; this.ear = 3.2; let e: Enemy | null = null, q = 1e9; for (const o of g.enemies) if (o.alive) { const d = Math.hypot(o.pos.x - this.pos.x, o.pos.z - this.pos.z); if (d < q) { q = d; e = o } } if (!e) return; const dx = (e.pos.x - this.pos.x) / q, dz = (e.pos.z - this.pos.z) / q; g.snd.play('listen', 1.5); g.hud.note(`気配まで ${Math.round(q)}歩`, 1600); g.fx.sigil(SIGIL.ring, new Vector3(this.pos.x, this.pos.y + 0.07, this.pos.z), 2.6, 0.9, { flat: true }); for (let i = 1; i < 7; i++) g.fx.burst(this.pos.x + dx * i * 0.9, this.pos.y + 0.5, this.pos.z + dz * i * 0.9, 4, 0.5, [this.hue[i % this.hue.length]], { life: 0.9 + i * 0.16, g: -0.5, size: 0.14, dir: new Vector3(dx, 0, dz) }) }
  private back = false; private pivot = new Vector3()
  /** 物理の更新直後。前の位置を覚えておく */
  private slip = 0; private slipT = 0
  settle() { const p = this.m.body.translation(); this.was.copy(this.pos); this.pos.set(p.x, p.y - 0.87, p.z); if (this.was.distanceToSquared(this.pos) > 4) this.was.copy(this.pos) }
  /** 見た目を合わせる。k は計算と計算のあいだの割合 */
  sync(dt: number, k = 1) {
    this.view.lerpVectors(this.was, this.pos, k); this.rig.root.position.copy(this.view); this.rig.root.rotation.y = turn(this.yaw0, this.yaw, k); this.rig.sync(k); this.hitGlow = Math.max(0, this.hitGlow - dt * 5); const u = this.rig.mesh.material.uniforms; u.uHit.value = this.hitGlow; const air = 0.012 + 0.011 * Math.sin(this.clock * 0.7) * Math.sin(this.clock * 1.9 + 1), w = this.state === 'move' ? air + this.speed * 0.045 : this.state === 'dodge' ? 0.4 : 0.1; { const q = 1 - Math.exp(-7 * dt), W = this.gust; W.x += (-Math.sin(this.yaw) * w - W.x) * q; W.y += (0.02 + w * 0.2 - W.y) * q; W.z += (-Math.cos(this.yaw) * w - W.z) * q; (u.uWind.value as Vector3).copy(W) }
    if (this.style === 'wave') { this.rig.point('handR', 0, -0.07, 0.03, this.hand); this.rig.point('handL', 0, -0.07, 0.03, this.hand2); if (this.g.state === 'title') { this.wave.hold(0.42 + Math.sin(this.clock * 2) * 0.03); this.hand.y += 0.13 } else this.hand.lerp(this.hand2, 0.5); this.wave.sync(dt, k, this.hand); return }
    this.wave.sync(dt, k, this.hand); if (this.style === 'spiral') { this.trail.mesh.visible = false; return }
    { const n = this.cast.id === 'neo' ? (['handR', 'handL', 'footR'] as const)[this.combo] : 'handR'; this.rig.point(n, 0, 0.02, 0, this.blade); this.rig.point(n, 0, -0.16, 0.12, this.tip) } const at_ = this.t / this.q, on = (this.state === 'attack' && at_ > HIT[this.combo][0] - 0.03 && at_ < HIT[this.combo][1] + 0.06) || (this.state === 'special' && this.t > 0.55 && this.t < 1.4); this.trail.update(this.blade, this.tip, on, dt, this.pivot.set(this.pos.x, this.pos.y + 1.25, this.pos.z))
  }
  private reach(e: Enemy, r: number, cone: number) { const dx = e.pos.x - this.pos.x, dz = e.pos.z - this.pos.z, d = Math.hypot(dx, dz); return d < r && Math.abs(e.pos.y - this.pos.y) < 1.8 && (d < 0.9 || Math.abs(turn(0, Math.atan2(dx, dz) - this.yaw, 1)) < cone) }
  land(e: Enemy, dmg: number, heavy: boolean, soft = false, from: Vector3 = this.pos) { const n = Math.round(dmg * this.cast.power * (0.94 + Math.random() * 0.12) * (e.state === 'stun' ? 1.5 : 1)); e.hurt(n, heavy, from); if (this.state !== 'special') this.ki = Math.min(100, this.ki + (heavy ? 9 : soft ? 2 : 5)); this.combos++; this.lastHit = 0; const g = this.g; g.snd.play(heavy ? 'heavy' : 'hit', 0.95 + Math.random() * 0.12); if (!soft) g.stop = heavy ? 0.095 : 0.05; g.cam.shake(heavy ? 0.5 : soft ? 0.12 : 0.26); const h = new Vector3(e.pos.x, e.pos.y + 1.45, e.pos.z).lerp(new Vector3(this.pos.x, this.pos.y + 1.4, this.pos.z), Math.min(0.25, 0.6 / Math.max(0.6, Math.hypot(e.pos.x - this.pos.x, e.pos.z - this.pos.z)))); g.fx.sigil(SIGIL.hit, h, heavy ? 1.7 : 1.15, heavy ? 0.5 : 0.36); g.fx.burst(h.x, h.y, h.z, heavy ? 46 : 26, heavy ? 8 : 6, [[1.6, 0.2, 0.9], [0.2, 1.3, 1.6], [1.6, 1, 0.3], [0.8, 0.3, 1.8]], { size: 0.1, up: 1 }); g.fx.burst(h.x, h.y, h.z, heavy ? 6 : 3, 4, CHARM, { kind: 2, size: 0.3, life: 1.1, g: 1.4, up: 1.6 }) }
  /** 敵の刃を受ける。返り値は、どう受けたか */
  struck(dmg: number, from: Enemy): 'miss' | 'just' | 'guard' | 'hit' {
    const g = this.g; if (!this.alive || g.state !== 'play') return 'miss'
    if (this.ghost) { if (this.state === 'dodge' && this.rested > 0.3) { this.rested = 0; this.ki = Math.min(100, this.ki + 14); g.slow = 0.32; g.hud.note('見切り'); g.fx.sigil(SIGIL.ring, new Vector3(this.pos.x, this.pos.y + 0.06, this.pos.z), 2.6, 0.5, { flat: true }) } return 'miss' }
    const a = Math.atan2(from.pos.x - this.pos.x, from.pos.z - this.pos.z), front = this.style === 'spiral' || this.cast.id === 'machi' || Math.abs(turn(0, a - this.yaw, 1)) < 1.7, at = new Vector3(this.pos.x + Math.sin(a) * 0.7, this.pos.y + 1.3, this.pos.z + Math.cos(a) * 0.7), q = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), a)
    if (this.state === 'guard' && front) { const just = this.t < 0.22; this.rested = 0; this.yaw = a; g.fx.sigil(SIGIL.guard, at, just ? 1.9 : 1.2, just ? 0.7 : 0.35, { q, v: just ? 1 : 0 }); g.fx.sigil(SIGIL.charm, at, just ? 2.3 : 1.3, just ? 0.9 : 0.4, { q, v: just ? 1 : 0 }); if (just) { g.fx.burst(at.x, at.y, at.z, 14, 5, CHARM, { kind: 2, size: 0.34, life: 1.3, g: 1.5, up: 1.4 }); g.fx.shatter(at, 5, 5) } g.fx.burst(at.x, at.y, at.z, just ? 40 : 18, 6, just ? [[1.8, 1.1, 0.3], [1.5, 1.4, 1.2]] : [[0.2, 1.2, 1.5], [0.9, 0.9, 1.4]], { size: 0.08 }); if (just) { this.ki = Math.min(100, this.ki + 22); g.snd.play('just'); g.slow = 0.4; g.stop = 0.1; g.cam.shake(0.4); g.hud.note('弾き'); from.stun(1.9); return 'just' } g.snd.play('guard'); g.cam.shake(0.2); this.take(Math.round(dmg * this.cast.tune.hold)); return 'guard' }
    this.yaw = a; this.set('hurt'); this.hitGlow = 1; g.snd.play('hurt'); g.cam.shake(0.7); g.stop = 0.07; g.glitch = 1; this.combos = 0; g.fx.burst(at.x, at.y, at.z, 26, 5, [[1.6, 0.1, 0.6], [0.7, 0.1, 1.6]]); this.take(dmg); return 'hit'
  }
  private take(n: number) { this.hp = Math.max(0, this.hp - n); this.hurtSum += n; if (this.hp <= 0) { this.set('dead'); this.g.over() } }
  heal(n: number) { this.hp = Math.min(this.max, this.hp + n) }
  /** 必殺。宇宙の渦を開き、まわりの思いを引きよせて、声を聞く */
  private galaxy() {
    const g = this.g; this.ki = 0; this.set('special'); this.done.clear(); g.pal.howl(0.6); g.snd.play('charge'); g.hud.shout(...this.cast.tune.call); const at = new Vector3(this.pos.x, this.pos.y + 0.09, this.pos.z), y0 = g.cam.yaw, up = new Vector3(at.x, at.y + 4.6, at.z)
    const pull = (d: number, last: boolean) => { let n = 0; for (const e of g.enemies) { const dx = e.pos.x - at.x, dz = e.pos.z - at.z, l = Math.hypot(dx, dz); if (!e.alive || l > 10 || Math.abs(e.pos.y - at.y) > 3) continue; this.land(e, d, last, !last, l > 2.2 && !last ? new Vector3(at.x + dx * 2, e.pos.y, at.z + dz * 2) : at); if (last && e.alive) e.stun(1.8); n++ } this.mend(n ? (last ? 14 : 4) : 0); g.cam.shake(last ? 0.7 : 0.15) }
    g.fx.sigil(SIGIL.mandala, at, 5, 1.6, { flat: true }); g.fx.sigil(SIGIL.charm, at, 3, 2.2, { flat: true, v: 0 })
    g.cine.play({ len: 2.6, slow: (t) => (t < 0.6 ? 0.12 : 0.5), cam: (t) => ({ yaw: y0 + (t < 0.6 ? t * 0.5 : 0.3 + (t - 0.6) * 0.5), pitch: t < 0.6 ? 0 : 0.42, dist: t < 0.6 ? 3 : 9, k: t < 0.1 || t > 2.2 ? 5 : 8 }), steps: [
      [0.05, () => g.fx.burst(at.x, at.y + 0.3, at.z, 50, 3, this.hue, { life: 1.2, g: -4, size: 0.11 })],
      [0.6, () => { g.snd.play('special'); g.fx.sigil(SIGIL.spiral, at, 11, 2, { flat: true }); g.fx.sigil(SIGIL.spiral, up, 5, 1.9, { flat: true }) }],
      ...[0.75, 1, 1.25, 1.5, 1.75].map((t) => [t, () => { pull(6, false); g.snd.play('swirl', 0.7 + t * 0.3); for (let i = 0; i < 10; i++) { const a = Math.random() * 6.283, r = 3 + Math.random() * 6; g.fx.burst(at.x + Math.cos(a) * r, at.y + 0.5 + Math.random() * 2, at.z + Math.sin(a) * r, 1, 5, [this.hue[i % 4]], { life: 1.1, g: -0.8, size: 0.14, dir: new Vector3(-Math.cos(a) * 0.8 - Math.sin(a), 0.1, -Math.sin(a) * 0.8 + Math.cos(a)) }) } }] as [number, () => void]),
      [2.05, () => { pull(22, true); g.wave(this.pos); g.snd.play('listen'); g.fx.sigil(SIGIL.ring, at, 10, 0.9, { flat: true }); g.fx.burst(at.x, at.y + 1.4, at.z, 90, 10, this.hue, { size: 0.14, life: 1.6, g: -0.6 }); g.fx.burst(at.x, at.y + 1.4, at.z, 26, 4, this.leaf, { ring: 2.4, kind: this.lk, size: 0.26, life: 2.6, g: 0.3, up: 1.6 }) }] ] })
  }
  /** 必殺「満灯」 */
  private special() {
    if (this.style === 'spiral') return this.galaxy()
    const g = this.g; this.ki = 0; this.set('special'); this.done.clear(); g.pal.howl(0.5); g.snd.play('charge'); g.hud.shout(...this.cast.tune.call); const gy = new Vector3(this.pos.x, this.pos.y + 0.09, this.pos.z), wv = this.style === 'wave', at = wv ? this.aim(16) : null; if (wv) { this.target = at; this.tick = 0; if (at) this.yaw = Math.atan2(at.pos.x - this.pos.x, at.pos.z - this.pos.z) } const back = this.yaw + Math.PI, y0 = g.cam.yaw
    const wave = (d: number, r: number, heavy: boolean) => () => { for (const e of g.enemies) if (e.alive && Math.hypot(e.pos.x - this.pos.x, e.pos.z - this.pos.z) < r && Math.abs(e.pos.y - this.pos.y) < 3) this.land(e, d, heavy); g.cam.shake(heavy ? 1 : 0.35) }
    g.fx.sigil(SIGIL.mandala, gy, 8.4, 2.3, { flat: true }); g.fx.sigil(SIGIL.mandala, new Vector3(gy.x, gy.y + 2.6, gy.z), 3.4, 1.5, { flat: true })
    g.fx.sigil(SIGIL.charm, new Vector3(gy.x, gy.y + (wv ? 0.02 : 1.1), gy.z), 3.2, 1.9, { flat: true, v: 1 })
    g.cine.play({ len: 2.1, slow: (t) => (t < 0.62 ? 0.12 : 0.55), cam: (t) => (wv ? { yaw: back + (t < 0.55 ? (g.calm ? 0.7 : 2.35) - t * 0.5 : 0.5 - (t - 0.55) * 0.12), pitch: t < 0.55 ? -0.06 : 0.16, dist: t < 0.55 ? 2.7 : 6.6, k: t < 0.55 ? 9 : t > 1.8 ? 5 : 11 } : { yaw: y0 + (t < 0.6 ? t * 0.7 : 0.42 + (t - 0.6) * 1.1), pitch: t < 0.6 ? 0.02 : 0.3, dist: t < 0.6 ? 3.1 : 7.6, k: t < 0.1 || t > 1.75 ? 5 : 9 }), steps: [
      [0.05, () => g.fx.burst(gy.x, gy.y + 0.2, gy.z, 60, 3, [[1.6, 1, 0.3], [0.9, 0.3, 1.8], [0.2, 1.3, 1.6]], { life: 1, g: -5, size: 0.1 })],
      ...[0.62, 0.76, 0.9, 1.04].map((t, i) => [t, () => { if (!i) { g.snd.play('special'); if (wv) g.snd.play('beam', 1.3) } wave(wv ? 7 : 10, wv ? 6 : 7.4, false)(); if (wv) { g.fx.sigil(SIGIL.ring, gy, 4 + i * 1.6, 0.6, { flat: true }); return } g.fx.sigil(SIGIL.arc, new Vector3(this.pos.x, this.pos.y + 0.9 + i * 0.3, this.pos.z), 5.4 + i * 0.6, 0.45, { q: new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), i * 1.9).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -Math.PI / 2 + (i % 2 ? 0.2 : -0.2))) }) }] as [number, () => void]),
      [1.3, () => { wave(34, 8.4, true)(); g.wave(this.pos); g.fx.sigil(SIGIL.ring, gy, 9, 0.8, { flat: true }); g.fx.burst(gy.x, gy.y + 1, gy.z, 90, 13, [[1.7, 0.3, 1], [0.3, 1.5, 1.7], [1.7, 1.2, 0.3], [0.9, 0.4, 2]], { size: 0.13, life: 1 }); g.glitch = 0.3; g.fx.burst(gy.x, gy.y + 1.4, gy.z, 80, 6, this.leaf, { ring: 2.4, kind: this.lk, size: 0.26, life: 2.6, g: 0.35, up: 1.6 }); g.fx.burst(gy.x, gy.y + 1.4, gy.z, 22, 5, CHARM, { ring: 2.8, kind: 2, size: 0.42, life: 2.2, g: 0.6, up: 2 }) }] ] })
  }
}
