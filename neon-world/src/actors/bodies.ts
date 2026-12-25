import { Matrix4, Vector3 } from 'three'
import { Sculpt } from '../world/sculpt'
import type { Paint } from '../world/sculpt'
import { B } from './rig'

const INK: [number, number, number] = [0.02, 0.016, 0.05], BONE: [number, number, number] = [0.5, 0.47, 0.6], PLATE: [number, number, number] = [0.05, 0.04, 0.1], GOLD: [number, number, number] = [0.5, 0.3, 0.09], CLOTH: [number, number, number] = [0.2, 0.05, 0.3]
export const T = (x: number, y: number, z: number, ry = 0, rx = 0, rz = 0, s = 1) => new Matrix4().makeTranslation(x, y, z).multiply(new Matrix4().makeRotationY(ry)).multiply(new Matrix4().makeRotationX(rx)).multiply(new Matrix4().makeRotationZ(rz)).multiply(new Matrix4().makeScale(s, s, s))
/** 楕円の輪を積んだ胴 [横, 奥, 高さ, 前後] */
export const oval = (k: Sculpt, p: [number, number, number, number?, number?][], n: number, o: Paint, lobe: (a: number) => number = () => 1) => k.grid(p.map(([w, d, y, z = 0, x = 0]) => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI * 2, l = lobe(a); return new Vector3(x + Math.cos(a) * w * l, y, z + Math.sin(a) * d * l) })), o, 6, 3)
/** 湾曲した一枚の鎧板 */
export const plate = (k: Sculpt, w: number, h: number, bend: number, o: Paint, edge: Paint) => {
  const r = (y: number, z: number, s = 1) => Array.from({ length: 7 }, (_, i) => { const u = (i / 6) * 2 - 1; return new Vector3(u * w * 0.5 * s, y, z - u * u * bend) })
  k.grid([r(0, 0, 0.94), r(-h * 0.5, 0.012), r(-h, 0.02, 1.03)], o); k.grid([r(-h, 0.02, 1.03), r(-h - 0.012, 0.012, 1.03), r(-h, 0, 1.02)], edge); k.grid([r(0, -0.012, 0.94), r(-h, 0.004, 1.02)], { ...o, e: undefined, k: 0 })
}
const katana = (k: Sculpt, len: number, b: number, e: Paint) => {
  const n = 14, c = (t: number) => t * t * len * 0.09, w = (t: number) => 0.019 * (t > 0.93 ? (1 - t) / 0.07 : 1), at = (t: number, s: number, x: number) => new Vector3(x, c(t) + s * w(t), 0.14 + t * len)
  const row = (s: number, x: number) => Array.from({ length: n + 1 }, (_, i) => at(i / n, s, x)); k.grid([row(1, 0), row(0.1, 0.005), row(-1, 0)], { b: [b], c: [0.4, 0.42, 0.6], ...e }, 1, 1); k.grid([row(1, 0), row(0.1, -0.005), row(-1, 0)], { b: [b], c: [0.4, 0.42, 0.6], ...e }, 1, 1)
  // 刃先だけを強く光らせる線
  k.tube(row(-1.05, 0).map((p) => p.toArray() as [number, number, number]), 0.0042, 4, { b: [b], c: BONE, e: [0.4, 0.4, 1.4], k: 6 })
}

