import { PerspectiveCamera, Vector3 } from 'three'
import type { Game } from './game'
import { turn } from './player'

/** 三人称カメラ。人物の後ろを柔らかく追い、壁の手前で止まる */
export class Follow {
  cam = new PerspectiveCamera(58, 1, 0.1, 520); yaw = 0; pitch = 0.1; dist = 5; private at = new Vector3(); private trauma = 0; private d = 5; private idle = 9; private off = 0.32; private t = 0; private look = new Vector3(); private dir = new Vector3(); private side = new Vector3()
  shake(k: number) { this.trauma = Math.min(1, this.trauma + k) }
  snap(p: Vector3) { this.at.copy(p); this.yaw = 0; this.pitch = 0.1 }
  update(g: Game, dt: number) {
    const I = g.input, P = g.player, port = innerHeight > innerWidth; this.t += dt; const base = port ? 5.9 : 4.9
    if (g.meeting) { const p = P.view, t = Math.min(1, g.meeting / 6), a = -0.13 + 0.17 * t, d = (port ? 4.4 : 3.7) - t * 0.5; this.cam.position.set(p.x + Math.sin(a) * d, p.y + 0.5, p.z + Math.cos(a) * d); this.cam.lookAt(p.x, p.y + (port ? 1.7 : 1.55), p.z); this.cam.fov = port ? 62 : 52; this.cam.updateProjectionMatrix(); this.at.copy(P.pos); return }
    if (g.state === 'title' && g.picking) { const p = P.view, a = Math.sin(this.t * 0.2) * 0.05; this.cam.position.set(p.x + (port ? 0 : -0.5) + a, p.y + 1.15, p.z + (port ? 5.7 : 3.3)); this.cam.lookAt(p.x + (port ? 0 : -0.72), p.y + (port ? -0.52 : 1.02), p.z); this.cam.fov = port ? 50 : 42; this.cam.updateProjectionMatrix(); this.at.copy(P.pos); return }
    if (g.state === 'title') { const a = Math.sin(this.t * 0.13) * 0.07; this.cam.position.set((port ? 0.5 : 0.62) + a * 3, 0.85 + Math.sin(this.t * 0.21) * 0.05, port ? -11.6 : -12.2); this.cam.lookAt((port ? 0.1 : -5.6) + a, port ? 4.2 : 3.5, -30); this.cam.fov = port ? 68 : 50; this.cam.updateProjectionMatrix(); this.at.copy(P.pos); this.yaw = 0; this.pitch = 0.1; return }
    const lx = I.lookX * I.sens, ly = I.lookY * I.sens; I.lookX = I.lookY = 0; if (Math.abs(lx) + Math.abs(ly) > 1e-4) this.idle = 0; else this.idle += dt; this.yaw -= lx; this.pitch = Math.min(0.95, Math.max(-0.32, this.pitch + ly))
    const c = g.cine.now?.cam?.(g.cine.t); let want = base
    if (c) { const k = 1 - Math.exp(-c.k * dt); this.yaw = turn(this.yaw, c.yaw, k); this.pitch += (c.pitch - this.pitch) * k; want = c.dist * (port ? 1.25 : 1) }
    else if (this.idle > (I.touch ? 0.5 : 1.6) && P.alive) { // 触っていないときだけ、進む向きや近くの敵へ静かに向き直る
      const e = g.nearest(8.5); if (e) { const a = Math.atan2(-(e.pos.x - P.pos.x), -(e.pos.z - P.pos.z)), off = turn(0, a - this.yaw, 1); if (Math.abs(off) > 0.45) this.yaw += off * (1 - Math.exp(-(I.touch ? 1.9 : 1) * dt)); want = base + 0.9; this.pitch += (0.2 - this.pitch) * (1 - Math.exp(-1.2 * dt)) } else if (P.speed > 2 && I.touch) { const off = turn(0, P.yaw + Math.PI - this.yaw, 1); if (Math.abs(off) < 2.4) this.yaw += off * (1 - Math.exp(-0.9 * dt)); this.pitch += (0.1 - this.pitch) * (1 - Math.exp(-0.7 * dt)) } }
    this.at.x += (P.view.x - this.at.x) * (1 - Math.exp(-13 * dt)); this.at.z += (P.view.z - this.at.z) * (1 - Math.exp(-13 * dt)); this.at.y += (P.view.y - this.at.y) * (1 - Math.exp(-9 * dt)); this.dist += (want - this.dist) * (1 - Math.exp(-4 * dt))
    const cp = Math.cos(this.pitch); this.dir.set(Math.sin(this.yaw) * cp, Math.sin(this.pitch), Math.cos(this.yaw) * cp); this.look.set(this.at.x, this.at.y + 1.5, this.at.z); if (this.look.distanceTo(P.pos) > 4) { this.at.copy(P.pos); this.look.set(P.pos.x, P.pos.y + 1.5, P.pos.z) }
    // 肩越しのずらしも、壁に当たらない分だけ
    const sx = Math.cos(this.yaw), sz = -Math.sin(this.yaw); this.side.set(sx, 0, sz); this.off += ((P.state === 'beam' ? (port ? 0.75 : 1.25) * P.power : port ? 0 : 0.32) - this.off) * (1 - Math.exp(-6 * dt)); const sh = this.off < 0.02 ? 0 : Math.max(0, g.ph.sweep(this.look, this.side, this.off, 0.24) - 0.02); this.look.x += sx * sh; this.look.z += sz * sh
    const free = Math.max(0.35, g.ph.sweep(this.look, this.dir, this.dist, 0.24) - 0.02); this.d = free < this.d ? free : this.d + (free - this.d) * (1 - Math.exp(-3.5 * dt)); this.cam.position.copy(this.look).addScaledVector(this.dir, this.d); if (this.cam.position.y < 0.22) this.cam.position.y = 0.22
    this.trauma = Math.max(0, this.trauma - dt * 1.7); const q = this.trauma * this.trauma * (g.calm ? 0.35 : 1), n = (k: number) => Math.sin(this.t * 47 * k + k * 9) * Math.sin(this.t * 31 * k)
    this.cam.position.x += n(1) * q * 0.2; this.cam.position.y += n(1.3) * q * 0.2; this.look.y += port ? 0.42 : 0.24; this.cam.lookAt(this.look); this.cam.rotateZ(n(0.8) * q * 0.035)
    const f = (port ? 66 : 58) + (P.state === 'dodge' ? 5 : P.state === 'charge' ? -5 * P.power : P.state === 'beam' ? 7 * P.power : 0) + (c ? 5 : 0); this.cam.fov += (f - this.cam.fov) * (1 - Math.exp(-7 * dt)); this.cam.updateProjectionMatrix()
  }
}
