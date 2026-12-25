import { Matrix4, Vector3 } from 'three'
import type { BufferGeometry } from 'three'
import { Sculpt } from './sculpt'
import type { Paint } from './sculpt'

const DARK: [number, number, number] = [0.045, 0.032, 0.095], INK: [number, number, number] = [0.022, 0.015, 0.05], PLUM: [number, number, number] = [0.11, 0.045, 0.2]
const T = (x: number, y: number, z: number, s = 1, ry = 0, rz = 0, rx = 0) => new Matrix4().makeTranslation(x, y, z).multiply(new Matrix4().makeRotationY(ry)).multiply(new Matrix4().makeRotationZ(rz)).multiply(new Matrix4().makeRotationX(rx)).multiply(new Matrix4().makeScale(s, s, s))
const circle = (r: number, n: number, y = 0, a0 = 0, a1 = Math.PI * 2): [number, number, number][] => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [Math.cos(a) * r, y, Math.sin(a) * r] })

/** 電脳の塔婆：反り屋根を重ねた塔 */
const pagoda = () => {
  const k = new Sculpt(); let y = 0, w = 11
  k.block(14, 1.6, 14, -0.8, { c: DARK }); k.block(12.4, 1, 12.4, 0.8, { c: PLUM, e: [0.3, 0, 0.5], k: 2 }, 8, 0.6); y = 1.8
  for (let i = 0; i < 7; i++) {
    const h = 4.6 - i * 0.28, r = w * 1.62
    k.column([[w, w, y], [w * 0.97, w * 0.97, y + h]], w * 0.12, { c: DARK, e: [0.15, 0.55, 0.7], k: 1, ao: [1, 0.45] }, 44, 5)
    for (let c = 0; c < 4; c++) k.at(T(0, y, 0, 1, (c * Math.PI) / 2), () => { k.move(w * 0.52, 0, 0, () => k.block(0.34, h, w * 0.1, 0, { c: INK, e: [0.2, 1.1, 0] })); k.move(w * 0.5, h * 0.72, 0, () => k.block(0.9, 0.24, w * 0.9, 0, { c: PLUM })) })
    k.roof(r, 1.9, y + h, 1.15, { c: PLUM, e: [0.35, 0.05, 0.1], k: 2, ao: [1.3, 0.6] }, { c: INK, e: i % 2 ? [0.1, 1.7, 0] : [0.1, 0, 1.7] })
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) k.move(a * r * 0.54, y + h + 0.35, b * r * 0.54, () => k.lathe([[0.02, 0], [0.26, -0.3], [0.3, -0.8], [0.12, -1.05], [0.02, -1.1]], 6, { c: INK, e: [0, 0.3, 1.8] }))
    y += h + 1.5; w *= 0.86
  }
  k.lathe([[0.9, y], [0.5, y + 0.8], [0.22, y + 1.4], [0.2, y + 12], [0.02, y + 14]], 8, { c: PLUM, e: [0.4, 0.3, 0.5] })
  for (let i = 0; i < 7; i++) k.tube(circle(1.7 - i * 0.18, 18, y + 2.6 + i * 1.15), 0.11, 4, { c: PLUM, e: [0, 0.2, 1.7] })
  return k.build()
}
/** 自分の縮小を角に抱く、入れ子の摩天楼 */
const megalith = () => {
  const k = new Sculpt()
  const go = (w: number, h: number, d: number) => {
    if (d > 1) { k.column([[w, w, 0], [w, w, h * 0.9], [w * 0.6, w * 0.6, h], [0.01, 0.01, h]], w * 0.16, { c: DARK, e: [0.25, 0.4, 0.75], k: 1 }, w * 9, h * 1.1); k.move(w * 0.505, h * 0.1, 0, () => k.column([[w * 0.03, w * 0.08, 0], [w * 0.03, w * 0.08, h * 0.7]], 0.01, { c: INK, e: [0.2, 1.4, 0] })); return }
    const g: Paint = { c: d % 2 ? DARK : [0.03, 0.03, 0.085], ao: [0.55, 1.1] }
    k.column([[w * 1.08, w * 1.08, 0], [w * 1.08, w * 1.08, h * 0.05], [w, w, h * 0.07]], w * 0.12, { c: PLUM })
    k.column([[w, w, h * 0.07], [w, w, h * 0.72], [w * 0.8, w * 0.8, h * 0.76]], w * 0.16, { ...g, e: [0.25, 0.4, 0.75], k: 1 }, w * 9, h * 1.1)
    k.column([[w * 0.8, w * 0.8, h * 0.76], [w * 0.74, w * 0.74, h * 0.95], [w * 0.5, w * 0.5, h], [0.01, 0.01, h]], w * 0.16, { ...g, e: [0.7, 0.2, 0.7], k: 2 }, 6, 3)
    for (let s = 0; s < 4; s++) k.at(T(0, 0, 0, 1, (s * Math.PI) / 2), () => {
      k.move(w * 0.505, h * 0.1, 0, () => k.block(w * 0.035, h * 0.62, w * 0.05, 0, { c: INK, e: s % 2 ? [0.2, 1.5, 0] : [0.1, 0, 1.6] }))
      if (!d) for (let f = 0; f < 3; f++) k.move(w * 0.52, h * (0.2 + f * 0.19), w * 0.2 * (f - 1), () => k.block(w * 0.14, h * 0.035, w * 0.3, 0, { c: PLUM }))
    })
    if (d < 2) for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { k.move(a * w * 0.52, 0, b * w * 0.52, () => go(w * 0.36, h * (0.5 + 0.07 * a), d + 1)); if (!d) k.move(a * w * 0.3, h * 0.76, b * w * 0.3, () => go(w * 0.24, h * 0.36, d + 1)) }
  }
  go(16, 74, 0); k.lathe([[0.7, 73], [0.24, 76], [0.12, 96], [0.01, 97]], 6, { c: INK, e: [0, 1, 0.3] }); return k.build()
}
/** 貝のようにねじれて育つ塔 */
const spiral = () => {
  const k = new Sculpt(), H = 62, n = 34, m = 40
  const R = (t: number) => (7.4 * Math.pow(1 - t, 0.62) + 0.5) * (1 + 0.1 * Math.sin(t * 26))
  const pt = (t: number, a: number, e = 0) => { const tw = t * 5.2, l = 1 + 0.17 * Math.cos(5 * a), r = R(t) * l + e; return new Vector3(Math.cos(a + tw) * r, t * H - 0.5, Math.sin(a + tw) * r) }
  k.grid(Array.from({ length: n + 1 }, (_, j) => Array.from({ length: m + 1 }, (_, i) => pt(j / n, (i / m) * Math.PI * 2))), { c: [0.075, 0.03, 0.15], e: [0.55, 0.25, 0.45], k: 2, ao: [0.6, 1.4] }, 10, 14)
  for (let l = 0; l < 5; l++) k.tube(Array.from({ length: 49 }, (_, j) => pt(j / 48, (l / 5) * Math.PI * 2, 0.08).toArray() as [number, number, number]), (t) => 0.3 * (1 - t) + 0.07, 5, { c: PLUM, e: l % 2 ? [0, 1.5, 0.1] : [0.1, 0, 1.6] })
  for (let i = 0; i < 9; i++) { const t = 0.08 + i * 0.09, p = pt(t, 0, 0.2); k.at(T(p.x, p.y, p.z, 1, -(t * 5.2)), () => k.lathe([[0.02, -0.5], [0.5, -0.2], [0.66, 0.25], [0.4, 0.62], [0.02, 0.7]], 8, { c: INK, e: [0.2, 0.5, 1.2] })) }
  k.move(0, H - 1, 0, () => { for (let i = 0; i < 8; i++) k.at(T(0, 0, 0, 1, (i / 8) * Math.PI * 2, 0, 0.45), () => k.petal(5.5, 1.1, 0.9, 0.3, { c: PLUM, e: [0.3, 1.1, 0.2], k: 4 })) })
  return k.build()
}
/** 蓮の仏塔。半球と輪と花びらの重なり */
const stupa = () => {
  const k = new Sculpt()
  k.lathe([[9.4, -0.8], [9.6, 0.4], [9, 0.9], [8.2, 1.1], [8, 2.4], [8.3, 2.7], [7, 3]], 28, { c: DARK, e: [0.2, 0.3, 0.3], k: 2 }, 20, 2)
  for (let r = 0; r < 2; r++) for (let i = 0; i < 16; i++) k.at(T(0, 1.6 + r * 1.3, 0, 1, ((i + r * 0.5) / 16) * Math.PI * 2), () => k.at(T(0, 0, 6.5 - r, 1, 0, 0, 0.75 - r * 0.25), () => k.petal(5.4 - r * 0.6, 1.45, 0.6, 0.35, { c: PLUM, e: r ? [0.2, 0.9, 0.1] : [0.6, 0.1, 0.6], k: 4 }, 4, 5)))
  k.lathe([[6.2, 3], [7, 6], [6.6, 9.6], [5, 12.6], [2.6, 14.4], [2.2, 15]], 30, { c: [0.06, 0.03, 0.13], e: [0.35, 0.35, 0.6], k: 2, ao: [0.7, 1.3] }, 14, 5, (a) => 1 + 0.045 * Math.cos(a * 10))
  k.block(5, 2.6, 5, 15, { c: DARK, e: [0, 0.5, 0.9], k: 1 }, 14, 2)
  let y = 17.6; for (let i = 0; i < 11; i++) { const r = 2.7 - i * 0.2; k.lathe([[r * 0.55, y], [r, y + 0.16], [r, y + 0.42], [r * 0.5, y + 0.6], [r * 0.45, y + 1.1]], 16, { c: PLUM, e: i % 2 ? [0, 1, 0] : [0, 0, 1.1] }); y += 1.1 }
  k.lathe([[0.3, y], [0.9, y + 1.2], [0.7, y + 2.4], [0.1, y + 4], [0.02, y + 9]], 12, { c: PLUM, e: [0.4, 0.3, 1.2] }); return k.build()
}
/** 大鳥居。小さな鳥居が笠木の上に入れ子で並ぶ */
export const torii = () => {
  const k = new Sculpt()
  const go = (w: number, h: number, d: number) => {
    const t = w * 0.045
    for (const s of [-1, 1]) {
      k.tube([[s * w * 0.56, 0, 0], [s * w * 0.535, h * 0.45, 0], [s * w * 0.5, h, 0]], (v) => t * (1 - v * 0.14), 10, { c: [0.34, 0.045, 0.06], e: [0, 0.14, 0.12], k: 12 })
      k.move(s * w * 0.56, 0, 0, () => { k.tube(circle(t * 1.4, 14, h * 0.1), 0.035, 4, { c: INK, e: [0, 0, 1.3], k: 10 }); k.lathe([[t * 1.9, -0.4], [t * 1.9, h * 0.03], [t * 1.35, h * 0.055], [t * 1.35, h * 0.1]], 10, { c: [0.06, 0.045, 0.12] }) })
      if (d < 1) { k.tube(circle(t * 1.12, 12, 0).map(([x, , z]) => [x + s * w * 0.541, h * 0.36, z]), 0.05, 4, { c: PLUM, e: [0, 0.2, 1.9] }); k.tube(circle(t * 1.1, 12, 0).map(([x, , z]) => [x + s * w * 0.532, h * 0.55, z]), 0.05, 4, { c: PLUM, e: [0, 1.8, 0.2] }) }
    }
    const beam = (hw: number, y: number, th: number, dp: number, curl: number, o: Paint, bottom: Paint) => {
      const n = 14, at = (u: number, a: number, b: number) => new Vector3(u * hw, y + Math.pow(Math.abs(u), 2.6) * curl + a, b), r = (a: number, b: number) => Array.from({ length: n + 1 }, (_, i) => at((i / n) * 2 - 1, a, b))
      k.grid([r(0, -dp), r(th, -dp * 1.25), r(th * 1.22, 0), r(th, dp * 1.25), r(0, dp)], { flat: true, ...o }, 14, 2); k.grid([r(0, dp), r(0, -dp)], { flat: true, ...bottom })
      for (const u of [-1, 1]) k.grid([[at(u, 0, -dp), at(u, 0, dp)], [at(u, th, -dp * 1.25), at(u, th, dp * 1.25)]], { c: INK, e: [0, 0.5, 1.4] })
    }
    beam(w * 0.72, h * 1.045, h * 0.075, w * 0.055, h * 0.1, { c: [0.07, 0.04, 0.13], e: [0.1, 0.12, 0.1], k: 12 }, { c: INK, e: [0, 1.5, 0.5], k: 10 })
    beam(w * 0.66, h * 0.985, h * 0.055, w * 0.04, h * 0.075, { c: [0.36, 0.05, 0.065] }, { c: INK })
    beam(w * 0.6, h * 0.77, h * 0.055, w * 0.03, 0, { c: [0.34, 0.045, 0.06], e: [0, 0.14, 0.1], k: 12 }, { c: INK, e: [0, 0.4, 1.5], k: 10 })
    if (d < 1) {
      k.move(0, h * 0.83, 0, () => { k.block(w * 0.085, h * 0.15, w * 0.03, 0, { c: INK, e: [0, 1.2, 0.2] }, 1, 1, 0.05); k.at(T(0, h * 0.075, w * 0.017, 1), () => k.grid([[new Vector3(-w * 0.032, -h * 0.06, 0), new Vector3(w * 0.032, -h * 0.06, 0)], [new Vector3(-w * 0.032, h * 0.06, 0), new Vector3(w * 0.032, h * 0.06, 0)]], { c: INK, e: [0, 0.4, 1.3], k: 5 })) })
      // 注連縄と紙垂
      const rope = (u: number): [number, number, number] => [u * w * 0.49, h * (0.72 - 0.1 * (1 - u * u)), w * 0.05]
      for (let s = 0; s < 2; s++) k.tube(Array.from({ length: 41 }, (_, i) => { const u = (i / 40) * 2 - 1, p = rope(u), a = u * 26 + s * Math.PI; return [p[0], p[1] + Math.sin(a) * 0.13, p[2] + Math.cos(a) * 0.13] }), (v) => 0.2 * (0.55 + 0.45 * Math.sin(v * Math.PI)), 5, { c: [0.3, 0.22, 0.42], e: [0.12, 0.08, 0.1] })
      for (const u of [-0.62, -0.22, 0.22, 0.62]) { const p = rope(u); let x = 0, y = 0; for (let j = 0; j < 4; j++) { const s = j % 2 ? -1 : 1, W = 0.34, q = (a: number, b: number) => new Vector3(p[0] + x + a, p[1] - 0.2 + y + b, p[2]); k.grid([[q(-W / 2, 0), q(W / 2, 0)], [q(-W / 2 + s * 0.17, -0.52), q(W / 2 + s * 0.17, -0.52)]], { c: [0.5, 0.42, 0.7], e: [0.2, 0.25, 0.5], w: j * 0.05 }); x += s * 0.17; y -= 0.46 } }
      for (const u of [-0.42, 0, 0.42]) k.move(u * w, h * (1.13 + 0.02 * Math.abs(u)), 0, () => go(w * 0.2, h * 0.24, d + 1))
      for (const u of [-1, 1]) k.move(u * w * 0.64, h * 0.98, 0, () => k.lathe([[0.02, 0.1], [0.05, -0.8], [0.4, -1], [0.55, -1.5], [0.5, -2.1], [0.34, -2.5], [0.04, -2.6]], 12, { c: INK, e: [0.1, 0.9, 0.6], k: 4 }))
    }
  }
  go(19, 13, 0); return k.build()
}
/** 枝が枝を生む、光の珊瑚 */
const coral = (seed: number) => {
  const k = new Sculpt(); let r = seed; const R = () => (r = (r * 16807) % 2147483647) / 2147483647
  const go = (p: Vector3, d: Vector3, len: number, rad: number, n: number) => {
    const pts: [number, number, number][] = [], q = p.clone(), v = d.clone(); for (let i = 0; i <= 4; i++) { pts.push(q.toArray() as [number, number, number]); v.add(new Vector3(R() - 0.5, 0.18, R() - 0.5).multiplyScalar(0.42)).normalize(); q.addScaledVector(v, len / 4) }
    k.tube(pts, (t) => rad * (1 - t * 0.42) * (1 + 0.16 * Math.sin(t * 19)), n > 2 ? 7 : 5, { c: [0.1, 0.03, 0.2], e: n % 2 ? [0.45, 0.4, 0] : [0.45, 0, 0.45], k: n > 2 ? 2 : 0, w: (_, t) => (4 - n + t) * 0.03 })
    if (!n) { k.at(T(q.x, q.y, q.z, 1, R() * 6), () => { k.lathe([[0.02, -0.1], [0.32, 0.1], [0.38, 0.4], [0.2, 0.66], [0.02, 0.72]], 7, { c: INK, e: R() < 0.5 ? [0, 1.6, 0.2] : [0, 0.2, 1.7], w: 0.12 }); for (let i = 0; i < 5; i++) k.at(T(0, 0, 0, 1, i * 1.257, 0, 0.8), () => k.petal(1.15, 0.3, 0.8, 0.2, { c: PLUM, e: [0.3, 0.8, 0.3], k: 4, w: 0.12 }, 2, 3)) }); return }
    const c = n > 2 ? 3 : 2, a0 = R() * 6; for (let i = 0; i < c; i++) { const a = a0 + (i / c) * Math.PI * 2; go(q, v.clone().multiplyScalar(0.9).add(new Vector3(Math.cos(a), 0.25, Math.sin(a)).multiplyScalar(0.75)).normalize(), len * 0.72, rad * 0.58, n - 1) }
  }
  go(new Vector3(0, -0.6, 0), new Vector3(0, 1, 0), 5.6, 0.85, 4); return k.build()
}
/** 巨大な蓮 */
export const lotus = (s: number, rows = 4) => {
  const k = new Sculpt()
  for (let r = 0; r < rows; r++) { const n = 8 + r * 2; for (let i = 0; i < n; i++) k.at(T(0, 0.2 * s, 0, 1, ((i + (r % 2) * 0.5) / n) * Math.PI * 2, 0, 0.22 + r * 0.36), () => k.petal(s * (1.15 + r * 0.16), s * (0.3 + r * 0.035), 0.55 + r * 0.1, 0.35, { c: [0.16, 0.05, 0.24], e: r % 2 ? [0.55, 0.55, 0.1] : [0.05, 1, 0.25], k: 4, w: (_, v) => v * v * 0.02 * s }, 4, 6)) }
  k.lathe([[0.02, 0.1], [0.22, 0.14], [0.28, 0.42], [0.2, 0.5], [0.02, 0.52]].map(([a, b]) => [a * s, b * s] as [number, number]), 12, { c: INK, e: [0, 0.2, 1.8] }); return k.build()
}
/** 空をただよう海月の提灯 */
const jelly = () => {
  const k = new Sculpt()
  k.lathe([[0.02, 2.6], [1.1, 2.4], [2, 1.7], [2.5, 0.7], [2.6, 0], [2.3, -0.25], [1.6, 0.1]], 24, { c: [0.1, 0.05, 0.22], e: [0.45, 0.35, 0.5], k: 4, w: 0.25 }, 3, 1, (a, i) => 1 + (i > 3 ? 0.07 : 0.02) * Math.cos(a * 8))
  k.lathe([[0.02, 1.5], [0.6, 1.2], [0.75, 0.6], [0.4, 0.1], [0.02, 0]], 10, { c: INK, e: [0, 0.4, 2], w: 0.25 })
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, l = 5 + (i % 3) * 2; k.tube(Array.from({ length: 9 }, (_, j) => { const t = j / 8; return [Math.cos(a + t) * (2.1 - t * 0.9), -t * l, Math.sin(a + t) * (2.1 - t * 0.9)] }), (t) => 0.09 * (1 - t) + 0.015, 4, { c: PLUM, e: i % 2 ? [0.1, 1.2, 0] : [0.1, 0, 1.3], w: (_, t) => 0.25 + t * 1.1 }) }
  return k.build()
}
/** 吊り看板 */
const sign = () => {
  const k = new Sculpt(), w = 2.5, h = 9.6
  k.move(0, -h / 2, 0, () => k.block(w + 0.5, h + 0.5, 0.42, -0.25, { c: INK }, 1, 1, 0.14))
  for (const z of [-0.23, 0.23]) { const s = Math.sign(z), q = (x: number, y: number) => new Vector3(x * s, y, z); k.grid([[q(-w / 2, -h / 2), q(w / 2, -h / 2)], [q(-w / 2, h / 2), q(w / 2, h / 2)]], { c: INK, e: [0, 0, 1], k: 3 }) }
  const a = w / 2 + 0.1, b = h / 2 + 0.1; for (const z of [-0.26, 0.26]) k.tube([[-a, -b + 0.3, z], [-a, b, z], [a, b, z], [a, -b, z], [-a + 0.4, -b, z]], 0.07, 5, { c: PLUM, e: [0, 1.7, 0.2] })
  for (const y of [-3, 3]) k.tube([[0, y, 0], [4.6, y, 0]], 0.09, 5, { c: DARK }); k.tube([[4.4, -4.5, 0], [4.4, 4.5, 0]], 0.13, 6, { c: DARK, e: [0.2, 0, 0.3] }); return k.build()
}
/** 浮石。折り重なった結晶 */
const stone = () => { const k = new Sculpt(); for (let i = 0; i < 6; i++) k.at(T(Math.sin(i * 2.4) * 1.1, Math.cos(i * 1.7) * 0.7, Math.cos(i * 2.4) * 1.1, 1 - i * 0.12, i, i * 0.8, i * 0.5), () => k.column([[0.02, 0.02, -2.6], [1.7, 1.2, -0.7], [1.9, 1.5, 0.5], [0.8, 0.6, 2.2], [0.02, 0.02, 2.9]], 0.4, { c: i % 2 ? DARK : PLUM, e: [0.35, 0.2, 0.45], k: 2 }, 3, 3)); return k.build() }
/** くぐる輪 */
export const ringForm = () => {
  const k = new Sculpt(), R = 2.5; const c = (r: number, n: number, z = 0): [number, number, number][] => circle(r, n).map(([x, , y]) => [x, y, z])
  k.tube(c(R, 48), 0.1, 6, { c: PLUM, e: [0, 0.2, 2.2] }); k.tube(c(R * 0.86, 40, 0.1), 0.035, 4, { c: PLUM, e: [0, 1.8, 0.2] })
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; k.at(new Matrix4().makeRotationZ(a), () => k.move(0, R + 0.1, 0, () => { k.petal(0.85, 0.3, 0.35, 0.2, { c: PLUM, e: [0.3, 1.2, 0.2], k: 4 }, 2, 4); k.move(0, 0.1, 0.06, () => k.petal(0.45, 0.14, 0.2, 0.1, { c: PLUM, e: [0, 0, 1.6] }, 2, 3)) })) }
  return k.build()
}
export type Kind = 'pagoda' | 'megalith' | 'spiral' | 'stupa' | 'coral' | 'coral2' | 'lotus' | 'jelly' | 'sign' | 'stone' | 'torii'