const SKIN: [number, number, number] = [0.62, 0.44, 0.38], WHITE: [number, number, number] = [0.46, 0.44, 0.53], RED: [number, number, number] = [0.42, 0.035, 0.05], HAIR: [number, number, number] = [0.028, 0.02, 0.07]
/** 剣の巫女。白衣と緋袴に、薄い機甲を重ねる */
export const miko = () => {
  const k = new Sculpt()
  // 顔。目と紅は faceTexture の絵を貼る（k:7）
  const mask = (u: number, v: number, o = 0) => { const a = u * 1.25, w = 0.115 * (v < 0.4 ? 0.62 + v * 0.95 : 1) + o; return new Vector3(Math.sin(a) * w, 1.525 + v * 0.215, Math.cos(a) * (w + 0.018 + 0.012 * Math.exp(-Math.pow((v - 0.36) * 9, 2)) * Math.cos(a * 2)) + 0.004) }
  k.grid(Array.from({ length: 11 }, (_, j) => Array.from({ length: 13 }, (_, i) => mask((i / 12) * 2 - 1, j / 10))), { b: [B.head], c: SKIN, k: 7 })
  // 髪。頭のまわりを包み、前髪と横髪を下ろし、背へ長く流す
  oval(k, [[0.1, 0.112, 1.56, -0.03], [0.118, 0.13, 1.62, -0.02], [0.124, 0.139, 1.69, -0.012], [0.108, 0.125, 1.765, -0.01], [0.062, 0.078, 1.812, -0.01], [0.001, 0.001, 1.824, -0.01]], 18, { b: [B.head], c: HAIR })
  for (let i = 0; i < 9; i++) { const u = (i / 8) * 2 - 1, a = u * 1.12, l = 0.1 + 0.035 * Math.abs(u) + (i % 2) * 0.022; k.tube(Array.from({ length: 6 }, (_, j) => { const t = j / 5; return [Math.sin(a + u * t * 0.06) * (0.112 + t * 0.012 - t * t * 0.006), 1.768 - t * l - t * t * 0.02, Math.cos(a) * (0.124 + Math.sin(t * 2.4) * 0.016)] as [number, number, number] }), (t) => 0.021 * Math.sin(Math.PI * (0.32 + t * 0.66)) + 0.001, 5, { b: [B.head], c: HAIR }) }
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) k.tube(Array.from({ length: 8 }, (_, j) => { const t = j / 7; return [s * (0.112 + i * 0.012 + Math.sin(t * 2.6) * 0.014), 1.7 - t * (0.34 - i * 0.05), 0.075 - i * 0.03 + t * 0.03] as [number, number, number] }), (t) => 0.02 * (1 - t * t) + 0.002, 5, { b: [B.head, B.hair], bw: (v) => v * 0.35, c: HAIR, w: (_, v) => v * v * 0.25 })
  for (let i = 0; i < 13; i++) { const u = (i / 12) * 2 - 1, a = u * 1.25; k.tube(Array.from({ length: 13 }, (_, j) => { const t = j / 12, pin = Math.exp(-Math.pow((t - 0.3) * 4.2, 2)); return [Math.sin(a) * (0.11 + t * 0.05) * (1 - pin * 0.55), 1.72 - t * (0.98 - 0.1 * Math.abs(u)), -0.045 - Math.cos(a) * (0.1 + t * 0.02) * (1 - pin * 0.35) - Math.sin(t * 2.5) * 0.045] as [number, number, number] }), (t) => (i % 4 === 2 ? 0.02 : 0.043) * Math.sin(Math.PI * (0.22 + t * 0.76)) + 0.0015, 5, { b: [B.head, B.hair], bw: (v) => Math.min(1, Math.max(0, v - 0.12) * 1.9), c: i % 4 === 2 ? [0.1, 0.03, 0.16] : HAIR, e: i % 4 === 2 ? [0.1, 0.35, 0] : [0.02, 0, 0.02], w: (_, v) => v * v * 0.6 }) }
  // 髪を束ねる白い檀紙と紅の結び
  k.at(T(0, 1.435, -0.155, 0, 0.05), () => { oval(k, [[0.062, 0.045, -0.1], [0.072, 0.054, -0.03], [0.068, 0.052, 0.06], [0.05, 0.04, 0.085]], 12, { b: [B.hair], c: WHITE, e: [0.05, 0.05, 0.12] }); oval(k, [[0.072, 0.056, -0.012], [0.078, 0.062, 0.004], [0.072, 0.056, 0.02]], 12, { b: [B.hair], c: RED, e: [0, 0.9, 0.1] }); for (const s of [-1, 1]) { k.tube([[0, 0, -0.06], [s * 0.05, 0.05, -0.085], [s * 0.105, 0.03, -0.08], [s * 0.06, -0.015, -0.07], [0, 0, -0.06]], 0.0085, 4, { b: [B.hair], c: RED, e: [0, 1.1, 0.1] }); k.tube([[0, 0, -0.06], [s * 0.03, -0.14, -0.08], [s * 0.05, -0.34, -0.075]], 0.007, 4, { b: [B.hair], c: RED, e: [0, 1.1, 0.1], w: 0.3 }) } })
  // 天冠。金の花びらと、耳もとで揺れる灯りの飾り
  k.at(T(0, 1.742, 0.0, 0, -0.16), () => oval(k, [[0.122, 0.137, -0.008], [0.127, 0.142, 0.002], [0.122, 0.137, 0.012]], 22, { b: [B.head], c: GOLD, e: [0, 0, 0.5], k: 10 }))
  for (let i = 0; i < 7; i++) { const a = ((i - 3) / 3) * 0.72, h = 0.082 - Math.abs(i - 3) * 0.013; k.at(T(Math.sin(a) * 0.124, 1.752, Math.cos(a) * 0.138, a, -0.12, -a * 0.35), () => k.petal(h, 0.012, 0.12, 0.2, { b: [B.head], c: GOLD, e: [0, 0.05, 0.4], k: 10 }, 2, 5)) }
  k.move(0, 1.768, 0.15, () => k.lathe([[0.001, -0.02], [0.016, 0], [0.001, 0.02]], 8, { b: [B.head], c: GOLD, e: [0, 1.6, 0.4] }))
  for (const s of [-1, 1]) { k.at(T(s * 0.132, 1.71, 0.028, s * 1.3), () => { for (let i = 0; i < 5; i++) k.at(T(0, 0, 0, 0, 0, (i / 5) * Math.PI * 2), () => k.petal(0.042, 0.017, 0.5, 0.3, { b: [B.head], c: [0.5, 0.2, 0.26], e: [0, 0.55, 0.1] }, 2, 3)) }); for (let q = 0; q < 2; q++) { k.tube([[s * 0.142, 1.69, 0.03 + q * 0.018], [s * (0.15 + q * 0.004), 1.6, 0.034 + q * 0.018], [s * 0.15, 1.54 - q * 0.03, 0.036 + q * 0.018]], 0.0025, 3, { b: [B.head], c: GOLD, e: [0, 0, 0.8], k: 10, w: 0.05 }); k.move(s * 0.15, 1.53 - q * 0.03, 0.036 + q * 0.018, () => k.lathe([[0.001, -0.014], [0.0095, 0], [0.001, 0.012]], 6, { b: [B.head], c: GOLD, e: [0, 0.2, 2], k: 10, w: 0.05 })) } }
  // 首と襟
  oval(k, [[0.046, 0.05, 1.4], [0.04, 0.043, 1.56]], 10, { b: [B.spine, B.head], c: SKIN })
  for (const s of [-1, 1]) k.tube([[s * 0.075, 1.475, -0.07], [s * 0.088, 1.47, 0.0], [s * 0.055, 1.4, 0.085], [-s * 0.02, 1.28, 0.125]], 0.021, 6, { b: [B.spine], c: s > 0 ? WHITE : RED, e: s > 0 ? [0, 0, 0] : [0, 0.35, 0.05] })
  // 胴
  oval(k, [[0.115, 0.095, 0.98], [0.118, 0.098, 1.08], [0.148, 0.112, 1.22], [0.168, 0.118, 1.33], [0.15, 0.098, 1.42], [0.06, 0.06, 1.475]], 18, { b: [B.hips, B.spine], bw: (v) => Math.min(1, v * 3), c: WHITE, ao: [0.7, 1] })
  for (let i = 1; i < 4; i++) { const y = 1.36 - i * 0.075, g = 1 - i * 0.075; oval(k, [[0.172 * g, 0.127 * g, y - 0.075], [0.18 * g, 0.135 * g, y - 0.07], [0.168 * g, 0.124 * g, y]], 20, { b: [B.spine], c: i % 2 ? PLATE : [0.09, 0.065, 0.15], ao: [0.7, 1.4] }); oval(k, [[0.182 * g, 0.137 * g, y - 0.071], [0.181 * g, 0.136 * g, y - 0.062]], 20, { b: [B.spine], c: GOLD, e: i % 2 ? [0, 0.7, 0] : [0, 0, 0.8] }) }
  k.at(T(0, 1.27, -0.142, Math.PI), () => k.grid([[-1, 1].map((x) => new Vector3(x * 0.1, -0.1, 0)), [-1, 1].map((x) => new Vector3(x * 0.1, 0.1, 0))], { b: [B.spine], c: INK, e: [0, 0.2, 1.5], k: 5 }))
  k.move(0, 1.3, 0.135, () => k.at(T(0, 0, 0, 0, Math.PI / 2), () => k.lathe([[0.03, -0.01], [0.034, 0.006], [0.02, 0.014], [0.001, 0.016]], 12, { b: [B.spine], c: GOLD, e: [0, 0.2, 1.8] })))
  oval(k, [[0.13, 0.108, 0.965], [0.136, 0.114, 1.0], [0.134, 0.112, 1.06], [0.124, 0.102, 1.085]], 18, { b: [B.hips], c: RED, e: [0.05, 0.3, 0], k: 2 })
  k.tube([[-0.1, 1.03, 0.115], [0, 1.035, 0.128], [0.1, 1.03, 0.115]], 0.012, 5, { b: [B.hips], c: GOLD, e: [0, 0, 0.7], k: 10 })
  for (const s of [-1, 1]) {
    const arm = s > 0 ? B.armL : B.armR, fore = s > 0 ? B.foreL : B.foreR, hand = s > 0 ? B.handL : B.handR, leg = s > 0 ? B.legL : B.legR, shin = s > 0 ? B.shinL : B.shinR, foot = s > 0 ? B.footL : B.footR
    // 肩当ては左だけ。右は白衣の袖を大きく見せる
    if (s > 0) for (let i = 0; i < 3; i++) k.at(T(s * (0.262 + i * 0.012), 1.475 - i * 0.056, 0, (s * Math.PI) / 2, 0.24 - i * 0.02), () => plate(k, 0.215 + i * 0.012, 0.068, 0.05, { b: [arm], c: i % 2 ? PLATE : [0.09, 0.065, 0.15], ao: [1.4, 0.8] }, { b: [arm], c: GOLD, e: i % 2 ? [0, 1.5, 0] : [0, 0, 1.6] }))
    // 白衣の大きな袖と籠手
    oval(k, [[0.062, 0.064, 1.44, 0, s * 0.18], [0.068, 0.074, 1.34, 0, s * 0.212], [0.086, 0.12, 1.2, -0.03, s * 0.23], [0.098, 0.185, 1.06, -0.085, s * 0.24], [0.1, 0.22, 0.985, -0.12, s * 0.245], [0.086, 0.2, 0.98, -0.12, s * 0.245]], 18, { b: [arm, fore], bw: (v) => Math.max(0, Math.min(1, (v - 0.35) * 1.9)), c: WHITE, ao: [1, 0.72], w: (_, v) => v * v * 0.3 }, (a) => 1 + 0.045 * Math.cos(a * 6))
    k.tube(Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * Math.PI * 2, l = 1 + 0.045 * Math.cos(a * 6); return [s * 0.245 + Math.cos(a) * 0.101 * l, 0.985, -0.12 + Math.sin(a) * 0.222 * l] as [number, number, number] }), 0.0065, 4, { b: [fore], c: RED, e: s > 0 ? [0, 0.1, 1.5] : [0, 1.4, 0.1], w: 0.3 })
    oval(k, [[0.04, 0.043, 1.15, 0, s * 0.232], [0.046, 0.05, 1.08, 0, s * 0.235], [0.036, 0.04, 0.93, 0, s * 0.24], [0.042, 0.045, 0.915, 0, s * 0.24]], 10, { b: [fore], c: PLATE, ao: [1.3, 0.8] })
    k.tube([[s * 0.285, 1.09, 0], [s * 0.283, 1.0, 0.004], [s * 0.28, 0.93, 0]], 0.0075, 5, { b: [fore], c: INK, e: [0, 0, 2] }); k.at(T(s * 0.24, 1.0, 0.048, 0, 0.06), () => plate(k, 0.07, 0.13, 0.018, { b: [fore], c: [0.14, 0.1, 0.28] }, { b: [fore], c: GOLD, e: [0, 1, 0] }))
    oval(k, [[0.022, 0.03, 0.92, 0.0, s * 0.24], [0.03, 0.043, 0.885, 0.008, s * 0.24], [0.029, 0.042, 0.84, 0.014, s * 0.24], [0.012, 0.024, 0.815, 0.016, s * 0.24]], 9, { b: [hand], c: INK }); k.tube([[s * 0.215, 0.89, 0.03], [s * 0.2, 0.865, 0.052], [s * 0.212, 0.845, 0.062]], 0.0115, 5, { b: [hand], c: INK })
    // 袴：ひだを刻んで大きく裾を広げる
    k.grid(Array.from({ length: 10 }, (_, j) => { const t = j / 9; return Array.from({ length: 29 }, (_, i) => { const a = (i / 28) * Math.PI * 2, w = 0.088 + 0.1 * Math.pow(t, 1.1) - (t > 0.95 ? 0.014 : 0), p = 1 + 0.085 * t * Math.cos(a * 11); return new Vector3(s * (0.078 + t * 0.075) + Math.cos(a) * w * p, 0.99 - t * 0.71 - 0.02 * Math.cos(a * 2) * t, Math.sin(a) * w * 1.16 * p - 0.012 * t) }) }), { b: [leg, shin], bw: (v) => Math.max(0, Math.min(1, (v - 0.42) * 2.1)), c: RED, e: [0.03, 0.05, 0.01], k: 2, ao: [0.75, 1.25], w: (_, v) => v * v * 0.35 }, 3, 3)
    k.tube(Array.from({ length: 29 }, (_, i) => { const a = (i / 28) * Math.PI * 2, p = 1 + 0.085 * Math.cos(a * 11); return [s * 0.153 + Math.cos(a) * 0.187 * p, 0.295 - 0.02 * Math.cos(a * 2), Math.sin(a) * 0.217 * p - 0.012] as [number, number, number] }), 0.0055, 4, { b: [shin], c: GOLD, e: s > 0 ? [0, 0, 1.6] : [0, 1.5, 0], w: 0.35 })
    // 脛当てと足袋
    oval(k, [[0.05, 0.056, 0.5, 0, s * 0.11], [0.056, 0.066, 0.4, -0.012, s * 0.11], [0.04, 0.046, 0.14, 0, s * 0.11], [0.044, 0.052, 0.1, 0, s * 0.11]], 12, { b: [shin], c: PLATE, ao: [0.8, 1.3] }); k.at(T(s * 0.11, 0.37, 0.062, 0, 0.05), () => plate(k, 0.09, 0.2, 0.024, { b: [shin], c: [0.15, 0.11, 0.3] }, { b: [shin], c: GOLD, e: [0, 0, 1.6] }))
    k.grid([[0.0, -0.075, 0.7], [0.045, -0.082, 0.9], [0.05, -0.02, 1], [0.05, 0.06, 1.08], [0.04, 0.12, 1.05], [0.012, 0.155, 0.7]].map(([h, z, w]) => Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI; return new Vector3(s * 0.11 + Math.cos(a) * 0.044 * w, Math.max(0.004, 0.012 + Math.sin(a) * (h + 0.045)), z) })), { b: [foot], c: INK });
    k.tube([[s * 0.066, 0.016, -0.07], [s * 0.06, 0.016, 0.06], [s * 0.09, 0.016, 0.14], [s * 0.14, 0.016, 0.13], [s * 0.16, 0.016, 0.03], [s * 0.153, 0.016, -0.07]], 0.0075, 4, { b: [foot], c: INK, e: [0, 1.3, 0.2] })
  }
  // 草摺と、後ろへ流れる陣羽織
  for (let i = 0; i < 7; i++) { const a = -2.35 + i * 0.783; if (Math.abs(a) > 2.2) continue; for (let j = 0; j < 3; j++) k.at(T(Math.sin(a) * (0.132 + j * 0.016), 0.985 - j * 0.072, Math.cos(a) * (0.118 + j * 0.016), a, -0.16), () => plate(k, 0.105 + j * 0.008, 0.082, 0.014, { b: [B.hips], c: j % 2 ? PLATE : [0.09, 0.065, 0.15], w: j * 0.05 }, { b: [B.hips], c: GOLD, e: j % 2 ? [0, 0, 0.9] : [0, 0.8, 0], w: j * 0.05 })) }
  for (const s of [-1, 1]) {
    const at = (u: number, v: number) => new Vector3(s * (0.012 + u * (0.105 + v * 0.12)), 1.06 - v * 0.76, -0.125 - Math.sin(v * 1.6) * 0.215 + 0.018 * Math.cos(u * 9) * v), rows = (f: (u: number, v: number) => Vector3) => Array.from({ length: 11 }, (_, j) => Array.from({ length: 8 }, (_, i) => f(i / 7, j / 10)))
    k.grid(rows(at), { b: [B.hips, B.skirt], bw: (v) => Math.min(1, v * 2.2), c: WHITE, e: [0.02, 0.09, 0.07], k: 2, ao: [1, 0.8], w: (_, v) => v * v * 0.7 }, 1.4, 4)
    for (const u of [0, 1]) k.tube(Array.from({ length: 11 }, (_, j) => at(u, j / 10).toArray() as [number, number, number]), 0.0055, 4, { b: [B.hips, B.skirt], bw: (v) => Math.min(1, v * 2.2), c: GOLD, e: u ? [0, 1.5, 0] : [0, 0, 1.4], w: (_, v) => v * v * 0.7 })
    k.tube(Array.from({ length: 9 }, (_, i) => at(i / 8, 1).toArray() as [number, number, number]), 0.0055, 4, { b: [B.skirt], c: GOLD, e: [0, 0.8, 0.8], w: 0.7 })
  }
  // 刀と鞘
  k.at(T(-0.24, 0.87, 0.03), () => {
    katana(k, 0.98, B.blade, { e: [0.12, 0.16, 0.5], k: 6 })
    k.tube([[0, -0.006, -0.17], [0, 0, 0], [0, 0, 0.125]], (t) => 0.0145 + 0.002 * Math.cos(t * 40), 8, { b: [B.blade], c: CLOTH, e: [0, 0.25, 0.1] })
    k.at(T(0, 0, 0.13, 0, Math.PI / 2), () => k.lathe([[0.016, -0.006], [0.05, -0.006], [0.054, 0], [0.05, 0.006], [0.016, 0.006]], 16, { b: [B.blade], c: GOLD, e: [0, 0, 0.5], k: 10 }, 1, 1, (a) => 1 + 0.09 * Math.cos(a * 4)))
    k.tube([[0, -0.007, -0.17], [0, -0.007, -0.19]], 0.018, 8, { b: [B.blade], c: GOLD, e: [0, 0, 0.6], k: 10 })
  })
  k.tube(Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [0.165 + t * 0.03, 0.99 - Math.sin(t * 1.3) * 0.06, 0.16 - t * 0.98] as [number, number, number] }), (t) => 0.019 - t * 0.004, 8, { b: [B.saya], c: [0.05, 0.02, 0.1], e: [0.25, 0.1, 0.25], k: 2 })
  for (const t of [0.02, 0.24, 0.96]) k.move(0.165 + t * 0.03, 0.99 - Math.sin(t * 1.3) * 0.06, 0.16 - t * 0.98, () => k.at(T(0, 0, 0, 0, Math.PI / 2), () => k.lathe([[0.02, -0.012], [0.024, 0], [0.02, 0.012]], 8, { b: [B.saya], c: GOLD, e: [0, 0, 0.8], k: 10 })))
  return k.build()
}

