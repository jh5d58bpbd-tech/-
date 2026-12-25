import { Quaternion, Vector3 } from 'three'
import { Rig } from '../actors/rig'
import { DOG, sample } from '../actors/poses'
import { DOG_BIND, moku } from '../actors/yuki'
import { SIGIL } from '../fx/effects'
import type { Enemy } from './enemy'
import type { Game } from './game'
import type { Mover } from './physics'
import { turn } from './player'

type RGB3 = [number, number, number]
const GLOW: RGB3[] = [[0.3, 1.3, 1.7], [0.8, 0.45, 1.8], [1.5, 0.5, 1]]
type State = 'follow' | 'dash' | 'leap' | 'howl'
/** 相棒の犬の精霊。隣を歩き、近くの思いへ自分から飛びかかる。呼べば遠吠えで足を止める */
export class Pal {
  rig = new Rig(moku(), { scale: 1.12, bind: DOG_BIND }); pos = new Vector3(); view = new Vector3(); yaw = Math.PI; state: State = 'follow'; t = 0; call = 1; bites = 0; private was = new Vector3(); private yaw0 = Math.PI; private m: Mover; private cool = 1; private clock = 0; private phase = 0; private speed = 0; private vy = 0; private target: Enemy | null = null; private done = false; private lost = 0
  constructor(private g: Game, at: Vector3) { g.scene.add(this.rig.mesh); this.m = g.ph.mover(at, 0.22, 0.05); g.ph.phantom(this.m); this.reset(at) }
  reset(p: Vector3, yaw = Math.PI) { this.place(p.x - Math.cos(yaw) * 1.05, p.y, p.z + Math.sin(yaw) * 1.05); this.yaw = this.yaw0 = yaw; this.set('follow'); this.call = 1; this.cool = 1; this.speed = 0; this.target = null; this.lost = 0; this.bites = 0 }
  private place(x: number, y: number, z: number) { this.pos.set(x, y, z); this.was.copy(this.pos); this.view.copy(this.pos); this.m.body.setTranslation({ x, y: y + 0.27, z }, true); this.vy = 0 }
  private set(s: State) { this.state = s; this.t = 0 }
  /** 主人公の大きな一撃に合わせて、すぐ続く */
  follow(e: Enemy) { if (this.state === 'follow' && e.alive) { this.target = e; this.cool = 0 } }
  /** 光になって、隣へ現れる */
  private warp() { const P = this.g.player.pos, a = this.g.player.yaw; this.puff(); this.place(P.x + Math.sin(a) * -0.9, P.y + 0.05, P.z + Math.cos(a) * -0.9); this.puff(); this.lost = 0; this.set('follow') }
  private puff() { this.g.fx.burst(this.pos.x, this.pos.y + 0.5, this.pos.z, 26, 2.4, GLOW, { life: 0.8, g: -1.5, size: 0.12 }) }
  howl(delay = 0) { this.set('howl'); this.t = -delay; this.done = false }
  step(dt: number) {
    const g = this.g, P = g.player; this.yaw0 = this.yaw; this.t += dt; this.clock += dt; this.cool -= dt; let vx = 0, vz = 0, pose, rate = 14
    if (g.state === 'title' || g.state === 'clear') { this.rig.pose(DOG.sit(this.clock), 8, dt); g.ph.move(this.m, 0, -2 * dt, 0, true); return }
    if (this.call < 1) { this.call = Math.min(1, this.call + dt / 9); if (this.call === 1) this.g.fx.burst(this.pos.x, this.pos.y + 0.8, this.pos.z, 14, 1.6, GLOW, { g: -1, life: 0.7 }) }
    if (g.playing && P.alive && this.call >= 1 && this.state !== 'howl' && g.input.take('pal')) { this.call = 0; this.howl() }
    const go = (a: number, v: number, k = 12) => { this.yaw = turn(this.yaw, a, 1 - Math.exp(-k * dt)); vx = Math.sin(this.yaw) * v; vz = Math.cos(this.yaw) * v }
    const e = this.target, ex = e ? e.pos.x - this.pos.x : 0, ez = e ? e.pos.z - this.pos.z : 0, ed = Math.hypot(ex, ez)
    if (this.state === 'follow') {
      const s = Math.sin(P.yaw), c = Math.cos(P.yaw), dx = P.pos.x - c * 1.1 - s * 0.35 - this.pos.x, dz = P.pos.z + s * 1.1 - c * 0.35 - this.pos.z, d = Math.hypot(dx, dz), want = d > 0.45 ? Math.min(9.5, Math.max(1.5, d * 3.4)) : 0
      this.speed += (want - this.speed) * (1 - Math.exp(-11 * dt)); if (d > 0.3) { go(Math.atan2(dx, dz), 0, 11); vx = (dx / d) * this.speed; vz = (dz / d) * this.speed } else this.yaw = turn(this.yaw, P.yaw, 1 - Math.exp(-5 * dt))
      this.lost = d > 3.2 || Math.abs(P.pos.y - this.pos.y) > 1.4 ? this.lost + dt : 0; if (d > 13 || this.lost > 1.6) this.warp()
      if (g.playing && P.alive && this.cool <= 0 && P.state !== 'special') { const n = e?.fighting && ed < 7 ? e : g.nearest(7.5); if (n && Math.abs(n.pos.y - this.pos.y) < 1.5) { this.target = n; this.set('dash') } }
    } else if (this.state === 'dash') {
      if (!e?.alive || this.t > 1.7) { this.cool = 0.8; this.set('follow') } else { this.speed = 10.5; go(Math.atan2(ex, ez), this.speed, 16); if (ed < 2.3) { this.set('leap'); this.done = false; g.snd.play('dodge') } }
    } else if (this.state === 'leap') {
      if (e && this.t < 0.2) go(Math.atan2(ex, ez), ed > 0.9 ? 8.5 : 0, 20); else go(this.yaw, this.t < 0.42 ? -4.5 : 0)
      if (!this.done && this.t > 0.17) { this.done = true; if (e?.alive && ed < 2.6) this.bite(e, 6) } if (this.t > 0.6) { this.cool = 3 + Math.random() * 0.7; this.speed = 0; this.set('follow') }
    } else {
      this.speed = 0; if (this.t < 0) this.t = Math.min(this.t, 0)
      if (!this.done && this.t > 0.34) { this.done = true; const at = new Vector3(this.pos.x, this.pos.y + 0.08, this.pos.z); g.snd.play('howl'); g.fx.sigil(SIGIL.mandala, at, 6.6, 1.3, { flat: true }); g.fx.sigil(SIGIL.ring, at, 6.6, 0.7, { flat: true }); g.fx.burst(at.x, at.y + 0.9, at.z, 60, 8, GLOW, { life: 1.1, g: -0.6, size: 0.13 }); g.cam.shake(0.3); for (const o of g.enemies) if (o.alive && Math.hypot(o.pos.x - at.x, o.pos.z - at.z) < 6.6 && Math.abs(o.pos.y - at.y) < 2.5) { this.bite(o, 6); o.stun(1.8) } }
      if (this.t > 1.05) { this.cool = 0.6; this.set('follow') }
    }
    this.phase += this.speed * dt * 1.9
    if (this.state === 'leap') { pose = sample(DOG.leap, this.t); rate = 34 } else if (this.state === 'howl') { pose = DOG.howl(Math.max(0, this.t)); rate = 16 } else if (this.speed > 0.8) { pose = DOG.run(this.phase, Math.min(1, this.speed / 5.5)); rate = 26 } else pose = DOG.stand(this.clock)
    this.vy = Math.max(-20, this.vy - 24 * dt); if (g.ph.move(this.m, vx * dt, this.vy * dt, vz * dt, true)) this.vy = -1; this.rig.pose(pose, rate, dt)
    if (this.speed > 3 && Math.random() < 0.35) g.fx.burst(this.pos.x, this.pos.y + 0.12, this.pos.z, 1, 0.4, GLOW, { life: 0.7, g: -0.5, size: 0.1 })
  }
  private bite(e: Enemy, n: number) { const g = this.g, h = new Vector3(e.pos.x, e.pos.y + 1.2, e.pos.z).lerp(new Vector3(this.pos.x, this.pos.y + 0.9, this.pos.z), 0.3); this.bites++; e.hurt(n, false, this.pos); g.player.gain(3); g.snd.play('hit', 1.35); g.fx.sigil(SIGIL.hit, h, 1, 0.34); g.fx.sigil(SIGIL.arc, h, 1.1, 0.28, { q: new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), this.yaw).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -0.9)) }); g.fx.burst(h.x, h.y, h.z, 20, 5, GLOW, { size: 0.1 }) }
  settle() { const p = this.m.body.translation(); this.was.copy(this.pos); this.pos.set(p.x, p.y - 0.27, p.z); if (this.was.distanceToSquared(this.pos) > 4) this.was.copy(this.pos) }
  sync(k: number) { this.view.lerpVectors(this.was, this.pos, k); this.rig.root.position.copy(this.view); this.rig.root.rotation.y = turn(this.yaw0, this.yaw, k); this.rig.sync(k); const w = this.speed * 0.02 + 0.01; this.rig.mesh.material.uniforms.uWind.value.set(-Math.sin(this.yaw) * w, 0.01, -Math.cos(this.yaw) * w) }
}
