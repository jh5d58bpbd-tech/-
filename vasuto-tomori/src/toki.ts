/** 刻。国は、進むほどに深くしずみ、怨霊がほどけると、その国の本当の色がもどる */
import { Color, Vector3, Vector4 } from 'three'
import { L } from './look'
import type { C3 } from './build'
import type { View } from './view'
type Iro = { hemi: [string, string, number]; sun: [string, number]; mist: C3; a: C3; b: C3; k: [number, number, number, number]; far?: number; /** 墨の濃さ。ツキシロだけ */ ink?: number; /** ひとこと */ t: string }
/** [いちばん深い刻, ほどけた刻]。k は空の [まぜ具合, 銀河, 夕日, 月をかくす] */
const TOKI: [Iro, Iro][] = [
  [{ hemi: ['#7a6cf0', '#3a1c58', 1.2], sun: ['#8f9cff', 1.05], mist: [0.075, 0.03, 0.2], a: [0.17, 0.04, 0.3], b: [0.012, 0.008, 0.06], k: [1, 0, 0, 1], t: '雨が、つよくなった。街の時計が、どれも急いでいる。' }, { hemi: ['#ffd9c8', '#5a5478', 1.35], sun: ['#ffd9a8', 2.2], mist: [0.36, 0.26, 0.32], a: [0.98, 0.62, 0.45], b: [0.26, 0.36, 0.62], k: [1, 0, 0.55, 1], t: '雨があがる。ネムラに、はじめての朝の色。' }],
  [{ hemi: ['#8d98d8', '#3c3a52', 1.15], sun: ['#aab8f0', 1.35], mist: [0.36, 0.38, 0.56], a: [0.33, 0.35, 0.52], b: [0.07, 0.08, 0.18], k: [1, 0.2, 0, 0], ink: 1, t: '日が落ちた。参道に、自分のとちがう影がのびる。' }, { hemi: ['#ffd0a0', '#5a3048', 1.3], sun: ['#ffc890', 1.9], mist: [0.2, 0.1, 0.17], a: [0.3, 0.14, 0.24], b: [0.03, 0.03, 0.12], k: [1, 0.55, 0, 0], ink: 0.12, t: '提灯に、火がはいった。ツキシロの、祭りの夜。' }],
  [{ hemi: ['#86b8a8', '#2e3030', 1.05], sun: ['#a8d8c0', 1.35], mist: [0.06, 0.15, 0.15], a: [0.11, 0.25, 0.22], b: [0.02, 0.07, 0.11], k: [1, 0, 0, 1], t: '枝が、空をとじていく。水の音が、とおくなった。' }, { hemi: ['#d8ffe8', '#4f6a32', 1.35], sun: ['#fff6c8', 2.9], mist: [0.22, 0.44, 0.36], a: [0.66, 0.96, 0.72], b: [0.1, 0.42, 0.6], k: [1, 0, 0, 1], t: '水が、もどってきた。森が、ひといきに息をする。' }],
  [{ hemi: ['#8a72c0', '#3a2048', 1.05], sun: ['#ff8f78', 1.45], mist: [0.2, 0.06, 0.16], a: [0.42, 0.1, 0.2], b: [0.06, 0.03, 0.15], k: [1, 0, 0.75, 1], t: '日が、水ぎわにふれた。潮が、沖へ引いていく。' }, { hemi: ['#ffd0c8', '#5a4a78', 1.25], sun: ['#ffcf90', 2.2], mist: [0.26, 0.17, 0.3], a: [0.85, 0.45, 0.32], b: [0.08, 0.1, 0.32], k: [1, 0.5, 0.8, 1], t: '船の灯が、ひとつ、またひとつ。港が、ひらいた。' }],
  [{ hemi: ['#6f78c0', '#33243f', 1.1], sun: ['#9aa6e8', 1.35], mist: [0.022, 0.02, 0.075], a: [0.025, 0.02, 0.085], b: [0.002, 0.002, 0.014], k: [1, 0.2, 0, 1], t: '星が、ひとつずつ、言うのをやめた。' }, { hemi: ['#b8c8ff', '#6a4a78', 1.4], sun: ['#f0ecff', 2.3], mist: [0.08, 0.075, 0.24], a: [0.15, 0.12, 0.42], b: [0.012, 0.018, 0.09], k: [1, 1.5, 0, 0], t: '空いっぱいに、言えなかった言葉が、ひかる。' }],
  [{ hemi: ['#a8b0c8', '#484a5e', 1.05], sun: ['#c0c8de', 1.3], mist: [0.2, 0.215, 0.28], a: [0.34, 0.36, 0.43], b: [0.12, 0.14, 0.21], k: [1, 0, 0, 1], far: 1.15, t: '音が、きえた。自分の足音さえ、きこえない。' }, { hemi: ['#fff4ea', '#7a86a0', 1.35], sun: ['#fff0d0', 2.4], mist: [0.5, 0.56, 0.66], a: [0.98, 0.93, 0.88], b: [0.36, 0.56, 0.8], k: [1, 0, 0, 1], t: '音が、もどる。雲のすきまから、うすい日ざし。' }],
  [{ hemi: ['#d87860', '#3a1c28', 1.1], sun: ['#ff9466', 1.55], mist: [0.2, 0.035, 0.016], a: [0.42, 0.055, 0.015], b: [0.03, 0.006, 0.008], k: [1, 0, 0.25, 1], t: '炉の火が、あかく息をする。槌の音が、はやくなる。' }, { hemi: ['#ffe0c0', '#46506e', 1.3], sun: ['#ffe2b0', 2.1], mist: [0.13, 0.13, 0.22], a: [0.3, 0.28, 0.42], b: [0.03, 0.045, 0.12], k: [1, 0.5, 0, 0], t: '煙がはれた。鉄の街に、窓の灯がともる。' }],
  [{ hemi: ['#c0b4c8', '#5e5266', 1.15], sun: ['#e0d0dc', 1.45], mist: [0.52, 0.48, 0.54], a: [0.64, 0.58, 0.64], b: [0.42, 0.38, 0.5], k: [1, 0, 0, 1], far: 1.22, t: '色が、うすくなっていく。来た道の名前が、思い出せない。' }, { hemi: ['#ffe8e0', '#7a5a70', 1.35], sun: ['#fff0d8', 2.3], mist: [0.5, 0.33, 0.34], a: [1, 0.66, 0.52], b: [0.38, 0.4, 0.72], k: [1, 0, 0.3, 1], t: '名前が、もどってくる。ひとつも、欠けずに。' }],
  [{ hemi: ['#8088e8', '#33284e', 1.05], sun: ['#b0b8f8', 1.45], mist: [0.035, 0.03, 0.12], a: [0.055, 0.045, 0.22], b: [0.004, 0.004, 0.03], k: [1, 0.5, 0, 0.5], t: '八つの国の音が、ひとつずつ、遠ざかる。' }, { hemi: ['#dce4ff', '#6a5a78', 1.35], sun: ['#fff0d8', 2.4], mist: [0.14, 0.14, 0.3], a: [0.5, 0.36, 0.5], b: [0.04, 0.06, 0.24], k: [1, 1.2, 0.3, 0], t: '月の下に、帰り道がともる。' }],
]
type Mix = { hc: Color; hg: Color; hi: number; sc: Color; si: number; m: Color; a: Vector3; b: Vector3; k: Vector4; far: number; ink: number }
/** 五つの刻。0 着いた時、1 欠片ひとつ、2 扉のむこう、3 欠片ふたつ、4 ぬしの前、5 ほどけた */
const FUKA = [0, 0.28, 0.55, 0.8, 1]
export class Toki {
  i = 0; private now: Mix; private base: Mix; private deep: Mix; private free: Mix
  constructor(private v: View, private id: number, i: number) {
    const q = (o: Iro): Mix => ({ hc: new Color(o.hemi[0]), hg: new Color(o.hemi[1]), hi: o.hemi[2], sc: new Color(o.sun[0]), si: o.sun[1], m: new Color().setRGB(...o.mist), a: new Vector3(...o.a), b: new Vector3(...o.b), k: new Vector4(...o.k), far: this.base.far * (o.far ?? 1), ink: o.ink ?? 0 })
    this.base = { hc: v.hemi.color.clone(), hg: v.hemi.groundColor.clone(), hi: v.hemi.intensity, sc: v.sun.color.clone(), si: v.sun.intensity, m: (L.uMist.value as Color).clone(), a: (L.uSkA.value as Vector3).clone(), b: (L.uSkB.value as Vector3).clone(), k: (L.uSkK.value as Vector4).clone(), far: L.uFar.value as number, ink: L.uInk.value as number }
    this.deep = q(TOKI[id][0]); this.free = q(TOKI[id][1]); this.now = this.mix(this.base, this.base, 0); this.i = i; this.step(99)
  }
  private mix(x: Mix, y: Mix, k: number): Mix { return { hc: x.hc.clone().lerp(y.hc, k), hg: x.hg.clone().lerp(y.hg, k), hi: x.hi + (y.hi - x.hi) * k, sc: x.sc.clone().lerp(y.sc, k), si: x.si + (y.si - x.si) * k, m: x.m.clone().lerp(y.m, k), a: x.a.clone().lerp(y.a, k), b: x.b.clone().lerp(y.b, k), k: x.k.clone().lerp(y.k, k), far: x.far + (y.far - x.far) * k, ink: x.ink + (y.ink - x.ink) * k } }
  get word() { return this.i === 4 ? TOKI[this.id][0].t : this.i === 5 ? TOKI[this.id][1].t : '' }
  step(dt: number) {
    const to = this.i > 4 ? this.free : this.mix(this.base, this.deep, FUKA[this.i]), n = (this.now = this.mix(this.now, to, 1 - Math.exp(-dt / (this.i > 4 ? 1.9 : 2.6)))), v = this.v
    v.hemi.color.copy(n.hc); v.hemi.groundColor.copy(n.hg); v.hemi.intensity = n.hi; v.sun.color.copy(n.sc); v.sun.intensity = n.si; (L.uMist.value as Color).copy(n.m); (L.uSkA.value as Vector3).copy(n.a); (L.uSkB.value as Vector3).copy(n.b); (L.uSkK.value as Vector4).copy(n.k); L.uFar.value = n.far; L.uInk.value = n.ink > 0.99 ? 1 : n.ink
  }
}
