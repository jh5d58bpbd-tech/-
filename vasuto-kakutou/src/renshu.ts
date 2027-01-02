/** 練習の部屋。相手の様子を選び、当たる範囲・こま数・続いた数を見せる。決まりには手を出さない */
import { K, waza } from './tatakai.ts'
import type { Ba } from './tatakai.ts'
import { KATA } from './kata.ts'
import { Aite } from './aite.ts'
import type { Butai } from './butai.ts'
const AITE = ['立つ', 'まもる', '跳ぶ', '歩く', '戦う']
export class Renshu {
  on = false; private m = 0; private ai = new Aite(1, 7); private out: HTMLElement; private won = [0, 0]; private hit = 0; private futa: [number, number] = [0, 0]; private yomu = false; private cnt = 0; private heru = 0; private s = { waza: '', koma: '', sa: '', tsuzuki: '' }; private b1: HTMLButtonElement; private b2: HTMLButtonElement
  constructor(private e: HTMLElement, private bu: Butai) {
    const b = (f: () => void) => { const q = document.createElement('button'); q.type = 'button'; q.onclick = () => { f(); this.kaku(); q.blur() }; return q }
    this.b1 = b(() => { this.m = (this.m + 1) % AITE.length }); this.b2 = b(() => { this.bu.hani = !this.bu.hani }); this.out = document.createElement('p'); e.append(this.b1, this.b2, this.out)
  }
  hajime(on: boolean) { this.on = on; this.e.hidden = !on; this.bu.hani = on; this.hit = this.cnt = this.heru = 0; this.yomu = false; this.s = { waza: '', koma: '技を出すと、ここにこま数が出ます（60こまで1秒）', sa: '', tsuzuki: '' }; this.kaku() }
  /** 相手の入力 */
  aite(b: Ba): number { const h = b.h[1], ato = h.muki > 0 ? K.L : K.R, mae = h.muki > 0 ? K.R : K.L; return [0, K.D, b.f % 70 < 3 ? K.U : 0, b.f % 160 < 80 ? mae : ato, this.m === 4 ? this.ai.think(b, 1) : 0][this.m] }
  /** こまごとに見て、数える */
  miru(b: Ba) {
    const a = b.h[0], o = b.h[1], w = waza(a), yasumi = (j: string) => j === 'tatsu' || j === 'aruku'; for (const i of [0, 1]) if (yasumi(b.h[i].jo)) { if (!this.won[i]) this.won[i] = b.f } else this.won[i] = 0
    for (const e of b.koto) {
      if (e.t === 'furu' && e.who === 0 && w) { const n = KATA[a.k].te; this.s.waza = w.name; this.s.koma = `出るまで${w.de}　当たる${w.ataru + 1}　もどる${w.modoru}`; this.s.sa = ''; void n }
      if (e.who === 1 && (e.t === 'ataru' || e.t === 'mamoru' || e.t === 'nage')) { if (e.t !== 'mamoru') { this.cnt = e.t === 'nage' ? 1 : o.ren; if (this.cnt === 1) this.heru = 0; const mx = KATA[o.k].akari, ima = mx - o.akari; this.heru = this.cnt === 1 ? ima : Math.max(this.heru, ima); this.s.tsuzuki = `${this.cnt}つづき　灯り −${Math.round((this.heru / mx) * 100)}%` } this.yomu = true; this.hit = b.f; this.won = [0, 0] }
    }
    // 先に動けるようになった差。プラスなら自分が先
    if (this.yomu && this.won[0] && this.won[1] && b.f > this.hit + 2) { this.futa = [this.won[0], this.won[1]]; const d = this.futa[1] - this.futa[0]; this.s.sa = `動けるのは ${d > 0 ? `${d}こま先` : d < 0 ? `${-d}こまあと` : '同時'}`; this.yomu = false }
    this.kaku()
  }
  private mae = ''
  private kaku() { const t = [this.s.waza, this.s.koma, this.s.sa, this.s.tsuzuki].filter(Boolean).join('　／　'), k = t + this.m + this.bu.hani; if (k === this.mae) return; this.mae = k; this.out.textContent = t; this.b1.textContent = `相手：${AITE[this.m]}`; this.b2.textContent = `当たる範囲：${this.bu.hani ? '出す' : '消す'}` }
}
