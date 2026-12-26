import RIG from './art/rig.json'
import type { Painter, RGB, Tex } from './gl'
/** 切り抜いた絵を、骨で動かす人形。元の絵は背の高さ1000、足もとが y=1000 */
type Part = { uv: number[]; o: number[]; s: number[] }
type Spec = { parts: Record<string, Part>; w: number; ap?: number[][]; lp?: number[][] | null; legs?: number[][]; skirt?: number }
const SPEC = RIG as unknown as Record<string, Spec>
export type Look = { amb: RGB; rim: RGB; side: number }
type M = [number, number, number, number, number, number]
const I: M = [1, 0, 0, 1, 0, 0]
const mul = (a: M, b: M): M => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]]
const turn = (x: number, y: number, r: number): M => { const c = Math.cos(r), s = Math.sin(r); return [c, s, -s, c, x - c * x + s * y, y - s * x - c * y] }
const ease = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
export type Pose = 'none' | 'reach' | 'heart' | 'raise' | 'listen' | 'bow'
/** 腕の形（肩、ひじ）と上体のかたむき。負が前へ上げる向き */
const ARM: Record<Pose, [number, number, number]> = { none: [0, 0, 0], reach: [-1.25, -0.25, 0.05], heart: [-0.42, -1.75, 0.03], raise: [-2.25, -0.2, -0.05], listen: [-0.75, -2.0, 0.06], bow: [0.12, -0.2, 0.3] }
export class Doll {
  x = 0; y = -150; dir = 1; speed = 0; phase = 0; pose: Pose = 'none'; private arm = [0, 0, 0]; private lag = 0; private hop = 0; h: number; alpha = 1; private s: Spec; hand = [0, 0]; four: boolean; tint: RGB = [1, 1, 1]
  constructor(public id: string, public tex: Tex, public flow: Tex, height: number) { this.h = height; this.s = SPEC[id]; this.four = !!this.s.legs }
  jump() { this.hop = 1 }
  step(dt: number, top: number) {
    const v = Math.abs(this.speed), k = 1 - Math.exp(-dt * 7); this.phase += dt * (this.four ? 4.6 : 3.1) * (v / top) * (v > top ? 1.35 : 1) * 1.9; if (v < 8) this.phase += (Math.round(this.phase / Math.PI) * Math.PI - this.phase) * k; this.lag += (Math.min(1.7, v / top) - this.lag) * (1 - Math.exp(-dt * 3.4)); const a = ARM[this.pose]; for (let i = 0; i < 3; i++) this.arm[i] += (a[i] - this.arm[i]) * (1 - Math.exp(-dt * 6)); this.hop = Math.max(0, this.hop - dt * 2.2)
  }
  /** 一枚の部品を、格子で曲げながら置く */
  private piece(p: Painter, name: string, at: (x: number, y: number) => [number, number], ny: number, shade: number, flow: number, foot: number, mir: boolean) {
    const q = this.s.parts[name], [u, v, uw, vh] = q.uv, k = this.h / 1000, c = this.s.w / 2, t = this.tint, nx = 2, P: number[] = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const [x, y] = at(q.o[0] + (q.s[0] * i) / nx, q.o[1] + (q.s[1] * j) / ny), Y = (1000 - y) * k; P.push(this.x + (x - c) * k * this.dir, mir ? foot - Y * 0.94 : foot + Y) }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { p.room(); for (const [a, b] of [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]]) { const n = (b * (nx + 1) + a) * 2; p.v(P[n], P[n + 1], u + (uw * a) / nx, v + (vh * b) / ny, shade * t[0], shade * t[1], shade * t[2], flow) } }
  }
  draw(p: Painter, look: Look, time: number, mir = false) {
    const s = this.s, run = Math.min(1.35, this.lag), ph = this.phase, br = Math.sin(time * 1.7 + this.h) * 0.5, foot = this.y + (mir ? 0 : Math.sin(Math.min(1, this.hop) * Math.PI) * this.h * 0.16)
    const lean = (run > 1.05 ? 0.1 : 0.035) * Math.min(1, run) + this.arm[2], bob = this.four ? -Math.abs(Math.sin(ph * 2)) * 9 * run : -Math.abs(Math.cos(ph)) * 15 * run + br * 1.2
    p.doll(this.tex, this.flow, [run, 0.75 + run * 0.5, s.skirt ? run * s.skirt : 0, ph * 2], [...look.rim, look.side * this.dir * 0.006], look.amb, mir ? [foot, this.h * 0.92, 0.34 * this.alpha, 1] : [0, 1, 1, 0])
    if (this.four) {
      const L = s.legs!, up: M = [1, 0, 0, 1, 0, bob], o = [0, Math.PI, Math.PI * 1.15, 0.15 * Math.PI]; const leg = (i: number, sh: number) => { const a = Math.sin(ph * 2 + o[i]) * 0.42 * run, lift = Math.max(0, Math.cos(ph * 2 + o[i])) * 26 * run, m = mul(up, turn(L[i][0], L[i][1], a)); this.piece(p, 'l' + i, (x, y) => { const f = ease(L[i][1], 1000, y); return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5] - lift * f - bob * f] }, 4, sh, 0, foot, mir) }
      leg(1, 0.72); leg(3, 0.72); const bm = mul(up, turn(400, 800, Math.sin(ph * 2) * 0.02 * run)); this.piece(p, 'body', (x, y) => { const n = ease(420, 700, x), nod = (Math.sin(ph * 2 + 1) * 6 * run + br * 5) * n; return [bm[0] * x + bm[2] * y + bm[4], bm[1] * x + bm[3] * y + bm[5] + nod] }, 6, 1, 1, foot, mir); leg(0, 1); leg(2, 1); this.hand = [this.x + (560 - s.w / 2) * (this.h / 1000) * this.dir, foot + (1000 - 430 - bob) * (this.h / 1000)]; p.flush(); return
    }
    const hip: M = [1, 0, 0, 1, 0, bob], bm = mul(hip, turn(s.w * 0.62, 540, lean))
    if (s.lp) {
      const [H, K, A] = s.lp, leg = (o: number, sh: number, dx: number) => {
        const w = ph + o, sw = Math.sin(w), hipA = -sw * 0.46 * run - (run > 1.05 ? 0.06 : 0), knee = (Math.max(0, Math.cos(w + 0.35)) * 0.95 + 0.06) * run * (run > 1.05 ? 1.3 : 1), ank = (-hipA - knee) * 0.45 - Math.max(0, -Math.cos(w)) * 0.1 * run; const m1 = mul(hip, turn(H[0], H[1], hipA)), m2 = mul(m1, turn(K[0], K[1], knee)), m3 = mul(m2, turn(A[0], A[1], ank)); const low = (m3[1] * (A[0] + 20) + m3[3] * 985 + m3[5]) - 985, fix = Math.max(0, low)
        this.piece(p, 'leg', (x, y) => { const a = ease(K[1] - 55, K[1] + 55, y), b = ease(A[1] - 35, A[1] + 35, y), f = (m: M, i: number) => m[i] * x + m[i + 2] * y + m[i + 4]; const X = f(m1, 0) * (1 - a) + (f(m2, 0) * (1 - b) + f(m3, 0) * b) * a, Y = f(m1, 1) * (1 - a) + (f(m2, 1) * (1 - b) + f(m3, 1) * b) * a; return [X + dx, Y - fix * ease(H[1], 1000, y)] }, 16, sh, 0, foot, mir) }
      leg(Math.PI, 0.66, -10); leg(0, 1, 4)
    }
    const sk = s.skirt ?? 0; this.piece(p, 'body', (x, y) => { const g = sk ? ease(520, 1000, y) * sk : 0, m = sk ? 1 - ease(560, 1000, y) : 1, X = bm[0] * x + bm[2] * y + bm[4], Y = bm[1] * x + bm[3] * y + bm[5]; const st = Math.sin(ph) * run * 34 * g * Math.sin(((x - s.w * 0.45) / s.w) * 3); return [X * m + x * (1 - m) + st, Y * m + (y + bob * 0.2 - Math.max(0, Math.cos(ph) * Math.sign(x - s.w * 0.45)) * 9 * run * g) * (1 - m)] }, 12, 1, 1, foot, mir)
    const [S, E] = s.ap!, sw = Math.sin(ph) * (sk === 1 || s.lp === null ? 0.16 : 0.42) * run * (1 - Math.min(1, Math.abs(this.arm[0]))), a1 = mul(bm, turn(S[0], S[1], sw + this.arm[0])), a2 = mul(a1, turn(E[0], E[1], -0.22 * run - Math.max(0, -sw) * 0.5 + this.arm[1])); this.piece(p, 'arm', (x, y) => { const a = ease(E[1] - 40, E[1] + 40, y), f = (m: M, i: number) => m[i] * x + m[i + 2] * y + m[i + 4]; return [f(a1, 0) * (1 - a) + f(a2, 0) * a, f(a1, 1) * (1 - a) + f(a2, 1) * a] }, 10, 1, 0, foot, mir)
    const T = s.ap![2], hx = a2[0] * T[0] + a2[2] * T[1] + a2[4], hy = a2[1] * T[0] + a2[3] * T[1] + a2[5]; this.hand = [this.x + (hx - s.w / 2) * (this.h / 1000) * this.dir, foot + (1000 - hy) * (this.h / 1000)]; p.flush()
  }
}
void I