const P3 = (x: number, y: number, z: number) => new Vector3(x, y, z)
/** 石灯籠。火袋だけが電子の灯 */
export const lantern = () => {
  const k = new Sculpt(), h = 6
  k.lathe([[0.02, 0], [0.62, 0], [0.62, 0.2], [0.44, 0.3], [0.4, 0.42], [0.2, 0.5], [0.17, 1.1], [0.2, 1.62], [0.42, 1.74], [0.5, 1.92], [0.3, 1.94]], h, { c: [0.11, 0.08, 0.19], flat: true, ao: [0.6, 1.2] })
  k.lathe([[0.27, 1.94], [0.33, 2.2], [0.27, 2.46]], h, { c: INK, e: [0, 0.25, 1.7], flat: true, k: 10 })
  for (let i = 0; i < h; i++) { const a = (i / h) * Math.PI * 2; k.tube([[Math.cos(a) * 0.28, 1.92, Math.sin(a) * 0.28], [Math.cos(a) * 0.345, 2.2, Math.sin(a) * 0.345], [Math.cos(a) * 0.28, 2.48, Math.sin(a) * 0.28]], 0.032, 4, { c: PLUM }) }
  k.lathe([[0.3, 2.46], [0.74, 2.5], [0.78, 2.58], [0.42, 2.74], [0.17, 2.96], [0.14, 3], [0.2, 3.08], [0.12, 3.24], [0.01, 3.36]], h, { c: [0.13, 0.09, 0.22], flat: true, e: [0.25, 0, 0.1], k: 2 }); k.lathe([[0.79, 2.53], [0.79, 2.57]], h, { c: INK, e: [0, 1.2, 0.3], flat: true })
  return k.build()
}
/** 玉垣。四メートルで一組 */
export const fence = () => { const k = new Sculpt(); for (let i = 0; i < 7; i++) k.move(-1.8 + i * 0.6, 0, 0, () => { k.block(0.24, 1.35, 0.24, 0, { c: [0.13, 0.05, 0.2] }, 1, 1, 0.04); k.block(0.25, 0.07, 0.25, 1.12, { c: INK, e: i % 2 ? [0, 0.9, 0.1] : [0, 0.1, 1] }, 1, 1, 0.01) }); for (const y of [0.42, 0.86]) k.block(4, 0.13, 0.13, y, { c: PLUM }, 1, 1, 0.02); k.block(4, 0.18, 0.44, 0, { c: DARK }, 1, 1, 0.04); return k.build() }
/** 結界柱。祝詞の光を刻んだ柱と、浮かぶ輪 */
export const ward = () => {
  const k = new Sculpt(); k.block(2.4, 0.5, 2.4, 0, { c: DARK }); k.block(1.9, 0.4, 1.9, 0.5, { c: PLUM, e: [0, 0.4, 0.4], k: 2 }, 5, 0.4)
  k.column([[1.3, 1.3, 0.9], [1.1, 1.1, 4.5], [0.86, 0.86, 8.6]], 0.24, { c: DARK, e: [0.3, 0.35, 0.5], k: 2, ao: [0.6, 1.2] }, 5, 7); k.column([[0.86, 0.86, 8.6], [1.3, 1.3, 9.1], [0.01, 0.01, 10.8]], 0.24, { c: PLUM, e: [0, 0.3, 0.6], k: 12 }, 4, 2)
  for (let s = 0; s < 4; s++) k.at(T(0, 0, 0, 1, (s * Math.PI) / 2), () => { for (let i = 0; i < 9; i++) k.move(0.6 - i * 0.021, 1.5 + i * 0.74, 0, () => k.block(0.05, 0.1 + 0.36 * ((i * 5) % 3) / 2, 0.24, 0, { c: INK, e: s % 2 ? [0, 0.2, 1.8] : [0, 1.7, 0.1] }, 1, 1, 0.01)) })
  for (const [r, y] of [[1.7, 6.2], [1.35, 7.6]]) { k.tube(circle(r, 32, y), 0.07, 5, { c: PLUM, e: [0, 0.2, 1.2], k: 10 }); for (let i = 0; i < 12; i++) k.at(T(0, y, 0, 1, (i / 12) * Math.PI * 2), () => k.move(r + 0.12, 0, 0, () => k.block(0.16, 0.2, 0.05, -0.1, { c: GOLDC, e: [0, 0.2, 1], k: 10 }, 1, 1, 0.01))) }
  return k.build()
}
const GOLDC: [number, number, number] = [0.42, 0.25, 0.08]
/** 反り橋 */
export const bridge = () => {
  const k = new Sculpt(), L = 11, y = (u: number) => 1.9 * (1 - u * u), n = 26, r = (z: number, o: number) => Array.from({ length: n + 1 }, (_, i) => { const u = (i / n) * 2 - 1; return P3(u * L, y(u) + o, z) })
  k.grid([r(-1.7, 0), r(1.7, 0)], { c: [0.15, 0.05, 0.2], e: [0.2, 0.25, 0], k: 2, flat: true }, 14, 2); for (const s of [-1, 1]) { k.grid([r(s * 1.7, 0), r(s * 1.75, -0.4), r(s * 1.3, -0.5)], { c: PLUM, flat: true }); k.tube(r(s * 1.72, -0.2).map((p) => p.toArray() as [number, number, number]), 0.05, 4, { c: INK, e: [0, 1.6, 0.2] }); k.tube(r(s * 1.6, 1).map((p) => p.toArray() as [number, number, number]), 0.085, 6, { c: [0.2, 0.03, 0.18] }); k.tube(r(s * 1.6, 0.55).map((p) => p.toArray() as [number, number, number]), 0.05, 5, { c: [0.2, 0.03, 0.18] })
    for (let i = 0; i <= 8; i++) { const u = (i / 8) * 2 - 1; k.move(u * L, y(u), s * 1.6, () => { k.block(0.2, 1.16, 0.2, 0, { c: [0.2, 0.03, 0.18] }, 1, 1, 0.03); k.lathe([[0.02, 1.14], [0.13, 1.18], [0.15, 1.32], [0.05, 1.48], [0.01, 1.56]], 8, { c: GOLDC, e: [0, 0.1, 0.6], k: 10 }) }) } }
  return k.build()
}
/** 神殿。大屋根の下に柱を並べ、奥の扉から光がもれる */
export const temple = () => {
  const k = new Sculpt(), W = 27, D = 13, H = 6.4, GOLD = GOLDC
  k.block(W + 3, 0.9, D + 3, 0, { c: DARK, e: [0.2, 0.2, 0.3], k: 2 }, 24, 0.7)
  for (let i = 0; i < 8; i++) for (const z of [-1, 1]) k.move(-W / 2 + 1.2 + (i * (W - 2.4)) / 7, 0.9, z * (D / 2 - 1), () => { k.lathe([[0.62, 0], [0.62, 0.3], [0.42, 0.42], [0.4, H - 0.5], [0.44, H]], 10, { c: [0.19, 0.03, 0.18], ao: [1, 0.5] }); for (const y of [0.9, H - 1.1]) k.lathe([[0.46, y], [0.47, y + 0.22]], 10, { c: GOLD, e: [0, 0.2, 0.7], k: 10 }); for (let b = 0; b < 3; b++) k.block(0.9 + b * 0.55, 0.26, 0.9 + b * 0.55, H + b * 0.3 - 0.1, { c: b % 2 ? GOLD : [0.16, 0.04, 0.2] }, 1, 1, 0.05) })
  k.move(0, 0.9, 0, () => {
    k.block(W - 4.5, H, D - 5, 0, { c: INK }); for (let i = 0; i < 7; i++) { const x = -9 + i * 3, mid = i === 3; k.move(x, 0.3, D / 2 - 2.44, () => { k.grid([[P3(-1.3, 0, 0), P3(1.3, 0, 0)], [P3(-1.3, 5, 0), P3(1.3, 5, 0)]], { c: INK, e: mid ? [0, 0.35, 0.9] : [0, 0.12, 0.42], k: 10, ao: [1.2, 0.7] }); for (let a = 0; a <= 6; a++) k.block(0.07, 5, 0.09, 0, { c: INK }); for (let a = 0; a < 5; a++) { k.move(-1.3 + a * 0.65, 0, 0.05, () => k.block(0.08, 5, 0.1, 0, { c: [0.07, 0.02, 0.1] }, 1, 1, 0.01)) } for (let a = 0; a < 7; a++) k.move(0, a * 0.8, 0.05, () => k.block(2.7, 0.08, 0.1, 0, { c: [0.07, 0.02, 0.1] }, 1, 1, 0.01)) }) }
    k.block(W - 1, 0.7, 0.5, H - 0.9, { c: [0.16, 0.04, 0.2] })
  })
  k.move(0, 0.9 + H - 0.75, D / 2 - 0.7, () => k.block(W - 1, 0.62, 0.42, 0, { c: [0.17, 0.03, 0.2], e: [0.1, 0.3, 0.5], k: 12 }, 40, 0.8))
  k.hall(W + 9, D + 9, 6.4, H + 1.6, 2.1, { c: [0.085, 0.04, 0.17], e: [0.3, 0.1, 0.12], k: 2, ao: [0.8, 1.5] }, { c: GOLD, e: [0, 0.2, 1.3], k: 10 })
  k.move(0, H + 7.3, 0, () => { k.block((W + 9) * 0.63, 0.9, 1.3, 0, { c: [0.14, 0.05, 0.22], e: [0, 0.2, 0.5], k: 12 }, 30, 1); for (let i = 0; i < 7; i++) k.at(T(-8.4 + i * 2.8, 1.15, 0, 1, 0, 0, Math.PI / 2), () => k.lathe([[0.02, -1.5], [0.3, -1.46], [0.38, 0], [0.3, 1.46], [0.02, 1.5]], 10, { c: [0.16, 0.05, 0.22], e: [0, 0.15, 0.2], k: 2 })); for (const s of [-1, 1]) for (const q of [-1, 1]) k.at(T(s * 10.6, 0, 0, 1, 0, 0, q * 0.6), () => { k.block(0.42, 5.4, 0.42, -0.6, { c: [0.16, 0.05, 0.22] }, 1, 1, 0.06); k.move(0, 4.8, 0, () => k.block(0.5, 0.5, 0.5, 0, { c: GOLD, e: [0, 0.3, 1.3], k: 10 }, 1, 1, 0.06)) }) })
  for (let i = 0; i < 6; i++) k.move(-W / 2 - 0.6 + (i * (W + 1.2)) / 5, H + 1, D / 2 + 2.6, () => k.lathe([[0.02, 0.6], [0.04, 0], [0.42, -0.14], [0.56, -0.7], [0.5, -1.3], [0.32, -1.6], [0.03, -1.65]], 12, { c: INK, e: [0, 0.9, 0.5], k: 4, w: 0.05 }))
  return k.build()
}
/** 大曼荼羅のまわりを回る、目盛りの輪 */
export const orbit = (R: number, n: number, gold: boolean) => {
  const k = new Sculpt(), ring = (r: number, z: number) => circle(r, 96).map(([x, , y]) => [x, y, z] as [number, number, number]); k.tube(ring(R, 0), 0.22, 5, { c: PLUM, e: gold ? [0, 0.2, 1.4] : [0.1, 0, 1.5], k: gold ? 10 : 0 }); k.tube(ring(R * 0.955, 0.4), 0.08, 4, { c: PLUM, e: [0, 1.4, 0.1] })
  for (let i = 0; i < n; i++) k.at(new Matrix4().makeRotationZ((i / n) * Math.PI * 2), () => k.move(0, R + 0.4, 0, () => { if (i % 3) k.block(0.24, 1.1, 0.24, 0, { c: INK, e: [0.2, 0.7, 0.4] }, 1, 1, 0.05); else { k.petal(3.4, 0.8, 0.4, 0.2, { c: PLUM, e: gold ? [0, 0.5, 0.9] : [0.4, 0.2, 0.9], k: 4 }); k.move(0, 3.9, 0, () => k.lathe([[0.01, -0.5], [0.3, 0], [0.01, 0.5]], 6, { c: GOLDC, e: [0, 0, 1.6], k: 10 })) } })); return k.build()
}

