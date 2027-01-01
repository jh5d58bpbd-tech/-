// 小物。設定画の小物を、体とは別の立体で作る。寸法は設定画の目盛り（横の中心500、高さ0〜1200、奥行き）で書く
import { Matrix4, Mesh, Vector3 } from 'three'
import type { BufferGeometry, ShaderMaterial } from 'three'
import { B } from '@hito/actors/rig'
import type { Rig } from '@hito/actors/rig'
import { Build, V, rng } from './build'
import type { C3, Ink } from './build'
import { lac } from './katana'

const U = 1.72 / 1200
type Bone = keyof typeof B
type P3 = [number, number, number]
/** 一つの小物。bone について動く。when は 1 戦いの時だけ、-1 ふだんだけ */
type Item = { bone: Bone; geo: () => BufferGeometry; when?: 1 | -1 }
/** 設定画の目盛りの上に、形を積む。f の中の原点は (x,y,z)、上が +y、前が +z、左手がわが +x */
const on = (cz: number, x: number, y: number, z: number, f: (b: Build) => void, rx = 0, ry = 0, rz = 0) => () => { const b = new Build(); b.m.makeTranslation((x - 500) * U, (1200 - y) * U, (cz - z) * U).multiply(new Matrix4().makeRotationY(ry)).multiply(new Matrix4().makeRotationX(rx)).multiply(new Matrix4().makeRotationZ(rz)).multiply(new Matrix4().makeScale(U, U, U)); f(b); return b.geo }
const ball = (b: Build, x: number, y: number, z: number, rx: number, ry: number, rz: number, i: Ink, n = 12, m = 8, rim?: (u: number, v: number) => Ink | null) => { const P = (j: number, k: number) => { const a = (j / n) * 6.2832, e = (k / m) * Math.PI - Math.PI / 2; return V(Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a)) }, S = (v: Vector3) => V(x + v.x * rx, y + v.y * ry, z + v.z * rz), N = (v: Vector3) => V(v.x / rx, v.y / ry, v.z / rz).normalize(); for (let j = 0; j < n; j++) for (let k = 0; k < m; k++) { const q = [P(j, k), P(j + 1, k), P(j + 1, k + 1), P(j, k + 1)]; b.quad(S(q[0]), S(q[1]), S(q[2]), S(q[3]), rim?.(j / n, (k + 0.5) / m) ?? i, 1, 1, q.map(N)) } }
const ring = (b: Build, R: number, r: number, i: Ink, n = 24, m = 6, sx = 1, sy = 1) => { const p: P3[] = []; for (let k = 0; k <= n; k++) { const a = (k / n) * 6.2832; p.push([Math.cos(a) * R * sx, Math.sin(a) * R * sy, 0]) } b.tube(p, r, i, m) }
/** 葉。根もとが原点、先が +y */
const leaf = (b: Build, l: number, w: number, c: C3, e: C3 = [0, 0, 0]) => { const n = 6, R = (k: number, s: number) => { const t = k / n; return V(s * w * Math.sin(Math.PI * Math.pow(t, 0.8)), l * t, l * 0.28 * t * t + Math.abs(s) * w * 0.25) }; for (let k = 0; k < n; k++) for (const s of [-1, 1]) { const q: C3 = s > 0 ? c : [c[0] * 0.78, c[1] * 0.82, c[2] * 0.78]; b.quad(R(k, 0), R(k, s), R(k + 1, s), R(k + 1, 0), { c: q, e, k: 0.25 }) } }

const KURO: C3 = [0.05, 0.085, 0.11], MIDORI: C3 = [0.07, 0.17, 0.19], KINARI: C3 = [0.78, 0.75, 0.66], DOU: C3 = [0.42, 0.29, 0.14], KAWA: C3 = [0.2, 0.11, 0.06], TETSU: C3 = [0.17, 0.17, 0.195], GIN: C3 = [0.42, 0.45, 0.52], KIN: C3 = [0.72, 0.5, 0.18], BENI: C3 = [0.52, 0.035, 0.06]

