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
type Item = { bone: Bone; geo: () => BufferGeometry; when?: 1 | -1; /** 開いたり閉じたりする傘。1 紙、2 柄 */ kasa?: 1 | 2; /** 右の手。1 傘をにぎる、2 力をぬく */ te?: 1 | 2 }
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
// ── マヨイ：小さな角、三日月の髪かざり、赤い糸巻き、鈴と藍の房、藍の傘
const tsuno = (s: number) => (b: Build) => { const n = 16, P = (t: number): P3 => [s * (2 + 15 * t - 17 * t * t * t), 56 * t, 4 - 17 * t + 15 * t * t], r = (t: number) => 9 * Math.pow(1 - t, 0.75) + 0.4; for (let i = 0; i < n; i++) { const t = i / n, k = 0.80 + 0.20 * t, c: C3 = [0.78 * k, 0.79 * k, 0.86 * k]; b.tube([P(t - 0.02), P(t + 0.5 / n), P(t + 1.03 / n)], r(t), { c, k: 0.12 }, 12, r(t + 1 / n)) } }
const mikazuki = (b: Build) => {
  b.m.multiply(new Matrix4().makeScale(0.86, 0.86, 0.86))
  const n = 26, S: Ink = { c: [0.72, 0.72, 0.70], k: 0.75 }, A = (i: number, o: number, z: number) => { const a = 2.5 + (i / n) * 4.35, w = Math.pow(Math.sin((i / n) * Math.PI), 0.8) * 6.4; return V(Math.cos(a) * (19 - o * w) + o * w * 0.15, Math.sin(a) * (19 - o * w), z) }; for (let i = 0; i < n; i++) { b.quad(A(i, 0, 2.6), A(i + 1, 0, 2.6), A(i + 1, 1, 2.6), A(i, 1, 2.6), S); b.quad(A(i, 0, -1), A(i, 0, 2.6), A(i + 1, 0, 2.6), A(i + 1, 0, -1), S); b.quad(A(i, 1, 2.6), A(i, 1, -1), A(i + 1, 1, -1), A(i + 1, 1, 2.6), S) } for (const o of [0, 1]) b.tube(Array.from({ length: n + 1 }, (_, i) => { const q = A(i, o, 2.6); return [q.x, q.y, q.z] as P3 }), 0.9, { c: [0.80, 0.78, 0.70], k: 1 }, 5)
  for (const [x, y, r, c] of [[-12, -13, 4.2, [0.10, 0.15, 0.62]], [-4, -18, 3, [0.16, 0.30, 0.72]], [-17, -6, 2.6, [0.14, 0.20, 0.66]], [5, -18.5, 2.2, [0.5, 0.56, 0.75]]] as [number, number, number, C3][]) ball(b, x, y, 3.4, r, r, r * 0.8, { c, e: [c[0] * 0.12, c[1] * 0.12, c[2] * 0.12], k: 1 }, 10, 7)
  for (let k = 0; k < 11; k++) ball(b, 15 + Math.sin(k * 0.5) * 0.6, -14 - k * 5.4, 1.5 - k * 0.2, k % 3 === 2 ? 2.3 : 1.6, k % 3 === 2 ? 2.6 : 1.7, k % 3 === 2 ? 2.3 : 1.6, { c: k % 3 === 2 ? [0.42, 0.52, 0.80] : [0.80, 0.80, 0.84], k: 1 }, 7, 5); ball(b, 15, -75, -0.6, 2.4, 4.4, 2.4, { c: [0.30, 0.46, 0.80], k: 1 }, 8, 6)
}
const itomaki = (b: Build) => {
  b.m.multiply(new Matrix4().makeScale(0.94, 0.80, 0.94)) // 設定画の縦横の比
  const W: C3 = [0.40, 0.34, 0.22], r = rng(9); for (const s of [-1, 1]) { b.lathe([[0.1, s * 50], [41, s * 50], [44, s * 52], [44, s * 60], [41, s * 62], [0.1, s * 62]], 26, { c: W, k: 0.9 }, 1, true); ring0(b, 44.2, s * 52.5, [0.66, 0.58, 0.38]); ring0(b, 44.2, s * 59.5, [0.24, 0.20, 0.13]); ring0(b, 30, s * 62.2, [0.20, 0.17, 0.16]); b.lathe([[11, s * 62.6], [0.1, s * 62.7]], 14, { c: [0.06, 0.05, 0.06] }) }
  b.lathe([[33, -50], [35.5, -38], [36.2, 0], [35.5, 38], [33, 50]], 24, { c: [0.26, 0.03, 0.04], k: 0.05 }, 1, true); for (let k = 0; k < 24; k++) { const y = -47 + k * 4.1, t = (r() - 0.5) * 5, R = 35.6 + Math.cos(y * 0.03) * 0.9, c: C3 = k % 4 === 0 ? [0.24, 0.03, 0.04] : k % 3 === 0 ? [0.50, 0.10, 0.10] : [0.38, 0.06, 0.07]; b.tube(Array.from({ length: 21 }, (_, j) => { const a = (j / 20) * 6.2832; return [Math.sin(a) * R, y + Math.cos(a + k) * t, Math.cos(a) * R] as P3 }), 2.35, { c, k: 0.06 }, 5) }
  b.tube([[20, -30, 32], [40, -44, 26], [60, -52, 6], [66, -70, -14]], 1.5, { c: [0.60, 0.05, 0.065] }, 5); b.tube([[-30, 30, 24], [-52, 52, 20], [-62, 84, 10], [-70, 130, 4]], 1.5, { c: [0.60, 0.05, 0.065] }, 5)
}
const suzu = (b: Build) => {
  const G: Ink = { c: [0.62, 0.46, 0.20], k: 1 }, R: Ink = { c: [0.60, 0.05, 0.065], k: 0.15 }; for (const s of [-1, 1]) b.tube([[0, 40, 0], [s * 7, 30, 1], [s * 3, 20, 2], [0, 14, 2]], 1.7, R, 6); ball(b, 0, 26, 2, 4.6, 4, 4, R, 8, 6)
  b.lathe([[0.1, -17], [9, -14.6], [14.6, -8], [16.4, -0.8], [16.4, 0.8], [14.6, 8], [9, 14.4], [3, 16.6], [0.1, 17]], 20, G, 1, true); for (const y of [-1.6, 1.6]) ring0(b, 16.6, y, [0.78, 0.60, 0.28]); b.tube([[-9, -6, 13.2], [0, -7.5, 15.6], [9, -6, 13.2]], 1.3, { c: [0.06, 0.045, 0.03] }, 5); for (const s of [-1, 1]) ball(b, s * 9.2, -5.6, 13, 2.2, 2.2, 1.6, { c: [0.06, 0.045, 0.03] }, 7, 5)
  b.at(0, 18, 0, 0, () => { b.lathe([[2.4, -34], [4.6, -37], [5.4, -42], [3.4, -46]], 12, G, 1, true); // 鈴の真下に、藍の房
    b.lathe([[11, -104], [10, -76], [6.4, -50], [3, -41]], 14, { c: [0.11, 0.11, 0.44], k: 0.1 }, 1, true); ring0(b, 6.8, -51, [0.62, 0.64, 0.72]); for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.2832; b.tube([[Math.cos(a) * 6, -50, Math.sin(a) * 6], [Math.cos(a) * 10, -76, Math.sin(a) * 10], [Math.cos(a) * 11.6, -108 - (i % 3) * 3, Math.sin(a) * 11.6]], 1.35, { c: i % 2 ? [0.07, 0.07, 0.32] : [0.20, 0.20, 0.60], k: 0.1 }, 4) } })
}
/** 帯の銀のひも。体の右前で結び、ひざまで垂らす（座標は設定画の目盛り） */
const himo = (b: Build) => { const I: Ink = { c: [0.66, 0.65, 0.69], k: 0.25 }, K: Ink = { c: [0.50, 0.49, 0.56], k: 0.2 }, q = (x: number, y: number, z: number): P3 => [x - 500, 400 - y, 412 - z]
  const wa: P3[] = [], wb: P3[] = []; for (let k = 0; k <= 14; k++) { const a = -0.95 + k * 0.122, r = 111; wa.push(q(500 + Math.sin(a) * r, 384 - 3 * Math.sin(k * 0.5), 525 - Math.cos(a) * r)); wb.push(q(500 + Math.sin(a) * (r + 1), 394 - 7 * Math.sin(k * 0.22), 525 - Math.cos(a) * (r + 1))) } b.tube(wa, 2.6, I, 6); b.tube(wb, 2.2, K, 6)
  const obi = (p: P3[], w: number, i: Ink, tw = 0) => { for (let k = 0; k < p.length - 1; k++) { const e = (n: number, s: number) => { const t = n / (p.length - 1), c = Math.cos(tw * t); return V(p[n][0] + s * w * c * (0.75 + 0.35 * t), p[n][1] + (n === p.length - 1 ? s * 5 : 0), p[n][2] + s * w * 0.35 * Math.sin(tw * t + 0.4)) }; const o = (n: number) => e(n, -0.15).add(V(0, 0, w * 0.28)), d: Ink = { c: [i.c![0] * 0.70, i.c![1] * 0.71, i.c![2] * 0.80], k: 0.2 }; b.quad(e(k, -1), e(k + 1, -1), o(k + 1), o(k), d); b.quad(o(k), o(k + 1), e(k + 1, 1), e(k, 1), i); b.quad(e(k, -1), e(k, 1), e(k + 1, 1), e(k + 1, -1), d) } }
  for (const [x, l] of [[-22, 62], [-9, 70], [13, 66], [24, 54]]) { obi([q(462, 386, 408), q(462 + x * 0.7, 394, 400), q(462 + x, 386 + l * 0.6, 396), q(462 + x * 1.05, 386 + l, 394)], 6.5, x > 0 ? I : K) }
  ball(b, ...q(462, 387, 405), 8, 7, 6, I, 10, 7)
  obi([q(460, 392, 402), q(456, 470, 388), q(449, 560, 371), q(440, 660, 350), q(431, 760, 346), q(425, 838, 344)], 6.2, I, 0.5); obi([q(464, 392, 403), q(466, 460, 392), q(461, 550, 375), q(455, 640, 357), q(450, 736, 350)], 5.4, K, -0.6)
  b.tube([q(566, 382, 424), q(560, 420, 412), q(556, 470, 402), q(560, 520, 392)], 2.2, I, 5) }
