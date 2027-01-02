/** 相手役。人と同じ入力だけで戦う。たねから作る乱数なので、同じたねなら同じ動き */
import { K, FULL, waza } from './tatakai.ts'
import type { Ba } from './tatakai.ts'
import { KATA } from './kata.ts'
export class Aite {
  tsuyosa: 0 | 1 | 2; private s: number; private hold = 0; private n = 0; private press = false
  /** tsuyosa: 0 やさしい ・ 1 ふつう ・ 2 つよい */
  constructor(tsuyosa: 0 | 1 | 2, seed = 1) { this.tsuyosa = tsuyosa; this.s = seed >>> 0 || 1 }
  private r() { this.s = (Math.imul(this.s, 1664525) + 1013904223) >>> 0; return this.s / 4294967296 }
  think(b: Ba, i: number): number {
    if (b.men !== 'tatakau') return 0
    if (this.press) { this.press = false; return this.hold & 15 }
    if (this.n-- > 0) return this.hold
    const h = b.h[i], o = b.h[1 - i], q = KATA[h.k].te, d = Math.abs(o.x - h.x) - 420, mae = h.muki > 0 ? K.R : K.L, ato = h.muki > 0 ? K.L : K.R, t = this.tsuyosa, w = waza(o)
    this.n = [20, 12, 7][t] + (this.r() * 8 | 0); const osu = (k: number) => { this.press = true; this.n = 6 + (this.r() * 6 | 0) + [16, 7, 2][t]; return (this.hold = k) }
    if (h.ata && h.jo === 'waza' && this.r() < [0.25, 0.6, 0.9][t]) return osu(h.ki >= FULL ? K.ougi : h.te === 'jaku' ? K.kyou : K.waza)
    if (w && o.t < w.de + w.ataru && d < w.nagasa + 500 && this.r() < [0.3, 0.55, 0.8][t]) { this.n = 14; return (this.hold = K.D) }
    if (b.tama.some((a) => a.who !== i && a.kind !== 'musubi' && Math.abs(a.x - h.x) < 2300) && this.r() < [0.35, 0.65, 0.9][t]) { this.n = 14; return (this.hold = this.r() < 0.3 ? K.U | mae : K.D) }
    if (b.tama.some((a) => a.who !== i && a.kind === 'musubi' && (a.x - h.x) * h.muki > 0 && Math.abs(a.x - h.x) < 1500) && this.r() < [0.3, 0.6, 0.85][t]) { this.n = 10; return (this.hold = this.r() < 0.75 ? K.U | mae : K.D) }
    if (h.ki >= FULL && d < q.ougi.nagasa * 0.8 && this.r() < [0.2, 0.4, 0.5][t]) return osu(K.ougi)
    if (o.jo === 'mamoru' && d < q.nage.nagasa && this.r() < 0.45) return osu(K.nage)
    if (d < q.jaku.nagasa) return this.r() < 0.72 ? osu(this.r() < 0.6 ? K.jaku : K.kyou) : (this.hold = this.r() < 0.5 ? ato : K.D)
    if (d < q.kyou.nagasa && this.r() < 0.5) return osu(K.kyou)
    if (q.waza.tobi ? d > 1500 && this.r() < (q.waza.tobi.kind === 'musubi' ? 0.55 : 0.42) : d < q.waza.nagasa + (q.waza.susumu ?? 0) * 9 && this.r() < 0.45) return osu(K.waza)
    return (this.hold = this.r() < 0.1 ? K.U | mae : this.r() < 0.14 ? ato : mae)
  }
}