// ── リノ：ドローン
const drone = (b: Build) => {
  // 生成りの胴。上は殻、下は青緑の台
  ball(b, 0, 0, 0, 33, 15, 27, { c: KINARI, k: 0.55 }, 20, 10, (_, v) => (v < 0.44 ? { c: MIDORI, k: 0.6 } : v < 0.52 ? { c: [0.72, 0.62, 0.1], k: 0.5 } : null))
  for (const s of [-1, 1]) b.tube([[s * 12, 13, -19], [s * 13.5, 15.5, 0], [s * 12, 13, 19]], 0.9, { c: [0.36, 0.34, 0.3], k: 0.2 }, 5)
  // 前の目と、左右の灯り
  b.at(0, 1, 26, 0, () => { b.at(0, 0, 0, 0, () => { b.lathe([[10.5, -3], [11, 2], [8.6, 4]], 20, { c: KURO, k: 1 }, 1, true); b.lathe([[8.6, 3.4], [6, 5], [0.1, 6]], 20, { c: [0.1, 0.4, 0.46], e: [0.16, 0.75, 0.85], k: 1 }, 1, true) }, Math.PI / 2); ball(b, -2.6, 2.8, 5.4, 1.7, 1.7, 0.8, { c: [1, 1, 1], e: [0.8, 0.9, 0.9] }, 8, 5) })
  for (const s of [-1, 1]) ball(b, s * 32, 1, 5, 2.6, 2.6, 4, { c: [0.3, 0.8, 0.8], e: [0.2, 0.7, 0.75] }, 8, 5)
  // 腕と羽。前へ二本、後ろへ二本
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * 55, z = sz * 38; b.tube([[sx * 20, 2, sz * 15], [sx * 38, 7, sz * 27], [x, 5, z]], 4.2, { c: MIDORI, k: 0.7 }, 8, 3); b.tube([[sx * 24, 6, sz * 17], [sx * 38, 11.4, sz * 27]], 1, { c: DOU, k: 0.8 }, 5)
    b.at(x, -3, z, 0, () => { b.lathe([[4, 0], [6, 2], [6, 11], [4.4, 13], [1.8, 16], [0.1, 17]], 12, { c: KURO, k: 0.9 }, 1, true); ring0(b, 6.3, 8, KIN) })
    for (const q of [0, 1]) { const a = 0.5 + sx * 0.5 + sz * 0.3 + q * Math.PI; b.at(x, 12.4, z, a, () => { const n = 7, W = (t: number) => 5.2 * Math.pow(Math.sin(Math.PI * (0.12 + 0.86 * t)), 0.6); for (let k = 0; k < n; k++) { const t0 = k / n, t1 = (k + 1) / n, c: C3 = k > 5 ? [0.72, 0.62, 0.1] : KURO, A = (t: number, s: number) => V(3 + t * 25, s * 1.1, s * W(t)); b.quad(A(t0, 1), A(t1, 1), A(t1, -1), A(t0, -1), { c, k: 0.6 }) } }) }
  }
  // にぎり。手の中を通る
  b.tube([[-14, 12, 0], [-17, 26, 0], [-9, 37, 0], [9, 37, 0], [17, 26, 0], [14, 12, 0]], 3.6, { c: KURO, k: 0.6 }, 8); b.tube([[-8, 37, 0], [8, 37, 0]], 4.6, { c: KAWA, k: 0.25 }, 8)
  // 脚
  for (const s of [-1, 1]) b.tube([[s * 17, -9, 15], [s * 23, -22, 17], [s * 23, -22, -17], [s * 17, -9, -15]], 1.7, { c: MIDORI, k: 0.6 }, 6)
}
const ring0 = (b: Build, r: number, y: number, c: C3) => b.at(0, y, 0, 0, () => ring(b, r, 0.7, { c, k: 1 }, 14, 4), Math.PI / 2)
// 腕時計。革の帯と、古い真ちゅうの枠
const tokei = (b: Build) => {
  const rx = 21.5, rz = 19, N = 26, w = 6.5; for (let k = 0; k < N; k++) { const A = (q: number, y: number, o: number) => { const a = (q / N) * 6.2832; return V(Math.cos(a) * (rx + o), y, Math.sin(a) * (rz + o)) }, n = (q: number) => { const a = (q / N) * 6.2832; return V(Math.cos(a), 0, Math.sin(a)) }, c: C3 = k % 4 === 0 ? [0.27, 0.16, 0.085] : KAWA; b.quad(A(k, w, 1.6), A(k + 1, w, 1.6), A(k + 1, -w, 1.6), A(k, -w, 1.6), { c, k: 0.3 }, 1, 1, [n(k), n(k + 1), n(k + 1), n(k)]); for (const s of [1, -1]) b.quad(A(k, s * w, 0), A(k + 1, s * w, 0), A(k + 1, s * w, 1.6), A(k, s * w, 1.6), { c: [0.12, 0.065, 0.035], k: 0.1 }) }
  b.at(rx + 1, 0, 3, 0.16, () => b.at(0, 0, 0, 0, () => {
    b.lathe([[13, -1], [15.5, 0.5], [15.8, 4], [14.2, 6], [12.4, 5.2]], 28, { c: DOU, k: 1 }, 1, true); b.lathe([[12.4, 4.6], [0.1, 4.8]], 28, { c: [0.86, 0.82, 0.68], e: [0.05, 0.05, 0.03], k: 0.3 })
    for (let k = 0; k < 12; k++) b.at(0, 0, 0, (k / 12) * 6.2832, () => b.tube([[0, 5.1, k % 3 ? 10.2 : 8.8], [0, 5.1, 11.6]], k % 3 ? 0.35 : 0.65, { c: [0.16, 0.1, 0.06] }, 4)); for (let k = 0; k < 20; k++) b.at(0, 0, 0, (k / 20) * 6.2832, () => ball(b, 0, 3, 15.7, 1, 1.5, 0.8, { c: [0.52, 0.38, 0.2], k: 1 }, 5, 4))
    for (const [a, l, r] of [[0.9, 6.4, 0.8], [-0.7, 9.4, 0.55]]) b.at(0, 0, 0, a, () => b.tube([[0, 5.5, -1.5], [0, 5.5, l]], r, { c: [0.1, 0.07, 0.05] }, 4, r * 0.5)); ball(b, 0, 5.6, 0, 1.3, 0.8, 1.3, { c: KIN, k: 1 }, 8, 4)
    b.at(0, 2.6, 0, 0, () => b.tube([[0, 0, -15], [0, 0, -19]], 2, { c: DOU, k: 1 }, 8))
  }, 0, -Math.PI / 2))
}
// ── エナ：筆。黒に近い藍の軸、銀の口金、墨をふくんだ穂
const fude = (b: Build) => {
  b.lathe([[0.3, -108], [1.6, -98], [4.4, -84], [6.6, -72], [6.4, -62], [5, -55]], 14, { c: [0.72, 0.7, 0.68], k: 0.15 }, 1, true); b.lathe([[0.35, -108.6], [1.8, -98], [4.3, -87], [2, -86]], 14, { c: [0.06, 0.06, 0.11], k: 0.4 }, 1, true)
  for (let k = 0; k < 12; k++) { const a = (k / 12) * 6.2832; b.tube([[Math.cos(a) * 5.2, -56, Math.sin(a) * 5.2], [Math.cos(a) * 6.8, -71, Math.sin(a) * 6.8], [Math.cos(a) * 4.3, -86, Math.sin(a) * 4.3]], 0.45, { c: k % 2 ? [0.5, 0.48, 0.5] : [0.84, 0.82, 0.78] }, 4) }
  b.lathe([[5, -56], [5.6, -54], [5.4, -44], [4, -42]], 14, { c: GIN, k: 1 }, 1, true); b.lathe([[4, -43], [3.5, -20], [3.2, 60], [3, 104], [2.2, 108]], 14, { c: [0.045, 0.05, 0.115], k: 1 }, 1, true); for (const y of [-38, 92, 98]) ring0(b, 3.9, y, KIN)
  b.tube([[0, 107, 0], [5, 113, 0], [0, 119, 0], [-5, 113, 0], [0, 107, 0]], 0.8, { c: [0.3, 0.32, 0.56] }, 5)
}
// 紙束。うすい紙を、少しずつずらして重ね、藍のひもで結ぶ。書かれているのは、読めない筆のあと
const kami = (b: Build) => {
  const r = rng(41), n = 17; for (let i = 0; i < n; i++) { const t = i / (n - 1), w = 46 + r() * 20, h = 150 + r() * 46, a = (t - 0.5) * 0.62 + (r() - 0.5) * 0.1, k = 0.86 + r() * 0.16, c: C3 = [0.90 * k, 0.80 * k, 0.65 * k]; b.at((t - 0.5) * 16, -72, (i - n / 2) * -1.9, (r() - 0.5) * 0.16, () => {
    const m = 6, J = Array.from({ length: m + 1 }, () => r() - 0.5), bow = (q: number) => Math.sin(q * 2.6) * (3 + 5 * Math.abs(t - 0.5)) * (t < 0.5 ? 1 : -1), P = (x: number, q: number) => V(x * w * 0.5 * (1 + J[Math.round(q * m)] * 0.05), q * h + (q > 0.99 ? Math.sin(x * 5 + i) * 3.2 : 0), bow(q) + 0.05 * x * x * w + (q > 0.8 ? x * (J[0] * 6) : 0)); for (let j = 0; j < m; j++) { const e = (q: number) => 1 - 0.14 * q; b.quad(P(-1, j / m), P(1, j / m), P(1, (j + 1) / m), P(-1, (j + 1) / m), { c: c.map((v) => v * e(j / m)) as C3, k: 0.05 }) }
    for (const s of [-1, 1]) b.tube(Array.from({ length: m + 1 }, (_, j) => { const p = P(s, j / m); return [p.x, p.y, p.z] as P3 }), 0.45, { c: [0.42, 0.35, 0.28] }, 4); { const p = P(-1, 1), q = P(1, 1); b.tube([[p.x, p.y, p.z], [q.x, q.y, q.z]], 0.45, { c: [0.42, 0.35, 0.28] }, 4) }
    if (i === 0 || i === n - 1) for (let l = 0; l < 5; l++) { const x = -0.66 + l * 0.33, q0 = 0.52, q1 = 0.60 + r() * 0.32, s = i ? -0.5 : 0.5; for (let d = 0; d < 7; d++) { const u = q0 + (q1 - q0) * (d / 7) + 0.03, p = P(x, u), q = P(x + (r() - 0.5) * 0.12, u + 0.02 + r() * 0.02); b.tube([[p.x, p.y, p.z + s], [q.x, q.y, q.z + s]], 0.7, { c: [0.2, 0.18, 0.24] }, 4, 0.3) } } }, 0, -a) }
  for (const y of [-22, -17]) { const p: P3[] = []; for (let k = 0; k <= 28; k++) { const a = (k / 28) * 6.2832; p.push([Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), 0.5) * 34, y + Math.cos(a) * 2, Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), 0.6) * 21]) } b.tube(p, 2, { c: [0.1, 0.13, 0.36], k: 0.15 }, 6) }
  b.at(10, -19, 22, 0, () => { ball(b, 0, 0, 0, 4, 3.4, 3, { c: [0.12, 0.16, 0.4] }, 8, 6); for (const s of [-1, 1]) { b.tube([[0, 0, 0], [s * 11, 6, 2], [s * 15, 0, 2], [s * 9, -4, 2], [0, 0, 0]], 1.5, { c: [0.1, 0.13, 0.36] }, 6); b.tube([[0, 0, 0], [s * 5, -14, 2], [s * 9, -30, 0]], 1.5, { c: [0.1, 0.13, 0.36] }, 6) } })
}
// ── レン：剣。鍔もとが原点、切っ先が -y
const tsuka = (b: Build) => {
  b.lathe([[3.6, 4], [4.4, 14], [3.9, 30], [4.4, 46], [3.6, 56]], 12, { c: [0.2, 0.14, 0.12], k: 0.3 }, 1, true); for (let k = 0; k < 11; k++) { const y = 7 + k * 4.4; b.tube(Array.from({ length: 9 }, (_, j) => { const a = (j / 8) * 6.2832; return [Math.cos(a) * 4.6, y + (j / 8) * 4.4, Math.sin(a) * 4.6] as P3 }), 0.8, { c: KAWA, k: 0.3 }, 5) }
  b.lathe([[3.6, 55], [7, 58], [7.6, 63], [5, 69], [0.1, 71]], 14, { c: TETSU, k: 1 }, 1, true); ring0(b, 7.4, 61, GIN)
  // 羽をひろげた形の鍔
  for (const s of [-1, 1]) { b.tube([[0, 1, 0], [s * 15, 3, 0], [s * 30, -1, 0], [s * 40, -11, 0]], 5.2, { c: TETSU, k: 1 }, 8, 2); for (const [x, l] of [[12, 11], [19, 12], [26, 11]]) b.tube([[s * x, 1, 0], [s * (x + 5), -l, 0]], 2.6, { c: [0.24, 0.235, 0.26], k: 1 }, 6, 0.6); b.tube([[s * 5, 5.6, 2.6], [s * 18, 7, 2.4], [s * 31, 2.4, 1.6]], 0.7, { c: GIN, k: 1 }, 5) }
  ball(b, 0, 0, 0, 9, 7.5, 7.5, { c: TETSU, k: 1 }, 14, 8); for (const s of [-1, 1]) ball(b, 0, 0, s * 7, 3, 3, 1.6, { c: GIN, k: 1 }, 10, 6)
}
const yaiba = (b: Build) => {
  const l = 470, n = 26, w = (t: number) => 9.6 * (1 - 0.34 * t) * (t > 0.9 ? Math.max(0, (1 - t) / 0.1) ** 0.7 : 1), S = (t: number): Vector3[] => { const x = w(t), y = -6 - t * l, d = 3.1 * (1 - 0.4 * t) * (t > 0.9 ? (1 - t) / 0.1 : 1); return [V(x, y, 0), V(x * 0.34, y, d), V(0, y, d * 0.62), V(-x * 0.34, y, d), V(-x, y, 0), V(-x * 0.34, y, -d), V(0, y, -d * 0.62), V(x * 0.34, y, -d)] }, C: C3[] = [[0.5, 0.53, 0.6], [0.17, 0.18, 0.23], [0.17, 0.18, 0.23], [0.5, 0.53, 0.6]]; for (let i = 0; i < n; i++) { const a = S(i / n), c = S((i + 1) / n); for (let j = 0; j < 8; j++) b.quad(a[j], c[j], c[(j + 1) % 8], a[(j + 1) % 8], { c: C[j % 4], k: 1 }) }
}
const sayaR = (b: Build) => {
  const l = 560, n = 22, S = (t: number, j: number) => { const a = (j / 14) * 6.2832, k = t > 0.94 ? 1 - ((t - 0.94) / 0.06) * 0.5 : 1; return V(Math.cos(a) * 12.4 * (1 - 0.3 * t) * k, -4 - t * l, Math.sin(a) * 6 * (1 - 0.25 * t) * k) }; for (let i = 0; i < n; i++) for (let j = 0; j < 14; j++) { const N = (q: number) => { const a = (q / 14) * 6.2832; return V(Math.cos(a) / 2, 0, Math.sin(a)).normalize() }, met = i < 1 || i === 4 || i > n - 3; b.quad(S(i / n, j), S((i + 1) / n, j), S((i + 1) / n, j + 1), S(i / n, j + 1), { c: met ? [0.15, 0.13, 0.13] : [0.115, 0.08, 0.072], k: met ? 1 : 0.35 }, 1, 1, [N(j), N(j), N(j + 1), N(j + 1)]) }
  for (let k = 0; k < 7; k++) ball(b, 0, -60 - k * 62, 5.7 * (1 - 0.06 * k), 1.5, 1.5, 1, { c: GIN, k: 1 }, 7, 5); for (let k = 0; k < 4; k++) b.tube(Array.from({ length: 11 }, (_, j) => { const a = (j / 10) * 6.2832; return [Math.cos(a) * 12.4, -26 - k * 7 + Math.sin(a * 2) * 3, Math.sin(a) * 6.6] as P3 }), 1.3, { c: KAWA, k: 0.25 }, 5)
}
// 鉄の鳥。左胸にとまり、首もとの鎖につながる
const tori = (b: Build) => {
  const T: Ink = { c: [0.38, 0.37, 0.39], k: 0.8 }; b.at(0, 0, 0, 0, () => {
    ball(b, 0, 0, 2, 9, 13.5, 7.5, T, 14, 10); ball(b, -3.5, 14, 3.5, 6, 6, 5.4, T, 12, 8); b.tube([[-8.4, 14.4, 4], [-14.5, 12.6, 4.4]], 1.7, { c: GIN, k: 1 }, 6, 0.3); ball(b, -5.8, 15.6, 8, 1, 1, 0.7, { c: [0.7, 0.72, 0.8], k: 1 }, 7, 5)
    for (let k = 0; k < 6; k++) b.at(4 - k * 0.5, 7 - k * 2.6, 6 - k * 0.35, 0.25, () => { const l = 15 + k * 2.1; b.tube([[0, 0, 0], [3.5, -l * 0.5, 1], [6.5, -l, -1]], 2.1, { c: k % 2 ? [0.22, 0.215, 0.23] : [0.46, 0.45, 0.47], k: 1 }, 6, 0.5) })
    for (const x of [-2, 0, 2]) b.tube([[3 + x * 0.6, -9, 1], [8 + x, -22, 1], [12 + x * 1.6, -34, 0]], 2.1, { c: x ? [0.22, 0.215, 0.23] : [0.4, 0.39, 0.41], k: 1 }, 6, 1); for (const s of [0, 4]) b.tube([[-3 + s, -12, 4], [-4 + s, -18, 4]], 0.8, { c: GIN, k: 1 }, 5)
  }, 0, 0.12)
}
/** 鎖。点をむすんで、輪を一つずつ、互いちがいに */
const kusari = (b: Build, ps: P3[], s = 1.7) => { const P = ps.map((p) => V(...p)); let left = 0; for (let i = 0; i < P.length - 1; i++) { const d = P[i + 1].clone().sub(P[i]), L = d.length(), a = Math.atan2(d.y, d.x); for (let t = left; t < L; t += s * 1.7) { const q = P[i].clone().addScaledVector(d, t / L), k = Math.round(t / (s * 1.7)) % 2; b.at(q.x, q.y, q.z, 0, () => b.at(0, 0, 0, 0, () => ring(b, s, s * 0.3, { c: [0.3, 0.29, 0.3], k: 1 }, 8, 4, 1.3, 0.75), k ? 1.35 : 0.2), 0, a) } } }
// ── コノハ：石の大剣。金でつないだひびと、青緑の光る脈、鍔もとの苔。鍔が原点、切っ先が -y
const ookatana = (b: Build) => {
  const r = rng(77), l = 640, n = 26, K = Array.from({ length: n + 1 }, () => [1 - (r() < 0.24 ? 0.05 + r() * 0.1 : r() * 0.03), 1 - (r() < 0.24 ? 0.05 + r() * 0.1 : r() * 0.03)]), w = (t: number) => 33 * (1 - 0.10 * t), S = (i: number): Vector3[] => { const t = i / n, y = -18 - t * l, tip = t > 0.9 ? (t - 0.9) / 0.1 : 0, a = w(t) * K[i][0] * (1 - tip * 1.72), c = -w(t) * K[i][1] * (1 - tip * 0.1), d = 8.5 * (1 - tip * 0.55), m = (a + c) / 2; return [V(a, y, 0), V(m + (a - m) * 0.66, y, d), V(m + (c - m) * 0.66, y, d), V(c, y, 0), V(m + (c - m) * 0.66, y, -d), V(m + (a - m) * 0.66, y, -d)] }
  for (let i = 0; i < n; i++) { const A = S(i), C = S(i + 1); for (let j = 0; j < 6; j++) { const k = 0.84 + r() * 0.24, moss = i < 5 && r() < 0.75 - i * 0.15, c: C3 = moss ? [0.20 * k, 0.27 * k, 0.085 * k] : j % 3 === 1 ? [0.56 * k, 0.525 * k, 0.425 * k] : [0.68 * k, 0.64 * k, 0.52 * k]; b.quad(A[j], C[j], C[(j + 1) % 6], A[(j + 1) % 6], { c, k: 0.12 }) } }
  for (const s of [1, -1]) {
    const line = (p: number[][], q: number, i: Ink) => b.tube(p.map(([x, y]) => [x, y, s * 8.9] as P3), q, i, 5); const kin: Ink = { c: [0.85, 0.58, 0.16], e: [0.2, 0.12, 0.02], k: 1 }, ao: Ink = { c: [0.2, 0.85, 0.78], e: [0.1, 0.85, 0.75] }
    line([[-20, -150], [-7, -172], [-12, -198], [6, -222], [18, -236]], 1.3, kin); line([[-12, -198], [-21, -214]], 0.9, kin); line([[19, -330], [5, -348], [9, -376], [-8, -398], [-20, -410]], 1.3, kin); line([[9, -376], [20, -392]], 0.9, kin); line([[-18, -500], [-4, -520], [-8, -548], [8, -566], [15, -590]], 1.2, kin); line([[-4, -520], [12, -512]], 0.8, kin)
    const p: number[][] = []; for (let y = -60; y > -610; y -= 22) p.push([10 + Math.sin(y * 0.021) * 9 + (r() - 0.5) * 9, y]); line(p, 1.15, ao); for (const k of [3, 8, 12, 17, 21]) line([p[k], [p[k][0] + (k % 2 ? 9 : -12), p[k][1] - 15], [p[k][0] + (k % 2 ? 7 : -17), p[k][1] - 30]], 0.8, ao)
  }
  // 鍔、苔、つる
  b.tube([[-42, 2, 0], [-20, -4, 0], [0, -5, 0], [20, -4, 0], [42, 2, 0]], 7.5, { c: [0.24, 0.17, 0.09], k: 0.7 }, 9); for (const s of [-1, 1]) ball(b, s * 43, 3, 0, 9, 9, 8, { c: DOU, k: 0.9 }, 10, 7)
  for (let k = 0; k < 46; k++) { const a = r() * 6.28, y = -4 - Math.abs(r() + r() - 1) * 84, x = (r() - 0.5) * 66, g = 0.7 + r() * 0.6, q = 2.6 + r() * 3.6; ball(b, x, y, (Math.sin(a) > 0 ? 1 : -1) * 8, q, q * 0.8, q * 0.62, { c: [0.22 * g, 0.31 * g, 0.075 * g], k: 0.05 }, 6, 4) }
  for (let k = 0; k < 12; k++) b.at((r() - 0.5) * 62, -6 - r() * 70, (k % 2 ? 1 : -1) * 10, k % 2 ? 0 : Math.PI, () => leaf(b, 10 + r() * 6, 4, [0.3, 0.44, 0.12]), 0.5, (r() - 0.5) * 4)
  // 柄。革ひも、柄がしら、下がる緑の房
  b.lathe([[7, 2], [7.6, 30], [7, 80], [7.6, 138], [6.5, 146]], 12, { c: [0.16, 0.105, 0.06], k: 0.2 }, 1, true); for (let k = 0; k < 15; k++) b.tube(Array.from({ length: 10 }, (_, j) => { const a = (j / 9) * 6.2832; return [Math.cos(a) * 8.1, 6 + k * 9 + (j / 9) * 9, Math.sin(a) * 8.1] as P3 }), 1.9, { c: k % 3 ? [0.27, 0.19, 0.11] : [0.36, 0.28, 0.17], k: 0.15 }, 5)
  b.lathe([[7, 144], [11, 148], [11.5, 156], [7, 163], [0.1, 166]], 14, { c: DOU, k: 1 }, 1, true); b.tube([[9, 152, 0], [16, 140, 3], [17, 118, 3]], 1.2, { c: [0.4, 0.34, 0.16] }, 5); b.at(17, 84, 3, 0, () => { ball(b, 0, 31, 0, 3.6, 3.6, 3.6, { c: [0.2, 0.75, 0.66], e: [0.03, 0.2, 0.17], k: 1 }, 8, 6); b.lathe([[4.8, 0], [3.6, 18], [1.4, 27]], 10, { c: [0.33, 0.37, 0.16], k: 0.1 }, 1, true) })
}
// 芽の灯り。真ちゅうの籠、青緑の光、中と上に芽
const akari = (b: Build) => {
  const D: Ink = { c: DOU, k: 1 }; b.lathe([[18, -60], [28, -58], [30, -53], [30, -44], [26, -41]], 20, D, 1, true); b.lathe([[26, 39], [31, 41], [31, 51], [27, 56], [14, 62], [8, 66], [7, 71], [0.1, 72]], 20, D, 1, true); for (const y of [-49, 46]) ring0(b, 31, y, [0.66, 0.46, 0.2])
  const n = 24; for (let j = 0; j < n; j++) for (let k = 0; k < 16; k++) { const P = (q: number, y: number) => { const a = (q / n) * 6.2832; return V(Math.sin(a) * 23.5, y, Math.cos(a) * 23.5) }, dy = 81.6 / 16, y0 = -42 + k * dy, v = Math.abs((k - 7.5) / 7.5), g = 1 - 0.6 * v * v, w = (1 - v * v) * 0.34; b.quad(P(j, y0), P(j + 1, y0), P(j + 1, y0 + dy), P(j, y0 + dy), { c: [0.2, 0.42, 0.36], e: [0.2 * g + w, 0.7 * g + w * 0.5, 0.58 * g + w * 0.2], k: 0.8 }) }
  for (let k = 0; k < 4; k++) { const a = 0.785 + k * 1.571; b.tube([[Math.sin(a) * 27, -46, Math.cos(a) * 27], [Math.sin(a) * 28, 0, Math.cos(a) * 28], [Math.sin(a) * 27, 44, Math.cos(a) * 27]], 2.6, D, 7) }
  for (let k = 0; k < 4; k++) b.at(Math.sin(k * 1.571) * 24, -32, Math.cos(k * 1.571) * 24, k * 1.571, () => { const g: C3 = [0.26, 0.5, 0.1], e: C3 = [0.16, 0.34, 0.05]; b.tube([[0, 0, 0.6], [1, 26, 0.9], [0, 50, 0.6]], 1, { c: g, e }, 5); for (const [y, s, l] of [[18, 1, 15], [26, -1, 15], [36, 1, 12], [44, -1, 11]]) b.at(0, y, 0.6, 0, () => leaf(b, l, 4.2, g, e), 0, s * -0.9) })
  b.tube([[0, 70, 0], [2, 86, 1], [0, 102, 0]], 1.5, { c: [0.28, 0.42, 0.12] }, 6); for (const [s, y, l] of [[1, 100, 27], [-1, 98, 25], [1, 88, 15]]) b.at(0, y, 0, s > 0 ? 0.5 : -0.4, () => leaf(b, l, 7.5, [0.44, 0.62, 0.16], [0.05, 0.09, 0.01]), 0.2, s * -1.05)
  for (const s of [-1, 1]) b.tube([[s * 24, 54, 0], [s * 20, 82, -8], [s * 6, 96, -16]], 1.8, { c: KAWA, k: 0.3 }, 6)
}
// ── ヨイ：帯じめと、赤い花結びの房（元の絵の腰の飾り）、金の三日月の帯留め
const obijime = (b: Build) => {
  for (const [y, r, c] of [[2, 2.6, KIN], [-3.4, 2.6, BENI]] as [number, number, C3][]) { const p: P3[] = []; for (let k = 0; k <= 60; k++) { const a = (k / 60) * 6.2832, e = 2 / 2.25, f = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), e); p.push([f(Math.sin(a)) * 102, y, f(Math.cos(a)) * 101]) } b.tube(p, r, { c, k: 0.45 }, 7) }
  b.at(22, 0, 104, 0.2, () => { const n = 18, A = (i: number, o: number, z: number) => { const a = 0.5 + (i / n) * 5.3 * 0.78, w = o * 5.6 * Math.sin((i / n) * Math.PI); return V(Math.cos(a) * (14 - w), Math.sin(a) * (14 - w), z) }; for (let i = 0; i < n; i++) for (const s of [1, -1]) b.quad(A(i, 0, 0), A(i + 1, 0, 0), A(i + 1, 1, s * 0), A(i, 1, 0), { c: [0.95, 0.74, 0.36], e: [0.16, 0.1, 0.02], k: 1 }); for (const o of [0, 1]) b.tube(Array.from({ length: n + 1 }, (_, i) => { const q = A(i, o, 0); return [q.x, q.y, q.z] as P3 }), 1.3, { c: [0.95, 0.74, 0.36], e: [0.1, 0.06, 0.01], k: 1 }, 6); ball(b, 4, -2, 1, 3.4, 3.4, 3.4, { c: [0.7, 0.06, 0.1], e: [0.06, 0, 0.005], k: 1 }, 10, 7) })
}
const hanamusubi = (k: number, l: number) => (b: Build) => {
  const C: Ink = { c: BENI, k: 0.25 }; for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.2832 + 0.52, p = (t: number, w: number): P3 => [Math.sin(a + w) * t * k, Math.cos(a + w) * t * k, 2] ; b.tube([p(2, 0), p(9, -0.45), p(15, -0.24), p(16.5, 0), p(15, 0.24), p(9, 0.45), p(2, 0)], 1.55 * k, C, 6) } ball(b, 0, 0, 3, 4 * k, 4 * k, 3 * k, { c: KIN, k: 1 }, 10, 6)
  b.tube([[0, 15 * k, 1], [1, 24 * k, 0], [0, 34 * k, -2]], 1.5 * k, C, 6)
  for (const [x, d] of [[-7, l], [6, l + 14]]) { b.tube([[x * 0.3, -6, 2], [x, -d * 0.5, 3], [x, -d, 3]], 1.3 * k, C, 6); b.at(x, -d, 3, 0, () => { ball(b, 0, -3, 0, 4.4, 4.4, 4.4, { c: KIN, k: 1 }, 10, 7); b.lathe([[7.4, -44], [6.6, -24], [4.2, -10], [2.6, -6]], 14, { c: BENI, k: 0.15 }, 1, true); ring0(b, 5, -12, KIN); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.2832; b.tube([[Math.cos(a) * 4.4, -11, Math.sin(a) * 4.4], [Math.cos(a) * 6.9, -26, Math.sin(a) * 6.9], [Math.cos(a) * 7.8, -46, Math.sin(a) * 7.8]], 0.95, { c: i % 2 ? [0.36, 0.02, 0.035] : [0.62, 0.06, 0.09], k: 0.1 }, 4) } }) }
}

