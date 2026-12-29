import { BufferAttribute, BufferGeometry, DynamicDrawUsage, LineSegments, Points, ShaderMaterial, Vector3 } from 'three'
import type { C3 } from './build'
import { L } from './look'
import { haze } from './place'
/** 光の粒。同じ仕組みで、花びら、波動、ついてくる灯りも描く */
type Dot = { x: number; y: number; z: number; vx: number; vy: number; vz: number; s: number; c: C3; t: number; l: number; g: number }
export class Dots {
  p: Points; private N = 420; private d: Dot[] = []; private a: BufferAttribute; private c: BufferAttribute; private s: BufferAttribute; orbs: { p: Vector3; s: number; c: C3 }[] = []
  constructor() { const g = new BufferGeometry(), f = (n: number) => { const a = new BufferAttribute(new Float32Array(this.N * n), n); a.setUsage(DynamicDrawUsage); return a }; this.a = f(3); this.c = f(3); this.s = f(2); g.setAttribute('position', this.a); g.setAttribute('aC', this.c); g.setAttribute('aS', this.s); this.p = new Points(g, haze()); this.p.frustumCulled = false; this.p.renderOrder = 5 }
  add(x: number, y: number, z: number, vx: number, vy: number, vz: number, s: number, c: C3, l: number, g = 0) { if (this.d.length > this.N - 40) this.d.shift(); this.d.push({ x, y, z, vx, vy, vz, s, c, t: 0, l, g }) }
  /** 戦いのあいだは、粒をへらす */
  thin = 1
  burst(p: Vector3, n: number, v: number, c: C3, s = 0.4, up = 1.5) { n = Math.ceil(n * this.thin); v *= 0.5 + this.thin * 0.5; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, q = v * (0.4 + Math.random() * 0.6); this.add(p.x, p.y + 0.7, p.z, Math.cos(a) * q, up * (0.4 + Math.random()), Math.sin(a) * q, s * (0.6 + Math.random() * 0.8), c, 0.7 + Math.random() * 0.8, -0.4) } }
  clear() { this.d.length = 0 }
  step(dt: number) { let i = 0; const put = (x: number, y: number, z: number, s: number, c: C3, k: number) => { this.a.setXYZ(i, x, y, z); this.c.setXYZ(i, c[0] * k, c[1] * k, c[2] * k); this.s.setXY(i, s, 0); i++ }; this.d = this.d.filter((o) => (o.t += dt) < o.l); for (const o of this.d) { o.vy -= o.g * dt; const f = Math.exp(-1.6 * dt); o.vx *= f; o.vz *= f; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; put(o.x, o.y, o.z, o.s, o.c, Math.min(1, o.t * 6) * Math.min(1, (o.l - o.t) * 2.2)) } for (const o of this.orbs) { put(o.p.x, o.p.y, o.p.z, o.s, o.c, 1); put(o.p.x, o.p.y, o.p.z, o.s * 0.32, [1.4, 1.2, 0.9], 1) } this.p.geometry.setDrawRange(0, i); this.a.needsUpdate = this.c.needsUpdate = this.s.needsUpdate = true }
}
/** 雨。見ている所のまわりにだけ降らせる */
export const rain = () => { const n = 700, P = new Float32Array(n * 6), g = new BufferGeometry(); for (let i = 0; i < n; i++) { const x = Math.random() * 44, y = Math.random() * 22, z = Math.random() * 44; P.set([x, y, z, x, y, z], i * 6) } const e = new Float32Array(n * 2).map((_, i) => i % 2); g.setAttribute('position', new BufferAttribute(P, 3)); g.setAttribute('aE', new BufferAttribute(e, 1)); const m = new LineSegments(g, new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: L.uT, uMan: L.uMan }, vertexShader: 'attribute float aE; varying float vE; uniform float uT; uniform vec3 uMan; void main(){ vec3 p=position; vec2 o=uMan.xz-22.; p.xz=mod(p.xz-o,44.)+o; p.y=mod(p.y-uT*19.,22.)-1.5; p.y+=aE*.85; p.x+=aE*.07; vE=aE; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }', fragmentShader: 'varying float vE; void main(){ gl_FragColor=vec4(.55,.68,.95,.30*(1.-vE)); }' })); m.frustumCulled = false; m.renderOrder = 6; return m }
