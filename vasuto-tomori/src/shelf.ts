import { Group, Mesh, Vector3 } from 'three'
import { Build, V } from './build'
import type { C3 } from './build'
import { WORLD, paint } from './look'
import { COL, gear } from './parts'
import type { Place } from './place'
import { CLOCK } from './town'

/** 時計塔の下に並ぶ、旅で受けとったもの。並びは章の順（歯車、鈴、絵、編み紐、星図、楽譜、鉄の小鳥、名前の束） */
const PAPER: C3 = [0.72, 0.66, 0.55], G: C3 = [1.2, 0.72, 0.28]
const MADE: ((b: Build) => void)[] = [
  (b) => gear({ b } as unknown as Place, 0, 0.42, 0, 0.32, 0, 1.5708, 0.1),
  (b) => { b.at(0, 0.14, 0, 0, () => b.lathe([[0.02, 0], [0.24, 0.08], [0.26, 0.22], [0.12, 0.4], [0.04, 0.5]], 12, { c: [0.6, 0.42, 0.12], k: 6 }, 1, true)); b.tube([[0, 0.6, 0], [0.12, 0.72, 0], [0, 0.82, 0], [-0.12, 0.72, 0], [0, 0.6, 0]], 0.03, { c: [0.6, 0.1, 0.1] }, 4) },
  (b) => b.at(0, 0.1, 0, 0, () => { b.box(0.72, 0.56, 0.06, { c: COL.wood, k: 2 }); b.quad(V(-0.3, 0.06, 0.05), V(0.3, 0.06, 0.05), V(0.3, 0.5, 0.05), V(-0.3, 0.5, 0.05), { c: [0.36, 0.5, 0.45] }); for (let i = 0; i < 4; i++) b.at(-0.2 + i * 0.12, 0.1, 0.05, 0, () => b.box(0.06, 0.2, 0.02, { c: ([[0.8, 0.8, 0.85], [0.3, 0.2, 0.5], [0.7, 0.3, 0.2], [0.2, 0.3, 0.5]] as C3[])[i] })) }, -0.25),
  (b) => { for (let k = 0; k < 3; k++) b.tube(Array.from({ length: 25 }, (_, i) => { const q = (i / 24) * 6.2832; return [Math.cos(q) * 0.24, 0.36 + Math.sin(q) * 0.24, Math.sin(q * 6 + k * 2.1) * 0.05] as [number, number, number] }), 0.035, { c: ([[0.75, 0.25, 0.5], [0.15, 0.5, 0.65], [0.85, 0.5, 0.12]] as C3[])[k] }, 5) },
  (b) => b.at(0, 0.12, 0, 0, () => { b.quad(V(-0.4, 0, 0.1), V(0.4, 0, 0.1), V(0.4, 0.52, -0.12), V(-0.4, 0.52, -0.12), { c: [0.07, 0.09, 0.26] }); for (const [x, y] of [[-0.25, 0.4], [-0.1, 0.2], [0.08, 0.36], [0.22, 0.14], [0.3, 0.42]]) b.at(x, y, 0.12 - y * 0.4, 0, () => b.box(0.045, 0.045, 0.03, { c: [0.6, 0.7, 1], e: [0.9, 1.2, 1.8] })) }),
  (b) => b.at(0, 0.12, 0, 0, () => { for (const e of [-1, 1]) { b.quad(V(e < 0 ? -0.4 : 0.02, 0, 0.12), V(e < 0 ? -0.02 : 0.4, 0, 0.12), V(e < 0 ? -0.02 : 0.4, 0.5, -0.08), V(e < 0 ? -0.4 : 0.02, 0.5, -0.08), { c: PAPER }); if (e < 0) for (let i = 0; i < 4; i++) b.at(-0.21, 0.08 + i * 0.11, 0.1 - i * 0.044, 0, () => b.box(0.3, 0.012, 0.012, { c: [0.1, 0.08, 0.12] })) } }),
  (b) => b.at(0, 0.36, 0, 0.5, () => { b.tube([[-0.26, 0.02, 0], [0, -0.02, 0], [0.2, 0.1, 0], [0.34, 0.09, 0]], 0.09, { c: COL.iron, k: 6 }, 7, 0.02); for (const e of [-1, 1]) b.quad(V(-0.12, 0.04, e * 0.05), V(0.12, 0.05, e * 0.05), V(0, 0.32, e * 0.42), V(-0.2, 0.3, e * 0.4), { c: COL.iron, k: 6 }); b.tube([[0, -0.36, 0], [0, 0, 0]], 0.02, { c: COL.dark }, 4) }),
  (b) => { for (let i = 0; i < 7; i++) b.at(0, 0.1 + i * 0.05, 0, i * 0.35, () => b.box(0.42, 0.035, 0.3, { c: PAPER })); b.at(0, 0.1, 0, 0.3, () => b.box(0.08, 0.38, 0.34, { c: [0.45, 0.08, 0.08] })) },
]
export class Shelf {
  g = new Group(); private m: Mesh[] = []
  constructor() { const mat = paint(WORLD, { veil: false }); MADE.forEach((f, i) => { const b = new Build(), a = 0.35 + (i - 3.5) * 0.36, r = 3.1, p = new Vector3(CLOCK[0] + Math.sin(a) * r, 0.02, CLOCK[1] + Math.cos(a) * r); b.box(0.62, 0.34, 0.5, { c: COL.stone, k: 3 }, 0.9, 2); b.at(0, 0.34, 0, 0, () => f(b)); b.at(0.24, 0.34, 0.16, 0, () => b.lathe([[0.02, 0], [0.07, 0.07], [0.02, 0.18]], 6, { c: [0.4, 0.25, 0.1], e: G })); const m = new Mesh(b.geo, mat); m.castShadow = true; m.position.copy(p); m.rotation.y = a; m.visible = false; this.m.push(m); this.g.add(m) }) }
  show(on: boolean[]) { this.m.forEach((m, i) => { m.visible = !!on[i] }) }
}