const DIR = (x: number, y: number) => Math.atan2(x, -y)
const ITEMS: Record<string, Item[]> = {
  rino: [{ bone: 'handL', geo: on(510, 662, 732, 480, (b) => b.at(0, 0, 0, 0, () => { b.m.multiply(new Matrix4().makeScale(1.3, 1.3, 1.3)); drone(b) }), 0.3, 0.5) }, { bone: 'foreL', geo: on(510, 657, 610, 484, (b) => b.at(0, 0, 0, 0, () => { b.m.multiply(new Matrix4().makeScale(1.3, 1.45, 1.3)); tokei(b) }), 0, -0.75) }],
  ena: [{ bone: 'handR', geo: on(505, 344, 706, 434, fude, 0, 0, DIR(-0.19, -1)) }, { bone: 'handL', geo: on(505, 628, 566, 408, kami, 0, 0.1, 0.06) }],
  ren: [{ bone: 'legL', geo: on(515, 628, 478, 462, sayaR, 0.40, 0, DIR(-0.13, -1)) }, { bone: 'legL', geo: on(515, 628, 478, 462, tsuka, 0.40, 0, DIR(-0.13, -1)), when: -1 }, { bone: 'handR', geo: on(515, 349, 640, 468, (b) => { tsuka(b); yaiba(b) }, -0.8, 0.25), when: 1 }, { bone: 'spine', geo: on(515, 546, 284, 440, (b) => { b.m.multiply(new Matrix4().makeScale(1.22, 1.22, 1.22)); tori(b); kusari(b, [[3, 20, 0], [6, 34, -5], [7, 48, -14]]); kusari(b, [[-2, -19, 1], [-1, -50, 2], [-3, -84, 3]]); kusari(b, [[-2, 20, 0], [-22, 8, 3], [-46, 2, 4], [-70, 10, 1], [-90, 30, -7]]) }) }],
  mori: [{ bone: 'spine', geo: on(510, 410, 216, 643, ookatana, 0.15, 0, DIR(0.38, -1)), when: -1 }, { bone: 'handR', geo: on(510, 338, 560, 470, ookatana, -1.02, 0.3), when: 1 }, { bone: 'hips', geo: on(510, 571, 546, 410, akari) }],
  yoi: [{ bone: 'spine', geo: on(520, 500, 466, 501, obijime) }, { bone: 'spine', geo: on(520, 450, 500, 392, hanamusubi(0.95, 34), 0, -0.3) }, { bone: 'spine', geo: on(520, 558, 506, 396, hanamusubi(0.8, 44), 0, 0.45) }],
}
/** 体の絵と並べて浮かない明るさにし、水彩のような色むらと、ふちの濃い線を足す */
const iro = () => { const m = lac(); m.vertexShader = m.vertexShader.replace('void main(){', 'varying vec3 vO; void main(){ vO=position*%f;'.replace('%f', (1 / U).toFixed(2))); m.fragmentShader = m.fragmentShader.replace('void main(){', `varying vec3 vO; float h3(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); } float n3(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); } void main(){`).replace('+la)', '+la*.4)').replace('vC*(d*', 'vC*(.84+.20*n3(vO*.07)+.22*n3(vO*.24)+.14*n3(vO*.8))*(1.-.45*smoothstep(.55,.95,1.-abs(dot(N,V))))*(1.08*d*'); return m }
const GEO = new Map<string, BufferGeometry[]>(); let MAT: ShaderMaterial | null = null
/** 人についた小物。体の骨にぴったりついて動く */
export class Komono {
  root = new Mesh(); private a: { m: Mesh; i: Item }[]; private M = new Matrix4()
  static has(id: string) { return id in ITEMS }
  constructor(id: string) { let g = GEO.get(id); if (!g) GEO.set(id, (g = ITEMS[id].map((i) => i.geo()))); MAT ??= iro(); this.a = ITEMS[id].map((i, k) => { const m = new Mesh(g[k], MAT!); m.matrixAutoUpdate = false; m.frustumCulled = false; this.root.add(m); return { m, i } }); this.root.frustumCulled = false }
  step(rig: Rig, fight: boolean) { for (const { m, i } of this.a) { m.visible = !i.when || (i.when > 0) === fight; if (!m.visible) continue; const b = rig.binds[i.bone]; m.matrix.copy(rig.bones[B[i.bone]].matrixWorld).multiply(this.M.makeTranslation(-b[0], -b[1], -b[2])); m.matrixWorldNeedsUpdate = true } }
}
