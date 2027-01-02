/** 舞台。決まり（tatakai.ts）の今を読んで、人・国・光・音にする。ここから決まりを書きかえない */
import { Group, Vector3 } from 'three'
import { sound } from '@hito/core/audio'
import { noiseTexture } from '@hito/world/noise'
import { U } from '@hito/world/material'
import type { Pose } from '@hito/actors/rig'
import type { Clip } from '@hito/actors/poses'
import { LOOK, Walker, sample } from '@tomori/being'
import { petals } from '@tomori/katana'
import { makeLand } from '@tomori/land'
import { makeTown } from '@tomori/town'
import { SKIN } from '@tomori/place'
import type { Place } from '@tomori/place'
import { L } from '@tomori/look'
import { View } from '@tomori/view'
import { KATA } from './kata.ts'
import { Hikari } from './hikari.ts'
import { waza } from './tatakai.ts'
import type { Ba, Hito } from './tatakai.ts'
/** 戦う場所。国の番号（-1 は街）と、まん中の位置。手前に物がなく、足もとが平らな所を測って決めた（動かす時は、画面で確かめる） */
export const BASHO: { name: string; land: number; at: [number, number] }[] = [{ name: 'ネムラの街', land: -1, at: [0, 6] }, { name: 'ツキシロ', land: 1, at: [-1.6, -48] }, { name: 'ミドリネ', land: 2, at: [0, 1] }, { name: 'アカネ', land: 3, at: [-5, -4] }, { name: 'ホシナ', land: 4, at: [12.2, -66] }, { name: 'シジマ', land: 5, at: [0, -1] }, { name: 'クロガネ', land: 6, at: [-1, -1] }, { name: 'カゲロウ', land: 7, at: [-4, -3] }]
const tobu = (vy: number): Pose => { const k = Math.max(-1, Math.min(1, vy / 120)); return { legL: [-52, 0, 6], shinL: [74, 0, 0], legR: [-14, 0, -8], shinR: [58, 0, 0], spine: [10, -8, 0], armR: [-20 - 30 * k, 0, -38], foreR: [-40, 0, 0], armL: [-20 - 30 * k, 0, 38], foreL: [-40, 0, 0], hair: [-20 * k, 0, 0], skirt: [-14 * k, 0, 0] } }
const NAGE: Clip = { len: 0.6, keys: [[0, { spine: [8, -20, 0], armR: [-50, 0, -20], foreR: [-50, 0, 0], armL: [-50, 0, 20], foreL: [-50, 0, 0], legL: [-20, 0, 6], shinL: [30, 0, 0] }], [0.14, { spine: [16, 0, 0], armR: [-86, 0, 6], foreR: [-14, 0, 0], armL: [-86, 0, -6], foreL: [-14, 0, 0], legL: [-34, 0, 6], shinL: [30, 0, 0], legR: [22, 0, -6] }], [0.6, { spine: [4, 20, 0], armR: [-30, 0, -20], foreR: [-40, 0, 0], armL: [-30, 0, 20], foreL: [-40, 0, 0] }]] }
export class Butai {
  v: View; w: Walker[] = []; hi: Hikari; private places = new Map<number, Place>(); private now: Place | null = null; at = new Vector3(); private time = 0; private yure = 0; private cam = new Vector3(0, 1.4, 9); private look = new Vector3(0, 1, 0); private was: [number, number] = [-1, -1]; private tk = 0
  constructor(cv: HTMLCanvasElement) { L.uNz.value = noiseTexture(); this.v = new View(cv); this.hi = new Hikari(this.v.scene); this.v.scene.add(petals.m, new Group()); LOOK.tatakai = true; LOOK.cute = 1 }
  basho(i: number) { const B = BASHO[i]; let p = this.places.get(i), a = B.at; if (!p) { p = B.land < 0 ? (makeTown() as Place) : makeLand(B.land).P; p.skin ??= SKIN; this.places.set(i, p); this.v.scene.add(p.root) } this.now?.show(false); this.now = p; p.show(true); this.at.set(a[0], p.h(a[0], a[1]), a[1]); this.v.shade(p.cx, p.cz, B.land < 0 ? 42 : 74, p.skin); this.cam.set(a[0], this.at.y + 1.6, a[1] + 9); this.look.set(a[0], this.at.y + 1, a[1]) }
  async hito(a: number, b: number) { const k: [number, number] = [a, b]; for (const i of [0, 1]) { if (this.was[i] === k[i]) continue; const o = this.w[i]; if (o) this.v.scene.remove(o.rig.mesh, o.sh); const id = KATA[k[i]].id, w = new Walker(id, false, 1, id === 'aya' ? 'sword' : id === 'mayoi' ? 'spiral' : 'wave'); w.tojiru = true; this.w[i] = w; this.v.scene.add(w.rig.mesh, w.sh) } this.was = k; await Promise.all(this.w.map((w) => w.ready)) }
  /** 地面の高さ。足もとは、その場の地面に合わせる */
  private yuka(x: number) { return this.now ? this.now.h(x, this.at.z) : 0 }
  private sugata(h: Hito, w: Walker): Pose | null {
    const m = w.moves, t = h.t / 60; if (h.jo === 'tatsu' || h.jo === 'aruku') return null
    const q = waza(h); if (q) { const c = h.te === 'nage' ? NAGE : q.karada === 'manto' ? m.manto : m.hit[q.karada % m.hit.length], hit = c.keys[Math.min(1, c.keys.length - 1)][0], f = h.jo === 'tobu' ? h.t - h.toke : h.t, de = h.jo === 'tobu' ? 5 : q.de, all = h.jo === 'tobu' ? 24 : q.de + q.ataru + q.modoru; if (h.te === 'ougi' && !w.sword && KATA[h.k].id !== 'machi' && f <= q.de + q.ataru) return f < q.de ? m.charge(t, f / q.de) : m.beam(t); return sample(c, f <= de ? (f / de) * hit : hit + ((f - de) / (all - de)) * (c.len - hit)) }
    if (h.jo === 'tobu') return tobu(h.vy); if (h.jo === 'mamoru') return m.guard(this.time, 1); if (h.jo === 'hirumu') return sample(m.hurt, t); if (h.jo === 'taore') return sample(m.fall, t); if (h.jo === 'okiru') return sample(m.fall, Math.max(0, m.fall.len * (1 - h.t / 20))); if (h.jo === 'suwaru') return sample(m.fall, 9); return null
  }
  /** 起きたことを、光と音に */
  koto(b: Ba) { for (const e of b.koto) { const x = this.at.x + e.x / 1000, y = this.at.y + e.y / 1000, z = this.at.z + 0.35, h = e.who >= 0 ? b.h[e.who] : null, c = KATA[(e.t === 'ataru' || e.t === 'nage' ? b.h[1 - e.who] : h)?.k ?? 0].iro, big = e.te === 'ougi' ? 1.3 : e.te === 'kyou' || e.te === 'waza' ? 1.15 : 0.8
    if (e.t === 'ataru' || e.t === 'nage') { this.hi.dasu(1, c, x, y + 0.1, z, 0.75 * big, 0.24); this.hi.dasu(0, c, x, y + 0.1, z, 0.9 * big, 0.3); this.yure = Math.max(this.yure, big * 0.5); sound.play(big > 1 ? 'heavy' : 'hit'); petals.burst(new Vector3(x, y - 0.5, this.at.z), Math.round(4 * big), 2.2, 0, 0.06) }
    if (e.t === 'mamoru' || e.t === 'taeru') { this.hi.dasu(6, [0.8, 0.9, 1], x, y + 0.1, z, 0.7, 0.22, e.who >= 0 && h!.muki < 0 ? -1 : 1); sound.play('guard') }
    if (e.t === 'furu') { const w = waza(h!), m = h!.muki; sound.play('swing'); if (e.te === 'ougi' && ['aya', 'machi'].includes(KATA[h!.k].id)) { this.hi.dasu(2, c, x + m * 0.7, y, z, 1.25, 0.3, m); this.yure = 0.6; sound.play('swirl') } else if (e.te === 'ougi') { this.hi.dasu(5, c, x + (m * w!.nagasa) / 2000 + m * 0.4, y, z, 0.62, w!.ataru / 60 + 0.16, m, w!.nagasa / 1240); this.yure = 0.7; sound.play('beam') } else if (!w?.tobi && e.te !== 'nage') this.hi.dasu(2, c, x + m * 0.55, y, z, (w?.nagasa ?? 1000) / 1000 * 0.72, 0.2, m) }
    if (e.t === 'ougi') { this.hi.dasu(0, [1, 0.9, 0.6], x, y, z, 1.25, 0.42); sound.play('special') }
    if (e.t === 'kimari') sound.play('clear') } }
  /** tobi は、時が止まっていない時だけ進む絵の時間 */
  draw(b: Ba | null, dt: number) {
    this.time += dt; L.uT.value = this.time; U.uTime.value = this.time; const stop = b && b.tome > 0, d = stop ? dt * 0.06 : dt
    this.w.forEach((w, i) => { const h = b?.h[i], m = h ? h.muki : i ? -1 : 1, X = this.at.x + (h ? h.x / 1000 : i ? 1.25 : -1.25); w.pos.set(X, this.yuka(X) + (h ? h.y : 0) / 1000, this.at.z); w.yaw = m * (Math.PI / 2 - (h && h.jo === 'waza' ? 0.22 : 0.5)); w.watch = this.w[1 - i] ? new Vector3(this.w[1 - i].pos.x, this.w[1 - i].pos.y + 1.3, this.at.z) : null; w.v = h && h.jo === 'aruku' ? Math.abs(h.vx) * 0.06 : 0; w.act = h ? this.sugata(h, w) : null; w.rate = 20; if (w.sword && h && h.jo === 'waza' && h.te !== 'nage') w.draw(0, 0.9); w.step(stop ? d : dt) })
    // 飛んでいる波と、床の結び目
    if (b) { this.tk += dt; if (this.tk > 0.045) { this.tk = 0; for (const t of b.tama) { const c = KATA[b.h[t.who].k].iro, x = this.at.x + t.x / 1000; if (t.kind === 'nami') this.hi.dasu(3, c, x, this.at.y + 1, this.at.z + 0.2, 0.46, 0.05 * 1.4, Math.sign(t.v)); else this.hi.dasu(4, c, x, this.yuka(x) + 0.3, this.at.z + 0.2, t.t > t.wait ? 0.55 : 0.3, 0.05 * 1.4) } } }
    this.hi.step(d); petals.step(d); this.yure = Math.max(0, this.yure - dt * 3)
    const V = this.v, c = V.cam, [p, q] = this.w, mid = p && q ? (p.pos.x + q.pos.x) / 2 : this.at.x, gap = p && q ? Math.abs(p.pos.x - q.pos.x) : 2, hi = p && q ? Math.max(0, p.pos.y - this.yuka(p.pos.x), q.pos.y - this.yuka(q.pos.x)) : 0, half = Math.tan((c.fov * Math.PI) / 360), need = Math.max(b ? 2.9 / (2 * half) : 3.4 / (2 * half), (gap + 2.6) / (2 * half * c.aspect)), k = 1 - Math.exp(-7 * dt)
    this.look.lerp(new Vector3(mid, this.at.y + 1.02 + hi * 0.22 + (V.port ? need * 0.03 : 0), this.at.z), k); this.cam.lerp(new Vector3(mid, this.at.y + 1.5 + need * 0.055 + hi * 0.2, this.at.z + need), k); const s = this.yure * 0.06, T = this.time; c.position.set(this.cam.x + Math.sin(T * 63) * s, this.cam.y + Math.sin(T * 71) * s, this.cam.z); c.lookAt(this.look); (L.uMan.value as Vector3).copy(this.look).setY(0); V.at.copy(this.look); V.draw(dt)
  }
}
