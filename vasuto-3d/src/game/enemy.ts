import { Color, Vector3 } from 'three'
import type { Mind } from './minds'
import { Rig } from '../actors/rig'
import { YASHA, sample } from '../actors/poses'
import type { Clip } from '../actors/poses'
import { Heart, omoi } from '../actors/omoi'
import { SIGIL, Trail } from '../fx/effects'
import { Sculpt } from '../world/sculpt'
import type { Game } from './game'
import type { Mover } from './physics'
import { turn } from './player'
import type { Spirit } from '../actors/spirit'

type State = 'idle' | 'chase' | 'circle' | 'attack' | 'hurt' | 'stun' | 'die' | 'gone'
/** 技の表。増やすときはここへ足す */
type Move = { clip: Clip; hit: [number, number]; warn: number; reach: number; cone: number; dmg: number; lunge: number }
const MOVES: Move[] = [{ clip: YASHA.sweep, hit: [0.75, 0.9], warn: 0.26, reach: 3.3, cone: 1.25, dmg: 14, lunge: 5 }, { clip: YASHA.smash, hit: [0.93, 1.04], warn: 0.36, reach: 3.7, cone: 0.5, dmg: 22, lunge: 7 }]
let shared: ReturnType<typeof omoi> | null = null, sharedLow: ReturnType<typeof omoi> | null = null
const low = () => { Sculpt.lo = true; const g = omoi(); Sculpt.lo = false; return g }

