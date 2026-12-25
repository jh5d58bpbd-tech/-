import { Quaternion, Vector3 } from 'three'
import { Rig } from '../actors/rig'
import { SWORD, sample } from '../actors/poses'
import type { Clip } from '../actors/poses'
import { miko } from '../actors/bodies'
import { SIGIL, Trail } from '../fx/effects'
import type { Game } from './game'
import type { Enemy } from './enemy'
import type { Mover } from './physics'

type RGB3 = [number, number, number]
const PETAL: RGB3[] = [[1.5, 0.55, 0.8], [1.4, 0.8, 0.75], [1.5, 0.35, 0.6]], CHARM: RGB3[] = [[1.5, 0.5, 0.25], [1.4, 0.25, 0.45]]

type State = 'move' | 'attack' | 'dodge' | 'guard' | 'hurt' | 'special' | 'dead'
const NEXT = [0.27, 0.28, 0.5], HIT: [number, number][] = [[0.1, 0.24], [0.1, 0.24], [0.2, 0.34]], DMG = [12, 13, 24], ROLL = [-0.7, -0.22, -1.45]
export const turn = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k

export class Player {
  rig = new Rig(miko(), { scale: 1.04 }); pos = new Vector3(); view = new Vector3(); private was = new Vector3(); private yaw0 = Math.PI; yaw = Math.PI; hp = 100; max = 100; ki = 0; state: State = 'move'; t = 0; combo = 0; trail: Trail; m: Mover; speed = 0; hurtSum = 0; private vy = 0; private phase = 0; private clock = 0; private done = new Set<Enemy>(); private dir = new Vector3(); private hitGlow = 0; private rested = 9; private blade = new Vector3(); private tip = new Vector3(); private lastHit = 0; combos = 0
  constructor(private g: Game, at: Vector3) { this.pos.copy(at); g.scene.add(this.rig.mesh); this.trail = new Trail(g.scene, false); this.m = g.ph.mover(at, 0.32, 0.55) }
  reset(at: Vector3) { this.pos.copy(at); this.was.copy(at); this.view.copy(at); this.yaw0 = Math.PI; this.m.body.setTranslation({ x: at.x, y: at.y + 0.87, z: at.z }, true); this.yaw = Math.PI; this.hp = this.max; this.ki = 0; this.set('move'); this.vy = 0; this.hurtSum = 0; this.combos = 0 }
  private set(s: State) { this.state = s; this.t = 0 }
  get alive() { return this.state !== 'dead' }
  /** 回避の出だしは無敵 */
  get ghost() { return (this.state === 'dodge' && this.t < 0.34) || this.state === 'special' }
  private aim(range: number) { let b: Enemy | null = null, q = 1e9; const f = this.dir.lengthSq() > 0.01 ? Math.atan2(this.dir.x, this.dir.z) : this.yaw; for (const e of this.g.enemies) { if (!e.alive) continue; const dx = e.pos.x - this.pos.x, dz = e.pos.z - this.pos.z, d = Math.hypot(dx, dz); if (d > range || Math.abs(e.pos.y - this.pos.y) > 2) continue; const a = Math.abs(turn(0, Math.atan2(dx, dz) - f, 1)), s = d + a * 2.2; if (s < q) { q = s; b = e } } return b }
  private swing() {
    this.combo = this.state === 'attack' ? (this.combo + 1) % 3 : 0; this.set('attack'); this.done.clear(); const e = this.aim(6); this.target = e; if (e) this.yaw = Math.atan2(e.pos.x - this.pos.x, e.pos.z - this.pos.z); else if (this.dir.lengthSq() > 0.01) this.yaw = Math.atan2(this.dir.x, this.dir.z); this.g.snd.play('swing', [1, 1.12, 0.82][this.combo]); this.arced = false
  }
  private target: Enemy | null = null; private arced = false
  step(dt: number) {
    const g = this.g, I = g.input; this.yaw0 = this.yaw; this.t += dt; this.clock += dt; this.rested += dt; this.lastHit += dt; if (this.lastHit > 2.4) this.combos = 0
    const [ax, ay] = g.playing && this.alive ? I.axis() : [0, 0], c = g.cam.yaw; this.dir.set(-Math.sin(c) * ay + Math.cos(c) * ax, 0, -Math.cos(c) * ay - Math.sin(c) * ax); const mag = Math.min(1, this.dir.length())
    let vx = 0, vz = 0; const fwd = (v: number) => { vx += Math.sin(this.yaw) * v; vz += Math.cos(this.yaw) * v }, busy = this.state !== 'move' && this.state !== 'guard'
    if (g.playing && this.alive && this.state !== 'special') {
      const canCut = this.state === 'attack' ? this.t > 0.05 : this.state !== 'dodge' && this.state !== 'hurt'
      if (canCut && this.ki >= 100 && I.take('special')) this.special()
      else if (canCut && I.take('dodge')) { this.set('dodge'); if (mag > 0.1) this.yaw = Math.atan2(this.dir.x, this.dir.z); else this.yaw += 0; this.back = mag <= 0.1; g.snd.play('dodge'); g.fx.burst(this.pos.x, this.pos.y + 0.9, this.pos.z, 16, 2.4, PETAL, { kind: 1, size: 0.2, life: 1.1, g: 0.5 }); g.fx.sigil(SIGIL.ring, new Vector3(this.pos.x, this.pos.y + 0.06, this.pos.z), 1.7, 0.4, { flat: true }) }
      else if (this.state === 'attack' ? this.t > NEXT[this.combo] && I.take('attack') : (!busy || (this.state === 'dodge' && this.t > 0.28)) && I.take('attack')) this.swing()
      else if (this.state === 'move' && I.held.has('guard')) { this.set('guard'); g.fx.sigil(SIGIL.charm, new Vector3(this.pos.x, this.pos.y + 0.08, this.pos.z), 1.9, 1.1, { flat: true, v: 0, follow: this.view }); const e = this.aim(9); if (e) this.yaw = Math.atan2(e.pos.x - this.pos.x, e.pos.z - this.pos.z) }
      else if (this.state === 'guard' && !I.held.has('guard') && this.t > 0.16) this.set('move')
    }
    let pose, rate = 14
    if (this.state === 'move') {
      const want = mag * 6.4; this.speed += (want - this.speed) * (1 - Math.exp(-(want > this.speed ? 13 : 16) * dt)); if (mag > 0.05) this.yaw = turn(this.yaw, Math.atan2(this.dir.x, this.dir.z), 1 - Math.exp(-15 * dt)); fwd(this.speed); this.phase += this.speed * dt * 1.72; const k = Math.min(1, this.speed / 5); pose = k > 0.12 ? SWORD.run(this.phase, Math.max(0.45, k)) : SWORD.idle(this.clock); rate = 16
    } else if (this.state === 'attack') {
      const k = this.combo, cl = SWORD.slash[k]; pose = sample(cl, this.t); rate = 34; const d = this.target ? Math.hypot(this.target.pos.x - this.pos.x, this.target.pos.z - this.pos.z) : 9, a = HIT[k][0]; if (this.t > a - 0.06 && this.t < a + 0.1) fwd(d < 1.25 ? 0 : k === 2 ? 9 : 7.5); this.speed = 0
      if (!this.arced && this.t > a) { this.arced = true; const q = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), this.yaw).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), ROLL[k])).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -Math.PI / 2)).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), -Math.PI / 2)); if (k === 1) q.multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), Math.PI)); g.fx.sigil(SIGIL.arc, new Vector3(this.pos.x + Math.sin(this.yaw) * 0.35, this.pos.y + 1.15, this.pos.z + Math.cos(this.yaw) * 0.35), k === 2 ? 2.7 : 2.3, 0.3, { q }); const f = new Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw)), x = this.pos.x + f.x * 1.2, z = this.pos.z + f.z * 1.2; g.fx.burst(x, this.pos.y + 1.1, z, k === 2 ? 14 : 8, 2.6, PETAL, { kind: 1, size: 0.2, life: 1.5, g: 0.9, up: 0.7, dir: f }); if (k === 2) g.fx.sigil(SIGIL.ring, new Vector3(x, this.pos.y + 0.07, z), 2.2, 0.5, { flat: true }) }
      if (this.t > HIT[k][0] && this.t < HIT[k][1]) for (const e of g.enemies) if (e.alive && !this.done.has(e) && this.reach(e, k === 2 ? 2.9 : 2.6, 1.25)) { this.done.add(e); this.land(e, DMG[k], k === 2) }
      if (this.t > cl.len) this.set('move')
    } else if (this.state === 'dodge') { pose = sample(SWORD.dodge, this.t); rate = 40; fwd((this.back ? -1 : 1) * 12.5 * Math.pow(Math.max(0, 1 - this.t / 0.46), 0.7)); this.speed = 5; if (Math.random() < 0.6) g.fx.burst(this.pos.x, this.pos.y + 0.8, this.pos.z, 2, 0.5, [[0.1, 0.9, 1.4], [1.2, 0.1, 0.9]], { life: 0.5, g: 0, size: 0.13 }); if (this.t > 0.44) this.set('move')
    } else if (this.state === 'guard') { const k = Math.max(0, 1 - this.rested * 4); pose = SWORD.guard(this.clock, k); rate = 24; this.speed = 0; vx = this.dir.x * 1.7 - Math.sin(this.yaw) * k * 3; vz = this.dir.z * 1.7 - Math.cos(this.yaw) * k * 3; const e = this.aim(9); if (e) this.yaw = turn(this.yaw, Math.atan2(e.pos.x - this.pos.x, e.pos.z - this.pos.z), 1 - Math.exp(-10 * dt))
    } else if (this.state === 'hurt') { pose = sample(SWORD.hurt, this.t); rate = 30; fwd(-5 * Math.max(0, 1 - this.t / 0.26)); this.speed = 0; if (this.t > 0.36) this.set('move')
    } else if (this.state === 'special') { pose = sample(SWORD.kagura, this.t); rate = 26; if (this.t > 0.6 && this.t < 1.1) this.yaw += dt * 25; if (this.t > SWORD.kagura.len) this.set('move')
    } else { pose = sample(SWORD.fall as Clip, this.t); rate = 12 }
    this.vy = Math.max(-20, this.vy - 24 * dt); if (g.ph.move(this.m, vx * dt, this.vy * dt, vz * dt, this.ghost)) this.vy = -1
    this.rig.pose(pose, rate, dt)
  }
  private back = false; private pivot = new Vector3()
  /** 物理の更新直後。前の位置を覚えておく */
  settle() { const p = this.m.body.translation(); this.was.copy(this.pos); this.pos.set(p.x, p.y - 0.87, p.z); if (this.was.distanceToSquared(this.pos) > 4) this.was.copy(this.pos) }
  /** 見た目を合わせる。k は計算と計算のあいだの割合 */
  sync(dt: number, k = 1) {
    this.view.lerpVectors(this.was, this.pos, k); this.rig.root.position.copy(this.view); this.rig.root.rotation.y = turn(this.yaw0, this.yaw, k); this.rig.sync(k); this.hitGlow = Math.max(0, this.hitGlow - dt * 5); const u = this.rig.mesh.material.uniforms; u.uHit.value = this.hitGlow; const w = this.state === 'move' ? this.speed * 0.045 : this.state === 'dodge' ? 0.4 : 0.1; u.uWind.value.set(-Math.sin(this.yaw) * w, 0.02 + w * 0.2, -Math.cos(this.yaw) * w)
    this.rig.point('blade', 0, 0, 0.32, this.blade); this.rig.point('blade', 0, 0.08, 1.12, this.tip); const on = (this.state === 'attack' && this.t > HIT[this.combo][0] - 0.03 && this.t < HIT[this.combo][1] + 0.06) || (this.state === 'special' && this.t > 0.55 && this.t < 1.4); this.trail.update(this.blade, this.tip, on, dt, this.pivot.set(this.pos.x, this.pos.y + 1.25, this.pos.z))
  }
  private reach(e: Enemy, r: number, cone: number) { const dx = e.pos.x - this.pos.x, dz = e.pos.z - this.pos.z, d = Math.hypot(dx, dz); return d < r && Math.abs(e.pos.y - this.pos.y) < 1.8 && (d < 0.9 || Math.abs(turn(0, Math.atan2(dx, dz) - this.yaw, 1)) < cone) }
  land(e: Enemy, dmg: number, heavy: boolean) { const n = Math.round(dmg * (0.94 + Math.random() * 0.12) * (e.state === 'stun' ? 1.5 : 1)); e.hurt(n, heavy, this.pos); if (this.state !== 'special') this.ki = Math.min(100, this.ki + (heavy ? 9 : 5)); this.combos++; this.lastHit = 0; const g = this.g; g.snd.play(heavy ? 'heavy' : 'hit', 0.95 + Math.random() * 0.12); g.stop = heavy ? 0.095 : 0.05; g.cam.shake(heavy ? 0.5 : 0.26); const h = new Vector3(e.pos.x, e.pos.y + 1.45, e.pos.z).lerp(new Vector3(this.pos.x, this.pos.y + 1.4, this.pos.z), 0.25); g.fx.sigil(SIGIL.hit, h, heavy ? 1.7 : 1.15, heavy ? 0.5 : 0.36); g.fx.burst(h.x, h.y, h.z, heavy ? 46 : 26, heavy ? 8 : 6, [[1.6, 0.2, 0.9], [0.2, 1.3, 1.6], [1.6, 1, 0.3], [0.8, 0.3, 1.8]], { size: 0.1, up: 1 }); g.fx.burst(h.x, h.y, h.z, heavy ? 6 : 3, 4, CHARM, { kind: 2, size: 0.3, life: 1.1, g: 1.4, up: 1.6 }) }
  /** 敵の刃を受ける。返り値は、どう受けたか */
  struck(dmg: number, from: Enemy): 'miss' | 'just' | 'guard' | 'hit' {
    const g = this.g; if (!this.alive || g.state !== 'play') return 'miss'
    if (this.ghost) { if (this.state === 'dodge' && this.rested > 0.3) { this.rested = 0; this.ki = Math.min(100, this.ki + 14); g.slow = 0.32; g.hud.note('見切り'); g.fx.sigil(SIGIL.ring, new Vector3(this.pos.x, this.pos.y + 0.06, this.pos.z), 2.6, 0.5, { flat: true }) } return 'miss' }
    const a = Math.atan2(from.pos.x - this.pos.x, from.pos.z - this.pos.z), front = Math.abs(turn(0, a - this.yaw, 1)) < 1.7, at = new Vector3(this.pos.x + Math.sin(a) * 0.7, this.pos.y + 1.3, this.pos.z + Math.cos(a) * 0.7), q = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), a)
    if (this.state === 'guard' && front) { const just = this.t < 0.22; this.rested = 0; this.yaw = a; g.fx.sigil(SIGIL.guard, at, just ? 1.9 : 1.2, just ? 0.7 : 0.35, { q, v: just ? 1 : 0 }); g.fx.sigil(SIGIL.charm, at, just ? 2.3 : 1.3, just ? 0.9 : 0.4, { q, v: just ? 1 : 0 }); if (just) { g.fx.burst(at.x, at.y, at.z, 14, 5, CHARM, { kind: 2, size: 0.34, life: 1.3, g: 1.5, up: 1.4 }); g.fx.shatter(at, 5, 5) } g.fx.burst(at.x, at.y, at.z, just ? 40 : 18, 6, just ? [[1.8, 1.1, 0.3], [1.5, 1.4, 1.2]] : [[0.2, 1.2, 1.5], [0.9, 0.9, 1.4]], { size: 0.08 }); if (just) { this.ki = Math.min(100, this.ki + 22); g.snd.play('just'); g.slow = 0.4; g.stop = 0.1; g.cam.shake(0.4); g.hud.note('弾き'); from.stun(1.9); return 'just' } g.snd.play('guard'); g.cam.shake(0.2); this.take(Math.round(dmg * 0.18)); return 'guard' }
    this.yaw = a; this.set('hurt'); this.hitGlow = 1; g.snd.play('hurt'); g.cam.shake(0.7); g.stop = 0.07; g.glitch = 1; this.combos = 0; g.fx.burst(at.x, at.y, at.z, 26, 5, [[1.6, 0.1, 0.6], [0.7, 0.1, 1.6]]); this.take(dmg); return 'hit'
  }
  private take(n: number) { this.hp = Math.max(0, this.hp - n); this.hurtSum += n; if (this.hp <= 0) { this.set('dead'); this.g.over() } }
  heal(n: number) { this.hp = Math.min(this.max, this.hp + n) }
  /** 必殺「神楽・零」 */
  private special() {
    const g = this.g; this.ki = 0; this.set('special'); this.done.clear(); g.snd.play('charge'); g.hud.shout('神楽', '零'); const gy = new Vector3(this.pos.x, this.pos.y + 0.09, this.pos.z), y0 = g.cam.yaw
    const wave = (d: number, r: number, heavy: boolean) => () => { for (const e of g.enemies) if (e.alive && Math.hypot(e.pos.x - this.pos.x, e.pos.z - this.pos.z) < r && Math.abs(e.pos.y - this.pos.y) < 3) this.land(e, d, heavy); g.cam.shake(heavy ? 1 : 0.35) }
    g.fx.sigil(SIGIL.mandala, gy, 8.4, 2.3, { flat: true }); g.fx.sigil(SIGIL.mandala, new Vector3(gy.x, gy.y + 2.6, gy.z), 3.4, 1.5, { flat: true })
    g.fx.sigil(SIGIL.charm, new Vector3(gy.x, gy.y + 1.1, gy.z), 3.2, 1.9, { flat: true, v: 1 })
    g.cine.play({ len: 2.1, slow: (t) => (t < 0.62 ? 0.12 : 0.55), cam: (t) => ({ yaw: y0 + (t < 0.6 ? t * 0.7 : 0.42 + (t - 0.6) * 1.1), pitch: t < 0.6 ? 0.02 : 0.3, dist: t < 0.6 ? 3.1 : 7.6, k: t < 0.1 || t > 1.75 ? 5 : 9 }), steps: [
      [0.05, () => g.fx.burst(gy.x, gy.y + 0.2, gy.z, 60, 3, [[1.6, 1, 0.3], [0.9, 0.3, 1.8], [0.2, 1.3, 1.6]], { life: 1, g: -5, size: 0.1 })],
      ...[0.62, 0.76, 0.9, 1.04].map((t, i) => [t, () => { if (!i) g.snd.play('special'); wave(10, 7.4, false)(); g.fx.sigil(SIGIL.arc, new Vector3(this.pos.x, this.pos.y + 0.9 + i * 0.3, this.pos.z), 5.4 + i * 0.6, 0.45, { q: new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), i * 1.9).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -Math.PI / 2 + (i % 2 ? 0.2 : -0.2))) }) }] as [number, () => void]),
      [1.3, () => { wave(34, 8.4, true)(); g.wave(this.pos); g.fx.sigil(SIGIL.ring, gy, 9, 0.8, { flat: true }); g.fx.burst(gy.x, gy.y + 1, gy.z, 90, 13, [[1.7, 0.3, 1], [0.3, 1.5, 1.7], [1.7, 1.2, 0.3], [0.9, 0.4, 2]], { size: 0.13, life: 1 }); g.glitch = 0.3; g.fx.burst(gy.x, gy.y + 1.4, gy.z, 80, 6, PETAL, { ring: 2.4, kind: 1, size: 0.26, life: 2.6, g: 0.35, up: 1.6 }); g.fx.burst(gy.x, gy.y + 1.4, gy.z, 22, 5, CHARM, { ring: 2.8, kind: 2, size: 0.42, life: 2.2, g: 0.6, up: 2 }) }] ] })
  }
}