/** ブーツの留め具。革のベルト三本と真鍮の金具。s は外がわ */
const beruto = (s: number) => (b: Build) => { const I: Ink = { c: [0.17, 0.20, 0.34], k: 0.35 }, G: Ink = { c: [0.52, 0.44, 0.28], k: 1 }; for (const [y, rx, rz, z, t] of [[20, 33, 34, 0, 0.03], [-8, 33, 36, 1, -0.05], [-36, 32, 44, 9, 0.16]]) { const n = 26, P = (i: number, h: number, o: number) => { const a = (i / n) * 6.2832; return V(Math.sin(a) * (rx + o), y + h + Math.cos(a) * t * 30 * -1, z + Math.cos(a) * (rz + o)) }; for (let i = 0; i < n; i++) { b.quad(P(i, -5.5, 2), P(i + 1, -5.5, 2), P(i + 1, 5.5, 2), P(i, 5.5, 2), I); b.quad(P(i, 5.5, 2), P(i + 1, 5.5, 2), P(i + 1, 5.5, -3), P(i, 5.5, -3), I); b.quad(P(i, -5.5, -3), P(i + 1, -5.5, -3), P(i + 1, -5.5, 2), P(i, -5.5, 2), I) }
    const c = s * 3.1, E = (d: number, h: number): P3 => { const a = ((c + d) / n) * 6.2832; return [Math.sin(a) * (rx + 4.5), y + h - Math.cos(a) * t * 30, z + Math.cos(a) * (rz + 4.5)] }; b.tube([E(-0.9, -7.5), E(0.9, -7.5), E(0.9, 7.5), E(-0.9, 7.5), E(-0.9, -7.5)], 1.7, G, 5); b.tube([E(0, -6), E(0, 6)], 1.2, G, 5) } }
