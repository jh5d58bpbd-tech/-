import { AdditiveBlending, BufferAttribute, BufferGeometry, CustomBlending, DoubleSide, DynamicDrawUsage, Float32BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Matrix4, Mesh, OneFactor, OneMinusSrcAlphaFactor, Quaternion, ShaderMaterial, Vector3 } from 'three'
import { B } from '@hito/actors/rig'
import type { Rig } from '@hito/actors/rig'
import { Build, V } from './build'
import type { C3 } from './build'
import { HITO, L } from './look'

/** 舞う花びら。k は 0 灯りの花びら、1 影の花びら、2 ただの花びら */
type Pet = { p: Vector3; v: Vector3; s: number; k: number; t: number; l: number; a: number; w: number }
class Petals {
  m: Mesh; private N = 220; private a: Pet[] = []; private P: InstancedBufferAttribute; private Q: InstancedBufferAttribute
  constructor() {
    const g = new InstancedBufferGeometry(); g.setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.P = new InstancedBufferAttribute(new Float32Array(this.N * 4), 4); this.Q = new InstancedBufferAttribute(new Float32Array(this.N * 4), 4); this.P.setUsage(DynamicDrawUsage); this.Q.setUsage(DynamicDrawUsage); g.setAttribute('aP', this.P); g.setAttribute('aQ', this.Q); g.instanceCount = 0
    this.m = new Mesh(g, new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
      vertexShader: 'attribute vec4 aP,aQ; varying vec2 vU; varying vec3 vQ; void main(){ vU=position.xy; vQ=aQ.yzw; float a=aQ.x,b=a*1.37+aQ.w*6.; vec3 q=vec3(position.xy*vec2(.72,1.)*aP.w,0.); q=vec3(q.x*cos(a)-q.y*sin(a),q.x*sin(a)+q.y*cos(a),0.); q=vec3(q.x*cos(b),q.y,q.x*sin(b)); q=vec3(q.x,q.y*cos(a*.8)-q.z*sin(a*.8),q.y*sin(a*.8)+q.z*cos(a*.8)); gl_Position=projectionMatrix*viewMatrix*vec4(aP.xyz+q,1.); }',
      fragmentShader: 'varying vec2 vU; varying vec3 vQ; void main(){ float y=vU.y,w=.80*sqrt(max(0.,1.-pow(abs(y*.94+.06),2.4)))*(.62+.38*smoothstep(-1.,.35,y)); float n=smoothstep(.0,.10,y-(.80-abs(vU.x)*1.15)); float d=abs(vU.x)/max(w,.001); if(d>1.||n>.5) discard; float e=smoothstep(.55,1.,d),k=vQ.x; vec3 L=mix(vec3(1.75,1.12,.92),vec3(1.5,.62,.78),smoothstep(-.9,.9,y)),S=mix(vec3(.05,.03,.12),vec3(.62,.36,1.35),e*e),N=mix(vec3(1.,.80,.86),vec3(.93,.52,.66),smoothstep(.4,-.95,y)); vec3 c=k<.5?L:k<1.5?S:N*(.86+.14*d); float a=vQ.y; gl_FragColor=vec4(c*a,a*(k<.5?.55:.94)); }' }))
    this.m.frustumCulled = false; this.m.renderOrder = 6
  }
  add(p: Vector3, v: Vector3, k: number, s = 0.07, l = 1.6) { if (this.a.length >= this.N) this.a.shift(); this.a.push({ p: p.clone(), v: v.clone(), s: s * (0.7 + Math.random() * 0.6), k, t: 0, l: l * (0.7 + Math.random() * 0.6), a: Math.random() * 6.28, w: 2 + Math.random() * 5 }) }
  /** まわりへ散る */
  burst(p: Vector3, n: number, v: number, k: number, s = 0.09, up = 1.4) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, q = v * (0.3 + Math.random() * 0.7); this.add(new Vector3(p.x, p.y + 0.6 + Math.random() * 0.7, p.z), new Vector3(Math.cos(a) * q, up * Math.random(), Math.sin(a) * q), k, s) } }
  step(dt: number) {
    let i = 0; this.a = this.a.filter((o) => (o.t += dt) < o.l); const f = Math.exp(-1.9 * dt)
    for (const o of this.a) { o.v.multiplyScalar(f); o.v.y -= (o.k === 0 ? 0.35 : 0.9) * dt; o.a += o.w * dt; o.p.addScaledVector(o.v, dt); o.p.x += Math.sin(o.a * 0.7) * 0.35 * dt; o.p.z += Math.cos(o.a * 0.5) * 0.25 * dt; this.P.setXYZW(i, o.p.x, o.p.y, o.p.z, o.s); this.Q.setXYZW(i, o.a, o.k, Math.min(1, o.t * 9) * Math.min(1, (o.l - o.t) * 2), (o.w * 7.13) % 1); i++ }
    ;(this.m.geometry as InstancedBufferGeometry).instanceCount = i; this.m.visible = i > 0; this.P.needsUpdate = this.Q.needsUpdate = true
  }
  clear() { this.a = [] }
}
export const petals = new Petals()

