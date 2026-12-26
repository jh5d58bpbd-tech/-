import type { Painter, Tex } from './gl'
import type { Look } from './doll'
const ease = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
/** 正面と後ろ姿。設定画をそのまま使い、足を交互に上げて歩かせる。背の高さ1000、足もとが 1000 */
export class Turn {
  constructor(private tex: Tex, private flow: Tex, private w: number, private mid: number) {}
  draw(p: Painter, look: Look, h: number, phase: number, run: number, sx: number, alpha: number, time: number, mir = false) {
    const k = h / 1000, bob = -Math.abs(Math.cos(phase)) * 12 * run + Math.sin(time * 1.7) * 0.8, sway = Math.sin(phase) * 7 * run, nx = 10, ny = 26, P: number[] = []; p.doll(this.tex, this.flow, [run * 0.5, 0.8 + run * 0.6, 0, phase * 2], [...look.rim, look.side * 0.006], look.amb, mir ? [0, h * 0.92, 0.32 * alpha, 1] : [0, 1, 1, 0])
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = (this.w * i) / nx, y = (1000 * j) / ny, s = x < this.mid ? 0 : Math.PI, up = Math.max(0, Math.sin(phase + s)), a = ease(500, 1000, y), kn = ease(500, 700, y) * (1 - ease(700, 1000, y) * 0.5), arm = ease(250, 480, y) * (1 - ease(500, 620, y)) * Math.min(1, Math.abs(x - this.mid) / (this.w * 0.42)) ** 2; const Y = y + bob * (1 - a) - up * 62 * run * a + Math.sin(phase + s) * -13 * run * arm, X = x + sway * (1 - ease(400, 1000, y)) + (s ? 1 : -1) * up * 9 * run * kn; const v = (1000 - Y) * k; P.push((X - this.mid) * k * sx, mir ? -v * 0.94 : v) }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { p.room(); for (const [a, b] of [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]]) { const n = (b * (nx + 1) + a) * 2, y = (1000 * b) / ny, x = (this.w * a) / nx, sh = 1 - Math.max(0, -Math.sin(phase + (x < this.mid ? 0 : Math.PI))) * 0.16 * run * ease(560, 760, y); p.v(P[n], P[n + 1], a / nx, b / ny, sh, sh, sh, y < 700 ? 1 : 0) } } p.flush()
  }
}