/** 怨霊：言えなかった思いが、面と煙の衣になって固まったもの。胸の奥に、思い出の灯が残っている */
export const yasha = () => {
  const k = new Sculpt(), SMOKE: [number, number, number] = [0.05, 0.035, 0.15]
  const f = (u: number, v: number, o = 0) => { const a = u * 1.3, w = (0.15 * (v < 0.45 ? 0.72 + v * 0.62 : 1 - (v - 0.45) * 0.18) + o), brow = 0.03 * Math.exp(-Math.pow((v - 0.66) * 10, 2)), nose = 0.055 * Math.exp(-Math.pow(u * 6, 2) - Math.pow((v - 0.47) * 8, 2)), cheek = 0.022 * Math.exp(-Math.pow((Math.abs(u) - 0.5) * 6, 2) - Math.pow((v - 0.4) * 8, 2)); return new Vector3(Math.sin(a) * w, 1.44 + v * 0.36, Math.cos(a) * w + brow + nose + cheek + 0.03) }
  k.grid(Array.from({ length: 17 }, (_, j) => Array.from({ length: 21 }, (_, i) => f((i / 20) * 2 - 1, j / 16))), { b: [B.head], c: [0.42, 0.38, 0.52], ao: [0.7, 1.1] })
  k.grid([0, 1].map((j) => Array.from({ length: 13 }, (_, i) => { const u = (i / 12) * 2 - 1; return f(u * 0.62, 0.2 + 0.09 * u * u + (j - 0.5) * 0.1 * (1 - u * u * 0.7), 0.006) })), { b: [B.head], c: INK, e: [0, 0.5, 0] })
  for (const s of [-1, 1]) {
    k.grid([0, 1].map((j) => [0, 1, 2, 3, 4].map((i) => { const u = i / 4; return f(s * (0.17 + u * 0.4), 0.55 + u * 0.1 + (j - 0.5) * 0.07 * Math.sin(Math.PI * (0.1 + u * 0.8)), 0.012) })), { b: [B.head], c: INK, e: [0, 0.3, 2.6], k: 10 })
    k.tube(Array.from({ length: 10 }, (_, i) => { const t = i / 9; return [s * (0.085 + 0.13 * Math.sin(t * 2)), 1.77 + t * 0.42, 0.12 - Math.sin(t * 2.6) * 0.1] as [number, number, number] }), (t) => 0.034 * (1 - t) * (1 + 0.12 * Math.sin(t * 46)) + 0.003, 8, { b: [B.head], c: GOLD, e: [0, 0.25, 0.7], k: 10 })
    for (const u of [0.14, 0.36]) { const p = f(s * u, 0.22 + 0.05 * u, 0.01); k.tube([[p.x, p.y, p.z], [p.x, p.y + (u > 0.3 ? 0.05 : -0.035), p.z + 0.012]], (t) => 0.011 * (1 - t) + 0.001, 5, { b: [B.head], c: BONE, e: [0, 0, 0.3], k: 10 }) }
    k.tube([[s * 0.15, 1.58, 0.06], [s * 0.2, 1.46, 0.04], [s * 0.19, 1.24, 0.06]], 0.009, 4, { b: [B.head], c: GOLD, e: [0, 1.6, 0], w: 0.1 })
  }
  for (let i = 0; i < 16; i++) { const a = Math.PI + ((i / 15) * 2 - 1) * 1.9, l = 0.62 + 0.3 * ((i * 7) % 5) / 5; k.tube(Array.from({ length: 9 }, (_, j) => { const t = j / 8; return [Math.sin(a) * (0.13 + t * 0.17 + 0.03 * Math.sin(t * 9 + i)), 1.76 + Math.sin(t * 2.6) * 0.1 - t * l, Math.cos(a) * (0.12 + t * 0.26)] as [number, number, number] }), (t) => 0.034 * Math.sin(Math.PI * (0.25 + t * 0.74)) + 0.002, 5, { b: [B.head, B.hair], bw: (v) => Math.min(1, v * 1.8), c: [0.06, 0.03, 0.1], e: i % 2 ? [0.3, 0.5, 0] : [0, 0.1, 0.5], k: i % 2 ? 0 : 10, w: (_, v) => v * 0.7 }) }
  oval(k, [[0.05, 0.05, 1.36], [0.05, 0.055, 1.52]], 8, { b: [B.spine, B.head], c: INK, e: [0, 0.6, 0] })
  oval(k, [[0.1, 0.09, 0.98], [0.12, 0.1, 1.1], [0.18, 0.13, 1.28], [0.2, 0.13, 1.4], [0.07, 0.07, 1.47]], 16, { b: [B.hips, B.spine], bw: (v) => Math.min(1, v * 3), c: INK, e: [0.2, 0.8, 0], k: 2 })
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) k.at(T(s * 0.075, 1.4 - i * 0.1, 0.13, s * 0.4, -0.05), () => plate(k, 0.16 - i * 0.02, 0.085, 0.02, { b: [B.spine], c: SMOKE }, { b: [B.spine], c: GOLD, e: [0, 0, 0.9], k: 10 }))
  // 背に負う、ひび割れた光輪
  for (let i = 0; i < 9; i++) { const a = -2.2 + i * 0.55; k.at(T(Math.sin(a) * 0.46, 1.36 + Math.cos(a) * 0.46, -0.2, 0, 0, -a), () => { k.petal(0.24, 0.05, 0.2, 0.1, { b: [B.spine], c: GOLD, e: [0, 0.5, 1], k: 10, w: 0.05 }, 2, 4) }) }
  k.tube(Array.from({ length: 33 }, (_, i) => { const a = -2.5 + (i / 32) * 5; return [Math.sin(a) * 0.42, 1.36 + Math.cos(a) * 0.42, -0.2] as [number, number, number] }), 0.012, 5, { b: [B.spine], c: GOLD, e: [0, 1.7, 0.3], k: 10, w: 0.05 })
  for (const s of [-1, 1]) {
    const arm = s > 0 ? B.armL : B.armR, fore = s > 0 ? B.foreL : B.foreR, hand = s > 0 ? B.handL : B.handR
    for (let i = 0; i < 3; i++) k.at(T(s * (0.27 + i * 0.03), 1.5 - i * 0.06, 0, (s * Math.PI) / 2, 0.5 - i * 0.1), () => plate(k, 0.25 + i * 0.02, 0.085, 0.05, { b: [arm], c: i % 2 ? [0.1, 0.03, 0.2] : SMOKE }, { b: [arm], c: GOLD, e: [0, 0.2, 1.1], k: 10 }))
    oval(k, [[0.06, 0.06, 1.43, 0, s * 0.19], [0.075, 0.08, 1.3, 0, s * 0.215], [0.11, 0.15, 1.12, -0.03, s * 0.232], [0.15, 0.25, 0.94, -0.08, s * 0.24], [0.13, 0.23, 0.93, -0.08, s * 0.24]], 16, { b: [arm, fore], bw: (v) => Math.max(0, Math.min(1, (v - 0.35) * 1.9)), c: [0.035, 0.025, 0.12], e: [0.2, 0.12, 0.05], k: 2, w: (_, v) => v * v * 0.35 }, (a) => 1 + 0.08 * Math.cos(a * 7))
    oval(k, [[0.034, 0.036, 1.16, 0, s * 0.232], [0.03, 0.032, 0.92, 0, s * 0.24]], 8, { b: [fore], c: INK, e: [0, 0.5, 0] }); oval(k, [[0.026, 0.034, 0.92, 0, s * 0.24], [0.034, 0.046, 0.875, 0.01, s * 0.24], [0.02, 0.03, 0.83, 0.02, s * 0.24]], 8, { b: [hand], c: GOLD })
    for (let i = 0; i < 4; i++) k.tube([[s * 0.24 + (i - 1.5) * 0.017, 0.845, 0.03], [s * 0.24 + (i - 1.5) * 0.024, 0.78, 0.06], [s * 0.24 + (i - 1.5) * 0.026, 0.72, 0.045]], (t) => 0.01 * (1 - t) + 0.001, 4, { b: [hand], c: GOLD, e: [0, 0.8, 0.2], k: 10 })
  }
  // 裂けた衣。八枚の布が炎のように尾を引く
  const legs = [B.legL, B.legL, B.skirt, B.legR, B.legR, B.legR, B.skirt, B.legL]
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.2, l = 0.95 + 0.22 * ((i * 3) % 4) / 3, at = (u: number, v: number) => { const w = (0.62 - v * v * 0.6) * (u - 0.5), r = 0.115 + v * 0.2 + 0.02 * Math.sin(v * 9 + i); return new Vector3(Math.cos(a + w) * r, 1.06 - v * l, Math.sin(a + w) * r) }
    k.grid(Array.from({ length: 11 }, (_, j) => Array.from({ length: 6 }, (_, q) => at(q / 5, j / 10))), { b: [B.hips, legs[i]], bw: (v) => Math.min(1, v * 1.6), c: i % 2 ? [0.03, 0.025, 0.11] : SMOKE, e: i % 2 ? [0.14, 0.08, 0] : [0, 0.12, 0.1], k: 2, w: (_, v) => v * v * 1.1 }, 1, 3)
    for (const u of [0, 1]) k.tube(Array.from({ length: 11 }, (_, j) => at(u, j / 10).toArray() as [number, number, number]), 0.006, 3, { b: [B.hips, legs[i]], bw: (v) => Math.min(1, v * 1.6), c: GOLD, e: i % 2 ? [0, 1.6, 0] : [0, 0, 0.9], k: i % 2 ? 0 : 10, w: (_, v) => v * v * 1.1 }) }
  oval(k, [[0.12, 0.105, 0.98], [0.135, 0.12, 1.02], [0.125, 0.11, 1.08]], 14, { b: [B.hips], c: GOLD, e: [0, 0.3, 0.5], k: 10 })
  k.move(0, 0.8, 0, () => k.lathe([[0.02, -0.2], [0.07, -0.08], [0.085, 0.04], [0.05, 0.14], [0.01, 0.2]], 10, { b: [B.hips], c: INK, e: [0, 0.4, 2.6], k: 10 }))
  // 薙刀
  k.at(T(-0.24, 0.87, 0.03), () => {
    k.tube([[0, 0, -0.75], [0, 0, 0.3], [0, 0, 1.0]], 0.015, 7, { b: [B.blade], c: [0.08, 0.02, 0.1], e: [0.2, 0.3, 0], k: 2 }); k.at(T(0, 0, 1.0, 0, Math.PI / 2), () => k.lathe([[0.015, -0.05], [0.045, -0.02], [0.05, 0.02], [0.02, 0.05]], 10, { b: [B.blade], c: GOLD, e: [0, 0.2, 0.7], k: 10 }))
    const row = (s: number, x: number) => Array.from({ length: 13 }, (_, i) => { const t = i / 12, w = 0.036 + 0.03 * Math.sin(t * 2.7); return new Vector3(x, t * t * 0.24 + s * w * (1 - Math.pow(t, 5)), 1.03 + t * 0.72) })
    for (const x of [0.007, -0.007]) k.grid([row(1, 0), row(0, x), row(-1, 0)], { b: [B.blade], c: [0.4, 0.3, 0.42], e: [0.1, 0.55, 0.1] }); k.tube(row(-1.03, 0).map((p) => p.toArray() as [number, number, number]), 0.006, 4, { b: [B.blade], c: GOLD, e: [0, 2, 0.6], k: 10 })
    k.tube([[0, -0.02, 0.98], [0.02, -0.16, 0.95], [0, -0.34, 0.97]], 0.012, 4, { b: [B.blade], c: SMOKE, e: [0, 1, 0.2], w: 0.25 })
  })
  return k.build()
}