/* 待宵桜。刃は +Z へのび、そりは +Y、刃先は -Y。鍔のところが原点 */
const LEN = 0.8, bow = (z: number) => 0.075 * (z / LEN) * (z / LEN), WINE: C3 = [0.5, 0.045, 0.06], SHIRO: C3 = [0.86, 0.82, 0.76], KIN: C3 = [0.66, 0.44, 0.17], AI: C3 = [0.045, 0.05, 0.25], KON: C3 = [0.05, 0.05, 0.2], SUMI: C3 = [0.075, 0.045, 0.12]
/** 金と漆のつや。e は光り、k はつやの強さ */
export const lac = () => new ShaderMaterial({ side: DoubleSide, uniforms: L, vertexShader: 'attribute vec3 color; attribute vec4 aG; varying vec3 vC,vN,vW; varying vec4 vG; void main(){ vC=color; vG=aG; vec4 q=modelMatrix*vec4(position,1.); vW=q.xyz; vN=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*q; }',
  fragmentShader: `varying vec3 vC,vN,vW; varying vec4 vG; ${HITO} void main(){ vec3 V=normalize(uEye-vW),N=normalize(vN); if(dot(N,V)<0.) N=-N; vec3 la=lamps(vW,N); float m=max(la.r,max(la.g,la.b)); la=la/max(m,.001)*min(m,1.)*.45; la=mix(vec3(dot(la,vec3(.33))),la,.5);
    vec3 H=normalize(V+normalize(vec3(.35,.85,.3))); float d=.62+.55*max(0.,N.y*.7+N.x*.3+.15),s=pow(max(0.,dot(N,H)),mix(8.,46.,vG.w))*vG.w,e=pow(1.-abs(dot(N,V)),3.)*vG.w; vec3 c=vC*(d*mix(.92,.62,vG.w)+la)+vG.rgb*.8+mix(vC*2.2,vec3(.8,.85,1.),.35)*s*.75+vec3(.30,.34,.62)*e*.35; gl_FragColor=vec4(mist(c,vW),1.); }` })
