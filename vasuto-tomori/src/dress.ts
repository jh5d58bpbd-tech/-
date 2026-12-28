import { AdditiveBlending, DoubleSide, Group, Mesh, MeshBasicMaterial, PlaneGeometry, ShaderMaterial, SphereGeometry } from 'three'
import { Build, V } from './build'
import type { C3 } from './build'
import type { Foe } from './foe'
import { L, WORLD, paint } from './look'
import { gear } from './parts'
import type { Place } from './place'

/** ぬしがまとうもの。怨霊の姿は設定画のまま変えず、まわりに国ごとの景物を浮かべる */
type Bit = { m: Mesh; r: number; y: number; a: number; w: number; tip: [number, number, number]; bob: number; face?: boolean }
let mat: ReturnType<typeof paint> | null = null
const make = (f: (b: Build) => void) => { const b = new Build(); f(b); const m = new Mesh(b.geo, (mat ??= paint(WORLD, { veil: false }))); m.castShadow = true; return m }
const cog = (R: number) => make((b) => gear({ b } as unknown as Place, 0, 0, 0, R, 0, 1.5708, 0.32))
const W: C3 = [0.44, 0.46, 0.52], INK: C3 = [0.05, 0.05, 0.075]

export class Dress {
  g = new Group(); private bits: Bit[] = []; private t = 0; private go = 0
  constructor(public id: number, private foe: Foe) {
    const put = (m: Mesh, o: Partial<Bit> = {}) => { this.bits.push({ m, r: 2, y: 1.6, a: 0, w: 0.5, tip: [0, 0, 0], bob: 0.1, ...o }); this.g.add(m) }, ring = (n: number, f: (i: number) => Mesh, o: Partial<Bit>) => { for (let i = 0; i < n; i++) put(f(i), { ...o, a: (i / n) * 6.2832 }) }
    if (id === 0) { put(cog(1.7), { r: -1.3, y: 2.1, w: 0, tip: [0, 0, 1.4], face: true }); ring(3, (i) => cog(0.6 + i * 0.14), { r: 2.2, y: 1.2, w: 1, tip: [0, 0, -2.4], bob: 0.3 }) }
    if (id === 1) { put(make((b) => b.tube(Array.from({ length: 33 }, (_, i) => { const q = (i / 32) * 5 + 2.2; return [Math.cos(q) * 2.1, Math.sin(q) * 2.1, 0] as [number, number, number] }), 0.13, { c: [0.6, 0.6, 0.55], e: [1, 0.95, 0.78] }, 7, 0.02)), { r: -1.1, y: 2.4, w: 0, face: true }); ring(7, () => make((b) => b.quad(V(-0.12, -0.35, 0), V(0.12, -0.35, 0), V(0.12, 0.35, 0), V(-0.12, 0.35, 0), { c: [0.8, 0.78, 0.7], k: 7 })), { r: 2, y: 1.7, w: -0.6, bob: 0.4 }) }
    if (id === 2) ring(7, (i) => make((b) => { b.tube([[0, -1.6, 0.3], [0.1, 0, 0.9], [-0.1, 1.4, 0.4], [0.05, 2.1 + (i % 3) * 0.4, -0.5]], 0.24, { c: [0.24, 0.13, 0.09], k: 10 }, 7, 0.05); for (let j = 0; j < 4; j++) b.at(0, 0.5 + j * 0.5, 0.75 - j * 0.25, j * 2, () => b.lathe([[0.02, 0], [0.13, 0.12], [0.02, 0.3]], 5, { c: [0.1, 0.4, 0.3], e: [0.1, 0.8, 0.6] })) }), { r: 1.7, y: 1, w: 0.14, bob: 0.05 })
    if (id === 3) { put(make((b) => { b.lathe([[0.5, 0], [0.36, 0.2], [0.3, 1.3], [0.5, 1.4], [0.5, 1.5]], 10, { c: W, k: 3 }); b.at(0, 1.5, 0, 0, () => b.lathe([[0.3, 0], [0.3, 0.5]], 8, { c: [0.4, 0.3, 0.1], e: [2, 1.1, 0.4] })); b.at(0, 2, 0, 0, () => b.lathe([[0.5, 0], [0.02, 0.45]], 8, { c: [0.34, 0.09, 0.08] })) }), { r: -1.7, y: 0.4, w: 0, face: true }); ring(5, () => make((b) => b.tube(Array.from({ length: 15 }, (_, i) => { const q = i / 14; return [Math.sin(q * 3.6) * 0.55 - q * q * 0.5, -1 + q * 3.2 - q * q * q * 0.5, Math.sin(q * 5) * 0.2] as [number, number, number] }), 0.34, { c: [0.05, 0.25, 0.34], e: [0.02, 0.22, 0.32] }, 8, 0.03)), { r: 2.1, y: 0.8, w: 0.9, bob: 0.35 }) }
    if (id === 4) ring(9, (i) => make((b) => b.lathe([[0.02, -0.5], [0.2, 0], [0.02, 0.7]], 5, { c: [0.2, 0.3, 0.5], e: i % 3 ? [0.5, 0.8, 1.5] : [1.5, 1, 0.5] })), { r: 2.3, y: 1.8, w: 1.2, tip: [0.8, 0, 0.6], bob: 0.7 })
    if (id === 5) ring(14, (i) => make((b) => b.box(0.42, i % 2 ? 1.7 : 1.2, 0.16, { c: i % 2 ? [0.6, 0.6, 0.62] : INK })), { r: 2.2, y: 0.9, w: 0.35, bob: 0.25 })
    if (id === 6) ring(6, () => make((b) => { b.box(1.35, 1.9, 0.2, { c: [0.19, 0.195, 0.22], k: 6 }, 0.86, 0.9); for (const e of [-0.5, 0.5]) b.at(e, 0.25, 0.1, 0, () => b.box(0.1, 1.4, 0.08, { c: [0.3, 0.12, 0.05], e: [0.9, 0.25, 0.05] })) }), { r: 1.75, y: 0.5, w: 0.5, bob: 0.06 })
    if (id === 7) ring(16, () => make((b) => b.quad(V(-0.24, -0.33, 0), V(0.24, -0.33, 0), V(0.24, 0.33, 0), V(-0.24, 0.33, 0), { c: [0.85, 0.82, 0.78], e: [0.16, 0.15, 0.14], k: 7 })), { r: 2.2, y: 1.5, w: 0.8, tip: [0.4, 0.3, 0.2], bob: 1 })
    if (id === 8) {
      const disc = new Mesh(new SphereGeometry(1.75, 40, 24), new MeshBasicMaterial({ color: 0x03030a })), halo = new Mesh(new PlaneGeometry(9, 9), new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, uniforms: { uT: L.uT }, vertexShader: 'varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; uniform float uT; void main(){ float d=length(v)*4.5,a=atan(v.y,v.x); float r=max(0.,d-1.72); float ray=.6+.4*sin(a*9.+uT*.4)*sin(a*5.-uT*.3); float k=exp(-r*2.6)*(.8+.5*ray)+exp(-r*.9)*.16*ray; k*=smoothstep(1.6,1.78,d)*smoothstep(4.5,3.,d); gl_FragColor=vec4(mix(vec3(1.,.72,.42),vec3(.5,.55,1.),clamp(r*.7,0.,1.))*k*1.5,1.); }' }))
      put(halo, { r: 0, y: 3.4, w: 0, bob: 0.12, face: true }); put(disc, { r: 0, y: 3.4, w: 0, bob: 0.12 }); ring(8, () => make((b) => b.lathe([[0.02, -0.3], [0.17, 0], [0.02, 0.4]], 6, { c: [0.3, 0.2, 0.1], e: [1.5, 0.85, 0.35] })), { r: 2.9, y: 2, w: 0.7, bob: 0.4 })
    }
  }
  step(dt: number) {
    const f = this.foe; this.t += dt; if (!f.live) this.go = Math.min(1, this.go + dt * (this.id === 8 ? 0.35 : 0.8)); this.g.position.copy(f.pos); this.g.rotation.y = 0; const n = f.shells.length
    this.bits.forEach((o, i) => { const a = o.face ? f.yaw : o.a + this.t * o.w * (f.st === 'wind' ? 2.4 : 1), k = 1 - this.go, spread = 1 + this.go * 1.6; o.m.position.set(Math.sin(a) * o.r * spread, o.y + Math.sin(this.t * 1.4 + i * 1.9) * o.bob + this.go * (1 + (i % 3)), Math.cos(a) * o.r * spread); o.m.rotation.set(o.tip[0] * this.t, a + o.tip[1] * this.t, 0); if (o.tip[2]) o.m.rotateZ(o.tip[2] * this.t); const gone = (this.id === 6 && i >= n) || (this.id === 8 && i >= 2 + n); o.m.scale.setScalar(Math.max(0.001, o.m.scale.x + ((gone ? 0.001 : k) - o.m.scale.x) * Math.min(1, dt * 7))); if (this.id === 8 && o.face) o.m.rotation.set(-0.8, 0, 0) })
  }
  get done() { return this.go >= 1 }
  drop() { this.g.removeFromParent(); for (const b of this.bits) b.m.geometry.dispose() }
}
