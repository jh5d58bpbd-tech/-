/** 描画の重さ。0 が最も美しく、5 が最も軽い。近くの人物・床・敵の描き方は、どの段でも変えない */
export type Tier = { pr: number; mirror: number; moon: number; moonEvery: number; msaa: number; mist: number; lod: number; keep: number; folk: number; motes: number; rays: number }
export const TIERS: Tier[] = [
  { pr: 2, mirror: 0.55, moon: 1024, moonEvery: 1, msaa: 4, mist: 1, lod: 58, keep: 1, folk: 1, motes: 1, rays: 1 },
  { pr: 1.5, mirror: 0.42, moon: 768, moonEvery: 2, msaa: 2, mist: 0.8, lod: 42, keep: 0.85, folk: 1, motes: 0.8, rays: 1 },
  { pr: 1.4, mirror: 0.4, moon: 640, moonEvery: 3, msaa: 0, mist: 0.6, lod: 34, keep: 0.7, folk: 0.8, motes: 0.65, rays: 1 },
  { pr: 1.2, mirror: 0.34, moon: 512, moonEvery: 4, msaa: 0, mist: 0.4, lod: 28, keep: 0.6, folk: 0.6, motes: 0.5, rays: 0 },
  { pr: 1, mirror: 0.3, moon: 512, moonEvery: 6, msaa: 0, mist: 0.25, lod: 24, keep: 0.5, folk: 0.45, motes: 0.4, rays: 0 },
  { pr: 0.85, mirror: 0, moon: 384, moonEvery: 8, msaa: 0, mist: 0.15, lod: 20, keep: 0.4, folk: 0.3, motes: 0.3, rays: 0 },
]
/**
 * 実際の速さを見て段階を変える。
 * 下げても速くならないとき（省電力で毎秒30回に固定されている等）は、無駄に粗くせず元へ戻す
 */
export class Governor {
  readonly max = TIERS.length - 1; tier: number; auto = true; fps = 60; worst = 0; private n = 0; private sum = 0; private late = 0; private bad = 0; private wait = 0; private from = { tier: 0, fps: 0 }; private capped = false
  constructor(private apply: (t: number) => void) { this.tier = matchMedia('(pointer: coarse)').matches ? 1 : 0 }
  set(t: number) { this.tier = t; this.n = this.sum = this.late = this.bad = 0; this.wait = 0.4; this.apply(t) }
  tick(ms: number) {
    if (ms > 400) return; if (this.wait > 0) { this.wait -= ms / 1000; return }
    this.n++; this.sum += ms; if (ms > 25) this.late++; this.worst = Math.max(this.worst * 0.999, ms); if (this.sum < 900) return
    this.fps = (1000 * this.n) / this.sum; const heavy = this.fps < 52 || this.late / this.n > 0.2; this.n = this.sum = this.late = 0; this.bad = heavy ? this.bad + (this.fps < 40 ? 2 : 1) : 0
    if (!this.auto || this.capped || this.bad < 2 || this.tier >= this.max) return
    if (this.tier - this.from.tier >= 2 && this.from.fps && this.fps < this.from.fps * 1.12) { this.capped = true; this.set(this.from.tier); return }
    if (!this.from.fps) this.from = { tier: this.tier, fps: this.fps } ; this.set(this.tier + 1)
  }
}
