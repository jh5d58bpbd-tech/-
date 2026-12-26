import { BufferGeometry, CustomBlending, Float32BufferAttribute, OneFactor, OneMinusSrcAlphaFactor, Points, Vector3 } from 'three'
import type { Object3D } from 'three'
import { raw } from '../world/material'
import { Sculpt } from '../world/sculpt'
import { B } from './rig'
import type { Rig } from './rig'

type C3 = [number, number, number]
/** 糸の色。青緑、橙、桃、藍、生成り */
const HUE: C3[] = [[0.16, 0.62, 0.66], [0.95, 0.42, 0.12], [0.85, 0.2, 0.36], [0.16, 0.22, 0.85], [0.8, 0.72, 0.6]]
/** 怨霊。人の思いが糸のようにからまったもの。胴と頭は糸の玉、腕は長い糸、手の先に灯りの結び目がひとつ */
export const omoi = () => {
  const k = new Sculpt(); let seed = 90; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const loop = (n: number, c: C3, rx: number, ry: number, bone: [number, number?], w: number) => { for (let i = 0; i < n; i++) { const a = R() * 6.28, s = 1.4 + R() * 1.6, q = 0.62 + R() * 0.5, t0 = R() * 6.28, tilt = R() * 3.14, thick = i % 4 === 0 ? 0.021 : 0.008 + R() * 0.007; k.tube(Array.from({ length: 30 }, (_, j) => { const u = j / 29, g = t0 + u * 6.28 * s * 0.9, r = q * (0.62 + 0.38 * Math.sin(u * 9 + a)), x = Math.cos(g) * r, z = Math.sin(g) * r * 0.5; return [c[0] + (x * Math.cos(tilt) - z * Math.sin(tilt)) * rx, c[1] + Math.sin(g + a) * r * ry, c[2] + (x * Math.sin(tilt) + z * Math.cos(tilt)) * rx] as C3 }), (t) => thick * Math.sin(Math.min(1, Math.min(t, 1 - t) * 6) * 1.57) + 0.002, 4, { b: bone, bw: () => 0.5, w, c: [0.02, 0.015, 0.06], e: HUE[i % 5], k: R() }) } }
  loop(17, [0, 1.16, 0], 0.5, 0.52, [B.hips, B.spine], 0.35); loop(9, [0, 1.62, 0.02], 0.31, 0.3, [B.head], 0.2)
  for (const s of [1, -1]) { const A = s > 0 ? [B.armL, B.foreL, B.handL] : [B.armR, B.foreR, B.handR]; for (let i = 0; i < 4; i++) { const o = (i - 1.5) * 0.035, c = HUE[(i + (s > 0 ? 0 : 2)) % 5]; k.tube(Array.from({ length: 14 }, (_, j) => { const u = j / 13; return [s * (0.17 + 0.07 * u) + Math.sin(u * 7 + i * 2) * 0.05 + o, 1.42 - u * 0.55, Math.cos(u * 8 + i * 2.6) * 0.055] as C3 }), 0.011, 4, { b: [A[0], A[1]], bw: (v) => Math.min(1, Math.max(0, (v - 0.38) * 4)), w: 0.12, c: [0.02, 0.015, 0.06], e: c, k: R() }); k.tube(Array.from({ length: 12 }, (_, j) => { const u = j / 11; return [s * 0.24 + Math.sin(u * 5 + i * 1.7) * (0.03 + u * 0.1), 0.88 - u * 0.52, o * 2 + u * 0.12] as C3 }), (t) => 0.011 * (1 - t) + 0.002, 4, { b: [A[2]], w: (_u, v) => 0.1 + v * 0.7, c: [0.02, 0.015, 0.06], e: c, k: R() }) } }
  // 振りまわす、灯りの糸のたば
  for (let i = 0; i < 5; i++) k.tube(Array.from({ length: 18 }, (_, j) => { const u = j / 17, a = u * 11 + i * 1.26, q = 0.075 * Math.sin(u * 3.1) + 0.012; return [-0.24 + Math.cos(a) * q, 0.87 + Math.sin(a) * q + u * u * 0.18, 0.05 + u * 1.66] as C3 }), 0.013, 4, { b: [B.blade], w: 0.05, c: [0.02, 0.015, 0.06], e: HUE[[1, 4, 2, 1, 0][i]].map((v) => v * 1.25) as C3, k: R() })
  // 地面へたれる糸
  for (let i = 0; i < 11; i++) { const a = i * 0.571, q = 0.2 + R() * 0.2, end = 0.05 + R() * 0.35; k.tube(Array.from({ length: 13 }, (_, j) => { const u = j / 12; return [Math.cos(a + u * 1.1) * q * (1 - u * 0.25) + Math.sin(u * 8 + i) * 0.045, 0.92 + (end - 0.92) * u, Math.sin(a + u * 1.1) * q - u * 0.12] as C3 }), (t) => (i % 3 ? 0.009 : 0.016) * (1 - t * 0.85), 4, { b: [B.hips, B.skirt], w: (_u, v) => 0.1 + v * 0.8, c: [0.02, 0.015, 0.06], e: HUE[(i * 2) % 5], k: R() }) }
  return k.build()
}
const SOFT = { transparent: true, depthWrite: false, vertexShader: 'attribute vec4 aQ,aH; varying vec4 vH; varying float vQ; uniform float uS; void main(){ vH=aH; vQ=aQ.w; vec4 v=viewMatrix*vec4(position,1.); gl_PointSize=clamp(aQ.x*uS/-v.z,1.,900.); gl_Position=projectionMatrix*v; }' }
/** 糸の奥の暗がりと、二つの目、残りの力をあらわす灯りの結び目 */
export class Heart {
  private pts: Points[] = []; private pos: Float32Array[] = []; private q: Float32Array[] = []; private h: Float32Array[] = []; private v = new Vector3()
  constructor(root: Object3D, size: { value: number }) { [4, 11].forEach((n, i) => { const g = new BufferGeometry(); this.pos[i] = new Float32Array(n * 3); this.q[i] = new Float32Array(n * 4); this.h[i] = new Float32Array(n * 4); const set = (k: string, a: Float32Array, s: number) => { g.setAttribute(k, new Float32BufferAttribute(a, s)); return g.getAttribute(k).array as Float32Array }; this.pos[i] = set('position', this.pos[i], 3); this.q[i] = set('aQ', this.q[i], 4); this.h[i] = set('aH', this.h[i], 4); const m = raw({ ...SOFT, uniforms: { uS: size }, fragmentShader: i ? 'varying vec4 vH; varying float vQ; void main(){ vec2 p=gl_PointCoord-.5; float d=length(p)*2.; float a=exp(-d*d*5.)*(1.-smoothstep(.8,1.,d)); float core=smoothstep(.34,.2,d); gl_FragColor=vec4(vH.rgb*(a*.75+core*1.1)*vH.a,0.); }' : 'varying vec4 vH; varying float vQ; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=pow(max(0.,1.-d*d),1.5)*vH.a; gl_FragColor=vec4(vH.rgb*a,a); }' }); m.blending = CustomBlending; m.blendSrc = OneFactor; m.blendDst = OneMinusSrcAlphaFactor; const p = new Points(g, m); p.frustumCulled = false; p.renderOrder = i ? 25 : 11; p.userData.noMir = true; root.add(p); this.pts.push(p) }) }
  /** 設定画の姿があるときは、糸の奥の暗がりと目を出さない */
  bare = false
  set visible(b: boolean) { for (const p of this.pts) p.visible = b }
  /** 骨の場所へ合わせる。life は残りの力、fade は消えぐあい */
  sync(rig: Rig, life: number, fade: number, t: number, angry: number) {
    const a = 1 - fade, v = this.v, z = this.bare ? 0 : 1, put = (i: number, k: number, x: number, y: number, z: number, s: number, c: C3, o: number) => { this.pos[i].set([x, y, z], k * 3); this.q[i].set([s, 0, 0, 0], k * 4); this.h[i].set([...c, o], k * 4) }
    rig.point('spine', 0, 0.02, 0, v); put(0, 0, v.x, v.y, v.z, 2.5, [0.022, 0.014, 0.085], 0.82 * a * z); rig.point('head', 0, 0.12, 0, v); put(0, 1, v.x, v.y, v.z, 1.45, [0.026, 0.016, 0.1], 0.88 * a * z); rig.point('hips', 0, -0.3, 0, v); put(0, 2, v.x, v.y, v.z, 1.7, [0.02, 0.012, 0.075], 0.55 * a * z); put(0, 3, v.x, v.y - 0.45, v.z, 1.2, [0.02, 0.012, 0.075], 0.35 * a * z)
    const eye: C3 = angry > 0.5 ? [1, 0.5, 0.42] : [0.78, 0.88, 1], blink = Math.sin(t * 0.77) > 0.985 ? 0.15 : 1; for (const s of [0, 1]) { rig.point('head', s ? 0.1 : -0.1, 0.12, 0.25, v); put(1, s, v.x, v.y, v.z, 0.26, eye, 1.5 * a * blink * z) }
    const n = Math.ceil(life * 7); for (let i = 0; i < 7; i++) { const w = (i / 7) * 6.28 + t * 0.5, q = 0.5 + 0.07 * Math.sin(t + i * 2); rig.point('spine', Math.cos(w) * q, 0.12 + Math.sin(w) * q * 1.05, Math.sin(w * 2 + 1) * 0.2, v); put(1, 2 + i, v.x, v.y, v.z, 0.27, [1, 0.72, 0.4], i < n ? 1.25 * a * z : 0) } rig.point('blade', 0, 0.18, 1.68, v); put(1, 9, v.x, v.y, v.z, 0.5, [1, 0.62, 0.3], 1.3 * a * z); rig.point('handL', 0, -0.08, 0.02, v); put(1, 10, v.x, v.y, v.z, 0.3, [0.5, 0.9, 1], a * z)
    for (const p of this.pts) for (const k of ['position', 'aQ', 'aH']) p.geometry.getAttribute(k).needsUpdate = true
  }
}