/** 遠くを歩く人影。形と灯りだけ。近づくと光にほどける */
const folk = (umbrella: boolean) => {
  const k = new Sculpt(), c: [number, number, number] = [0.05, 0.035, 0.12]
  k.lathe([[0.02, 0], [0.27, 0.02], [0.23, 0.45], [0.17, 0.95], [0.21, 1.25], [0.07, 1.4]], 7, { c, w: 0.02 }); k.lathe([[0.02, 1.38], [0.1, 1.45], [0.115, 1.55], [0.08, 1.66], [0.01, 1.69]], 7, { c, w: 0.02 })
  if (umbrella) { k.tube([[0.12, 1.0, 0.05], [0.1, 1.98, 0.02]], 0.012, 3, { c, w: 0.02 }); k.lathe([[0.74, 1.72], [0.44, 1.88], [0.02, 2.0]], 9, { c: [0.2, 0.05, 0.12], e: [0.05, 0.3, 0.1], w: 0.02 }) }
  k.tube([[0.18, 1.0, 0.1], [0.36, 0.92, 0.22]], 0.014, 3, { c, w: 0.02 }); k.lathe([[0.03, 0.52], [0.1, 0.56], [0.12, 0.68], [0.1, 0.8], [0.03, 0.84]].map(([a, b]) => [a, b] as [number, number]), 7, { c, e: [0, 0.2, 2.6], k: 10, w: 0.03 }); return k.build()
}
/** 名前から形を作る。読み込みを分けられるよう、呼ばれるまで作らない */
export const MAKE: Record<string, () => BufferGeometry> = { pagoda, megalith, spiral, stupa, coral: () => coral(77), coral2: () => coral(4242), lotus: () => lotus(5), jelly, sign, stone, torii, lantern, fence, ward, bridge, temple, folk: () => folk(false), folk2: () => folk(true) }