/** 傘。にぎりが原点、柄は +y。紙は藍、しぶきの白と、うす紫のにじみ */
const KASA = { r: 294, top: 500, rim: 398 }
const kasaKami = (b: Build) => {
  const n = 26, m = 9, rr = rng(31), P = (i: number, k: number) => { const t = k / m, a = (i / n) * 6.2832; return V(Math.sin(a) * KASA.r * t, KASA.top - (KASA.top - KASA.rim) * (0.80 * t + 0.20 * t * t), Math.cos(a) * KASA.r * t) }, blot = Array.from({ length: 30 }, () => [rr() * 6.28, 0.25 + rr() * 0.75, 0.05 + rr() * 0.15, rr()])
  const A = 6, K = 5, nz = (x: number, y: number) => Math.sin(x * 5.1 + Math.sin(y * 7.3) * 1.7) * Math.sin(y * 6.1 + Math.sin(x * 3.7) * 1.9), go = Array.from({ length: n }, () => 0.93 + rr() * 0.14)
  for (let i = 0; i < n * A; i++) for (let k = 0; k < m * K; k++) { const i0 = Math.floor(i / A), g = (ii: number, kk: number) => { const f = (ii - i0 * A) / A; return P(i0, kk / K).lerp(P(i0 + 1, kk / K), f).add(V(0, -Math.sin(f * Math.PI) * 5 * (kk / K / m), 0)) }, a = ((i + 0.5) / (n * A)) * 6.2832, t = (k + 0.5) / (m * K), X = Math.sin(a) * t, Y = Math.cos(a) * t; let w = 0; for (const [x, y, q, s] of blot) { const d = Math.hypot(X - Math.sin(x) * y, Y - Math.cos(x) * y) / (q * 1.5); if (d < 1) w += (1 - d) * (1 - d) * s * 0.6 } w = Math.min(0.55, Math.max(0, w + 0.14 * nz(X * 3, Y * 3))); const j = go[i0] * (t > 0.955 ? 0.62 : 1) * (0.84 + 0.2 * t), q = t > 0.955 ? 0 : 0.62 * w, c: C3 = [(0.235 + 0.50 * q) * j, (0.235 + 0.50 * q) * j, (0.53 + 0.32 * q) * j]; b.quad(g(i, k), g(i, k + 1), g(i + 1, k + 1), g(i + 1, k), { c, k: 0.12 }) }
  for (let i = 0; i < n; i++) { const o = (k: number, d: number): P3 => { const q = P(i, k); return [q.x, q.y + d, q.z] }; b.tube([o(0.3, 1), o(3, 1.6), o(6, 1.6), o(9.25, 0)], 1.1, { c: [0.07, 0.07, 0.17], k: 0.3 }, 4); b.tube([o(0.3, -4), o(5, -4), o(9.3, -3)], 1.7, { c: [0.25, 0.21, 0.19], k: 0.2 }, 4); const q = P(i, 5.2); b.tube([[q.x, q.y - 4, q.z], [q.x * 0.1, KASA.top - 118, q.z * 0.1]], 1.2, { c: [0.16, 0.13, 0.13], k: 0.2 }, 4) }
  // 設定画の、白い花びらのようなにじみ。紙の面にそわせて、表と裏に貼る。ふちほど多い
  const men = (x: number, z: number, d: number) => { const th = (Math.atan2(x, z) + 6.2832) % 6.2832, D = 6.2832 / n, f = (th % D) / D, t = (Math.hypot(x, z) * Math.cos(th % D - D / 2)) / Math.cos(D / 2) / KASA.r; return V(x, KASA.top - (KASA.top - KASA.rim) * (0.80 * t + 0.20 * t * t) - Math.sin(f * Math.PI) * 5 * t + d, z) }
  for (let h = 0; h < 74; h++) { const a = h * 2.39996 + rr() * 0.5, d = KASA.r * (0.26 + 0.64 * Math.sqrt((h + 0.5) / 74)), r = 7 + rr() * rr() * 21, x = Math.sin(a) * d, z = Math.cos(a) * d, f = rr() * 6.28, m_ = 40, e = Array.from({ length: m_ }, (_, i) => { const u = (i / m_) * 6.2832; return r * (0.60 + 0.34 * Math.abs(Math.cos(2.5 * (u + f))) + 0.07 * Math.sin(u * 7 + h) + 0.06 * Math.sin(u * 13 + h * 2)) }), q = 0.62 + 0.24 * rr(), c: C3 = [q * 0.92, q * 0.94, q * 1.10], c2: C3 = [q * 0.72, q * 0.75, q * 1.02]
    for (const o of [1.5, -1.5]) for (let i = 0; i < m_; i++) for (let k = 0; k < 3; k++) { const g = (ii: number, kk: number) => { const u = (ii / m_) * 6.2832, l = (e[ii % m_] * kk) / 3, X = x + Math.sin(u) * l, Z = z + Math.cos(u) * l, R = Math.hypot(X, Z), q = Math.min(1, (KASA.r * 0.945) / R); return men(X * q, Z * q, o) }; if (o > 0) b.quad(g(i, k), g(i, k + 1), g(i + 1, k + 1), g(i + 1, k), { c: k ? c : c2, k: 0.1 }); else b.quad(g(i, k), g(i + 1, k), g(i + 1, k + 1), g(i, k + 1), { c: k ? c : c2, k: 0.1 }) } }
  for (let k = 0; k < 150; k++) { const i = rr() * n, q = P(Math.floor(i), 2 + rr() * 7).lerp(P(Math.floor(i) + 1, 2 + rr() * 7), i % 1), r = 0.9 + rr() * rr() * 3.4; ball(b, q.x, q.y + 2, q.z, r, 1, r, { c: [0.80, 0.83, 0.95], e: [0.06, 0.07, 0.1], k: 0.6 }, 6, 3) }
}
const kasaE = (b: Build) => { b.tube([[0, -74, 0], [0, 180, 0], [0, KASA.top - 4, 0]], 5.4, { c: [0.26, 0.205, 0.165], k: 0.5 }, 9, 4.2); b.lathe([[0.1, -80], [6.6, -79], [7, -64], [5.6, -60]], 12, { c: [0.44, 0.36, 0.22], k: 0.9 }, 1, true); for (const y of [-58, -22, 18, KASA.top - 120]) ring0(b, 6, y, [0.34, 0.32, 0.36]); b.lathe([[10, KASA.top - 124], [11, KASA.top - 112], [6, KASA.top - 104]], 14, { c: [0.10, 0.09, 0.14], k: 0.5 }, 1, true); b.lathe([[20, KASA.top - 10], [13, KASA.top + 2], [9, KASA.top + 8], [8, KASA.top + 24], [0.1, KASA.top + 27]], 16, { c: [0.11, 0.11, 0.24], k: 0.6 }, 1, true) }
// ── マヨイ：手。手首が原点、指は下へ。s は親指のある前と、内がわの向き
const HADA: C3 = [0.90, 0.68, 0.585], te = (s: number, nigiri: boolean) => (b: Build) => {
  const i: Ink = { c: HADA, e: [0.13, 0.085, 0.075], k: 0.05 }; ball(b, 0, -3, 0, 12.5, 13, 14, i, 14, 8); ball(b, -s * 1.5, -24, 0, 9.5, 23, 20, i, 16, 10)
  for (let k = 0; k < 4; k++) { const z = 15.5 - k * 10.2, L = [0.94, 1.04, 1, 0.80][k], y0 = -36 - [1, 3, 2, -2][k]
    if (nigiri) b.tube([[-s * 5, y0 + 6, z], [-s * 12, y0 - 5, z], [-s * 11, y0 - 19, z * 0.98], [s * 1, y0 - 26 * L, z * 0.96], [s * 10, y0 - 19 * L, z * 0.94], [s * 9, y0 - 9, z * 0.92]], 5.4, i, 9, 4.4)
    else b.tube([[-s * 2, y0 + 6, z], [-s * 2.5, y0 - 8 * L, z * 1.02], [s * 1, y0 - 23 * L, z * 0.98], [s * 7, y0 - 36 * L, z * 0.92], [s * 9, y0 - 39 * L, z * 0.91]], 5.3, i, 9, 3.6) }
  if (nigiri) b.tube([[s * 3, -12, 13], [s * 11, -24, 19], [s * 13, -38, 17], [s * 7, -52, 15], [s * 2, -56, 14]], 6, i, 9, 4.6); else b.tube([[s * 2, -10, 12], [s * 7, -22, 21], [s * 9, -36, 23], [s * 10, -47, 21], [s * 10, -50, 20]], 6, i, 9, 4.2)
}
/** 傘の置き場所。開いた時は右の肩ごしに後ろへ傾け、たたんだ時は背中に斜めに負う */
const at = (x: number, y: number, z: number, rx: number, rz: number) => new Matrix4().makeTranslation((x - 500) * U, (1200 - y) * U, (525 - z) * U).multiply(new Matrix4().makeRotationZ(rz)).multiply(new Matrix4().makeRotationX(rx))
const HIRAKI = at(396, 352, 396, -0.52, -0.30), TATAMI = at(612, 640, 752, -0.16, 0.52)

