import { CanvasTexture, Vector3 } from 'three'
import type { Matrix4 } from 'three'
import type { Paint, Sculpt } from '../world/sculpt'
import { oval } from './bodies'
import { B } from './rig'

/** 人物づくりの共通の道具。顔、胴、腕、脚、布、絵の置き場所をここにまとめる */
export type C = [number, number, number]
export type R4 = [number, number, number, number]
/** 絵の置き場所（左、下、幅、高さ）。どの人物も同じ割りつけを使う */
export const Z = { face: [0.003, 0.503, 0.494, 0.494] as R4, cloth: [0.503, 0.503, 0.494, 0.494] as R4, long: [0.003, 0.253, 0.994, 0.244] as R4, a: [0.003, 0.003, 0.244, 0.244] as R4, b: [0.253, 0.003, 0.244, 0.244] as R4, c: [0.503, 0.003, 0.244, 0.244] as R4, d: [0.753, 0.003, 0.244, 0.244] as R4 }
export const on = (z: R4, u0 = 0, v0 = 0, w = 1, h = 1): R4 => [z[0] + u0 * z[2], z[1] + v0 * z[3], z[2] * w, z[3] * h]
export const pic = (uv: R4, b?: Paint['b'], more: Paint = {}): Paint => ({ c: [0.2, 0.2, 0.2], k: 7, uv, ...(b ? { b } : {}), ...more })
export const dice = (seed: number) => { let q = seed; return () => (q = (q * 16807) % 2147483647) / 2147483647 }
export const seq = <T>(n: number, f: (i: number, t: number) => T) => Array.from({ length: n + 1 }, (_, i) => f(i, i / n))
export const g3 = (x: number, y: number, z: number) => new Vector3(x, y, z)
const bump = (x: number, k: number) => Math.exp(-Math.pow(x * k, 2))

