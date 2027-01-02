import { BufferGeometry, Float32BufferAttribute, Matrix4, Vector3 } from 'three'
export type C3 = [number, number, number]
/** k は塗りの種類、g は家の番号（灯りが戻ると明るくなる）、e は自ら光る色 */
export type Ink = { c?: C3; k?: number; g?: number; e?: C3 }
const V = (x: number, y: number, z: number) => new Vector3(x, y, z)
export const rng = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647
/** 三角形を積んでいく箱。形は全部ここで作る */
export class Build {
  p: number[] = []; n: number[] = []; c: number[] = []; g: number[] = []; u: number[] = []; m = new Matrix4(); private st: Matrix4[] = []
  at(x: number, y: number, z: number, ry: number, f: () => void, rx = 0, rz = 0) { this.st.push(this.m.clone()); this.m.multiply(new Matrix4().makeTranslation(x, y, z)).multiply(new Matrix4().makeRotationY(ry)); if (rx) this.m.multiply(new Matrix4().makeRotationX(rx)); if (rz) this.m.multiply(new Matrix4().makeRotationZ(rz)); f(); this.m = this.st.pop()! }
  tri(a: Vector3, b: Vector3, c: Vector3, i: Ink, ua = [0, 0], ub = [1, 0], uc = [1, 1], ns?: Vector3[]) {
    const A = [a, b, c].map((v) => v.clone().applyMatrix4(this.m)), f = V(0, 0, 0).crossVectors(A[1].clone().sub(A[0]), A[2].clone().sub(A[0])).normalize(), q = i.c ?? [0.3, 0.3, 0.3], e = i.e ?? [0, 0, 0], k = (i.k ?? 0) + (i.g ?? 0) * 16
    A.forEach((v, j) => { this.p.push(v.x, v.y, v.z); const w = ns ? ns[j].clone().transformDirection(this.m) : f; this.n.push(w.x, w.y, w.z); this.c.push(...q); this.g.push(...e, k); const t = [ua, ub, uc][j]; this.u.push(t[0], t[1]) })
  }
  quad(a: Vector3, b: Vector3, c: Vector3, d: Vector3, i: Ink, uw = 1, uh = 1, ns?: Vector3[]) { this.tri(a, b, c, i, [0, 0], [uw, 0], [uw, uh], ns && [ns[0], ns[1], ns[2]]); this.tri(a, c, d, i, [0, 0], [uw, uh], [0, uh], ns && [ns[0], ns[2], ns[3]]) }
  /** 底の中央が原点の箱。t は上のすぼまり。d1 は板や石のこまかさ */
  box(w: number, h: number, d: number, i: Ink, t = 1, s = 0) { const a = w / 2, b = d / 2, A = a * t, B = b * t, q = s || 1, P = [V(-a, 0, b), V(a, 0, b), V(a, 0, -b), V(-a, 0, -b)], T = [V(-A, h, B), V(A, h, B), V(A, h, -B), V(-A, h, -B)]; for (let j = 0; j < 4; j++) { const l = j % 2 ? d : w; this.quad(P[j], P[(j + 1) % 4], T[(j + 1) % 4], T[j], i, l * q, h * q) } this.quad(T[0], T[1], T[2], T[3], i, w * q, d * q) }
  /** 縦の輪を重ねた形。pts は半径と高さ */
  lathe(pts: [number, number][], n: number, i: Ink, s = 1, smooth = false) { for (let r = 0; r < pts.length - 1; r++) for (let j = 0; j < n; j++) { const f = (q: number, h: number, e: number) => V(Math.sin((e / n) * 6.2832) * q, h, Math.cos((e / n) * 6.2832) * q), [r0, h0] = pts[r], [r1, h1] = pts[r + 1], m = Math.max(r0, r1), l = Math.hypot(r1 - r0, h1 - h0), a = f(r0, h0, j), b = f(r0, h0, j + 1), c = f(r1, h1, j + 1), d = f(r1, h1, j), ns = smooth ? [j, j + 1, j + 1, j].map((e) => f(h1 - h0 || 0.01, r0 - r1, e).normalize()) : undefined; if (ns && h1 < h0) ns.forEach((v) => v.setY(Math.abs(v.y))); const uu = (6.2832 * m * s) / n; const pu = this.u.length; this.quad(a, b, c, d, i, uu, l * s, ns); for (let e = pu; e < this.u.length; e += 2) this.u[e] += j * uu } }
  tube(ps: [number, number, number][], r: number, i: Ink, n = 5, r1 = r) { const P = ps.map((p) => V(...p)), rings = P.map((p, j) => { const d = (P[j + 1] ?? p).clone().sub(P[j - 1] ?? p).normalize(), a = Math.abs(d.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0), x = V(0, 0, 0).crossVectors(a, d).normalize(), y = V(0, 0, 0).crossVectors(d, x), q = r + (r1 - r) * (j / (P.length - 1)); return Array.from({ length: n }, (_, e) => { const t = (e / n) * 6.2832; return p.clone().addScaledVector(x, Math.cos(t) * q).addScaledVector(y, Math.sin(t) * q) }) }); let l = 0; for (let j = 0; j < rings.length - 1; j++) { for (let e = 0; e < n; e++) { const q = this.u.length; this.quad(rings[j][e], rings[j][(e + 1) % n], rings[j + 1][(e + 1) % n], rings[j + 1][e], i, 1, P[j].distanceTo(P[j + 1])); if (i.k === 15) for (let c = q; c < this.u.length; c += 2) { this.u[c] += e; this.u[c + 1] += l } } l += P[j].distanceTo(P[j + 1]) } }
  get geo() { const g = new BufferGeometry(), f = (k: string, a: number[], n: number) => g.setAttribute(k, new Float32BufferAttribute(a, n)); f('position', this.p, 3); f('normal', this.n, 3); f('color', this.c, 3); f('aG', this.g, 4); f('uv', this.u, 2); return g }
}
export { V }

