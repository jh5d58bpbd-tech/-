/** 帰ったあとの、国の景色。怨霊がほどけると、そこで暮らす人の時間が、目に見える形でもどってくる
 *  （物語 完全版「エンディング後の小さな変化」から）。二度めに歩く時は、はじめから在る */
import { Group, Mesh, Vector3 } from 'three'
import { Build, V } from './build'
import type { C3 } from './build'
import type { Game } from './game'
import type { Land } from './land'
import { L, WORLD, paint } from './look'
import { COL } from './parts'
import { petals } from './katana'
const HI: C3 = [1, 0.66, 0.3], KI: C3 = [0.3, 0.17, 0.09], KAMI: C3 = [0.9, 0.86, 0.76]
export const ATO = ['朝食の湯気が、雨あがりの道にのぼっている。', '祭りの棚に、生きている人の名札がならんだ。', '森と機械の、共同市場がひらいた。', '港がひらいて、船の灯が行き来する。', '観測塔に、返事のような光がともる。', '広場に、子どもたちの歌がもどった。', '溶かした武器から生まれた、鉄の鳥が飛んでいる。', '記録庫の前で、みんなが話をしている。', '']
const andon = (b: Build, x: number, z: number, h = 0.5, c: C3 = HI) => b.at(x, 0, z, 0, () => { b.box(0.3, 0.08, 0.3, { c: KI }); b.at(0, 0.08, 0, 0, () => b.box(0.24, h, 0.24, { c: [0.8, 0.6, 0.4], e: [c[0] * 1.3, c[1] * 1.3, c[2] * 1.3] }, 0.94)); b.at(0, 0.08 + h, 0, 0, () => b.box(0.32, 0.06, 0.32, { c: KI })) })
/** 長い台に、物をならべる */
const dai = (b: Build, w: number, f: (i: number) => void, n: number) => { b.at(0, 0.62, 0, 0, () => b.box(w, 0.08, 0.8, { c: KI, k: 2 }, 1, 2)); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.at(x * (w / 2 - 0.12), 0, z * 0.3, 0, () => b.box(0.1, 0.62, 0.1, { c: KI })); for (let i = 0; i < n; i++) b.at(-w / 2 + (w * (i + 0.5)) / n, 0.7, 0, 0, () => f(i)) }
const yane = (b: Build, w: number, c: C3) => { for (const e of [-1, 1]) b.at(e * w / 2, 0, -0.35, 0, () => b.tube([[0, 0, 0], [0, 2.15, 0]], 0.05, { c: KI }, 5)); const n = 7; for (let i = 0; i < n; i++) { const x0 = -w / 2 - 0.15 + ((w + 0.3) * i) / n, x1 = x0 + (w + 0.3) / n, q: C3 = i % 2 ? [0.36, 0.33, 0.28] : [c[0] * 0.5, c[1] * 0.5, c[2] * 0.5]; b.quad(V(x0, 1.72, 0.75), V(x1, 1.72, 0.75), V(x1, 2.2, -0.45), V(x0, 2.2, -0.45), { c: q, k: 7 }); b.tri(V(x0, 1.72, 0.75), V((x0 + x1) / 2, 1.5, 0.78), V(x1, 1.72, 0.75), { c: q, k: 7 }) } }
const wan = (b: Build, c: C3) => b.lathe([[0.06, 0], [0.16, 0.08], [0.18, 0.13], [0.15, 0.12], [0.02, 0.1]], 12, { c })
const fuda = (b: Build, i: number) => b.box(0.15, 0.42 + (i % 3) * 0.05, 0.03, { c: KAMI, k: 2 })
const fune = () => { const b = new Build(); b.box(1.2, 0.5, 3, { c: [0.35, 0.16, 0.12], k: 2 }, 1.18, 2); b.tube([[0, 0.4, 0], [0, 2.9, 0]], 0.06, { c: KI }, 5); b.tri(V(0, 0.9, 0.1), V(0, 2.7, 0), V(0.1, 0.95, 1.3), { c: [0.9, 0.78, 0.6], k: 7 }); b.tri(V(0, 0.9, 0.1), V(0.1, 0.95, 1.3), V(0, 2.7, 0), { c: [0.9, 0.78, 0.6], k: 7 }); andon(b, 0, -1.2, 0.5); return b.geo }
const tori = () => { const b = new Build(), I: C3 = [0.24, 0.26, 0.33], E: C3 = [0.5, 0.22, 0.06]; b.at(0, 0, -0.35, 0, () => b.lathe([[0.02, 0], [0.14, 0.2], [0.11, 0.55], [0.02, 0.85]], 7, { c: I, k: 6 }), 1.5708); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = s * (0.08 + i * 0.24), x1 = s * (0.34 + i * 0.24), y = 0.04 + i * 0.07; b.quad(V(x, y, 0.16 - i * 0.03), V(x1, y + 0.08, 0.12 - i * 0.04), V(x1, y + 0.05, -0.26 - i * 0.02), V(x, y, -0.3), { c: I, e: i === 3 ? E : undefined, k: 6 }); b.quad(V(x, y, -0.3), V(x1, y + 0.05, -0.26 - i * 0.02), V(x1, y + 0.08, 0.12 - i * 0.04), V(x, y, 0.16 - i * 0.03), { c: I, k: 6 }) } return b.geo }
type Ugoku = { m: Mesh; f: (m: Mesh, t: number) => void }
export class Ato {
  g = new Group(); on = false; private u: Ugoku[] = []; private at: Vector3[] = []; private s = 0
  constructor(private G: Game, private D: Land) {}
  /** 景色をともす。早さ 0 なら、はじめから在る */
  hiraku() {
    if (this.on || this.D.id > 7) return; this.on = true; const { D, G } = this, id = D.id, mat = paint(WORLD), put = (x: number, z: number, ry: number, f: (b: Build) => void, solid = 0) => { const b = new Build(); f(b); const m = new Mesh(b.geo, mat); const p = new Vector3(x, 0, z); G.fit(p, 0.5); p.y = G.ground(p.x, p.z); m.position.copy(p); m.rotation.y = ry; m.scale.setScalar(1.22); m.castShadow = true; this.g.add(m); this.at.push(p); if (solid) D.P.hits.push({ x: p.x, z: p.z, w: solid, d: 0.9, ry }); return m }
    // 広場のふちに三つずつ。A と B と、ぬしのいた所
    const miti = D.seeds, fuchi = (c: [number, number, number?], q: number, k: number): [number, number, number] => { let best: [number, number, number] = [c[0] + q, c[1], -1.57], m = -1; for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283 + k, x = c[0] + Math.sin(a) * q, z = c[1] + Math.cos(a) * q, d = Math.min(3.4, ...miti.map(([u, v]) => Math.hypot(u - x, v - z))) + Math.min(1.6, ...D.P.hits.map((h) => Math.hypot(h.x - x, h.z - z) - 1)) + (Math.cos(a) < 0.3 ? 0.4 : 0); if (d > m + 0.05) { m = d; best = [x, z, a + Math.PI] } } return best }
    const spots: [number, number, number][] = [fuchi(D.A, 5.6, 0.2), fuchi(D.B, 4.9, 0.9), fuchi(D.C, 6.2, 0.4)]
    for (const [i, [x, z, y]] of spots.entries()) {
      if (id === 0) put(x, z, y, (b) => { yane(b, 2.6, [0.62, 0.2, 0.16]); dai(b, 2.4, (k) => wan(b, k % 2 ? [0.5, 0.1, 0.08] : [0.1, 0.14, 0.24]), 5); andon(b, 1.7, 0.3) }, 2.6)
      else if (id === 1) put(x, z, y, (b) => { for (const e of [-1.3, 1.3]) b.at(e, 0, 0, 0, () => b.tube([[0, 0, 0], [0, 2, 0]], 0.06, { c: KI }, 6)); for (const h of [1.1, 1.85]) { b.tube([[-1.45, h, 0], [1.45, h, 0]], 0.05, { c: [0.5, 0.1, 0.07] }, 6); for (let k = 0; k < 8; k++) b.at(-1.1 + k * 0.315, h - 0.5, 0.05, 0, () => fuda(b, k + i)) } andon(b, -1.8, 0.2); andon(b, 1.8, 0.2) }, 2.8)
      else if (id === 2) put(x, z, y, (b) => { yane(b, 2.8, [0.16, 0.42, 0.36]); dai(b, 2.6, (k) => { if (k % 3 === 2) andon(b, 0, 0, 0.26, [0.4, 1, 0.9]); else for (let j = 0; j < 3; j++) b.at((j - 1) * 0.13, 0, (j % 2) * 0.16 - 0.06, 0, () => b.lathe([[0.03, 0], [0.035, 0.12], [0.11, 0.13], [0.08, 0.2], [0.01, 0.23]], 9, { c: k % 2 ? [0.7, 0.3, 0.14] : [0.6, 0.5, 0.3] })) }, 6) }, 2.8)
      else if (id === 3) put(x, z, y, (b) => { for (let k = 0; k < 3; k++) b.at((k - 1) * 0.75, 0, (k % 2) * 0.3, k * 0.5, () => b.lathe([[0.26, 0], [0.34, 0.3], [0.3, 0.62], [0.24, 0.62], [0.02, 0.55]], 10, { c: [0.45, 0.3, 0.16], k: 2 })); andon(b, 1.5, 0.1, 0.6); andon(b, -1.5, 0.1, 0.6) }, 2)
      else if (id === 4) put(x, z, y, (b) => { b.lathe([[0.5, 0], [0.4, 0.9], [0.46, 1]], 8, { c: COL.stone, k: 3 }); b.at(0, 1.25, 0, 0.5, () => b.tube([[0, -0.1, -0.5], [0, 0.35, 0.6]], 0.14, { c: [0.45, 0.33, 0.14], k: 6 }, 10, 0.2)); andon(b, 1, 0.3, 0.45, [0.6, 0.8, 1]) }, 1)
      else if (id === 5) put(x, z, y, (b) => { for (let k = 0; k < 5; k++) b.at((k - 2) * 0.62, 0, Math.abs(k - 2) * 0.22, 0, () => b.lathe([[0.2, 0], [0.22, 0.28 + (k % 2) * 0.1], [0.02, 0.3 + (k % 2) * 0.1]], 10, { c: [[0.6, 0.25, 0.2], [0.25, 0.4, 0.6], [0.7, 0.55, 0.25]][k % 3] as C3 })); andon(b, 1.9, 0.4); andon(b, -1.9, 0.4) })
      else if (id === 6) put(x, z, y, (b) => { b.box(1.1, 0.6, 0.7, { c: [0.2, 0.2, 0.24], k: 6 }, 0.9, 1); b.at(0, 0.6, 0, 0, () => b.box(1.3, 0.16, 0.5, { c: [0.3, 0.3, 0.36], k: 6 }, 0.9)); for (let k = 0; k < 4; k++) b.at(-1.3 - k * 0.12, 0, 0.1 * k, 0, () => b.tube([[0, 0, 0], [0.3, 1.2, -0.2]], 0.035, { c: [0.35, 0.37, 0.45], k: 6 }, 5)); andon(b, 1.3, 0.2, 0.55) }, 1.6)
      else put(x, z, y, (b) => { for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.283; b.at(Math.sin(a) * 1.25, 0, Math.cos(a) * 1.25, a, () => b.box(0.55, 0.1, 0.55, { c: [[0.5, 0.16, 0.16], [0.2, 0.24, 0.45], [0.55, 0.42, 0.2]][k % 3] as C3, k: 7 }, 0.9)) } andon(b, 0, 0, 0.6); for (let k = 0; k < 3; k++) b.at(0.55, k * 0.09, 0.4, k * 0.3, () => b.box(0.4, 0.08, 0.3, { c: [[0.4, 0.15, 0.15], [0.16, 0.2, 0.4], [0.35, 0.3, 0.2]][k] as C3 })) })
    }
    for (const p of this.at) D.P.lm.add(p.x, p.z, 7.5, id === 4 ? [0.35, 0.45, 0.8] : [0.6, 0.35, 0.14]); D.P.lm.bake(L.uOn.value as Float32Array)
    if (id === 3) { const g = fune(); for (let i = 0; i < 5; i++) { const m = new Mesh(g, mat), R = 27 + i * 3, v = (i % 2 ? 1 : -1) * 0.035; this.g.add(m); this.u.push({ m, f: (o, t) => { const a = i * 1.3 + t * v; o.position.set(Math.sin(a) * R, -0.95 + Math.sin(t * 1.2 + i) * 0.1, -26 + Math.cos(a) * (R + 22)); o.rotation.set(0, a + (v > 0 ? 1.57 : -1.57), Math.sin(t * 0.9 + i) * 0.06); o.visible = D.inside(o.position.x, o.position.z) < -2 } }) } }
    if (id === 6) { const g = tori(); for (let i = 0; i < 9; i++) { const m = new Mesh(g, mat); m.scale.setScalar(1.2 + (i % 3) * 0.25); this.g.add(m); this.u.push({ m, f: (o, t) => { const a = t * (0.34 + (i % 4) * 0.03) + i * 0.7, q = G.me.pos, R = 5 + (i % 3) * 2.2; o.position.set(q.x + Math.sin(a) * R, q.y + 3.2 + Math.sin(t * 1.1 + i) * 0.7 + (i % 3) * 0.5, q.z - 2 + Math.cos(a) * R * 0.8); o.rotation.set(0, a + 1.57, 0.35 + Math.sin(t * 6 + i) * 0.28, 'YXZ') } }) } }
    G.view.scene.add(this.g)
  }
  step(dt: number) {
    if (!this.on) return; const G = this.G, t = G.time, id = this.D.id, me = G.me.pos; for (const q of this.u) q.f(q.m, t); this.s += dt; if (this.s < 0.14) return; this.s = 0
    for (const p of this.at) { if (p.distanceTo(me) > 22) continue; const r = () => Math.random() - 0.5; if (id === 0) G.dots.add(p.x + r() * 2, p.y + 0.95, p.z + r() * 0.4, r() * 0.2, 0.55, 0, 0.55, [0.4, 0.38, 0.38], 2, -0.02); else if (id === 5) G.dots.add(p.x + r() * 2.6, p.y + 0.5, p.z + r(), r() * 0.5, 0.8, 0, 0.3, ([[1, 0.7, 0.4], [0.5, 0.8, 1], [1, 0.6, 0.75]] as C3[])[Math.floor(t * 3) % 3], 2.4, -0.03); else if (id === 4) G.dots.add(p.x, p.y + 1.7, p.z, r() * 0.3, 3, 0, 0.5, [0.7, 0.85, 1], 1.8); else if (id === 1 && Math.random() < 0.3) petals.burst(new Vector3(p.x + r() * 3, p.y + 2, p.z + r() * 2), 1, 0.6, 0, 0.09, 3.4); else if (Math.random() < 0.5) G.dots.add(p.x + r() * 1.6, p.y + 0.6, p.z + r() * 1.2, 0, 0.45, 0, 0.24, HI, 1.8) }
  }
  drop() { this.g.removeFromParent(); this.g.traverse((o) => (o as Mesh).geometry?.dispose()) }
}