/** 顔と頭と首。jaw が大きいほど、あごが広い */
export const head = (k: Sculpt, skin: C, jaw = 0.56, nose = 1) => {
  k.grid(seq(20, (_, v) => seq(20, (_i, t) => { const u = t * 2 - 1, a = u * 1.3, w = 0.104 * (v < 0.5 ? jaw * 0.62 + (1 - jaw * 0.62) * Math.pow(Math.sin(Math.min(1, v / 0.5) * 1.57), jaw < 0.2 ? 0.8 : 0.62) : 1), n = bump(v - 0.385, 11) * bump(u, 7.5) * 0.017 * nose + bump(v - 0.5, 9) * bump(u, 11) * 0.007, l = bump(v - 0.205, 15) * bump(u, 5) * 0.007, e = bump(v - 0.51, 12) * bump(Math.abs(u) - 0.31, 7) * 0.006; return g3(Math.sin(a) * w, 1.515 + v * 0.225, Math.cos(a) * (0.104 * (0.7 + 0.3 * Math.sqrt(Math.min(1, v * 3.6))) + 0.012) + n + l - e + 0.004) })), pic(Z.face, [B.head]))
  oval(k, [[0.044, 0.055, 1.5, -0.022], [jaw < 0.2 ? 0.052 : 0.078, 0.092, 1.535, -0.022], [jaw < 0.2 ? 0.088 : 0.101, 0.112, 1.62, -0.016], [0.103, 0.118, 1.7, -0.014], [0.07, 0.09, 1.765, -0.014], [0.001, 0.001, 1.782, -0.014]], 18, { b: [B.head], c: skin })
  oval(k, [[0.056, 0.058, 1.4, -0.004], [0.043, 0.046, 1.47, -0.002], [0.045, 0.05, 1.56, -0.006]], 14, { b: [B.spine, B.head], c: skin })
}
export const ears = (k: Sculpt, skin: C) => { for (const s of [-1, 1]) k.grid(seq(4, (_, v) => seq(6, (_i, u) => g3(s * (0.104 + 0.014 * Math.sin(v * 3.1)), 1.585 + v * 0.056, -0.008 + (u - 0.5) * 0.03 * Math.sin(0.3 + v * 2.5)))), { b: [B.head], c: skin }) }
/** 頭のまるみ。a は横から正面へまわる角度、h は生えぎわから頭頂まで */
export const dome = (a: number, h: number, up = 0, w = 0.113, d = 0.128, y0 = 1.7, top = 0.135, drop = 0.09): C => { const t = Math.min(1, Math.max(0, h)), r = Math.sqrt(Math.max(0, 1 - Math.pow(t, 2.4))), b = 0.5 - 0.5 * Math.sin(a); return [Math.cos(a) * (w * r + up), y0 - b * drop + t * (top + b * drop) + up * t, Math.sin(a) * (d * r + up) - 0.012 - b * 0.012 * r] }
export const cap = (k: Sculpt, o: Paint, f: (a: number, h: number) => C, nu = 28, nv = 9) => k.grid(seq(nv, (_, h) => seq(nu, (_i, u) => g3(...f(u * Math.PI * 2, h)))), o)
/** 横から見た体の線。[横, 奥, 高さ] */
export const BODY: [number, number, number][] = [[0.13, 0.115, 0.95], [0.122, 0.1, 1.04], [0.115, 0.09, 1.12], [0.128, 0.1, 1.22], [0.146, 0.108, 1.32], [0.158, 0.1, 1.395], [0.12, 0.08, 1.437], [0.052, 0.055, 1.465]]
export const torso = (k: Sculpt, o: Paint, sx = 1, sz = 1, add = 0, from = 0, to = 8) => oval(k, BODY.slice(from, to).map(([x, z, y]) => [x * sx + add, z * sz + add, y]), 22, { b: [B.hips, B.spine], bw: (v) => Math.min(1, v * 2.4), ...o })
export const side = (s: number) => (s > 0 ? { arm: B.armL, fore: B.foreL, hand: B.handL, leg: B.legL, shin: B.shinL, foot: B.footL } : { arm: B.armR, fore: B.foreR, hand: B.handR, leg: B.legR, shin: B.shinR, foot: B.footR })
export const arm = (k: Sculpt, s: number, o: Paint, r = 1, add = 0) => { const q = side(s); oval(k, ([[0.03, 0.035, 1.445, 0, 0.13], [0.05, 0.054, 1.425, 0, 0.168], [0.052, 0.057, 1.385, 0, 0.196], [0.045, 0.05, 1.3, 0, 0.212], [0.039, 0.044, 1.19, 0, 0.226], [0.04, 0.044, 1.12, 0.002, 0.231], [0.037, 0.041, 1.05, 0.004, 0.235], [0.027, 0.031, 0.93, 0.004, 0.24]] as [number, number, number, number, number][]).map(([x, z, y, d, c]) => [x * r + add, z * r + add, y, d, s * c]), 14, { b: [q.arm, q.fore], bw: (v) => Math.max(0, Math.min(1, (v - 0.42) * 4)), ...o }) }
export const hand = (k: Sculpt, s: number, c: C, r = 1, tip = c) => { const o: Paint = { b: [side(s).hand], c }; oval(k, ([[0.022, 0.028, 0.935, 0.003], [0.02, 0.036, 0.9, 0.006], [0.017, 0.039, 0.865, 0.01], [0.012, 0.036, 0.845, 0.012]] as [number, number, number, number][]).map(([x, z, y, d]) => [x * r, z * r, y, d, s * 0.24]), 10, o); for (let f = 0; f < 4; f++) k.tube([[s * 0.24, 0.855, -0.015 + f * 0.018], [s * 0.236, 0.82, -0.017 + f * 0.0185], [s * 0.226, 0.788 + Math.abs(f - 1.6) * 0.006, -0.016 + f * 0.018]], (t) => (0.0088 - t * 0.0028) * r, 5, { ...o, c: tip }); k.tube([[s * 0.232, 0.905, 0.03], [s * 0.218, 0.873, 0.052], [s * 0.21, 0.843, 0.056]], (t) => (0.0108 - t * 0.0035) * r, 5, { ...o, c: tip }) }
const LEG: [number, number, number, number, number][] = [[0.086, 0.097, 0.93, -0.004, 0.074], [0.09, 0.1, 0.84, 0, 0.09], [0.078, 0.086, 0.7, 0.004, 0.1], [0.056, 0.062, 0.54, 0.006, 0.107], [0.052, 0.056, 0.48, 0.002, 0.109], [0.056, 0.063, 0.38, -0.012, 0.11], [0.046, 0.052, 0.25, -0.01, 0.11], [0.036, 0.042, 0.12, -0.008, 0.11], [0.036, 0.044, 0.07, -0.006, 0.11]]
export const leg = (k: Sculpt, s: number, o: Paint, r = 1, add = 0, lobe: (a: number) => number = () => 1) => { const q = side(s); oval(k, LEG.map(([x, z, y, d, c]) => [x * r + add, z * r + add, y, d, s * c]), 16, { b: [q.leg, q.shin], bw: (v) => Math.max(0, Math.min(1, (v - 0.4) * 5)), ...o }, lobe) }
/** くつ。底は別の色 */
export const shoe = (k: Sculpt, s: number, o: Paint, sole: Paint, big = 1, up = 0.03) => {
  const b: Paint['b'] = [side(s).foot], x = s * 0.11
  k.grid([[0, -0.08, 0.75], [0.055, -0.088, 0.98], [0.08, -0.03, 1.08], [0.066, 0.045, 1.12], [0.044, 0.115, 1.12], [0.012, 0.162, 0.75]].map(([h, z, w]) => seq(10, (_, t) => { const a = t * Math.PI; return g3(x + Math.cos(a) * 0.05 * w * big, up + Math.sin(a) * (h * big + 0.024), z * big) })), { ...o, b })
  oval(k, [[0.001, 0.001, 0.002, 0.036, x], [0.052 * big, 0.126 * big, 0.003, 0.036, x], [0.058 * big, 0.133 * big, up * 0.6, 0.036, x], [0.055 * big, 0.128 * big, up + 0.012, 0.036, x], [0.001, 0.001, up + 0.013, 0.036, x]], 18, { ...sole, b })
}
export const ring = (k: Sculpt, y: number, w: number, d: number, h: number, x: number, z: number, o: Paint, n = 14) => oval(k, [[w * 0.985, d * 0.985, y + h, z, x], [w * 1.03, d * 1.03, y + h * 0.75, z, x], [w * 1.03, d * 1.03, y + h * 0.25, z, x], [w * 0.985, d * 0.985, y, z, x]], n, o)
/** 体に沿う帯。太さ w */
export const strap = (k: Sculpt, pts: C[], w: number | ((t: number) => number), o: Paint, rib = 0.003) => { const P = pts.map((p) => g3(...p)); k.grid(P.map((p, i) => { const t = new Vector3().subVectors(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)]).normalize(), out = g3(p.x * 0.6, 0, p.z).normalize(), s = new Vector3().crossVectors(t, out).normalize(), W = typeof w === 'number' ? w : w(i / (P.length - 1)); return seq(6, (_, x) => p.clone().addScaledVector(s, (x - 0.5) * W).addScaledVector(out, Math.cos((x - 0.5) * 3) * 0.006 + rib * Math.sin(x * 22))) }), o) }
export const disc = (k: Sculpt, m: Matrix4, r: number, o: Paint, rim: Paint, dent = 0.004) => k.at(m, () => { k.grid(seq(4, (_, v) => seq(20, (_i, u) => { const a = u * Math.PI * 2; return g3(Math.cos(a) * v * r, Math.sin(a) * v * r, dent * (1 - v * v)) })), o); k.tube(seq(20, (_, u) => { const a = u * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r, 0] as C }), r * 0.085, 5, rim) })
export const ball = (k: Sculpt, m: Matrix4, x: number, y: number, z: number, o: Paint, n = 12, h = 6, lobe: (a: number) => number = () => 1) => k.at(m, () => oval(k, seq(h, (_, t) => [Math.max(0.0005, Math.sin(t * Math.PI) * x), Math.max(0.0005, Math.sin(t * Math.PI) * z), -Math.cos(t * Math.PI) * y] as C), n, o, lobe))
/** かどの丸い箱。奥行きの丸みは pow で決める */
export const box = (p: number) => (a: number) => Math.pow(Math.pow(Math.abs(Math.cos(a)), p) + Math.pow(Math.abs(Math.sin(a)), p), -1 / p)
/** 腰から下の布。slit は切れ込みの向き、gap は開き具合、hem は裾の高さ */
export const skirt = (k: Sculpt, o: Paint, q: { slit: number; gap: number; hem: (u: number) => number; w: (v: number) => number; top?: number; fold?: number; n?: number; deep?: number; sway?: number; back?: number; edge?: Paint }) => {
  const top = q.top ?? 0.985, N = q.n ?? 44, sw = q.sway ?? 0.5, p = (u: number, v: number, up = 0) => { const g = 0.03 + v * q.gap, a = q.slit + g + u * (Math.PI * 2 - g * 2), y = top - v * (top - q.hem(u)), r = (q.fold ?? 0.01) * v * Math.sin(a * 11 + v * 2) + 0.003 * Math.sin(a * 23) + up, w = q.w(v), z = Math.sin(a) * (w * (q.deep ?? 0.88) + r); return g3(Math.cos(a) * (w + r), y, z - v * v * (q.back ?? 0.02) * (1 - Math.sin(a)) * 0.5) }, sd = (u: number, v: number) => Math.min(1, Math.max(0, 0.5 + p(u, v).x / 0.3)), b: Paint['b'] = [B.legR, B.legL], w = (_: number, v: number) => v * v * sw
  k.grid(seq(12, (_, v) => seq(N, (_i, u) => p(u, v))), { ...o, b, bw: (v, u = 0) => sd(u, v), w }); if (q.edge) { k.tube(seq(N, (_, u) => p(u, 1, 0.001).toArray() as C), 0.0045, 4, { ...q.edge, b, bw: (v) => sd(v, 1), w: sw }); for (const u of [0, 1]) k.tube(seq(12, (_, v) => p(u, v, 0.002).toArray() as C), 0.0045, 4, { ...q.edge, b, bw: (v) => sd(u, v), w }) }
  return p
}

