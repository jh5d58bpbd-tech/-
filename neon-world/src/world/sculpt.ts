import { BufferGeometry, Float32BufferAttribute, Matrix4, Vector3 } from 'three'

/** uv:絵の置き場所（左、下、幅、高さ） c:地の色 c2:先端の色 e:差し色3つの発光量 k:模様番号（+10で三つ目が金色） w:風で揺れる量 b:骨の番号（2本目へは bw(v) でなじませる） */
export type Paint = { c?: [number, number, number]; c2?: [number, number, number]; e?: [number, number, number]; k?: number; w?: number | ((u: number, v: number) => number); b?: [number, number?]; bw?: (v: number, u?: number) => number; uv?: [number, number, number, number]; flat?: boolean; ao?: [number, number] }
type V3 = [number, number, number]
const v3 = (a: V3) => new Vector3(...a)

/** 形をつくる道具。すべての造形はここから生まれる */
export class Sculpt {
  /** 真のあいだは、同じ形を粗い目で作る（遠景と映り込み用） */
  static lo = false
  private pos: number[] = []; private nor: number[] = []; private col: number[] = []; private emi: number[] = []
  private uv: number[] = []; private sway: number[] = []; private bone: number[] = []; private idx: number[] = []; private m = new Matrix4()

  at(m: Matrix4, f: () => void) { const o = this.m; this.m = o.clone().multiply(m); f(); this.m = o; return this }
  move(x: number, y: number, z: number, f: () => void) { return this.at(new Matrix4().makeTranslation(x, y, z), f) }
  get triangles() { return this.idx.length / 3 }

