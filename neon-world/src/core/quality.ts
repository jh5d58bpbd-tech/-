/** 描画の重さ。0 が最も美しく、3 が最も軽い */
export type Tier = { pr: number; mirror: number; moon: number; moonEvery: number; msaa: number; mist: number; far: number; bloom: number }
export const TIERS: Tier[] = [
  { pr: 2, mirror: 0.6, moon: 1024, moonEvery: 1, msaa: 4, mist: 1, far: 1, bloom: 6 },
  { pr: 1.5, mirror: 0.42, moon: 768, moonEvery: 2, msaa: 2, mist: 0.75, far: 0.8, bloom: 6 },
  { pr: 1.15, mirror: 0, moon: 512, moonEvery: 3, msaa: 0, mist: 0.5, far: 0.55, bloom: 5 },
  { pr: 0.85, mirror: 0, moon: 384, moonEvery: 5, msaa: 0, mist: 0.25, far: 0.35, bloom: 4 },
]
/** 実際の速さを見て段階を下げる。ゆれを防ぐため、上げるのは設定画面からだけ */
export class Governor {
  tier: number; auto = true; fps = 60; private n = 0; private sum = 0; private bad = 0
  constructor(private apply: (t: number) => void) { const phone = matchMedia('(pointer: coarse)').matches; this.tier = phone ? 1 : 0 }
  set(t: number) { this.tier = t; this.n = this.sum = this.bad = 0; this.apply(t) }
  tick(ms: number) { if (ms > 400) return; this.n++; this.sum += ms; if (this.sum < 1500) return; this.fps = (1000 * this.n) / this.sum; this.n = this.sum = 0; this.bad = this.fps < 42 ? this.bad + 1 : 0; if (this.auto && this.bad >= 2 && this.tier < TIERS.length - 1) this.set(this.tier + 1) }
}
