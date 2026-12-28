import { PerspectiveCamera, Vector3 } from 'three'
import type { Game } from './game'
import { REALM } from '../world/realm'
import { turn } from './player'

/** 三人称カメラ。人物の後ろを柔らかく追い、壁の手前で止まる */
export class Follow {
  cam = new PerspectiveCamera(58, 1, 0.1, 520); yaw = 0; pitch = 0.1; dist = 5; private at = new Vector3(); private trauma = 0; private d = 5; private idle = 9; private off = 0.32; private t = 0; private look = new Vector3(); private dir = new Vector3(); private flank = new Vector3(); private lift = 0; private seek = 0; private turnTo = 0; private side0 = 1; private near7 = 0; private rest = 0; private spin = 0; private up = new Vector3(0, 1, 0); private eye = new Vector3(); private room = new Vector3()
  get side() { return this.side0 }
  /** しばらく立ち止まると、静かに寄る。ふり返るときは、顔の見える側へ回る */
  private hush = 0; private ahead = 0; private rested = 0
  shake(k: number) { this.trauma = Math.min(1, this.trauma + k) }
  /** 見送ったあと、しばらく静かに引く */
  breathe(s = 2.6) { this.rest = s }
  snap(p: Vector3) { this.at.copy(p); this.yaw = 0; this.pitch = 0.1; this.rested = 0 }
  update(g: Game, dt: number) {
    const I = g.input, P = g.player, port = innerHeight > innerWidth; this.t += dt; const town = g.at < 0 && g.state === 'play', P0 = town ? 0.66 : 0.1, base = town ? (port ? 15 : 13) : port ? 5.9 : 4.9 // 街は上から見下ろす。人物と、まわりの家と灯りが一緒に見える高さ
    if (g.state === 'talk' && g.at === 7) { // 終章。ならんで月を見る二人を、うしろから。向き合ったら、すこし寄る
      this.near7 += ((g.faced ? 1 : 0) - this.near7) * (1 - Math.exp(-0.9 * dt));
      const a = REALM.who, w = Math.sin(this.t * 0.22) * 0.12; this.cam.position.set(a.x + 0.55 + w, 1.55, a.z + (port ? 5 : 3.9) - this.near7 * 0.8); this.cam.lookAt(a.x + 0.55, port ? 2.2 : 1.75, a.z - 4); this.cam.fov = port ? 64 : 48; this.cam.updateProjectionMatrix(); this.at.copy(P.pos); this.d = this.dist; return
    }
    if (g.at >= 0 && (g.state === 'talk' || g.state === 'verse')) { // 向き合う二人。話しているほうの顔を見る
      const H = REALM.hero, W = REALM.who, me = !!g.said?.me && g.state === 'talk', A = me ? W : H, B = me ? H : W, dx = B.x - A.x, dz = B.z - A.z, l = Math.hypot(dx, dz), x = dx / l, z = dz / l, k = me ? -1 : 1, b = (port ? 2.3 : 1.7) + (g.state === 'verse' ? 1.2 : 0), s = port ? 0.78 : 0.95, w = Math.sin(this.t * 0.3) * 0.05
      this.cam.position.set(A.x - x * b - z * k * s + w, 1.62, A.z - z * b + x * k * s); this.cam.lookAt(B.x + z * k * (port ? 0 : 0.35), port ? 1.05 : 1.28, B.z - x * k * (port ? 0 : 0.35)); this.cam.fov = port ? 58 : 44; this.cam.updateProjectionMatrix(); this.at.copy(P.pos); this.d = this.dist; return
    }
    if (g.state === 'clear') { const p = P.view, t = Math.min(1, g.endT / 11), q = t * t * (3 - 2 * t); this.cam.position.set(p.x + 0.9 - q * 0.6, p.y + 1.25, p.z + (port ? 6.4 : 5.2) - q * 1.7); this.cam.lookAt(p.x, p.y + (port ? 2.1 : 1.75), p.z - 2); this.cam.fov = port ? 62 : 46; this.cam.updateProjectionMatrix(); this.at.copy(P.pos); return }
    if (g.state === 'intro') { // はじまりの四つの場面。街、ふたり、思い、駅
      const t = g.intro, i = Math.min(3, Math.floor(t / 7.5)), k = (t - i * 7.5) / 7.5, s = k * k * (3 - 2 * k) * (g.calm ? 0.15 : 1), m = (a: number, b: number) => a + (b - a) * s, C = this.cam
      if (i === 0) { C.position.set(m(-2.5, 0), m(13, 8), m(57, 47)); C.lookAt(0, port ? 9 : 7, -30) } else if (i === 1) { const p = P.view; C.position.set(p.x + m(1.5, 0.9), p.y + 1.25, p.z + (port ? 4.9 : 3.7) - s * 0.4); C.lookAt(p.x + 0.55, p.y + (port ? 1.05 : 1), p.z) }
      else if (i === 2) { C.position.set(m(3.4, 1.6), m(1.3, 1.8), m(27, 23)); C.lookAt(0.5, 1.9, 17) } else { C.position.set(m(2.6, 0), m(1.5, 2), m(29, 21)); C.lookAt(0, m(3.4, 2.6), 13) }
      C.fov = port ? 64 : 46; C.updateProjectionMatrix(); this.at.copy(P.pos); this.yaw = 0; this.pitch = 0.1; return
    }
    if (g.state === 'title' && g.picking) { const p = P.view, a = Math.sin(this.t * 0.2) * 0.05; this.cam.position.set(p.x + (port ? 0 : -0.5) + a, p.y + 1.15, p.z + (port ? 6.5 : 3.3)); this.cam.lookAt(p.x + (port ? 0 : -0.72), p.y + (port ? -0.92 : 1.02), p.z); this.cam.fov = port ? 50 : 42; this.cam.updateProjectionMatrix(); this.at.copy(P.pos); return }
    if (g.state === 'title') { const a = Math.sin(this.t * 0.13) * 0.07; this.cam.position.set((port ? 0.5 : 0.62) + a * 3, 0.85 + Math.sin(this.t * 0.21) * 0.05, port ? -11.6 : -12.2); this.cam.lookAt((port ? 0.1 : -5.6) + a, port ? 4.2 : 3.5, -30); this.cam.fov = port ? 68 : 50; this.cam.updateProjectionMatrix(); this.at.copy(P.pos); this.yaw = 0; this.pitch = 0.1; return }
    const lx = I.lookX * I.sens, ly = I.lookY * I.sens; I.lookX = I.lookY = 0; if (Math.abs(lx) + Math.abs(ly) > 1e-4) this.idle = 0; else this.idle += dt; this.yaw -= lx; this.pitch = Math.min(0.95, Math.max(-0.32, this.pitch + ly))
    const c = g.cine.now?.cam?.(g.cine.t); let want = base; if (this.rest > 0) { this.rest -= dt; want += 1.5 * (g.calm ? 0.4 : 1) }
    if (c) { const k = 1 - Math.exp(-c.k * dt); this.yaw = turn(this.yaw, c.yaw, k); this.pitch += (c.pitch - this.pitch) * k; want = c.dist * (port ? 1.25 : 1) }
    else if (this.idle > (I.touch ? 0.5 : 1.6) && P.alive) { // 触っていないときだけ、進む向きや近くの敵へ静かに向き直る
      const e = g.nearest(8.5); if (e) { const a = Math.atan2(-(e.pos.x - P.pos.x), -(e.pos.z - P.pos.z)), off = turn(0, a - this.yaw, 1); if (Math.abs(off) > 0.45) this.yaw += off * (1 - Math.exp(-(I.touch ? 1.9 : 1) * dt)); want = base + 0.9; this.pitch += ((town ? 0.5 : 0.2) - this.pitch) * (1 - Math.exp(-1.2 * dt)) } else if (P.speed > 2 && I.touch) { const off = turn(0, P.yaw + Math.PI - this.yaw, 1); if (Math.abs(off) < 2.4) this.yaw += off * (1 - Math.exp(-0.9 * dt)); this.pitch += (P0 - this.pitch) * (1 - Math.exp(-0.7 * dt)) } }
    if (town && !c && this.idle > 1.6 && P.speed > 0.6 && !I.touch) this.pitch += (P0 - this.pitch) * (1 - Math.exp(-0.9 * dt))
    { const quiet = !c && P.alive && P.state === 'move' && P.speed < 0.25 && !g.nearest(12) && this.idle > 1.2; this.rested = quiet ? this.rested + dt : 0; const to = this.rested > (town ? 3.2 : 1.8) ? (P.turning ? 1 : 0.72) : 0; this.hush += (to - this.hush) * (1 - Math.exp(-(to > this.hush ? 0.9 : 3.2) * dt)); if (this.hush > 0.01) { want += ((port ? 3.5 : 2.8) - want) * this.hush; this.pitch += (0.03 - this.pitch) * (1 - Math.exp(-this.hush * dt)); if (P.turning && !g.calm) this.yaw = turn(this.yaw, P.yaw + Math.PI - P.turning * 0.95, 1 - Math.exp(-1.7 * dt)) } }
    this.at.x += (P.view.x - this.at.x) * (1 - Math.exp(-13 * dt)); this.at.z += (P.view.z - this.at.z) * (1 - Math.exp(-13 * dt)); this.at.y += (P.view.y - this.at.y) * (1 - Math.exp(-9 * dt)); this.dist += (want - this.dist) * (1 - Math.exp(-4 * dt))
    const cp = Math.cos(this.pitch); this.dir.set(Math.sin(this.yaw) * cp, Math.sin(this.pitch), Math.cos(this.yaw) * cp); this.look.set(this.at.x, this.at.y + 1.5, this.at.z); if (this.look.distanceTo(P.pos) > 4) { this.at.copy(P.pos); this.look.set(P.pos.x, P.pos.y + 1.5, P.pos.z) }
    // 肩越しのずらしも、壁に当たらない分だけ
    const sx = Math.cos(this.yaw), sz = -Math.sin(this.yaw); this.flank.set(sx, 0, sz); this.off += ((P.state === 'beam' ? (port ? 0.75 : 1.25) * P.power : (port ? 0 : 0.32) + this.hush * (port ? 0.2 : 0.3)) - this.off) * (1 - Math.exp(-6 * dt)); const sh = this.off < 0.02 ? 0 : Math.max(0, g.ph.sweep(this.look, this.flank, this.off, 0.24) - 0.02); this.look.x += sx * sh; this.look.z += sz * sh
    const free = Math.max(0, g.ph.sweep(this.look, this.dir, this.dist, 0.24) - 0.03); this.d = free < this.d ? Math.max(free, this.d - 26 * dt) : this.d + (free - this.d) * (1 - Math.exp(-3.5 * dt)); if (this.d > free) this.d = free
    // 壁を背にしたら、壁に沿って静かに回り、引ける向きを探す。指やマウスで向きを決めている間は動かさない
    this.seek -= dt; if (c || free > 2.5 || this.idle < 0.3) this.turnTo = 0; else if (this.seek <= 0) { this.seek = 0.15; this.turnTo = 0; for (const a of [0.45, 0.9, 1.35, 1.8, 2.3]) { let b = 2.5; for (const k of [this.side0, -this.side0]) { const y = this.yaw + a * k, f = g.ph.sweep(this.look, this.room.set(Math.sin(y) * cp, this.dir.y, Math.cos(y) * cp), 3.2, 0.24); if (f > b) { b = f + 0.4; this.turnTo = k } } if (this.turnTo) break } if (this.turnTo) this.side0 = this.turnTo } this.spin += (this.turnTo * 2.3 - this.spin) * (1 - Math.exp(-6 * dt)); if (Math.abs(this.spin) > 0.01) this.yaw += this.spin * dt
    // 後ろに壁があって引けない分は、頭の上へのぼって見下ろす。壁の裏へは決して抜けない
    const need = Math.min(1, Math.max(0, 1 - this.d / 2.6)); this.lift += (need - this.lift) * (1 - Math.exp(-(need > this.lift ? 11 : 4) * dt)); const e = this.eye.copy(this.look).addScaledVector(this.dir, this.d); if (this.lift > 0.01) e.y += Math.max(0, Math.min(this.lift * 1.5, g.ph.sweep(this.look, this.up, 1.95, 0.14) - 0.05) - Math.max(0, this.dir.y * this.d) * 0.5)
    { const v = this.room.copy(e).sub(this.look), l = v.length(); if (l > 0.02) { v.divideScalar(l); const f = g.ph.sweep(this.look, v, l, 0.13); if (f < l) e.copy(this.look).addScaledVector(v, Math.max(0, f - 0.02)) } }
    this.cam.position.copy(e); if (this.cam.position.y < 0.22) this.cam.position.y = 0.22
    // 近づきすぎたら人物を透かす
    const near = this.cam.position.distanceTo(this.look), u = P.rig.mesh.material.uniforms.uFade, fade = Math.min(0.72, Math.max(0, (1.45 - near) / 0.9)); u.value += (fade - u.value) * (1 - Math.exp(-14 * dt)); this.look.x -= Math.sin(this.yaw) * this.lift * 1.35; this.look.z -= Math.cos(this.yaw) * this.lift * 1.35; this.look.y -= this.lift * 0.9
    this.trauma = Math.max(0, this.trauma - dt * 1.7); const q = this.trauma * this.trauma * (g.calm ? 0.35 : 1), n = (k: number) => Math.sin(this.t * 47 * k + k * 9) * Math.sin(this.t * 31 * k)
    this.cam.position.x += n(1) * q * 0.2; this.cam.position.y += n(1.3) * q * 0.2; { this.ahead += ((town ? 1 - this.hush : 0) - this.ahead) * (1 - Math.exp(-2 * dt)); const f = this.ahead * 2.6 * Math.max(0, Math.sin(this.pitch) / 0.61); this.look.x -= Math.sin(this.yaw) * f; this.look.z -= Math.cos(this.yaw) * f } this.look.y += (port ? 0.42 : 0.24) - this.hush * (port ? 0.2 : 0.2); this.cam.lookAt(this.look); this.cam.rotateZ(n(0.8) * q * 0.035)
    const f = (port ? 66 : 58) + (P.state === 'dodge' ? 5 : P.state === 'charge' ? -5 * P.power : P.state === 'beam' ? 7 * P.power : 0) + (c ? 5 : 0) - this.hush * (port ? 5 : 9); this.cam.fov += (f - this.cam.fov) * (1 - Math.exp(-7 * dt)); this.cam.updateProjectionMatrix()
  }
}