/** 草木の札。カメラの向きは変わらないので、はじめから見下ろしの角度へ向けて置く */
export type Leaf = 0 | 1 | 2 | 3
export class Leaves {
  b = new Build(); private r = rng(77)
  /** 絵の番号 a：0 葉のかたまり 1 草 2 花 3 しだれ */
  card(a: Leaf, x: number, y: number, z: number, s: number, c: C3, o: { tilt?: number; n?: Vector3; roll?: number; sway?: number; h?: number } = {}) {
    const t = o.tilt ?? 0.75, ro = o.roll ?? 0, X = V(Math.cos(ro), Math.sin(ro) * Math.cos(t), -Math.sin(ro) * Math.sin(t)), Y = V(-Math.sin(ro), Math.cos(ro) * Math.cos(t), -Math.cos(ro) * Math.sin(t)), h = (o.h ?? 1) * s, P = V(x, y, z), p = (i: number, j: number) => P.clone().addScaledVector(X, i * s * 0.5).addScaledVector(Y, j * h * 0.5), n = o.n ?? V(0, 1, 0.2).normalize(), f = this.r() < 0.5 ? 1 : -1, at = this.b.u.length
    this.b.quad(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), { c, e: [o.sway ?? 0.03, this.r() * 6, a === 1 || a === 2 ? 1 : 0] }, 1, 1, [n, n, n, n]); const u = this.b.u; for (let i = at; i < u.length; i += 2) { const q = f > 0 ? u[i] : 1 - u[i]; u[i] = (a + 0.01 + q * 0.98) / 4 }
  }
  /** まるい木の冠 */
  crown(x: number, y: number, z: number, R: number, H: number, c: C3, n: number, r: () => number, o: { hue?: number; size?: number; hang?: boolean } = {}) {
    for (let i = 0; i < n; i++) { const a = i * 2.39996, v = 1 - ((i + 0.5) / n) * 1.55, q = Math.sqrt(Math.max(0, 1 - v * v * 0.8)), l = 0.72 + r() * 0.34, d = V(Math.cos(a) * q, v, Math.sin(a) * q), s = (o.size ?? 0.62) * R * (0.8 + r() * 0.5), k = (0.62 + 0.5 * Math.max(0, v) + r() * 0.24), h = (r() - 0.5) * (o.hue ?? 0.12); this.card(0, x + d.x * R * l, y + v * H * l, z + d.z * R * l, s, [c[0] * k * (1 + h), c[1] * k, c[2] * k * (1 - h)], { n: V(d.x, d.y + 0.35, d.z).normalize(), roll: r() * 6.28, sway: 0.03 }) }
    if (o.hang) for (let i = 0; i < n * 0.7; i++) { const a = r() * 6.28, q = R * (0.5 + r() * 0.6), k = 0.75 + r() * 0.5; this.card(3, x + Math.cos(a) * q, y - H * 0.35, z + Math.sin(a) * q, R * 0.62, c.map((v) => v * k) as C3, { n: V(Math.cos(a), 0.4, Math.sin(a)).normalize(), sway: 0.09, h: 2.6, tilt: 0.45 }) }
  }
}