const flower = (b: Build, r: number, c: C3, e: C3, n = 5) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, P = (t: number, w: number) => V(Math.sin(a + w) * r * t, Math.cos(a + w) * r * t, 0); const o = V(0, 0, 0.0004), pts = [P(0.05, 0), P(0.5, -0.62), P(0.8, -0.56), P(0.97, -0.36), P(1, -0.17), P(0.86, 0), P(1, 0.17), P(0.97, 0.36), P(0.8, 0.56), P(0.5, 0.62)]; for (let j = 1; j < pts.length - 1; j++) b.tri(pts[0].clone().add(o), pts[j + 1], pts[j], { c, e }) } }
/** 白い結び、金の鈴、深紅の房 */
const tassel = (b: Build, x: number, y: number, z: number, k: number) => b.at(x, y, z, 0, () => {
  const g: C3 = [0.8, 0.54, 0.2], p = (a: number[][]) => a.map(([u, v, w]) => [u * k, v * k, w * k] as [number, number, number]), R = (r: number[][], c: C3, e: C3, q: number) => b.lathe(r.map(([u, v]) => [u * k, v * k]), 14, { c, e, k: q }, 1, true)
  b.tube(p([[0, 0, 0], [0.003, -0.022, 0], [0, -0.045, 0]]), 0.0028 * k, { c: WINE, k: 0.1 }, 5); for (const s of [1, -1]) b.tube(p([[0, -0.018, 0], [s * 0.017, -0.012, 0.002], [s * 0.022, -0.03, 0.002], [s * 0.01, -0.038, 0], [0, -0.02, 0]]), 0.0026 * k, { c: SHIRO, k: 0.1 }, 5)
  R([[0.001, -0.077], [0.009, -0.074], [0.0145, -0.066], [0.0155, -0.059], [0.013, -0.05], [0.006, -0.045], [0.001, -0.044]], g, [0.1, 0.06, 0.012], 1); b.at(0, -0.066 * k, 0.0147 * k, 0, () => flower(b, 0.0062 * k, [0.95, 0.72, 0.34], [0.2, 0.12, 0.03])); b.at(0, -0.066 * k, -0.0147 * k, Math.PI, () => flower(b, 0.0062 * k, [0.95, 0.72, 0.34], [0.2, 0.12, 0.03]))
  R([[0.001, -0.165], [0.0165, -0.163], [0.0155, -0.12], [0.0115, -0.09], [0.0055, -0.077]], WINE, [0.03, 0.001, 0.002], 0.15); R([[0.012, -0.0935], [0.0135, -0.091], [0.012, -0.0885]], g, [0.08, 0.05, 0.01], 1)
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.2832; b.tube(p([[Math.cos(a) * 0.0115, -0.092, Math.sin(a) * 0.0115], [Math.cos(a) * 0.0158, -0.125, Math.sin(a) * 0.0158], [Math.cos(a) * 0.0172, -0.168, Math.sin(a) * 0.0172]]), 0.0016 * k, { c: i % 2 ? [0.36, 0.02, 0.035] : [0.62, 0.07, 0.08], k: 0.1 }, 4) }
})
const hiltGeo = () => {
  const b = new Build(), n = 36, m = 100, l = 0.25, R = (j: number, i: number) => { const a = (j / n) * 6.2832, t = i / m, k = 1 + 0.1 * Math.cos(t * 6.2832); return V(Math.cos(a) * 0.0125 * k, Math.sin(a) * 0.0185 * k, -0.02 - t * l) }
  // 白と深紅の紐巻き。ひし形に、交わる
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const u = (j + 0.5) / n, v = (i + 0.5) / 14, f = (x: number) => x - Math.floor(x), p = f(u * 2 + v), q = f(u * 2 - v), up = p < 0.46, dn = q < 0.46, over = Math.floor(v * 2) % 2 ? up : dn; const e = (x: number) => x < 0.09 || (x > 0.37 && x < 0.46), c = up && dn ? (over ? WINE : [0.34, 0.03, 0.05] as C3) : up ? (e(p) ? KON : WINE) : dn ? (e(q) ? KON : WINE) : SHIRO; const lift = up || dn ? 1.12 : 1, S = (w: Vector3) => V(w.x * lift, w.y * lift, w.z); b.quad(S(R(j, i)), S(R(j, i + 1)), S(R(j + 1, i + 1)), S(R(j + 1, i)), { c, k: up || dn ? 0.1 : 0.5 }) }
  const cap = (z: number, d: number, r: number, c: C3) => b.at(0, 0, z, 0, () => { b.at(0, 0, 0, 0, () => b.lathe([[0.004, 0], [r, 0.002], [r, d], [0.004, d + 0.004]], 18, { c, k: 1 }, 1, true), Math.PI / 2) })
  cap(-0.03, 0.022, 0.0205, KIN); cap(-0.285, 0.022, 0.021, KIN)
  // 鍔。重なった桜の花びら。黒みの紫に、金のふちと、金の脈
  for (const [z, r, tw] of [[-0.005, 0.071, 0], [0.003, 0.058, 0.2618]] as number[][]) { const n = 12, P = (k: number, t: number, w: number, o = 0) => { const a = (k / n) * 6.2832 + tw + w * 0.2618; return V(Math.sin(a) * r * t, Math.cos(a) * r * t, z + o) }, E = (w: number) => 0.86 + 0.14 * Math.sqrt(Math.max(0, 1 - w * w)) - 0.035 * Math.exp(-w * w * 60)
    for (let k = 0; k < n; k++) { const ws = [-1, -0.75, -0.45, -0.18, 0, 0.18, 0.45, 0.75, 1]; for (let i = 0; i < 8; i++) for (const s of [1, -1]) { const A = P(k, 0.2, ws[i], 0), C = P(k, 0.2, ws[i + 1], 0), D = P(k, E(ws[i + 1]), ws[i + 1], s * 0.002), F = P(k, E(ws[i]), ws[i], s * 0.002), c: C3 = Math.abs(i - 3.5) < 1 ? [0.13, 0.08, 0.19] : SUMI; if (s > 0) b.quad(A, F, D, C, { c, k: 0.7 }); else b.quad(A, C, D, F, { c, k: 0.7 }) }
      const T = (p: Vector3[], w: number) => b.tube(p.map((v) => [v.x, v.y, v.z] as [number, number, number]), w, { c: KIN, e: [0.09, 0.055, 0.015], k: 1 }, 5); T(ws.map((w) => P(k, E(w), w)), 0.0021); T([P(k, 0.24, 1), P(k, 0.62, 1), P(k, E(1), 1)], 0.0015); for (const w of [-0.42, 0, 0.42]) T([P(k, 0.3, w * 0.5), P(k, 0.6, w), P(k, 0.8, w * 1.1)], 0.0008) } }
  cap(0.004, 0.03, 0.0125, KIN); return b.geo
}
const sayaGeo = () => {
  const b = new Build(), n = 16, m = 26, l = LEN + 0.03, R = (j: number, i: number) => { const a = (j / n) * 6.2832, z = (i / m) * l, k = i === m ? 0.82 : 1; return V(Math.cos(a) * 0.0165 * k, Math.sin(a) * 0.0235 * k + bow(z), z) }
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const mouth = i < 1, tip = i > m - 3, a = [j, j + 1, j + 1, j].map((q) => { const t = (q / n) * 6.2832; return V(Math.cos(t), Math.sin(t) * 0.7, 0).normalize() }); b.quad(R(j, i), R(j + 1, i), R(j + 1, i + 1), R(j, i + 1), { c: mouth || tip || i === 5 ? KIN : AI, k: mouth || tip ? 1 : 0.8 }, 1, 1, a) }
  // 鞘口の、白と深紅の紐巻き。斜めに、かさねて
  for (let i = 0; i < 9; i++) for (const d of [1, -1]) { const z0 = 0.045 + i * 0.0125, pts: [number, number, number][] = []; for (let j = 0; j <= 8; j++) { const t = (j / 8) * Math.PI * (d > 0 ? 1 : -1) + Math.PI / 2, z = z0 + (j / 8) * 0.026; pts.push([Math.cos(t) * 0.0192, Math.sin(t) * 0.0262 + bow(z), z]) } b.tube(pts, 0.0036, { c: (i + (d > 0 ? 0 : 1)) % 3 ? WINE : SHIRO, k: 0.1 }, 6) }
  b.at(0, bow(l), l, 0, () => b.lathe([[0.0135, 0], [0.011, 0.006], [0.001, 0.009]], 14, { c: KIN, k: 1 }, 1, true), Math.PI / 2)
  // 淡い桜と、小さな三日月。両がわに
  for (const s of [1, -1]) { const put = (z: number, y: number, f: () => void) => b.at(s * (0.0172 - Math.abs(y) * 0.12), bow(z) + y, z, s * Math.PI / 2, f); ([[0.33, 0.003, 0.0175], [0.365, -0.010, 0.008], [0.41, 0.009, 0.010], [0.46, -0.005, 0.015], [0.505, 0.008, 0.007], [0.55, 0.001, 0.013], [0.60, -0.008, 0.008], [0.66, 0.004, 0.011], [0.71, -0.005, 0.007]] as number[][]).forEach(([z, y, r]) => put(z, y, () => { flower(b, r, [0.96, 0.74, 0.72], [0.14, 0.07, 0.07]); b.at(0, 0, 0.0009, 0, () => flower(b, r * 0.32, KIN, [0.2, 0.12, 0.03])) }))
    // 金の枝
    for (const [z0, y0, z1, y1] of [[0.30, -0.012, 0.42, 0.004], [0.42, 0.004, 0.52, -0.006], [0.52, -0.006, 0.64, 0.005], [0.64, 0.005, 0.75, -0.004], [0.42, 0.004, 0.47, 0.013], [0.52, -0.006, 0.57, -0.014]]) { const q: [number, number, number][] = []; for (let i = 0; i <= 5; i++) { const t = i / 5, y = y0 + (y1 - y0) * t + Math.sin(t * 3.14) * 0.003, z = z0 + (z1 - z0) * t; q.push([s * (0.0168 - Math.abs(y) * 0.16), bow(z) + y, z]) } b.tube(q, 0.0009, { c: KIN, e: [0.12, 0.075, 0.02], k: 1 }, 4) }
    put(0.232, 0.0, () => { const k = 10; for (let i = 0; i < k; i++) { const A = (t: number, o: number) => { const a = -1.9 + (t / k) * 3.8, w = o * 0.0085 * Math.sin((t / k) * Math.PI) * 1.15; return V(Math.cos(a) * (0.0185 - w), Math.sin(a) * (0.0185 - w), 0.0012) }; b.quad(A(i, 0), A(i + 1, 0), A(i + 1, 1), A(i, 1), { c: [0.95, 0.86, 0.55], e: [0.3, 0.25, 0.12] }) } }) }
  // 鞘口から下がる、白い結びと、二つの房
  tassel(b, 0.03, 0.0, 0.1, 0.9); tassel(b, 0.042, -0.012, 0.122, 0.75); return b.geo
}
const bellGeo = () => { const b = new Build(); tassel(b, 0, 0, 0, 1); return b.geo }
const bladeGeo = (fat = 0) => {
  const P: number[] = [], U: number[] = [], N: number[] = [], I: number[] = [], m = 30, sec = (z: number) => { const tip = Math.max(0, (z - LEN + 0.055) / 0.055), h = 0.0155 * (1 - 0.25 * (z / LEN)), lo = -h * (1 - tip * tip * 1.9) - fat, hi = h * 0.92 + fat; return [[0, hi, 0.0], [0.0042 + fat, hi * 0.35, 0.35], [0, Math.min(lo, hi - 0.001), 1], [-0.0042 - fat, hi * 0.35, 0.35]] }
  for (let i = 0; i <= m; i++) { const z = 0.012 + (i / m) * (LEN - 0.012 + fat); sec(Math.min(LEN, z)).forEach(([x, y, v]) => { P.push(x, y + bow(z), z); U.push(v, z / LEN); N.push(x ? Math.sign(x) : 0, x ? 0.2 : v ? -1 : 1, 0) }) }
  for (let i = 0; i < m; i++) for (let j = 0; j < 4; j++) { const a = i * 4 + j, b = i * 4 + ((j + 1) % 4); I.push(a, b, b + 4, a, b + 4, a + 4) }
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(P, 3)); g.setAttribute('uv', new Float32BufferAttribute(U, 2)); g.setAttribute('normal', new Float32BufferAttribute(N, 3)); g.setIndex(I); return g
}
const BV = 'varying vec2 vU; varying vec3 vN,vW; void main(){ vU=uv; vec4 q=modelMatrix*vec4(position,1.); vW=q.xyz; vN=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*q; }'
let KIT: { hilt: BufferGeometry; saya: BufferGeometry; bell: BufferGeometry; blade: BufferGeometry; halo: BufferGeometry; mat: ShaderMaterial } | null = null
const kit = () => (KIT ??= { hilt: hiltGeo(), saya: sayaGeo(), bell: bellGeo(), blade: bladeGeo(), halo: bladeGeo(0.022), mat: lac() })
const trailMat = () => new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, uniforms: { uK: { value: 0 } }, vertexShader: 'attribute vec2 aT; varying vec2 vT; void main(){ vT=aT; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 vT; uniform float uK; void main(){ float a=pow(vT.x,1.8)*smoothstep(0.,.6,vT.y)*(.35+.65*smoothstep(.75,1.,vT.y)); vec3 c=uK<.5?vec3(1.5,1.0,1.05):uK<1.5?vec3(.50,.28,1.5):vec3(.9,1.05,1.6); gl_FragColor=vec4(c*a*.7,1.); }' })