/* ---- 絵 ---- */
export type G = CanvasRenderingContext2D
export const atlas = (S: number, draw: (zone: (r: R4, f: (w: number, h: number) => void) => void, g: G) => void) => {
  const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d')!; g.lineCap = g.lineJoin = 'round'
  draw((r, f) => { g.save(); g.beginPath(); const x = Math.floor(r[0] * S - 3), y = Math.floor((1 - r[1] - r[3]) * S - 3), w = Math.floor(r[2] * S + 6), h = Math.floor(r[3] * S + 6); g.rect(x, y, w, h); g.clip(); g.translate(x, y); f(w, h); g.restore() }, g)
  const t = new CanvasTexture(c); t.anisotropy = 8; return t
}
export const hex = (c: string): C => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) as C
/** 点ごとに色を決めて塗る。f は 0〜1 の横と縦（下が0）から色を返す */
export const pixels = (g: G, w: number, h: number, f: (u: number, v: number) => C) => { const im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = f(x / w, 1 - y / h), o = (y * w + x) * 4; im.data[o] = c[0]; im.data[o + 1] = c[1]; im.data[o + 2] = c[2]; im.data[o + 3] = 255 } const t = g.getTransform(); g.putImageData(im, Math.round(t.e), Math.round(t.f)) }
/** 色の帯。t が進むと次の色へなめらかに移る */
export const ramp = (cs: C[], hard = 0) => (t: number): C => { const n = cs.length, x = (((t % 1) + 1) % 1) * n, i = Math.floor(x), f = Math.min(1, Math.max(0, (x - i - hard) / (1 - hard))), a = cs[i % n], b = cs[(i + 1) % n]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f] }
/** 絵の具を流したような模様。0〜1 をくり返す値と、細い筋 */
export const fluid = (u: number, v: number, s = 0, z = 1) => { let x = u * 6.283 * z, y = v * 6.283 * z; for (let i = 1; i < 5; i++) { const a = x + (0.9 / i) * Math.sin(i * y * 0.8 + s + i * 1.7), b = y + (0.9 / i) * Math.cos(i * x * 0.7 + s * 1.3 + i * 0.9); x = a; y = b } return { t: x * 0.22 + y * 0.3, f: 0.5 + 0.5 * Math.sin(x * 9 + y * 13) } }
/** 髪の束 */
export const strands = (g: G, w: number, h: number, base: string, cols: string[], n: number, wave = 0, seed = 5) => { const R = dice(seed); g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { g.strokeStyle = cols[(R() * cols.length) | 0]; g.globalAlpha = 0.25 + R() * 0.6; g.lineWidth = 1 + R() * 3.4; const x = R() * w, a = R() * 6; g.beginPath(); for (let y = -10; y <= h + 10; y += 10) g.lineTo(x + Math.sin(y * 0.03 + a) * wave, y); g.stroke() } g.globalAlpha = 1 }
export type Look = { skin: string; warm: string; dark: string; iris: string; ring: string; lipA: string; lipB: string; brow: string; lid?: string; blush?: string; eye?: number; man?: boolean; soft?: boolean; low?: number; under?: (g: G, w: number, h: number) => void; over?: (g: G, X: (u: number) => number, Y: (v: number) => number) => void }
const veil = (c: string, a: number) => { const [r, g, b] = hex(c); return `rgba(${r},${g},${b},${a})` }
/** 顔の絵。骨格の影、目、眉、口を描く */
export const visage = (g: G, w: number, h: number, L: Look) => {
  const X = (u: number) => w / 2 + u * w * 0.5, Y = (v: number) => (1 - v) * h, soft = (u: number, v: number, rx: number, ry: number, c: string, a: number) => { g.save(); g.translate(X(u), Y(v)); g.scale(rx * w * 0.00133, ry * w * 0.00133); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, veil(c, a)); q.addColorStop(1, veil(c, 0)); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore() }
  g.fillStyle = L.skin; g.fillRect(0, 0, w, h); L.under?.(g, w, h)
  soft(0, 0.8, 200, 90, L.warm, 0.32); soft(0, 0.46, 24, 120, L.warm, 0.5); soft(0, 0.365, 24, 20, L.warm, 0.45); soft(0, 0.07, 70, 34, L.warm, 0.3)
  for (const s of [-1, 1]) { soft(s * 0.42, 0.37 - (L.low ?? 0), 105, 66, L.blush ?? L.warm, 0.4); soft(s * 0.72, 0.16, 150, 170, L.dark, 0.18); soft(s * 0.1, 0.5, 24, 70, L.dark, 0.26); soft(s * 0.31, 0.548 - (L.low ?? 0), 84, 36, L.lid ?? L.dark, L.lid ? 0.7 : 0.42); soft(s * 0.092, 0.352, 15, 15, L.dark, 0.42); soft(s * 0.048, 0.338, 9, 5, '#1a0808', 0.85) }
  const z = (w / 760) * (L.eye ?? 1.3)
  for (const s of [-1, 1]) {
    g.save(); g.translate(X(s * 0.31), Y(0.51 - (L.low ?? 0))); g.scale(z * s, z * (L.man ? 0.86 : L.soft ? 1.14 : 1.06)); g.save(); g.beginPath(); g.moveTo(-47, 8); g.quadraticCurveTo(-12, L.soft ? -34 : -27, 46, L.soft ? -3 : -8); g.quadraticCurveTo(10, L.soft ? 27 : 23, -47, 8); g.closePath(); g.fillStyle = '#eee6e2'; g.fill(); g.clip(); const ir = g.createRadialGradient(0, -2, 4, 0, -2, 20); ir.addColorStop(0, L.ring); ir.addColorStop(L.soft ? 0.35 : 0.6, L.iris); ir.addColorStop(1, '#120808'); g.fillStyle = ir; g.beginPath(); g.arc(0, -3, L.soft ? 23 : 19.5, 0, 7); g.fill(); g.fillStyle = '#080408'; g.beginPath(); g.arc(0, -3, L.soft ? 11 : 9, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(-6 * s, -10, 4.8, 0, 7); g.fill(); g.fillStyle = 'rgba(20,6,10,.36)'; g.fillRect(-60, -34, 120, 17); g.restore()
    g.strokeStyle = '#160a10'; g.lineWidth = L.man ? 5 : 7.5; g.beginPath(); g.moveTo(-48, 9); g.quadraticCurveTo(-12, L.soft ? -36 : -29, 48, L.soft ? -4 : -9); if (!L.man) g.lineTo(L.soft ? 55 : 62, L.soft ? -9 : -18); g.stroke(); g.strokeStyle = veil(L.dark, 0.6); g.lineWidth = 3; g.beginPath(); g.moveTo(-40, 11); g.quadraticCurveTo(8, 24, 46, -5); g.stroke(); g.beginPath(); g.moveTo(-42, -14); g.quadraticCurveTo(-6, -42, 46, -22); g.stroke()
    g.strokeStyle = L.brow; for (let i = 0; i < 8; i++) { g.lineWidth = (L.man ? 13 : L.soft ? 6 : 8) - Math.abs(i - 2) * (L.soft ? 0.7 : 1.1); g.beginPath(); g.moveTo(-48 + i * 13, -46 - Math.sin((i / 8) * 2.4) * 14); g.lineTo(-48 + (i + 1.1) * 13, -46 - Math.sin(((i + 1) / 8) * 2.4) * 14); g.stroke() } g.restore()
  }
  g.save(); g.translate(X(0), Y(0.2)); g.scale(L.man ? 1.12 : L.soft ? 0.76 : 0.94, L.man ? 0.9 : L.soft ? 0.92 : 1.14); g.translate(-X(0), -Y(0.2)); const lip = (p: number[][], c: string) => { g.fillStyle = c; g.beginPath(); g.moveTo(X(p[0][0]), Y(p[0][1])); for (let i = 1; i < p.length; i += 2) g.quadraticCurveTo(X(p[i][0]), Y(p[i][1]), X(p[i + 1][0]), Y(p[i + 1][1])); g.fill() }
  lip([[-0.165, 0.207], [-0.07, 0.248], [-0.025, 0.245], [0, 0.234], [0.025, 0.245], [0.07, 0.248], [0.165, 0.207], [0, 0.2], [-0.165, 0.207]], L.lipA); lip([[-0.165, 0.207], [0, 0.2], [0.165, 0.207], [0.08, 0.148], [0, 0.146], [-0.08, 0.148], [-0.165, 0.207]], L.lipB); soft(0, 0.172, 32, 8, '#ffffff', 0.3); g.strokeStyle = 'rgba(40,10,16,.85)'; g.lineWidth = w * 0.0045; g.beginPath(); g.moveTo(X(-0.165), Y(0.207 + (L.soft ? 0.012 : 0))); g.quadraticCurveTo(X(0), Y(0.197 - (L.soft ? 0.008 : 0)), X(0.165), Y(0.207 + (L.soft ? 0.012 : 0))); g.stroke(); g.restore()
  L.over?.(g, X, Y)
}
/** 石を割ったようなタイル。色は f が決める */
export const mosaic = (g: G, w: number, h: number, n: number, f: (u: number, v: number, r: number) => string, seed = 3, gap = 'rgba(6,8,22,.9)') => { const R = dice(seed), s = w / n; g.fillStyle = gap; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += s) { let x = -R() * s; while (x < w) { const l = s * (0.7 + R() * 1.1), t = s * (R() < 0.12 ? 1.9 : 0.9); g.fillStyle = f((x + l / 2) / w, 1 - (y + s / 2) / h, R()); g.beginPath(); g.moveTo(x + 1 + R() * 1.5, y + 1); g.lineTo(x + l - 1, y + 1 + R() * 1.5); g.lineTo(x + l - 1 - R() * 1.5, y + t - 1); g.lineTo(x + 1, y + t - 1 - R() * 1.5); g.fill(); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x + 2, y + 2, l - 4, 2); x += l } } }
