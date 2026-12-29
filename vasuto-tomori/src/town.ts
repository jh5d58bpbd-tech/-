import { Mesh, Vector3 } from 'three'
import { Place, curve, near, ribbon, water } from './place'
import { AQUA, COL, FIRE, PINK, VIO, WARM, bridge, crate, foot, gear, house, lantern, post, rock, roof, table, tree } from './parts'
import type { C3 } from './build'
import { L } from './look'
import { crystal } from './crystal'

export const RIVER = curve([[-31, -30], [-24, -20], [-17, -11], [-15, -1], [-17.5, 9], [-25, 18], [-36, 26]])
const BR: [number, number] = [-15, -1], sm = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
const wob = (x: number, z: number) => Math.sin(x * 0.31 + z * 0.17) * 0.6 + Math.sin(x * 0.13 - z * 0.27 + 2) * 0.8 + Math.sin(x * 0.7 + z * 0.9) * 0.3
/** 街の地面。まるい台地で、ふちは崖になって霧へ落ちる */
const high = (x: number, z: number) => { const r = Math.hypot(x, z * 1.02), e = 33 + wob(x, z) * 1.1, n = near(RIVER, x, z).d; let y = 0; if (r < 5.6) y = r < 4 ? 0.45 : r < 4.8 ? 0.3 : 0.15; y += sm(26, 32, r) * 0.5 * (0.5 + 0.5 * Math.sin(Math.atan2(z, x) * 5)); y = y * (1 - sm(3.4, 2.4, n)) - sm(3, 1.9, n) * 1.3; const o = r - e; if (o > 0) y -= Math.min(20, o * 2.6 + Math.sin(x * 1.7) * 0.5 + Math.sin(z * 1.9 + x) * 0.5); return y }
/** 家の番号の順に灯りが戻る */
export const HOMES: { x: number; z: number; name: string }[] = [{ x: 9.5, z: -21, name: '工房' }, { x: 21, z: -12, name: '茶屋' }, { x: -9, z: -22, name: 'パン屋' }, { x: 24.5, z: 1.5, name: '薬草の家' }, { x: -25, z: 1, name: '川むこうの家' }, { x: 20, z: 15, name: '織りものの家' }, { x: 8.5, z: 23.5, name: '宿' }, { x: -8.5, z: 23.5, name: '見はりの家' }, { x: -23.5, z: -9, name: '水車小屋' }]
export const GATE = { x: 0, z: -27.5 }
/** 古い時計塔。針はずっと同じ時刻を指したまま。下に、帰った人の灯りが並ぶ */
export const CLOCK: [number, number] = [-8.4, -8.6]
const clock = (P: Place, x: number, z: number) => { const y = P.h(x, z), b = P.b, S: C3 = [0.27, 0.25, 0.30], W: C3 = [0.34, 0.30, 0.29]; P.hits.push({ x, z, w: 3.7, d: 3.7, ry: 0.35 }); b.at(x, y - 0.4, z, 0.35, () => {
  b.box(3.7, 1.3, 3.7, { c: S, k: 3 }, 0.92, 1.6); b.at(0, 1.3, 0, 0, () => { b.box(2.8, 6.2, 2.8, { c: W, k: 3 }, 0.9, 1.2); for (const u of [-1, 1]) for (const v of [-1, 1]) b.tube([[u * 1.4, 0, v * 1.4], [u * 1.27, 6.2, v * 1.27]], 0.16, { c: COL.dark }, 5); for (const q of [2, 4.1]) b.at(0, q, 0, 0, () => b.box(2.86 - q * 0.05, 0.18, 2.86 - q * 0.05, { c: COL.dark })) })
  b.at(0, 7.5, 0, 0, () => { b.box(3.3, 0.3, 3.3, { c: COL.dark }); b.at(0, 0.3, 0, 0, () => b.box(2.9, 2.7, 2.9, { c: W, k: 5 })); for (let i = 0; i < 4; i++) b.at(0, 1.65, 0, i * 1.5708, () => { b.at(0, 0, 1.47, 0, () => { b.tube(Array.from({ length: 25 }, (_, j) => [Math.cos((j / 24) * 6.2832) * 1.12, Math.sin((j / 24) * 6.2832) * 1.12, 0] as [number, number, number]), 0.1, { c: [0.35, 0.25, 0.12], k: 6 }, 6); for (let j = 0; j < 20; j++) { const q = (j / 20) * 6.2832, e = ((j + 1) / 20) * 6.2832; b.tri(new Vector3(0, 0, 0.02), new Vector3(Math.sin(e) * 1.1, Math.cos(e) * 1.1, 0.02), new Vector3(Math.sin(q) * 1.1, Math.cos(q) * 1.1, 0.02), { c: [0.6, 0.52, 0.38], e: [0.85, 0.62, 0.32] }) } for (const [q, l, w] of [[-0.9, 0.62, 0.06], [1.05, 0.92, 0.045]]) b.tube([[0, 0, 0.07], [Math.sin(q) * l, Math.cos(q) * l, 0.07]], w, { c: [0.05, 0.04, 0.07] }, 4); for (let j = 0; j < 12; j++) { const q = (j / 12) * 6.2832; b.tube([[Math.sin(q) * 0.88, Math.cos(q) * 0.88, 0.06], [Math.sin(q) * 1.0, Math.cos(q) * 1.0, 0.06]], 0.03, { c: [0.06, 0.05, 0.08] }, 4) } }) })
    b.at(0, 3, 0, 0, () => { for (const u of [-1, 1]) for (const v of [-1, 1]) b.at(u * 1.1, 0, v * 1.1, 0, () => b.box(0.2, 1.5, 0.2, { c: COL.dark })); b.at(0, 0.35, 0, 0, () => b.lathe([[0.62, 0], [0.56, 0.16], [0.42, 0.7], [0.16, 0.95], [0.04, 1.2]], 14, { c: [0.36, 0.25, 0.10], k: 6 }, 1.5, true)); roof(P, 2.9, 2.9, 1.5, 1.9, { c: COL.slate, k: 1 }, { rows: 5 }) }) })
}); P.light(x, y + 9, z + 2, 5, [0.3, 0.22, 0.1], 0, 0); P.light(x + 0.7, y + 1, z + 2.6, 6, WARM, 0, 0) }
export const makeTown = () => {
  const P = new Place(84, 0, 0, 20481, high, -2.2, 12.2), { b, f } = P
  // 道
  P.dab(0, 0, 13.5, 'rgba(255,0,0,1)', 0.9); P.line([[0, -12], [0, -31]], 3.6, 'rgba(255,0,0,1)', 0.7); const ring: [number, number][] = Array.from({ length: 41 }, (_, i) => { const a = (i / 40) * 6.2832; return [Math.sin(a) * 15.5, Math.cos(a) * 15.5] }); P.line(ring.filter(([x, z]) => x > -11 || Math.abs(z + 1) < 3), 4.6, 'rgba(255,0,0,1)', 0.75); P.line([[-10, -1], [-21, -1]], 3, 'rgba(255,0,0,1)', 0.7); P.dab(-24, 4, 4.5, 'rgba(255,0,0,.9)'); P.dab(0, 0, 0.1, 'rgba(0,0,0,0)')
  for (const h of HOMES) P.line([[h.x, h.z], [h.x * 0.6, h.z * 0.6]], 3.2, 'rgba(255,0,0,.95)', 0.7)
  for (let i = 0; i < 90; i++) { const a = P.r() * 6.28, r = P.rr(22, 36); P.dab(Math.cos(a) * r, Math.sin(a) * r, P.rr(1.5, 4), 'rgba(0,255,0,.5)', 0.1) } P.line(RIVER, 4.6, 'rgba(0,255,0,.5)', 0.6)
  // 家
  const ry = (x: number, z: number) => Math.atan2(-x, -z), H = HOMES
  house(P, H[0].x, H[0].z, ry(H[0].x, H[0].z) * 0.6, { w: 7.4, d: 5.4, f: 2, g: 1, roof: 0, sign: [2, AQUA] })
  house(P, H[1].x, H[1].z, ry(H[1].x, H[1].z), { w: 7, d: 5.6, f: 2, g: 2, roof: 0, awn: COL.red })
  house(P, H[2].x, H[2].z, ry(H[2].x, H[2].z) * 0.6, { w: 7.2, d: 5.6, f: 2, g: 3, roof: 2, sign: [0, PINK] })
  house(P, H[3].x, H[3].z, ry(H[3].x, H[3].z), { w: 6.6, d: 5.2, f: 2, g: 4, roof: 2, sign: [1, AQUA] })
  house(P, H[4].x, H[4].z, ry(H[4].x, H[4].z), { w: 6, d: 5, f: 1, g: 5, roof: 1, tall: 3 })
  house(P, H[5].x, H[5].z, ry(H[5].x, H[5].z), { w: 7, d: 5.4, f: 1, g: 6, roof: 0, awn: COL.ink })
  house(P, H[6].x, H[6].z, ry(H[6].x, H[6].z), { w: 8.6, d: 5.6, f: 2, g: 7, roof: 0 })
  house(P, H[7].x, H[7].z, ry(H[7].x, H[7].z), { w: 6.4, d: 5.2, f: 1, g: 8, roof: 0, sign: [3, VIO] })
  house(P, H[8].x, H[8].z, ry(H[8].x, H[8].z), { w: 4.8, d: 4.4, f: 1, g: 9, roof: 1, tall: 2.6 })
  // 水車
  b.at(-19.7, 0.5, -11.8, 0.75, () => { for (let i = 0; i < 12; i++) b.at(0, 0, 0, 0, () => b.at(0, 0, 0, 0, () => { b.at(0, 1.75, 0, 0, () => b.box(1.1, 0.09, 0.7, { c: COL.wood, k: 2 }, 1, 3)); for (const e of [-0.5, 0.5]) b.at(e, 0, 0, 0, () => b.box(0.09, 1.8, 0.12, { c: COL.dark })) }), (i / 12) * 6.2832); for (const e of [-0.55, 0.55]) b.at(e, 0, 0, 0, () => b.lathe([[1.6, -0.06], [1.8, -0.06], [1.8, 0.06], [1.6, 0.06], [1.6, -0.06]], 20, { c: COL.wood }), 0, 1.5708) })
  bridge(P, BR[0], BR[1], 0.06, 8.4, 3, 1.05)
  for (const e of [-1, 1]) P.hits.push({ x: BR[0], z: BR[1] + e * 1.75, w: 7.6, d: 0.3, ry: 0.06 }); for (const [x, z] of RIVER) if (Math.hypot(x - BR[0], z - BR[1]) > 3.6 && Math.hypot(x, z) < 38) P.hits.push({ x, z, r: 2.75 }); for (const [e, q] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) post(P, BR[0] + e * 4.5, BR[1] + q * 1.95, 0, 1.2)
  // 川ぞいの石と葦、小舟
  RIVER.forEach(([x, z], i) => { if (Math.hypot(x - BR[0], z - BR[1]) < 3.4 || Math.hypot(x, z) > 34) return; const n = RIVER[Math.min(i + 1, RIVER.length - 1)], a = Math.atan2(n[0] - x, n[1] - z); for (const e of [-1, 1]) for (let j = 0; j < 3; j++) { const q = 2.55 + P.r() * 0.6, X = x + Math.cos(a) * e * q + P.rr(-0.6, 0.6), Z = z - Math.sin(a) * e * q + P.rr(-0.6, 0.6); if (j < 2) rock(P, X, Z, P.rr(0.3, 0.7), false); f.card(P.r() < 0.25 ? 2 : 1, X, P.h(X, Z) + 0.45, Z, P.rr(0.8, 1.4), P.r() < 0.25 ? [0.7, 0.6, 0.95] : COL.green, { tilt: 0.35, sway: 0.06 }) } })
  b.at(-21.2, -0.62, 13.6, 0.85, () => { const l = 1.7, S = [[-l, 0.12, 0.42], [-l * 0.5, 0.52, 0.3], [0, 0.6, 0.27], [l * 0.55, 0.5, 0.32], [l, 0.06, 0.52]]; for (let i = 0; i < 4; i++) for (const e of [-1, 1]) { const [x0, w0, y0] = S[i], [x1, w1, y1] = S[i + 1]; b.quad(new Vector3(x0, y0, e * w0), new Vector3(x1, y1, e * w1), new Vector3(x1, 0, e * w1 * 0.45), new Vector3(x0, 0, e * w0 * 0.45), { c: COL.wood, k: 2 }, 1, 2) } b.at(0, 0.03, 0, 0, () => b.box(2.6, 0.05, 0.5, { c: COL.wood, k: 2 }, 1, 3)); b.at(0.2, 0.2, 0, 0, () => b.box(0.3, 0.06, 1.05, { c: COL.wood })) }); lantern(P, -20.2, 0.5, 12.8, FIRE, 0, 0.8); P.light(-20.2, 0.5, 12.8, 4, WARM, 0, 1.6)
  // 広場。結晶のまわりの石、灯り、木立、腰かけ
  P.hits.push({ x: 0, z: 0, r: 2.9 }); for (let i = 0; i < 22; i++) { const a = i * 0.2856, r = P.rr(2, 2.7); rock(P, Math.sin(a) * r, Math.cos(a) * r, P.rr(0.4, 0.75), false); if (i % 2) f.card(i % 4 === 1 ? 2 : 1, Math.sin(a) * r * 1.12, 0.85, Math.cos(a) * r * 1.12, P.rr(0.5, 0.8), i % 4 === 1 ? [0.6, 0.65, 1] : COL.green, { tilt: 0.4 }) }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.2832 + 0.26; if (Math.abs(Math.sin(a)) > 0.3) foot(P, Math.sin(a) * 6.3, Math.cos(a) * 6.3) }
  tree(P, 9.6, -5.8, 1.25, 'sakura', true); clock(P, -8.4, -8.6); tree(P, 9.8, 6.4, 1.2, 'willow', true); tree(P, -9.4, 7.2, 1.2, 'kaki', true)
  for (const [x, z] of [[4.6, -9.6], [-4.2, -11], [12.3, 0.2], [-4.4, 11.6], [4.4, 11.6], [15, -7.5], [15.5, 8], [2.5, -16], [-2.5, -16], [2.5, -21.5], [-2.5, -21.5], [-15, -14.5], [1.5, 20], [16.5, -17.5], [-19.5, 5.5], [15, 20]]) post(P, x, z)
  for (const [x, z, k, s] of [[16, -19.5, 'momiji', 1.25], [2.8, -25, 'green', 1.1], [-15.5, -19.5, 'sakura', 1.35], [-3.6, -26, 'sakura', 1], [26.5, -6, 'green', 1.3], [27, 8.5, 'momiji', 1.2], [14, 21, 'sakura', 1.15], [0, 26, 'momiji', 1.1], [-15, 19, 'green', 1.35], [-20, 22.5, 'sakura', 1.2], [-28, 7.5, 'sakura', 1.25], [-29, -5, 'green', 1.2], [-13, 12.5, 'momiji', 1.05], [-11.5, -13.5, 'willow', 1], [25, 20, 'green', 1.4], [-26, -15.5, 'kaki', 1.1], [22, -20, 'green', 1.35], [15.5, 27, 'green', 1.2], [-15.5, 27, 'green', 1.2], [30.5, 1, 'sakura', 1.1], [29, -12, 'kaki', 1.1]] as [number, number, 'sakura', number][]) tree(P, x, z, s, k)
  for (const [x, z, g] of [[16.8, -8.6, 2], [13.8, -11.2, 2], [15.2, 11.6, 6], [5, 17.4, 7], [18.6, 4.2, 4]]) table(P, x, z, g)
  for (const [x, z] of [[5.2, -17.4], [5.9, -17.2], [14.3, -16], [22.8, -6.4], [21.4, 7.4], [12.6, 18.4], [3.7, 19.6], [-4.4, 20.4], [-5.1, 20.1], [-22, 4.8], [-13.4, -17.6], [21.2, 6.6], [26, 12]]) if (P.free(x, z, 0.35)) crate(P, x, z)
  // 古い機械の名残り。歯車は井戸のふた、信号の柱は道しるべ
  gear(P, 12.9, 0.35, -2.9, 1.25, 0.4, 0.12, 0.35); P.hits.push({ x: 12.9, z: -2.9, r: 1.4 }); gear(P, -29, 0.8, -12, 3.4, 0.5, 1.2, 0.6); gear(P, 29.5, 0.2, 14, 2.6, -0.5, 1.15, 0.5)
  // 家と家をわたる綱と灯り
  const rope = (x0: number, z0: number, x1: number, z1: number, y: number, n: number, g: number) => { const q = (t: number): [number, number, number] => [x0 + (x1 - x0) * t, y - Math.sin(t * Math.PI) * 0.9, z0 + (z1 - z0) * t]; b.tube(Array.from({ length: 11 }, (_, i) => q(i / 10)), 0.025, { c: COL.dark }, 3); for (let i = 1; i < n; i++) { const [x, Y, z] = q(i / n), c: C3 = i % 3 ? FIRE : i % 2 ? PINK : AQUA; lantern(P, x, Y - 0.28, z, c, g, 0.72); P.glows.push({ x, y: Y - 0.28, z, s: 1.1, c: c.map((v) => v * 0.45) as C3, g }) } }
  rope(-6.2, -18.6, 6.6, -17.8, 5.2, 9, 0); rope(13.4, -19, 18.2, -15.2, 4.8, 5, 2); rope(4.4, 20.6, -5.2, 20.9, 4.6, 7, 0); rope(21.6, 4.8, 18, 11.8, 4.4, 6, 4)
  // 外へ出る門。古い線路の鉄を立てて、鐘を下げた
  b.at(GATE.x, P.h(0, GATE.z), GATE.z, 0, () => { for (const e of [-1, 1]) { b.at(e * 2.5, -0.3, 0, 0, () => { b.box(1.1, 0.9, 1.1, { c: COL.stone, k: 3 }, 0.85, 1.6); b.box(0.42, 4.6, 0.42, { c: COL.iron, k: 6 }, 0.86); }); b.tube([[e * 2.5, 3.2, 0], [e * 3.7, 4.3, 0], [e * 4.1, 5.4, 0]], 0.09, { c: COL.iron, k: 6 }, 5) } b.tube([[-3.5, 4.75, 0], [-1.7, 4.45, 0], [0, 4.35, 0], [1.7, 4.45, 0], [3.5, 4.75, 0]], 0.2, { c: COL.iron, k: 6 }, 7); b.tube([[-2.5, 3.6, 0], [2.5, 3.6, 0]], 0.1, { c: COL.iron, k: 6 }, 5); b.at(0, 2.75, 0, 0, () => b.lathe([[0.42, 0], [0.38, 0.12], [0.3, 0.5], [0.12, 0.72], [0.03, 0.85]], 12, { c: [0.32, 0.22, 0.09], k: 6 }, 2, true)); for (const e of [-1, 1]) lantern(P, e * 1.5, 3.05, 0.05, FIRE, 0, 1.15) }); for (const e of [-1, 1]) { P.hits.push({ x: GATE.x + e * 2.5, z: GATE.z, r: 0.7 }); P.light(e * 1.5, 3, GATE.z + 0.3, 6, WARM, 0, 2.4) }
  // ふちの木立と岩、下草
  for (let i = 0; i < 64; i++) { const a = (i / 64) * 6.2832 + P.rr(-0.04, 0.04), r = P.rr(29.5, 32), x = Math.sin(a) * r, z = Math.cos(a) * r; if (near(RIVER, x, z).d < 4 || (Math.abs(x) < 5 && z < 0)) continue; if (i % 3 === 0 && P.free(x, z, 2) && z < 20) tree(P, x, z, P.rr(0.9, 1.4), P.r() < 0.75 ? 'green' : 'sakura'); else rock(P, x, z, P.rr(0.6, 1.5)) }
  for (let i = 0; i < 1500; i++) { const a = P.r() * 6.28, r = Math.sqrt(P.r()) * 33, x = Math.cos(a) * r, z = Math.sin(a) * r; if (r < 18.8 || near(RIVER, x, z).d < 2.5 || (Math.abs(x) < 3 && z < 0) || !P.free(x, z, 0.25) || (Math.abs(z + 1) < 2.6 && x < -14)) continue; const q = P.r(); f.card(q < 0.18 ? 2 : 1, x, P.h(x, z) + 0.26, z, P.rr(0.55, 1), q < 0.06 ? [0.9, 0.55, 0.7] : q < 0.12 ? [0.55, 0.6, 1] : q < 0.18 ? [0.9, 0.8, 0.5] : [COL.green[0] * P.rr(0.7, 1.5), COL.green[1] * P.rr(0.7, 1.2), COL.green[2]], { tilt: 0.4, sway: 0.05 }) }
  for (let i = 0; i < 40; i++) { const a = P.r() * 6.28, x = Math.cos(a) * 34.5, z = Math.sin(a) * 34.5; P.f.card(3, x, P.h(x, z) + 0.6, z, P.rr(1.2, 2.2), COL.deep, { sway: 0.03, h: 1.8, tilt: 0.3 }) }
  // 崖のむこうに浮かぶ、沈んだ古い塔
  for (const [x, z, h, w, tg] of [[-20, -50, 16, 7, 11], [16, -56, 24, 8, 12], [34, -44, 15, 6, 13], [-42, -36, 13, 7, 14]]) b.at(x, -13, z, x * 0.02, () => { // 段の屋根と、たくさんの窓。のっぺりした影の板に見えないように
    const n = 3 + (h > 20 ? 1 : 0), y0 = h * 0.42, C: [number, number, number] = [0.2, 0.22, 0.36]; b.box(w * 1.1, y0, w * 0.9, { c: C, k: 6 }, 0.9, 0.5)
    for (let i = 0; i < n; i++) { const y = y0 + ((h - y0) / n) * i, q = w * (0.98 - i * 0.17), d = (h - y0) / n; b.at(0, y, 0, 0, () => { b.box(q * 1.3, 0.22, q * 1.12, { c: [0.13, 0.15, 0.27] }, 0.94); b.at(0, 0.2, 0, 0, () => b.box(q * 1.22, 0.75, q * 1.02, { c: [0.17, 0.2, 0.36], k: 5 }, 0.76)); b.at(0, 0.9, 0, 0, () => b.box(q * 0.84, d - 0.9, q * 0.7, { c: C, k: 6 })) }); const m = Math.max(2, Math.round(q * 0.62)); for (let k = 0; k < m; k++) if (P.r() < 0.78) b.at((k - (m - 1) / 2) * ((q * 0.72) / m), y + 1.25, q * 0.36, 0, () => b.box(0.52, Math.min(1.1, d - 1.7), 0.14, { c: [0.1, 0.1, 0.1], e: k % 3 ? [1.5, 0.9, 0.4] : [0.7, 0.8, 1.3], g: tg })) }
    b.at(0, h, 0, 0, () => { b.box(w * 0.62, 0.2, w * 0.55, { c: [0.13, 0.15, 0.27] }, 0.94); b.at(0, 0.2, 0, 0, () => b.box(w * 0.56, 1.5, w * 0.5, { c: [0.17, 0.2, 0.36], k: 5 }, 0.12)); b.at(0, 1.6, 0, 0, () => b.box(0.14, 2.2, 0.14, { c: [0.3, 0.26, 0.2] }, 0.4)) }) })
  P.light(0, 2.6, 0, 16, [0.36, 0.46, 0.80], 10, 0); P.light(0, 3, 0, 7, [0.5, 0.6, 0.95], 10, 0)
  P.done(); const C = crystal(); C.position.set(0, 0.45, 0); C.updateMatrixWorld(); P.root.add(C)
  const riv = water(ribbon(RIVER.filter(([x, z]) => Math.hypot(x, z) < 35.5), 2.75, -0.55)); P.root.add(riv)
  const R = RIVER.filter(([x, z]) => Math.hypot(x, z) < 35.5), e0 = R[0], e1 = R[R.length - 1]; for (const [x, z] of [e0, e1]) { const l = Math.hypot(x, z); P.root.add(water(ribbon([[x, z], [x * (1 + 0.6 / l), z * (1 + 0.6 / l)], [x * (1 + 1.6 / l), z * (1 + 1.6 / l)], [x * (1 + 2.4 / l), z * (1 + 2.4 / l)]], 2.5, (i) => [-0.55, -1.2, -6, -14][i]), true) as Mesh) }
  void L; return P
}
/** 橋の上では、その高さに立つ */
export const deck = (x: number, z: number) => { const u = x - BR[0], v = z - BR[1]; return Math.abs(v) < 1.7 && Math.abs(u) < 4.2 ? Math.sin((u / 8.4 + 0.5) * Math.PI) * 1.05 + 0.1 : -99 }