/** サクラの刀「待宵桜」。人物の体には手を入れず、手と腰の骨について動く、別の道具 */
export class Matsuyoi {
  root = new Mesh(); private hilt: Mesh; private saya: Mesh; private bell: Mesh; private blade: Mesh<BufferGeometry, ShaderMaterial>; private halo: Mesh<BufferGeometry, ShaderMaterial>; private arc: Mesh<BufferGeometry, ShaderMaterial>; private M = new Matrix4(); private q = new Quaternion(); private s = new Vector3(); private p = new Vector3(); private a = new Vector3(); private b = new Vector3(); private swing = new Vector3(); private old = new Vector3(); private tail: number[][] = []; private lit = 0; private was = false
  /** 抜いているか。kind は 0 光、1 闇、2 境目 */
  out = false; kind = 0; /** もう待たなくていい。刀は、静かに花を散らして眠る */ sleep = false; glow = 0
  constructor() {
    const K = kit(), u = { ...L, uK: { value: 0 }, uG: { value: 0.5 } }; this.hilt = new Mesh(K.hilt, K.mat); this.saya = new Mesh(K.saya, K.mat); this.bell = new Mesh(K.bell, K.mat)
    this.blade = new Mesh(K.blade, new ShaderMaterial({ side: DoubleSide, uniforms: u, vertexShader: BV, fragmentShader: `varying vec2 vU; varying vec3 vN,vW; uniform float uK,uG; ${HITO} float sk(vec2 p,float r){ float d=length(p)/r,a=atan(p.x,p.y)*2.5; float e=.62+.38*abs(cos(a))-.16*pow(abs(cos(a)),14.); float f=smoothstep(e+.12,e-.04,d); return f*(.55+.45*smoothstep(.25,.9,d))+f*smoothstep(.22,.12,d)*.5; } float eg(vec2 p){ float a=0.; a=max(a,sk(p-vec2(.215,.0165),.0118)); a=max(a,sk(p-vec2(.245,.0105),.0085)); a=max(a,sk(p-vec2(.185,.0110),.0080)); a=max(a,sk(p-vec2(.275,.0175),.0072)); a=max(a,sk(p-vec2(.305,.0115),.0060)); a=max(a,sk(p-vec2(.150,.0165),.0060)); a=max(a,sk(p-vec2(.340,.0165),.0045)); a=max(a,sk(p-vec2(.120,.0115),.0045)); float y=.014+.0035*sin(p.x*38.),w=smoothstep(.0011,.0004,abs(p.y-y))*smoothstep(.085,.1,p.x)*smoothstep(.41,.36,p.x); return max(a,w*.7); } void main(){ float h=.60+.10*sin(vU.y*46.)+.05*sin(vU.y*113.+1.),k=smoothstep(h-.05,h+.05,vU.x); vec3 V=normalize(uEye-vW); float f=pow(abs(dot(reflect(-V,normalize(vN)),normalize(vec3(.3,.9,.25)))),6.); vec3 T=uK<.5?vec3(1.,.80,.84):uK<1.5?vec3(.50,.36,1.05):vec3(.78,.88,1.15); vec3 c=mix(vec3(.24,.31,.50),vec3(.70,.79,.98),k)+f*.5; c=mix(c,T,.2+.3*uG); c+=T*uG*(.06+.42*k); float g=eg(vec2(vU.y*.8,vU.x*.030)); c=mix(c,vec3(.92,.30,.40)+T*uG*.22,g*.9); gl_FragColor=vec4(c,1.); }` }))
    this.halo = new Mesh(K.halo, new ShaderMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: u, vertexShader: BV, fragmentShader: `varying vec2 vU; varying vec3 vN,vW; uniform float uK,uG; ${HITO} void main(){ vec3 V=normalize(uEye-vW); float f=pow(abs(dot(normalize(vN),V)),2.); vec3 T=uK<.5?vec3(1.,.62,.68):uK<1.5?vec3(.36,.18,1.):vec3(.45,.62,1.1); gl_FragColor=vec4(T*f*uG*.42*smoothstep(1.,.86,vU.y)*(.85+.15*sin(uT*2.6+vU.y*7.)),1.); }` }))
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(14 * 6 * 3), 3)); g.setAttribute('aT', new BufferAttribute(new Float32Array(14 * 6 * 2), 2)); this.arc = new Mesh(g, trailMat())
    this.root.geometry = new BufferGeometry(); for (const o of [this.hilt, this.saya, this.bell, this.blade, this.halo]) { o.matrixAutoUpdate = false; o.frustumCulled = false; this.root.add(o) } this.arc.frustumCulled = false; this.root.add(this.arc); this.root.frustumCulled = false; this.hilt.castShadow = this.saya.castShadow = this.blade.castShadow = false; this.halo.renderOrder = this.arc.renderOrder = 5
  }
  private set(m: Mesh, k: number) { m.matrix.compose(this.p, this.q, this.s.setScalar(k)); m.matrixWorldNeedsUpdate = true }
  /** 骨について動く。big は、可愛い等身のときの大きさ */
  step(rig: Rig, dt: number, big: number) {
    const sz = rig.root.scale.x * big, hip = rig.bones[B.hips], hand = rig.bones[B.blade], sv = this.v
    // 鞘は、左の腰。刃を上に、後ろへ
    this.M.copy(hip.matrixWorld).decompose(sv, this.q, this.s); this.p.set(0.2, 0.1, 0.13).applyMatrix4(hip.matrixWorld); this.q.multiply(SHEATH); this.set(this.saya, sz)
    if (this.out) { this.M.copy(hand.matrixWorld).decompose(sv, this.q, this.s); this.p.set(-0.043, 0, 0.12).applyMatrix4(hand.matrixWorld) }
    this.set(this.hilt, sz); this.set(this.blade, sz); this.set(this.halo, sz); this.blade.visible = this.halo.visible = this.out
    // 鈴は、柄の先からたれて、遅れてゆれる
    this.a.set(0, 0, -0.29 * sz).applyQuaternion(this.q).add(this.p); const vx = (this.a.x - this.old.x) / Math.max(dt, 0.004), vz = (this.a.z - this.old.z) / Math.max(dt, 0.004); this.old.copy(this.a); this.swing.x += (Math.max(-1, Math.min(1, -vz * 0.22)) - this.swing.x) * Math.min(1, dt * 7); this.swing.z += (Math.max(-1, Math.min(1, vx * 0.22)) - this.swing.z) * Math.min(1, dt * 7); this.b.copy(this.p); const q0 = this.q.clone(); this.p.copy(this.a); this.q.setFromAxisAngle(this.swing.clone().setY(0).normalize(), Math.min(1.1, this.swing.length())); if (this.swing.length() < 0.01) this.q.identity(); this.set(this.bell, sz * 1.25); this.p.copy(this.b); this.q.copy(q0)
    // 光
    this.lit += ((this.sleep ? 0 : this.out ? 1 : 0.25) - this.lit) * Math.min(1, dt * 6); const u = this.blade.material.uniforms, k = this.kind; u.uK.value = k; u.uG.value = this.lit * (0.7 + this.glow * 0.6); this.glow = Math.max(0, this.glow - dt * 2.5); (this.arc.material as ShaderMaterial).uniforms.uK.value = k
    if (this.out !== this.was) { this.was = this.out; this.tail = []; if (this.root.parent?.visible) petals.burst(this.p, 9, 1.4, this.sleep ? 2 : k, 0.055) }
    const tip = this.a.set(0, bow(LEN) * sz, LEN * sz).applyQuaternion(this.q).add(this.p), mid = this.b.set(0, 0, 0.22 * sz).applyQuaternion(this.q).add(this.p), last = this.tail[this.tail.length - 1], sp = last ? Math.hypot(tip.x - last[3], tip.y - last[4], tip.z - last[5]) / Math.max(dt, 0.004) : 0
    if (dt > 0) { this.tail.push([mid.x, mid.y, mid.z, tip.x, tip.y, tip.z]); if (this.tail.length > 14) this.tail.shift(); if (this.out && this.root.parent?.visible && Math.random() < Math.min(0.9, 0.04 + sp * 0.09)) petals.add(tip.clone().lerp(mid, Math.random() * 0.6), new Vector3((Math.random() - 0.5) * 1.2, 0.2, (Math.random() - 0.5) * 1.2), k, 0.05) }
    const P = this.arc.geometry.getAttribute('position') as BufferAttribute, T = this.arc.geometry.getAttribute('aT') as BufferAttribute; let i = 0; for (let j = 0; j < this.tail.length - 1; j++) { const A = this.tail[j], C = this.tail[j + 1], t0 = j / 13, t1 = (j + 1) / 13; for (const [r, o, t, v] of [[A, 0, t0, 0], [A, 3, t0, 1], [C, 3, t1, 1], [A, 0, t0, 0], [C, 3, t1, 1], [C, 0, t1, 0]] as [number[], number, number, number][]) { P.setXYZ(i, r[o], r[o + 1], r[o + 2]); T.setXY(i, t, v); i++ } } this.arc.geometry.setDrawRange(0, i); this.arc.visible = this.out && sp > 2; P.needsUpdate = T.needsUpdate = true
    if (this.sleep && this.root.parent?.visible && Math.random() < 0.05) petals.add(this.p.clone(), new Vector3((Math.random() - 0.5) * 0.5, 0.25, (Math.random() - 0.5) * 0.5), 2, 0.05, 2.6)
  }
  private v = new Vector3()
}
/** 腰にさした向き。刃を上に、鞘の先を後ろ下へ */
const SHEATH = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI - 0.32).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 0.42)).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), Math.PI))