export class Enemy {
  rig = new Rig((shared ??= omoi()), { scale: 1.22, tint: new Color(), thread: true }); private heart!: Heart; pos = new Vector3(); view = new Vector3(); private was = new Vector3(); private yaw0 = 0; yaw = 0; hp = 104; max = 104; state: State = 'idle'; t = 0; seen = 0; m: Mover; private trail: Trail; private home: Vector3; private clock = Math.random() * 9; private mv = MOVES[0]; private hit = false; private warned = false; private glow = 0; private side = Math.random() < 0.5 ? 1 : -1; private cool = 0; private vy = 0; private kx = 0; private kz = 0; private stunLen = 1.6; private poise = 0; private a = new Vector3(); private pivot = new Vector3(); private b = new Vector3(); private stopWarn: (() => void) | null = null
  constructor(private g: Game, at: Vector3, public mind: Mind, public boss = false) { sharedLow ??= low(); this.home = at.clone(); (this.rig.mesh.material.uniforms.uTint.value as Color).set(mind.tint).multiplyScalar(0.5); this.rig.mesh.material.transparent = true; this.rig.mesh.renderOrder = 12; this.heart = new Heart(g.scene, g.fx.scale); this.max = mind.hp; g.scene.add(this.rig.mesh); this.trail = new Trail(g.scene, true); this.m = g.ph.mover(at, 0.42, 0.6); if (boss) this.rig.root.scale.setScalar(1.55); this.away() }
  /** 思いを一つ、その場所に置く */
  put(at: Vector3, mind: Mind) { this.mind = mind; this.max = mind.hp; this.home.copy(at); (this.rig.mesh.material.uniforms.uTint.value as Color).set(mind.tint).multiplyScalar(0.5); this.reset(); this.seen = 0 }
  /** 章の奥にいる、設定画の姿。まだ読めていなければ、糸の姿のまま戦える */
  body: Spirit | null = null; private kick = 0
  don(s: Spirit | null) { if (this.body !== s) this.body?.dispose(); this.body = s; this.heart.bare = !!s; if (s) { s.mesh.scale.setScalar(1.7); s.u.uDis.value = s.u.uLoose.value = 0; s.play('idle', 0); this.g.scene.add(s.mesh); s.mesh.visible = false } }
  private act(s: Spirit, dt: number, seen: boolean) {
    const u = s.u, st = this.state; s.mesh.visible = seen; s.mesh.position.copy(this.view); s.mesh.rotation.y = this.rig.root.rotation.y; this.kick *= Math.exp(-6 * dt); s.mesh.rotation.x = -this.kick; u.uHit.value = this.glow; { const to = st === 'attack' && this.t < this.mv.hit[0] ? Math.min(1, 0.25 + this.t / this.mv.hit[0]) : 0; u.uPre.value += (to - u.uPre.value) * Math.min(1, dt * (to ? 14 : 5)) }
    if (st === 'die') { const a = Math.min(1.5, s.len('unravel')); if (this.t < a) s.play('unravel', 0.25, 1.1); else { s.play('light', 0.08); u.uDis.value = Math.min(1, (this.t - a) / 1.1) } } else if (st === 'attack') { if (s.now !== 'attack') { s.play('attack', 0.14, 0.8 / this.mv.hit[0], true); s.seek('attack', this.t) } } else if (st === 'chase' || st === 'circle') s.play('move', 0.3); else s.play('idle', 0.25, st === 'stun' ? 0.45 : 1)
    const to = st === 'die' ? 1.3 : st === 'stun' ? 0.9 : (1 - Math.max(0, this.hp / this.max)) * 0.8; u.uLoose.value += (to - u.uLoose.value) * Math.min(1, dt * 2.5); s.update(dt)
  }
  /** 出番が来るまで隠しておく */
  away() { if (this.body) this.don(null); this.set('gone'); this.stopWarn?.(); this.rig.mesh.visible = this.heart.visible = this.trail.mesh.visible = false; this.m.col.setEnabled(false) }
  reset() { this.pos.copy(this.home); this.was.copy(this.home); this.view.copy(this.home); this.yaw0 = 0; this.m.body.setTranslation({ x: this.home.x, y: this.home.y + 1.02, z: this.home.z }, true); this.m.col.setEnabled(true); this.hp = this.max; this.set('idle'); this.yaw = 0; this.seen = 0; this.rig.mesh.visible = true; this.rig.mesh.material.uniforms.uDis.value = 0; this.rig.mesh.material.uniforms.uLoose.value = 0; this.cool = 0; this.kx = this.kz = 0; this.poise = 0; this.angry = this.armor = false; this.stopWarn?.() }
  private set(s: State) { this.state = s; this.t = 0 }
  get alive() { return this.state !== 'die' && this.state !== 'gone' }
  get fighting() { return this.alive && this.state !== 'idle' }
  wake() { if (this.state === 'idle') { this.set('chase'); this.cool = 0.5 + Math.random() * 0.8; this.g.fx.sigil(SIGIL.hit, new Vector3(this.pos.x, this.pos.y + 2.2, this.pos.z), 0.9, 0.6); this.g.snd.play('warn') } }
  step(dt: number) {
    if (this.state === 'gone') return
    const g = this.g, P = g.player; this.yaw0 = this.yaw; if (this.state === 'idle' && Math.hypot(P.pos.x - this.pos.x, P.pos.z - this.pos.z) > 34 && !g.intro) { this.clock += dt; return } this.t += dt; this.clock += dt; this.cool -= dt; this.poise = Math.max(0, this.poise - dt * 0.5); const dx = P.pos.x - this.pos.x, dz = P.pos.z - this.pos.z, d = Math.hypot(dx, dz), face = Math.atan2(dx, dz); let vx = 0, vz = 0, pose, rate = 9; const fwd = (v: number, a = this.yaw) => { vx += Math.sin(a) * v; vz += Math.cos(a) * v }, look = (k: number) => { this.yaw = turn(this.yaw, face, 1 - Math.exp(-k * dt)) }
    if (this.state === 'idle') {
      pose = YASHA.idle(this.clock); const a = Math.abs(turn(0, face - this.yaw, 1)); if (g.playing && P.alive && Math.abs(P.pos.y - this.pos.y) < 3.5 && (d < 5 || (d < 13.5 && a < 1.5)) && this.sees()) { this.seen += dt; look(4); if (this.seen > 0.3) this.wake() } else this.seen = 0
    } else if (this.state === 'chase') {
      look(7); const v = d > 9 ? 5.2 : 3.9; if (d > 2.5) fwd(v, face); pose = d > 3.2 ? YASHA.chase(this.clock) : YASHA.idle(this.clock); if (!P.alive) this.set('idle')
      else if (d < 5 && (this.cool > 0 || !g.token(this))) this.set('circle'); else if (d < 3.1 && this.cool <= 0) this.strike()
    } else if (this.state === 'circle') {
      look(8); fwd(1.7, face + (Math.PI / 2) * this.side); fwd((d - 4) * 1.4, face); pose = YASHA.idle(this.clock * 1.6); rate = 7; if (this.t > 1.6 + (this.side + 1) * 0.3) { this.side *= -1; this.t = 0 } if (d > 7 || (this.cool <= 0 && g.token(this))) this.set('chase')
    } else if (this.state === 'attack') {
      const m = this.mv; pose = sample(m.clip, this.t); rate = 22; if (this.t < m.hit[0] - 0.14) look(6); if (this.t > m.hit[0] - 0.12 && this.t < m.hit[0] + 0.04 && d > 1.5) fwd(m.lunge)
      if (!this.warned && this.t > m.warn) { this.warned = true; this.rig.point('blade', 0, 0.2, 1.6, this.b); g.fx.sigil(SIGIL.hit, this.b, 0.8, 0.34); g.snd.play('warn'); this.stopWarn = g.fx.sigil(SIGIL.warn, new Vector3(this.pos.x, this.pos.y + 0.07, this.pos.z), m.reach, m.hit[0] - m.warn, { flat: true, yaw: this.yaw, v: m.cone, follow: this.pos }) }
      if (!this.hit && this.t > m.hit[0] && this.t < m.hit[1]) { if (d < m.reach && Math.abs(P.pos.y - this.pos.y) < 1.8 && (d < 1 || Math.abs(turn(0, face - this.yaw, 1)) < m.cone)) { const r = P.struck(m.dmg, this); if (r !== 'miss' || P.state === 'dodge') this.hit = true } if (m === MOVES[1] && this.t > m.hit[0] + 0.05) { this.hit = true; const q = new Vector3(this.pos.x + Math.sin(this.yaw) * 2, this.pos.y + 0.08, this.pos.z + Math.cos(this.yaw) * 2); g.fx.sigil(SIGIL.ring, q, 2.4, 0.5, { flat: true }); g.fx.burst(q.x, q.y + 0.1, q.z, 22, 5, [[1.6, 0.8, 0.2], [1.4, 0.1, 0.8]], { up: 2 }); g.cam.shake(0.25) } }
      if (this.state === 'attack' && this.t > m.clip.len) { this.cool = 0.9 + Math.random() * 1.1; this.set('chase') }
    } else if (this.state === 'hurt') { pose = sample(YASHA.hurt, this.t); rate = 28; if (this.t > (this.angry ? 0.2 : 0.42)) { if (this.angry) this.strike(true); else this.set('chase') }
    } else if (this.state === 'stun') { pose = YASHA.stun(this.clock); rate = 14; if (this.t > this.stunLen) this.set('chase')
    } else { pose = sample(YASHA.die, this.t); const u = this.rig.mesh.material.uniforms; u.uDis.value = Math.min(1.05, Math.max(0, this.t - 0.25) * 0.95); if (Math.random() < 0.6) g.fx.burst(this.pos.x, this.pos.y + 0.6 + this.t, this.pos.z, 1, 1.1, [[1.5, 0.5, 0.75], [1.5, 0.8, 0.5]], { kind: 1, size: 0.24, g: -1.6, life: 1.8 }); if (this.t > (this.body ? 3 : 1.4)) { if (this.body) this.don(null); this.set('gone'); this.rig.mesh.visible = false; this.heart.visible = false } }
    this.kx *= Math.exp(-7 * dt); this.kz *= Math.exp(-7 * dt); this.vy = Math.max(-20, this.vy - 24 * dt); if (g.ph.move(this.m, (vx + this.kx) * dt, this.vy * dt, (vz + this.kz) * dt, this.state === 'die')) this.vy = -1; this.rig.pose(pose, rate, dt)
  }
  /** 連撃を受け続けると、ひるまずに押し返してくる（armor）。弾けば崩せる */
  private strike(armor = false) { if (this.body?.now === 'attack') this.body.play('idle', 0.05); this.mv = MOVES[armor ? 0 : Math.random() < 0.62 ? 0 : 1]; this.hit = this.warned = false; this.set('attack'); this.armor = armor; if (armor) { this.t = 0.2; this.poise = 0; this.angry = false } }
  private angry = false; private armor = false
  private sees() { this.a.set(this.pos.x, this.pos.y + 1.5, this.pos.z); this.b.set(this.g.player.pos.x, this.g.player.pos.y + 1.2, this.g.player.pos.z).sub(this.a); const l = this.b.length(); return this.g.ph.sweep(this.a, this.b.normalize(), l, 0.05) > l - 0.4 }
  stun(s: number) { if (!this.alive) return; this.stunLen = s; this.poise = 0; this.angry = this.armor = false; this.stopWarn?.(); this.set('stun') }
  hurt(n: number, heavy: boolean, from: Vector3) {
    if (!this.alive) return; if (this.state === 'idle') this.cool = 0.6; this.hp -= n; this.glow = 1; this.kick = heavy ? 0.34 : 0.16; this.poise += heavy ? 1 : 0.42; const a = Math.atan2(this.pos.x - from.x, this.pos.z - from.z), k = heavy ? 8 : 3.2; this.kx = Math.sin(a) * k; this.kz = Math.cos(a) * k
    if (this.hp <= 0) { this.stopWarn?.(); this.set('die'); this.m.col.setEnabled(false); this.g.fell(this); return }
    // 振り下ろす直前までは、押し返せる。重い一撃なら必ず崩れる
    if (this.state === 'stun') { if (heavy) this.t = Math.max(this.t, this.stunLen - 0.5) } else if (this.armor && this.state === 'attack') return
    else if (heavy || this.state !== 'attack' || (this.t < 0.32 && this.poise > 0.8)) { if (this.poise > 1.5) this.angry = true; this.stopWarn?.(); this.set('hurt'); this.cool = 0.1 + Math.random() * 0.4 }
  }
  settle() { if (this.state === 'gone') return; const p = this.m.body.translation(); this.was.copy(this.pos); this.pos.set(p.x, p.y - 1.02, p.z) }
  sync(dt: number, k = 1) {
    if (this.state === 'gone') return; this.view.lerpVectors(this.was, this.pos, k); const v = this.view, d = Math.hypot(v.x - this.g.player.pos.x, v.z - this.g.player.pos.z), m = this.rig.mesh, seen = d < 62 && this.g.sees(v); m.visible = seen; this.heart.visible = seen
    this.glow = Math.max(0, this.glow - dt * 6); if (this.body) { m.visible = false; this.rig.root.rotation.y = turn(this.yaw0, this.yaw, k); this.act(this.body, dt, seen) } if (!seen) { this.trail.mesh.visible = false; return }
    m.geometry = d > 24 ? sharedLow! : shared!; this.rig.root.position.copy(v); this.rig.root.rotation.y = turn(this.yaw0, this.yaw, k); this.rig.sync(k); this.heart.sync(this.rig, Math.max(0, this.hp / this.max), Math.min(1, this.rig.mesh.material.uniforms.uDis.value), this.clock, this.state === 'attack' || this.angry ? 1 : 0); const u = m.material.uniforms; { const to = this.state === 'die' ? 1.3 : (1 - Math.max(0, this.hp / this.max)) * 0.62; u.uLoose.value += (to - u.uLoose.value) * Math.min(1, dt * 2.5) } const w = this.state === 'chase' ? 0.3 : 0.06; u.uHit.value = this.glow; u.uWind.value.set(-Math.sin(this.yaw) * w, 0.05, -Math.cos(this.yaw) * w); if (d > 24) return
    this.rig.point('blade', 0, 0, 0.95, this.a); this.rig.point('blade', 0, 0.22, 1.74, this.b); this.trail.update(this.a, this.b, this.state === 'attack' && this.t > this.mv.hit[0] - 0.06 && this.t < this.mv.hit[1] + 0.08, dt, this.pivot.set(v.x, v.y + 1.6, v.z))
  }
}
