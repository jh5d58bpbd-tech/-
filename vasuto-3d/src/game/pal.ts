import { BufferGeometry, Quaternion, Vector3 } from 'three'
import { Rig } from '../actors/rig'
import { CAT, DOG, sample } from '../actors/poses'
import type { Pose } from '../actors/rig'
import { cadence4, gait4, mix, seat } from '../actors/gait'
import { loadPerson, person } from '../actors/people'
import { MATES, free, partner } from './cast'
import type { Mate } from './cast'
import { SIGIL } from '../fx/effects'
import type { Enemy } from './enemy'
import type { Game } from './game'
import type { Mover } from './physics'
import { turn } from './player'

type RGB3 = [number, number, number]
/** 背の高さ。絵の並びに合わせる */
const SCALE: Record<string, number> = { moku: 0.66, cat: 0.62 }
const GLOW: RGB3[] = [[0.3, 1.3, 1.7], [0.8, 0.45, 1.8], [1.5, 0.5, 1]]
type State = 'follow' | 'dash' | 'leap' | 'howl'
/** 相棒。隣を歩き、近くの思いへ自分から向かう。犬は遠吠えで足を止め、猫は額の石の灯で力を分ける */
export class Pal {
  rig = new Rig(new BufferGeometry(), { scale: SCALE.moku }); mate: Mate = MATES[0]; private made: Record<string, Rig> = { moku: this.rig }; private get S() { return this.mate.id === 'cat' ? CAT : DOG } pos = new Vector3(); view = new Vector3(); yaw = Math.PI; state: State = 'follow'; t = 0; call = 1; bites = 0; private was = new Vector3(); private yaw0 = Math.PI; private m: Mover; private cool = 1; private clock = 0; private phase = 0; private speed = 0; private vy = 0; private target: Enemy | null = null; private done = false; private lost = 0; private hes = 0; private gaze = 0; private perk = 0; private aura = 0.2; private real = 0; private joy = 0
  constructor(private g: Game, at: Vector3) { g.scene.add(this.rig.mesh); this.m = g.ph.mover(at, 0.22, 0.05); g.ph.phantom(this.m); this.wear(partner()); this.reset(at) }
  /** 相棒を替える。体は、はじめて選んだときに読む */
  wear(m: Mate) { this.mate = m; let r = this.made[m.id]; if (!r) { r = this.made[m.id] = new Rig(new BufferGeometry(), { scale: SCALE[m.id] }); this.g.scene.add(r.mesh) } for (const q of Object.values(this.made)) q.mesh.visible = false; this.rig = r; r.four = true; const h = person(m.id); r.wear(h); if (!h) void loadPerson(m.id).then((o) => { r.wear(o); r.mesh.visible = this.rig === r; r.mesh.material.uniforms.uSil.value = free(m) ? 0 : 1 }); r.mesh.material.uniforms.uSil.value = free(m) ? 0 : 1 }
  reset(p: Vector3, yaw = Math.PI) { this.place(p.x - Math.cos(yaw) * 1.05, p.y, p.z + Math.sin(yaw) * 1.05); this.yaw = this.yaw0 = yaw; this.set('follow'); this.call = 1; this.cool = 1; this.speed = 0; this.target = null; this.lost = 0; this.bites = 0 }
  private place(x: number, y: number, z: number) { this.pos.set(x, y, z); this.was.copy(this.pos); this.view.copy(this.pos); this.m.body.setTranslation({ x, y: y + 0.27, z }, true); this.vy = 0 }
  private set(s: State) { this.state = s; this.t = 0 }
  /** 主人公の大きな一撃に合わせて、すぐ続く */
  follow(e: Enemy) { if (this.state === 'follow' && e.alive) { this.target = e; this.cool = 0 } }
  /** 光になって、隣へ現れる */
  private warp() { const P = this.g.player.pos, a = this.g.player.yaw; this.puff(); this.place(P.x + Math.sin(a) * -0.9, P.y + 0.05, P.z + Math.cos(a) * -0.9); this.puff(); this.lost = 0; this.set('follow') }
  private puff() { this.g.fx.burst(this.pos.x, this.pos.y + 0.35, this.pos.z, 26, 2.4, GLOW, { life: 0.8, g: -1.5, size: 0.12 }) }
  howl(delay = 0) { this.set('howl'); this.t = -delay; this.done = false }
  step(dt: number) {
    const g = this.g, P = g.player; this.yaw0 = this.yaw; this.t += dt; this.clock += dt; this.cool -= dt; let vx = 0, vz = 0, pose: Pose, rate = 14; this.rig.mesh.material.uniforms.uFur.value = 1
    if (g.state === 'title' || g.state === 'intro' || g.state === 'clear') { this.rig.pose(seat(this.rig.binds, this.S.sit(this.clock)), 8, dt); g.ph.move(this.m, 0, -2 * dt, 0, true); return }
    if (this.call < 1) { this.call = Math.min(1, this.call + dt / (this.mate.id === 'cat' ? 12 : 9)); if (this.call === 1) this.g.fx.burst(this.pos.x, this.pos.y + 0.8, this.pos.z, 14, 1.6, GLOW, { g: -1, life: 0.7 }) }
    if (g.playing && P.alive && this.call >= 1 && this.state !== 'howl' && g.input.take('pal')) { this.call = 0; this.howl() }
    const go = (a: number, v: number, k = 12) => { this.yaw = turn(this.yaw, a, 1 - Math.exp(-k * dt)); vx = Math.sin(this.yaw) * v; vz = Math.cos(this.yaw) * v }
    const e = this.target, ex = e ? e.pos.x - this.pos.x : 0, ez = e ? e.pos.z - this.pos.z : 0, ed = Math.hypot(ex, ez)
    if (this.state === 'follow') {
      const s = Math.sin(P.yaw), c = Math.cos(P.yaw), dx = P.pos.x - c * 1.1 - s * 0.35 - this.pos.x, dz = P.pos.z + s * 1.1 - c * 0.35 - this.pos.z, d = Math.hypot(dx, dz); let want = d > 0.45 ? Math.min(9.5, Math.max(1.5, d * 3.4)) : 0
      this.hes = d > 0.45 && P.speed > 0.4 ? this.hes + dt : d < 0.4 ? 0 : this.hes; if (this.hes < 0.2 && d < 2.2) want = 0 // 気づいてから、立ち上がるまでの間
      this.speed += (want - this.speed) * (1 - Math.exp(-(want > this.speed ? 6 : 8) * dt)); if (d > 0.3) { const off = Math.abs(turn(0, Math.atan2(dx, dz) - this.yaw, 1)); go(Math.atan2(dx, dz), this.speed * Math.max(0.12, Math.cos(Math.min(1.5, off))), 12) /* 体の向いたほうへだけ進む。横すべりしない */ } else this.yaw = turn(this.yaw, P.yaw, 1 - Math.exp(-5 * dt))
      this.lost = d > 3.2 || Math.abs(P.pos.y - this.pos.y) > 1.4 ? this.lost + dt : 0; if (d > 13 || this.lost > 1.6) this.warp()
      if (g.playing && P.alive && this.cool <= 0 && P.state !== 'special') { const n = e?.fighting && ed < 7 ? e : g.nearest(7.5); if (n && Math.abs(n.pos.y - this.pos.y) < 1.5) { this.target = n; this.set('dash') } }
    } else if (this.state === 'dash') {
      if (!e?.alive || this.t > 1.7) { this.cool = 0.8; this.set('follow') } else { this.speed = 10.5; go(Math.atan2(ex, ez), this.speed, 16); if (ed < 2.3) { this.set('leap'); this.done = false; g.snd.play('dodge') } }
    } else if (this.state === 'leap') {
      if (e && this.t < 0.2) go(Math.atan2(ex, ez), ed > 0.9 ? 8.5 : 0, 20); else go(this.yaw, this.t < 0.42 ? -4.5 : 0)
      if (!this.done && this.t > 0.17) { this.done = true; if (e?.alive && ed < 2.6) this.bite(e, 6) } if (this.t > 0.6) { this.cool = 3 + Math.random() * 0.7; this.speed = 0; this.set('follow') }
    } else {
      this.speed = 0; if (this.t < 0) this.t = Math.min(this.t, 0)
      if (!this.done && this.t > 0.34) { this.done = true; const at = new Vector3(this.pos.x, this.pos.y + 0.08, this.pos.z), kin = this.mate.id === 'cat'; g.snd.play(kin ? 'listen' : 'howl'); if (kin) { P.heal(14); P.gain(12); g.fx.sigil(SIGIL.spiral, new Vector3(P.pos.x, P.pos.y + 0.09, P.pos.z), 2.4, 1.2, { flat: true }); g.fx.burst(P.pos.x, P.pos.y + 0.5, P.pos.z, 26, 1.8, [[0.3, 1.6, 1.4], [1.6, 0.9, 0.3]], { ring: 0.8, life: 1.3, g: -2, size: 0.13 }) } g.fx.sigil(SIGIL.mandala, at, 6.6, 1.3, { flat: true }); g.fx.sigil(SIGIL.ring, at, 6.6, 0.7, { flat: true }); g.fx.burst(at.x, at.y + 0.9, at.z, 60, 8, GLOW, { life: 1.1, g: -0.6, size: 0.13 }); g.cam.shake(0.3); for (const o of g.enemies) if (o.alive && Math.hypot(o.pos.x - at.x, o.pos.z - at.z) < 6.6 && Math.abs(o.pos.y - at.y) < 2.5) { this.bite(o, kin ? 3 : 6); o.stun(kin ? 0.7 : 1.8) } }
      if (this.t > 1.05) { this.cool = 0.6; this.set('follow') }
    }
    const size = SCALE[this.mate.id], soft = this.mate.id === 'cat' ? 1 : 0, gone = Math.hypot(this.pos.x - this.was.x, this.pos.z - this.was.z) / dt; this.real += (Math.min(Math.max(this.speed, 0), gone + 1) - this.real) * (1 - Math.exp(-30 * dt)); const v = this.real / size; this.phase += cadence4(v, soft) * Math.PI * 2 * dt; let step = 0
    if (this.state === 'leap') { pose = sample(this.S.leap, this.t); rate = 34 } else if (this.state === 'howl') { pose = seat(this.rig.binds, this.S.howl(Math.max(0, this.t))); rate = 16 } else { const w = Math.min(1, this.real / 0.8); pose = mix(this.S.stand(this.clock), gait4(this.rig.binds, this.phase, v, soft), w); step = 14 + 500 * w * Math.min(1, this.t / 0.15) }
    this.vy = Math.max(-20, this.vy - 24 * dt); if (g.ph.move(this.m, vx * dt, this.vy * dt, vz * dt, true)) this.vy = -1; this.feel(pose, dt); this.rig.pose(pose, rate, dt, step || rate)
    if (this.speed > 3 && Math.random() < 0.35) g.fx.burst(this.pos.x, this.pos.y + 0.12, this.pos.z, 1, 0.4, GLOW, { life: 0.7, g: -0.5, size: 0.1 })
  }
  /** 気配。視線、耳、しっぽが、体より先に動く */
  private feel(p: Pose, dt: number) {
    const g = this.g, P = g.player, n = g.playing ? g.nearest(9) : null, at = n ? n.pos : P.pos, off = Math.max(-0.85, Math.min(0.85, turn(0, Math.atan2(at.x - this.pos.x, at.z - this.pos.z) - this.yaw, 1))), still = this.state === 'follow' && this.speed < 0.8
    this.gaze += ((still || n ? off : off * 0.35) * 57.3 - this.gaze) * (1 - Math.exp(-3.4 * dt)); this.perk += ((n ? 1 : this.hes > 0 && this.speed < 1 ? 0.6 : 0) - this.perk) * (1 - Math.exp(-7 * dt)); this.joy += ((still && !n && P.speed < 0.3 ? 1 : 0) - this.joy) * (1 - Math.exp(-2 * dt))
    const h = p.head ?? [0, 0, 0], e = p.hair ?? [0, 0, 0], s = p.skirt ?? [0, 0, 0]; if (this.state === 'follow') { p.head = [h[0] - this.perk * 7, h[1] * (1 - this.perk) * 0.6 + this.gaze * 0.75, h[2] + this.gaze * 0.08]; p.hair = [e[0] - this.perk * 12 + Math.sin(this.clock * 13) * this.perk * 1.6, e[1] + this.gaze * 0.12, e[2]]; p.skirt = [s[0] - this.perk * 16, s[1] * (0.45 + this.joy * 0.75) * (1 - this.perk * 0.8), s[2]] }
    const to = this.state === 'howl' ? 1 : Math.min(0.75, 0.16 + this.speed * 0.035 + (n ? 0.3 : 0)) + Math.sin(this.clock * 1.6) * 0.04; this.aura += (to - this.aura) * (1 - Math.exp(-4 * dt)); const u = this.rig.mesh.material.uniforms; u.uAura.value = this.aura; u.uFur.value = 1
  }
  private bite(e: Enemy, n: number) { const g = this.g, h = new Vector3(e.pos.x, e.pos.y + 1.2, e.pos.z).lerp(new Vector3(this.pos.x, this.pos.y + 0.9, this.pos.z), 0.3); this.bites++; e.hurt(n, false, this.pos); g.player.gain(3); g.snd.play('hit', 1.35); g.fx.sigil(SIGIL.hit, h, 1, 0.34); g.fx.sigil(SIGIL.arc, h, 1.1, 0.28, { q: new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), this.yaw).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -0.9)) }); g.fx.burst(h.x, h.y, h.z, 20, 5, GLOW, { size: 0.1 }) }
  settle() { const p = this.m.body.translation(); this.was.copy(this.pos); this.pos.set(p.x, p.y - 0.27, p.z); if (this.was.distanceToSquared(this.pos) > 4) this.was.copy(this.pos) }
  sync(k: number) { this.view.lerpVectors(this.was, this.pos, k); this.rig.root.position.copy(this.view); this.rig.root.rotation.y = turn(this.yaw0, this.yaw, k); this.rig.sync(k); const w = this.speed * 0.02 + 0.01; this.rig.mesh.material.uniforms.uWind.value.set(-Math.sin(this.yaw) * w, 0.01, -Math.cos(this.yaw) * w) }
}