const DIR = (x: number, y: number) => Math.atan2(x, -y)
const ITEMS: Record<string, Item[]> = {
  rino: [{ bone: 'handL', geo: on(510, 662, 732, 480, (b) => b.at(0, 0, 0, 0, () => { b.m.multiply(new Matrix4().makeScale(1.3, 1.3, 1.3)); drone(b) }), 0.3, 0.5) }, { bone: 'foreL', geo: on(510, 657, 610, 484, (b) => b.at(0, 0, 0, 0, () => { b.m.multiply(new Matrix4().makeScale(1.3, 1.45, 1.3)); tokei(b) }), 0, -0.75) }],
  ena: [{ bone: 'handR', geo: on(505, 344, 706, 434, fude, 0, 0, DIR(-0.19, -1)) }, { bone: 'handL', geo: on(505, 628, 566, 408, kami, 0, 0.1, 0.06) }],
  ren: [{ bone: 'legL', geo: on(515, 628, 478, 462, sayaR, 0.40, 0, DIR(-0.13, -1)) }, { bone: 'legL', geo: on(515, 628, 478, 462, tsuka, 0.40, 0, DIR(-0.13, -1)), when: -1 }, { bone: 'handR', geo: on(515, 349, 640, 468, (b) => { tsuka(b); yaiba(b) }, -0.8, 0.25), when: 1 }, { bone: 'spine', geo: on(515, 546, 284, 440, (b) => { b.m.multiply(new Matrix4().makeScale(1.22, 1.22, 1.22)); tori(b); kusari(b, [[3, 20, 0], [6, 34, -5], [7, 48, -14]]); kusari(b, [[-2, -19, 1], [-1, -50, 2], [-3, -84, 3]]); kusari(b, [[-2, 20, 0], [-22, 8, 3], [-46, 2, 4], [-70, 10, 1], [-90, 30, -7]]) }) }],
  mori: [{ bone: 'spine', geo: on(510, 410, 216, 643, ookatana, 0.15, 0, DIR(0.38, -1)), when: -1 }, { bone: 'handR', geo: on(510, 338, 560, 470, ookatana, -1.02, 0.3), when: 1 }, { bone: 'hips', geo: on(510, 571, 546, 410, akari) }],
  mayoi: [{ bone: 'head', geo: on(525, 466, 34, 470, tsuno(-1)) }, { bone: 'head', geo: on(525, 536, 34, 470, tsuno(1)) }, { bone: 'head', geo: on(525, 560, 84, 466, (b) => { b.m.multiply(new Matrix4().makeScale(1.3, 1.3, 1.3)); mikazuki(b) }, 0, 0.62) }, { bone: 'spine', geo: on(525, 588, 404, 436, itomaki, 0.04, 0.3, -0.04) }, { bone: 'hips', geo: on(525, 594, 492, 404, suzu, 0.06) }, { bone: 'hips', geo: on(525, 500, 400, 412, himo) }, { bone: 'footL', geo: on(525, 551, 1106, 515, beruto(1)) }, { bone: 'footR', geo: on(525, 449, 1106, 515, beruto(-1)) }, { bone: 'spine', geo: on(525, 500, 1200, 525, kasaKami), kasa: 1 }, { bone: 'spine', geo: on(525, 500, 1200, 525, kasaE), kasa: 2 }, { bone: 'handL', geo: on(525, 665, 636, 515, te(-1, false)) }, { bone: 'handR', geo: on(525, 335, 636, 515, te(1, true)), te: 1 }, { bone: 'handR', geo: on(525, 335, 636, 515, te(1, false)), te: 2 }],
  yoi: [{ bone: 'spine', geo: on(520, 500, 466, 501, obijime) }, { bone: 'spine', geo: on(520, 450, 500, 392, hanamusubi(0.95, 34), 0, -0.3) }, { bone: 'spine', geo: on(520, 558, 506, 396, hanamusubi(0.8, 44), 0, 0.45) }],
}
/** 体の絵と並べて浮かない明るさにし（体と同じく、絵の色を光の量に直してから出す）、水彩のような色むらと、ふちの濃い線を足す */
const iro = () => { const m = lac(); m.vertexShader = m.vertexShader.replace('void main(){', 'varying vec3 vO; void main(){ vO=position*%f;'.replace('%f', (1 / U).toFixed(2))); m.fragmentShader = m.fragmentShader.replace('void main(){', `varying vec3 vO; float h3(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); } float n3(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); } void main(){`).replace('+la)', '+la*.4)').replace('gl_FragColor=vec4(mist(c,vW),1.); }', 'gl_FragColor=vec4(mist(pow(max(c,vec3(0.)),vec3(2.2)),vW),1.);\n#include <colorspace_fragment>\n}').replace('vC*(d*', 'vC*(.84+.20*n3(vO*.07)+.22*n3(vO*.24)+.14*n3(vO*.8))*(1.-.45*smoothstep(.55,.95,1.-abs(dot(N,V))))*(1.08*d*'); return m }
const GEO = new Map<string, BufferGeometry[]>(); let MAT: ShaderMaterial | null = null
/** 人についた小物。体の骨にぴったりついて動く */
export class Komono {
  root = new Mesh(); private a: { m: Mesh; i: Item }[]; private M = new Matrix4(); /** 傘の開き。0 たたむ〜1 開く */ open = 0; private S = new Matrix4()
  static has(id: string) { return id in ITEMS }
  constructor(id: string) { let g = GEO.get(id); if (!g) GEO.set(id, (g = ITEMS[id].map((i) => i.geo()))); MAT ??= iro(); this.a = ITEMS[id].map((i, k) => { const m = new Mesh(g[k], MAT!); m.matrixAutoUpdate = false; m.frustumCulled = false; this.root.add(m); return { m, i } }); this.root.frustumCulled = false }
  /** 傘の柄を、右のこぶしに通す（柄の向きは変えず、横へずらすだけ） */
  private nigiru(rig: Rig, m: Matrix4) { const h = rig.bones[B.handR].matrixWorld.elements, f = rig.bones[B.foreR].matrixWorld.elements, e = m.elements; const d = [h[12] - f[12], h[13] - f[13], h[14] - f[14]], n = 0.07 / (Math.hypot(d[0], d[1], d[2]) || 1), a = Math.hypot(e[4], e[5], e[6]) || 1, y = [e[4] / a, e[5] / a, e[6] / a], q = [0, 1, 2].map((i) => h[12 + i] + d[i] * n - e[12 + i]), t = q[0] * y[0] + q[1] * y[1] + q[2] * y[2]; for (let i = 0; i < 3; i++) e[12 + i] += q[i] - y[i] * t }
  step(rig: Rig, fight: boolean) { for (const { m, i } of this.a) { m.visible = (!i.when || (i.when > 0) === fight) && (!i.te || (i.te === 1) === this.open > 0.5); if (!m.visible) continue; const b = rig.binds[i.bone]; m.matrix.copy(rig.bones[B[i.bone]].matrixWorld).multiply(this.M.makeTranslation(-b[0], -b[1], -b[2])); if (i.kasa) { const o = this.open, k = 0.085 + 0.915 * o; m.matrix.multiply(o > 0.5 ? HIRAKI : TATAMI); if (o > 0.5) this.nigiru(rig, m.matrix); else m.matrix.multiply(this.S.makeScale(0.86, 0.86, 0.86)); if (i.kasa === 1) { const h = 1 + (1 - o) * 1.55, y = KASA.top * U; m.matrix.multiply(this.S.makeTranslation(0, y, 0)).multiply(this.S.makeScale(k, h, k)).multiply(this.S.makeTranslation(0, -y, 0)) } } m.matrixWorldNeedsUpdate = true } }
}