  private vert(p: Vector3, n: Vector3, U: number, V: number, su: number, sv: number, o: Paint) {
    const u = U / su, v = V / sv
    const ao = o.ao ? o.ao[0] + (o.ao[1] - o.ao[0]) * v : 1, c = o.c ?? [0.05, 0.04, 0.09], e = o.e ?? [0, 0, 0], h = o.c2 ?? c, z = (i: number) => (c[i] + (h[i] - c[i]) * v * v) * ao
    this.pos.push(p.x, p.y, p.z); this.nor.push(n.x, n.y, n.z); this.col.push(z(0), z(1), z(2))
    this.emi.push(e[0], e[1], e[2], o.k ?? 0); if (o.uv) this.uv.push(o.uv[0] + u * o.uv[2], o.uv[1] + v * o.uv[3]); else this.uv.push(U, V); this.sway.push(typeof o.w === 'function' ? o.w(u, v) : o.w ?? 0)
    const b = o.b ?? [0]; this.bone.push(b[0], b[1] ?? b[0], b[1] === undefined ? 0 : o.bw ? o.bw(v, u) : v)
    return this.pos.length / 3 - 1
  }
  /** 点の格子を面にする。rows[v][u] */
  grid(rows: Vector3[][], o: Paint = {}, su = 1, sv = 1) {
    const H0 = rows.length - 1, W0 = rows[0].length - 1; let ui = rows[0].map((_, i) => i), vi = rows.map((_, i) => i)
    if (Sculpt.lo) {
      const lo = new Vector3(1e9, 1e9, 1e9), hi = lo.clone().negate(); for (const r of rows) for (const p of r) { lo.min(p); hi.max(p) } if (lo.distanceTo(hi) < 0.42) return this
      const thin = (n: number, a: number[], m: number) => { const k = Math.max(1, Math.round(n / m)); return a.filter((i) => i % k === 0 || i === n).filter((i, j, q) => i === n || j === q.length - 1 || n - i >= k * 0.5) }; ui = thin(W0, ui, W0 > 11 ? 8 : 5); vi = thin(H0, vi, H0 > 14 ? 9 : 4); rows = vi.map((v) => ui.map((u) => rows[v][u]))
    }
    const R = rows.map((r) => r.map((p) => p.clone().applyMatrix4(this.m))), h = R.length, w = R[0].length
    const a = new Vector3(), b = new Vector3()
    const nrm = (p: Vector3, q: Vector3, r: Vector3, s: Vector3) => { a.subVectors(r, p); b.subVectors(s, q); return new Vector3().crossVectors(a, b) }
    if (o.flat) {
      for (let v = 0; v < h - 1; v++) for (let u = 0; u < w - 1; u++) {
        const q = [R[v][u], R[v][u + 1], R[v + 1][u + 1], R[v + 1][u]], n = nrm(q[0], q[1], q[2], q[3])
        if (n.lengthSq() < 1e-12) continue
        n.normalize(); const t = [[u, v], [u + 1, v], [u + 1, v + 1], [u, v + 1]]
        const i = q.map((p, j) => this.vert(p, n, (ui[t[j][0]] / W0) * su, (vi[t[j][1]] / H0) * sv, su, sv, o)); this.idx.push(i[0], i[1], i[2], i[0], i[2], i[3])
      }
      return this
    }
    const ns = R.map((r) => r.map(() => new Vector3()))
    for (let v = 0; v < h - 1; v++) for (let u = 0; u < w - 1; u++) { const n = nrm(R[v][u], R[v][u + 1], R[v + 1][u + 1], R[v + 1][u]); ns[v][u].add(n); ns[v][u + 1].add(n); ns[v + 1][u].add(n); ns[v + 1][u + 1].add(n) }
    for (let v = 0; v < h; v++) if (R[v][0].distanceToSquared(R[v][w - 1]) < 1e-8) { ns[v][0].add(ns[v][w - 1]); ns[v][w - 1].copy(ns[v][0]) }
    const base = this.pos.length / 3
    for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) this.vert(R[v][u], ns[v][u].lengthSq() ? ns[v][u].normalize() : new Vector3(0, 1, 0), (ui[u] / W0) * su, (vi[v] / H0) * sv, su, sv, o)
    for (let v = 0; v < h - 1; v++) for (let u = 0; u < w - 1; u++) { const i = base + v * w + u; this.idx.push(i, i + 1, i + w + 1, i, i + w + 1, i + w) }
    return this
  }
  /** 回転体。[半径, 高さ] の列 */
  lathe(p: [number, number][], n: number, o: Paint = {}, su = 1, sv = 1, lobe: (a: number, i: number) => number = () => 1) {
    return this.grid(p.map(([r, y], i) => Array.from({ length: n + 1 }, (_, j) => { const a = (j / n) * Math.PI * 2, k = r * lobe(a, i); return new Vector3(Math.cos(a) * k, y, Math.sin(a) * k) })), o, su, sv)
  }
  /** 角を落とした柱。段ごとの [幅, 奥行, 高さ, ひねり] */
  column(p: [number, number, number, number?][], cut: number, o: Paint = {}, su = 1, sv = 1) {
    return this.grid(p.map(([w, d, y, t = 0]) => {
      const x = w / 2, z = d / 2, c = Math.min(cut, x * 0.6, z * 0.6), q: [number, number][] = Sculpt.lo ? [[x, -z], [x, z], [-x, z], [-x, -z], [x, -z]] : [[x - c, -z], [x, -z + c], [x, z - c], [x - c, z], [-x + c, z], [-x, z - c], [-x, -z + c], [-x + c, -z], [x - c, -z]]
      return q.map(([a, b]) => new Vector3(a * Math.cos(t) - b * Math.sin(t), y, a * Math.sin(t) + b * Math.cos(t)))
    }), { flat: true, ...o }, su, sv)
  }
  block(w: number, h: number, d: number, y: number, o: Paint = {}, su = 1, sv = 1, cut = 0.12) {
    if (Sculpt.lo) return Math.max(w, h, d) < 0.42 ? this : this.column([[w, d, y], [w, d, y + h], [0.001, 0.001, y + h]], 0, o, su, sv)
    const c = Math.min(cut, h * 0.3, w * 0.2, d * 0.2)
    this.column([[w - 2 * c, d - 2 * c, y], [w, d, y + c]], c, { ...o, e: undefined, k: 0 })
    this.column([[w, d, y + c], [w, d, y + h - c]], c, o, su, sv)
    this.column([[w, d, y + h - c], [w - 2 * c, d - 2 * c, y + h], [0.001, 0.001, y + h]], c, { ...o, e: undefined, k: 0 })
    return this
  }
  /** 線に沿った管 */
  tube(pts: V3[], r: number | ((t: number) => number), n: number, o: Paint = {}) {
    if (Sculpt.lo) n = 3
    const P = pts.map(v3), T = P.map((_, i) => new Vector3().subVectors(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)]).normalize())
    let side = Math.abs(T[0].y) > 0.9 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0)
    const rows = P.map((p, i) => {
      side = side.clone().addScaledVector(T[i], -side.dot(T[i])).normalize(); const up = new Vector3().crossVectors(T[i], side), k = typeof r === 'number' ? r : r(i / (P.length - 1))
      return Array.from({ length: n + 1 }, (_, j) => { const a = (j / n) * Math.PI * 2; return p.clone().addScaledVector(side, Math.cos(a) * k).addScaledVector(up, Math.sin(a) * k) })
    })
    return this.grid(rows, o)
  }
  /** 花びら。根元が原点、+y へ伸びて +z へ反る */
  petal(len: number, wid: number, curl: number, cup: number, o: Paint = {}, nu = 4, nv = 6) {
    return this.grid(Array.from({ length: nv + 1 }, (_, j) => {
      const v = j / nv, w = wid * Math.pow(Math.sin(Math.PI * Math.min(0.999, 0.12 + v * 0.88)), 0.8) * (v > 0.99 ? 0.02 : 1), b = v * v * curl
      return Array.from({ length: nu + 1 }, (_, i) => { const u = (i / nu) * 2 - 1; return new Vector3(u * w, len * (Math.sin(b + 1e-4) / (b + 1e-4)) * v, len * (1 - Math.cos(b)) * v / (b + 0.4) + cup * u * u * w) })
    }), o)
  }
  /** 寄せ棟の大屋根。棟を長くとり、軒の四隅を持ち上げる */
  hall(w: number, d: number, h: number, y: number, curl: number, o: Paint = {}, trim: Paint = {}) {
    const S = 12, prof: [number, number][] = [[0, 1], [0.14, 0.72], [0.34, 0.42], [0.62, 0.17], [0.84, 0.05], [1, 0]]
    const ring = (k: number, yy: number, lift: number) => { const hw = (w * (0.62 + 0.38 * k)) / 2, hd = (d * (0.04 + 0.96 * k)) / 2, r: Vector3[] = []; for (let s = 0; s < 4; s++) for (let i = 0; i < S; i++) { const t = (i / S) * 2 - 1, a = Math.pow(Math.abs(t), 4) * lift, q = [[t, -1], [1, t], [-t, 1], [-1, -t]][s]; r.push(new Vector3(q[0] * (hw + a * 0.7), y + yy * h + a * curl, q[1] * (hd + a * 0.7))) } r.push(r[0].clone()); return r }
    this.grid(prof.map(([k, t]) => ring(k, t, k * k)), { flat: true, ...o }, 48, 6)
    const a = ring(1, 0, 1), b = a.map((p) => p.clone().add(new Vector3(0, -h * 0.07, 0)))
    this.grid([a, b], { flat: true, ...trim }); return this.grid([b, ring(0.55, -0.1, 0.1)], { flat: true, c: [0.03, 0.02, 0.05] })
  }
  /** 反りのある屋根 */
  roof(w: number, h: number, y: number, curl: number, o: Paint = {}, trim: Paint = {}) {
    const S = 6, prof: [number, number][] = [[0.3, 1], [0.5, 0.46], [0.76, 0.14], [1, 0]]
    const ring = (k: number, yy: number, lift: number) => { const r: Vector3[] = []; for (let s = 0; s < 4; s++) for (let i = 0; i < S; i++) { const t = (i / S) * 2 - 1, a = Math.pow(Math.abs(t), 3), e = k * (1 + 0.1 * a * lift), q = [[t, -1], [1, t], [-t, 1], [-1, -t]][s]; r.push(new Vector3(q[0] * e * w / 2, y + yy * h + a * lift * curl, q[1] * e * w / 2)) } r.push(r[0].clone()); return r }
    this.grid(prof.map(([k, t]) => ring(k, t, k * k)), { flat: true, ...o }, 24, 3)
    const a = ring(1, 0, 1), b = a.map((p) => p.clone().add(new Vector3(0, -h * 0.09, 0)))
    this.grid([a, b], { flat: true, ...trim })
    return this.grid([b, ring(0.42, -0.12, 0.1)], { flat: true, c: [0.03, 0.02, 0.05] })
  }
  build() {
    const g = new BufferGeometry(), f = (n: string, a: number[], k: number) => g.setAttribute(n, new Float32BufferAttribute(a, k))
    f('position', this.pos, 3); f('normal', this.nor, 3); f('aC', this.col, 3); f('aE', this.emi, 4); f('uv', this.uv, 2); f('aW', this.sway, 1); f('aB', this.bone, 3); g.setIndex(this.idx)
    return g
  }
}
