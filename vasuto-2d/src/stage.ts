import type { Painter, RGB, Tex } from './gl'
import type { Look } from './doll'
import { save } from './save'
const ART = import.meta.glob('./art/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>
export const url = (n: string) => ART[`./art/${n}.webp`] ?? ''
export const load = async (p: Painter, n: string, o: { half?: boolean; wrap?: boolean; mip?: boolean } = {}): Promise<Tex> => { const im = new Image(); im.decoding = 'async'; im.crossOrigin = 'anonymous'; im.src = url(n); await im.decode(); if (!o.half) return p.tex(im, o.wrap, o.mip); const b = await createImageBitmap(im, { resizeWidth: im.width >> 1, resizeHeight: im.height >> 1, resizeQuality: 'high', premultiplyAlpha: 'none' }); const t = p.tex(b, o.wrap, o.mip); b.close(); return t }
/** 場面ごとの、空、遠い街、中ほど、手前の重ね方。y=0 が建物の足もと、人は y=-150 に立つ */
export type Scene = { id: string; sky: string; moon: [string, number, number, number, RGB]; cloud: string; far?: [string, number, number]; mid?: [string, number, number]; rail?: boolean; look: Look; fog: RGB; haze: number; dusk?: RGB; shine?: number; zones: [number, number][]; front: boolean; petal: RGB[]; lamps: [number, number, number, RGB][] }
const WARM: RGB = [1, 0.62, 0.3], PINK: RGB = [1, 0.45, 0.65], TEAL: RGB = [0.25, 0.9, 0.9]
export const W = 3800, UP = 1040, DOWN = 690
export const SCENE: Record<string, Scene> = {
  eki: { id: 'eki', sky: 'sky_eki', moon: ['moon_a', 0.35, 565, 180, [1, 0.86, 0.75]], cloud: 'cloud_a', far: ['far_eki', 0.16, 178], mid: ['mid_eki', 0.3, 168], rail: true, dusk: [0.86, 0.84, 0.94], shine: 0.4, look: { amb: [0.86, 0.82, 0.98], rim: [1, 0.66, 0.5], side: 1 }, fog: [0.75, 0.5, 0.75], haze: 0, zones: [[1330, 2530]], front: true, petal: [[1, 0.66, 0.82], [1, 0.8, 0.9], [0.95, 0.55, 0.78]], lamps: [[2680, 505, 200, WARM], [3527, 505, 200, WARM], [1698, 480, 120, PINK], [2102, 480, 120, PINK], [900, 300, 330, WARM], [1900, 200, 460, WARM]] },
  syo: { id: 'syo', sky: 'sky_syo', moon: ['moon_a', -0.12, 640, 135, [1, 0.8, 0.8]], cloud: 'cloud_b', far: ['far_syo', 0.16, 170], mid: ['mid_syo', 0.28, 150], shine: 0.5, look: { amb: [0.84, 0.82, 1], rim: [1, 0.55, 0.62], side: -1 }, fog: [0.72, 0.45, 0.8], haze: 0, zones: [[670, 1305]], front: true, petal: [[1, 0.66, 0.82], [1, 0.8, 0.9], [0.8, 0.7, 1]], lamps: [[3355, 520, 190, WARM], [1420, 520, 190, WARM], [250, 260, 320, WARM], [2100, 260, 330, WARM], [2660, 260, 300, WARM], [3060, 260, 300, WARM], [1770, 180, 170, TEAL]] },
  oku: { id: 'oku', sky: 'sky_oku', moon: ['moon_b', 0.06, 560, 300, [0.6, 1, 0.95]], cloud: 'cloud_b', far: ['far_oku', 0.12, 60], dusk: [0.6, 0.62, 0.8], shine: 0.3, look: { amb: [0.84, 0.9, 1.02], rim: [0.55, 1, 0.95], side: 1 }, fog: [0.55, 0.7, 0.85], haze: 0, zones: [[1935, 2470]], front: false, petal: [[1, 0.8, 0.9], [0.8, 0.95, 1], [1, 0.9, 0.7]], lamps: [[272, 390, 150, WARM], [2200, 300, 330, WARM], [3580, 550, 420, PINK]] },
  d1: { id: 'd1', sky: 'sky_d1', moon: ['moon_b', -0.05, 520, 150, [0.4, 0.9, 0.9]], cloud: 'cloud_b', look: { amb: [0.72, 0.88, 0.98], rim: [0.5, 1, 0.95], side: 1 }, fog: [0.16, 0.42, 0.52], haze: 0.12, zones: [], front: false, petal: [[0.6, 0.95, 1], [0.8, 1, 0.95]], lamps: [] },
  d2: { id: 'd2', sky: 'sky_d2', moon: ['moon_a', 0.12, 560, 140, [1, 0.6, 0.8]], cloud: 'cloud_a', look: { amb: [0.86, 0.76, 0.98], rim: [1, 0.6, 0.85], side: 1 }, fog: [0.42, 0.2, 0.5], haze: 0.12, zones: [], front: false, petal: [[1, 0.7, 0.9], [0.85, 0.75, 1]], lamps: [] },
  d3: { id: 'd3', sky: 'sky_d3', moon: ['moon_a', 0.02, 560, 330, [0.9, 0.9, 1]], cloud: 'cloud_b', look: { amb: [0.82, 0.86, 1.04], rim: [0.9, 0.92, 1], side: 1 }, fog: [0.4, 0.46, 0.8], haze: 0.1, zones: [], front: false, petal: [[1, 0.95, 0.75], [0.85, 0.9, 1]], lamps: [] },
}
export const DOOR = [910, 1859, 2809, 3758], ROOM = [560, 1510, 2460, 3120]
type Petal = { x: number; y: number; z: number; r: number; s: number; c: number }
export class Stage {
  s: Scene = SCENE.eki; private t: Record<string, Tex> = {}; private name = ''; lit = [1, 1, 1, 1]; private petals: Petal[] = []; count = 56; train = -1; rich = true
  constructor(private p: Painter, private half: boolean) { for (let i = 0; i < 90; i++) this.petals.push({ x: Math.random(), y: Math.random(), z: Math.random(), r: Math.random() * 6, s: 0.6 + Math.random() * 0.8, c: i % 3 }) }
  async enter(id: string) { if (this.name === id) return; const s = SCENE[id], need: Record<string, [string, object]> = { main: [id, { half: this.half }], dark: [id + '_n', { half: this.half }], sky: [s.sky, { half: this.half }], moon: [s.moon[0], { mip: true }], cloud: [s.cloud, { wrap: true, half: this.half }] }; if (s.far) need.far = [s.far[0], {}]; if (s.mid) need.mid = [s.mid[0], {}]; if (s.rail) { need.rail = ['viaduct', {}]; need.train = ['train', {}] } if (s.front && url('front')) need.front = ['front', { half: this.half }]; const got = Object.fromEntries(await Promise.all(Object.entries(need).map(async ([k, [n, o]]) => [k, await load(this.p, n, o)] as const))); for (const k of Object.keys(this.t)) this.p.drop(this.t[k]); this.t = got; this.s = s; this.name = id; s.zones.forEach((_, i) => { this.lit[i] = this.goal(i) }) }
  /** 区画の灯り。鎮めるたびに少しずつ戻る */
  private goal(i: number) { return i ? 1 : [0.05, 0.3, 0.58, 1][Math.min(3, save.lit[this.s.id] ?? 3)] }
  step(dt: number) { this.s.zones.forEach((_, i) => { this.lit[i] += (this.goal(i) - this.lit[i]) * (1 - Math.exp(-dt * 0.9)) }); if (this.train >= 0) { this.train += dt / 9; if (this.train > 1) this.train = -1 } }
  /** 人より奥をすべて描く */
  back(cx: number, cy: number, vw: number, vh: number, time: number, deep: number) {
    const p = this.p, s = this.s, t = this.t, L = cx - vw / 2, B = cy - vh / 2, off = cx - W / 2, haze = s.haze + deep, one: RGB = [1, 1, 1], dusk = s.dusk ?? one, sh = s.shine ?? 1, disc: RGB = s.shine ? [0.84, 0.85, 0.86] : one; p.gl.disable(p.gl.BLEND); p.pic(t.sky); { const sw = Math.max(vw, 1.1 * 2048 * 0.9), h = 1650, x = cx - sw / 2 - off * 0.03; p.quad(x - 40, 195 - h * 0.32, sw + 80, h, dusk, 1) } p.flush(); p.gl.enable(p.gl.BLEND)
    const [, mx, my, mr, mc] = s.moon, X = cx + mx * Math.min(vw, 1900) - off * 0.045; p.glows(); p.glow(X, my, mr * 3.6, mc, 0.34 * sh); p.glow(X, my, mr * 1.9, mc, 0.3 * sh); p.pic(t.moon); const R = mr / 0.4 / 2 * 1; p.quad(X - R, my - R, R * 2, R * 2, disc, 1)
    p.pic(t.cloud); const u = (time * 0.0016 + cx * 0.00003) % 1; p.quad(L, 330, vw, 640, dusk, 0.85, [u, 0, u + vw / 2500, 1])
    if (t.far && s.far) { p.pic(t.far); p.quad(cx - t.far.w / 2 - off * s.far[1], s.far[2], t.far.w, t.far.h, dusk, 1) }
    if (t.mid && s.mid) { p.pic(t.mid); p.quad(cx - t.mid.w / 2 - off * s.mid[1], s.mid[2], t.mid.w, t.mid.h, one, 1) }
    if (t.rail) { const q = 0.42, x = cx - t.rail.w / 2 - off * q; if (this.train >= 0) { p.pic(t.train); p.quad(x - 1900 + this.train * (t.rail.w + 2300), 130 + 460 - 96 - 8, 1900, 130, one, 1) } p.pic(t.rail); p.quad(x, 130, t.rail.w, 460, one, 1) }
    if (s.mid) { p.shade(L, -20, vw, 195, [0.13, 0.11, 0.33], [0.34, 0.24, 0.52]) }
    if (s.mid || s.far) { p.glows(); for (let i = 0; i < 4; i++) p.glow(cx - vw * 0.5 + ((i * 0.31 + time * 0.004) % 1.2) * vw, 215, vw * 0.34, s.fog, -0.24, 95) }
    const z: number[] = []; for (let i = 0; i < 4; i++) { const q = s.zones[i]; z.push(q ? q[0] : -9999, q ? q[1] : -9998, q ? this.lit[i] : 1) } p.town(t.main, t.dark, z, this.rich ? 1 : 0.4, s.fog, haze); p.quad(0, -DOWN, W, UP + DOWN, one, 1); p.flush(); void B
    p.glows(); for (const [x, y, r, c] of s.lamps) { if (x < L - r || x > L + vw + r) continue; let k = 0.13 + 0.012 * Math.sin(time * 2.3 + x); s.zones.forEach((q, i) => { if (x > q[0] && x < q[1]) k *= this.lit[i] }); p.glow(x, y, r, c, k) }
    for (const pt of this.petals.slice(0, this.count >> 1)) { const X = L + ((pt.x + time * 0.006 * pt.s) % 1) * vw, Y = 60 + ((pt.y + Math.sin(time * 0.4 + pt.r) * 0.04) % 1) * 520; p.glow(X, Y, 5 + pt.z * 4, pt.c ? WARM : s.moon[4], (0.25 + 0.35 * Math.sin(time * 1.4 + pt.r * 3)) * 0.7) }
  }
  /** 人より手前。花びら、霧、枝 */
  frontal(cx: number, cy: number, vw: number, vh: number, time: number) {
    const p = this.p, s = this.s, L = cx - vw / 2, B = cy - vh / 2; p.leaves(); const wind = time * 46; for (let i = 0; i < this.count; i++) { const q = this.petals[i], z = 0.6 + q.z * 1.5, sw = vw + 200, X = L - 100 + ((((q.x * sw - wind * q.s * z * 0.6 - cx * (z - 0.6) * 0.5) % sw) + sw) % sw), Y = B - 60 + ((((q.y * (vh + 120) - time * 34 * q.s * z) % (vh + 120)) + vh + 120) % (vh + 120)); p.spin(X + Math.sin(time * 1.1 + q.r) * 24, Y, 9 * z, 6 * z * (0.35 + 0.65 * Math.abs(Math.sin(time * 1.6 * q.s + q.r))), q.r + time * q.s * 0.9, s.petal[q.c % s.petal.length], z > 1.7 ? 0.5 : 0.85) }
    p.glows(); for (let i = 0; i < 3; i++) p.glow(L + ((i * 0.43 + time * 0.007) % 1.4) * vw - vw * 0.2, -250 - i * 60, vw * 0.42, s.fog, s.haze ? -0.2 : -0.075, 130); const f = this.t.front; if (f) { p.pic(f); const w = f.w * (this.half ? 2 : 1), h = f.h * (this.half ? 2 : 1); for (const x0 of [-260, W + 700]) { const X = x0 - (cx - vw / 2) * 0.32; if (X < L + vw && X + w > L) { const flip = x0 > 0; p.quad(X, Math.min(cy + vh / 2 - h, 1040 - h + 120), w, h, [1, 1, 1], 1, flip ? [1, 0, 0, 1] : [0, 0, 1, 1]) } } }
  }
}
