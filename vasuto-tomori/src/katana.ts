import { AdditiveBlending, BufferAttribute, BufferGeometry, CustomBlending, DoubleSide, DynamicDrawUsage, Float32BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Matrix4, Mesh, OneFactor, OneMinusSrcAlphaFactor, Quaternion, ShaderMaterial, Vector3 } from 'three'
import { B } from '@hito/actors/rig'
import type { Rig } from '@hito/actors/rig'
import { Build, V } from './build'
import type { C3 } from './build'
import { HEAD, L, paint } from './look'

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
const LEN = 0.8, bow = (z: number) => 0.075 * (z / LEN) * (z / LEN), WINE: C3 = [0.42, 0.035, 0.06], SHIRO: C3 = [0.86, 0.82, 0.76], KIN: C3 = [0.72, 0.5, 0.2], AI: C3 = [0.022, 0.035, 0.13], SAKURA: C3 = [0.95, 0.62, 0.7]
/** 金と漆のつや。e は光り、k はつやの強さ */
const lac = () => paint('em=vG.rgb; spec=vG.w*.6; b*=1.+vG.w*.5*pow(max(0.,1.-abs(dot(N,V))),3.);', { veil: false })
const flower = (b: Build, r: number, c: C3, e: C3, n = 5) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, P = (t: number, w: number) => V(Math.sin(a + w) * r * t, Math.cos(a + w) * r * t, 0); const o = V(0, 0, 0.0004), pts = [P(0.05, 0), P(0.5, -0.62), P(0.8, -0.56), P(0.97, -0.36), P(1, -0.17), P(0.86, 0), P(1, 0.17), P(0.97, 0.36), P(0.8, 0.56), P(0.5, 0.62)]; for (let j = 1; j < pts.length - 1; j++) b.tri(pts[0].clone().add(o), pts[j + 1], pts[j], { c, e }) } }
const hiltGeo = () => {
  const b = new Build(), n = 18, m = 40, l = 0.25, R = (j: number, i: number) => { const a = (j / n) * 6.2832, t = i / m, k = 1 + 0.1 * Math.cos(t * 6.2832); return V(Math.cos(a) * 0.0125 * k, Math.sin(a) * 0.0185 * k, -0.02 - t * l) }
  // 白と深紅の紐巻き。ひし形に、交わる
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const u = j / n, v = i / 5, f = (x: number) => x - Math.floor(x), p = f(u * 2 + v), q = f(u * 2 - v), up = p < 0.46, dn = q < 0.46, over = Math.floor(v * 2) % 2 ? up : dn; const c = up && dn ? (over ? SHIRO : [0.7, 0.64, 0.58] as C3) : up || dn ? SHIRO : WINE; const lift = up || dn ? 1.12 : 1, S = (w: Vector3) => V(w.x * lift, w.y * lift, w.z); b.quad(S(R(j, i)), S(R(j, i + 1)), S(R(j + 1, i + 1)), S(R(j + 1, i)), { c, k: up || dn ? 0.1 : 0.5 }) }
  const cap = (z: number, d: number, r: number, c: C3) => b.at(0, 0, z, 0, () => { b.at(0, 0, 0, 0, () => b.lathe([[0.004, 0], [r, 0.002], [r, d], [0.004, d + 0.004]], 18, { c, k: 1 }, 1, true), Math.PI / 2) })
  cap(-0.03, 0.022, 0.0205, KIN); cap(-0.285, 0.022, 0.021, KIN)
  // 鍔。桜の花びらを、二重に
  for (const [z, r, tw, c] of [[-0.004, 0.066, 0, [0.5, 0.26, 0.24]], [0.002, 0.056, 0.628, KIN]] as [number, number, number, C3][]) for (const s of [1, -1]) b.at(0, 0, z + s * 0.004, s > 0 ? 0 : Math.PI, () => flower(b, r, c, [c[0] * 0.12, c[1] * 0.12, c[2] * 0.12]), 0, tw * s)
  b.at(0, 0, 0.008, 0, () => flower(b, 0.03, SAKURA, [0.25, 0.1, 0.12]), 0, 0); cap(0.004, 0.03, 0.0125, KIN); return b.geo
}
const sayaGeo = () => {
  const b = new Build(), n = 16, m = 26, l = LEN + 0.03, R = (j: number, i: number) => { const a = (j / n) * 6.2832, z = (i / m) * l, k = i === m ? 0.82 : 1; return V(Math.cos(a) * 0.0165 * k, Math.sin(a) * 0.0235 * k + bow(z), z) }
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const mouth = i < 1, tip = i > m - 3, a = [j, j + 1, j + 1, j].map((q) => { const t = (q / n) * 6.2832; return V(Math.cos(t), Math.sin(t) * 0.7, 0).normalize() }); b.quad(R(j, i), R(j + 1, i), R(j + 1, i + 1), R(j, i + 1), { c: mouth || tip ? KIN : AI, k: mouth || tip ? 1 : 0.8 }, 1, 1, a) }
  b.at(0, bow(l), l, 0, () => b.lathe([[0.0135, 0], [0.011, 0.006], [0.001, 0.009]], 14, { c: KIN, k: 1 }, 1, true), Math.PI / 2)
  // 淡い桜と、小さな三日月。両がわに
  for (const s of [1, -1]) { const put = (z: number, y: number, f: () => void) => b.at(s * (0.0172 - Math.abs(y) * 0.12), bow(z) + y, z, s * Math.PI / 2, f); ([[0.16, 0.004, 0.015], [0.21, -0.007, 0.009], [0.34, 0.002, 0.012], [0.47, -0.004, 0.016], [0.52, 0.007, 0.008], [0.66, 0.001, 0.011]] as number[][]).forEach(([z, y, r]) => put(z, y, () => flower(b, r, SAKURA, [0.12, 0.05, 0.07])))
    put(0.275, 0.001, () => { const k = 10; for (let i = 0; i < k; i++) { const A = (t: number, o: number) => { const a = -1.9 + (t / k) * 3.8, w = o * 0.0062 * Math.sin(((t / k)) * Math.PI); return V(Math.cos(a) * (0.0125 - w), Math.sin(a) * (0.0125 - w), 0.0006) }; b.quad(A(i, 0), A(i + 1, 0), A(i + 1, 1), A(i, 1), { c: [0.95, 0.86, 0.55], e: [0.3, 0.25, 0.12] }) } }) }
  // 下緒
  b.tube([[0.02, 0.02, 0.1], [0.045, -0.02, 0.13], [0.04, -0.07, 0.18], [0.03, -0.05, 0.24], [0.02, 0.0, 0.2]], 0.005, { c: WINE, k: 0.1 }, 6); return b.geo
}
const bellGeo = () => { const b = new Build(); b.tube([[0, 0, 0], [0.004, -0.03, 0], [0, -0.055, 0]], 0.003, { c: WINE }, 5); for (const x of [-0.011, 0.011]) b.at(x, -0.082 - x * 0.5, 0, 0, () => { b.lathe([[0.001, -0.014], [0.0095, -0.0105], [0.0145, -0.001], [0.0145, 0.001], [0.0095, 0.0105], [0.001, 0.014]], 12, { c: [0.95, 0.68, 0.24], e: [0.1, 0.06, 0.01], k: 1 }, 1, true); b.box(0.022, 0.003, 0.003, { c: [0.1, 0.05, 0.02] }) }); return b.geo }
const bladeGeo = (fat = 0) => {
  const P: number[] = [], U: number[] = [], N: number[] = [], I: number[] = [], m = 30, sec = (z: number) => { const tip = Math.max(0, (z - LEN + 0.055) / 0.055), h = 0.0155 * (1 - 0.25 * (z / LEN)), lo = -h * (1 - tip * tip * 1.9) - fat, hi = h * 0.92 + fat; return [[0, hi, 0.0], [0.0042 + fat, hi * 0.35, 0.35], [0, Math.min(lo, hi - 0.001), 1], [-0.0042 - fat, hi * 0.35, 0.35]] }
  for (let i = 0; i <= m; i++) { const z = 0.012 + (i / m) * (LEN - 0.012 + fat); sec(Math.min(LEN, z)).forEach(([x, y, v]) => { P.push(x, y + bow(z), z); U.push(v, z / LEN); N.push(x ? Math.sign(x) : 0, x ? 0.2 : v ? -1 : 1, 0) }) }
  for (let i = 0; i < m; i++) for (let j = 0; j < 4; j++) { const a = i * 4 + j, b = i * 4 + ((j + 1) % 4); I.push(a, b, b + 4, a, b + 4, a + 4) }
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(P, 3)); g.setAttribute('uv', new Float32BufferAttribute(U, 2)); g.setAttribute('normal', new Float32BufferAttribute(N, 3)); g.setIndex(I); return g
}
const BV = 'varying vec2 vU; varying vec3 vN,vW; void main(){ vU=uv; vec4 q=modelMatrix*vec4(position,1.); vW=q.xyz; vN=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*q; }'
let KIT: { hilt: BufferGeometry; saya: BufferGeometry; bell: BufferGeometry; blade: BufferGeometry; halo: BufferGeometry; mat: ReturnType<typeof paint> } | null = null
const kit = () => (KIT ??= { hilt: hiltGeo(), saya: sayaGeo(), bell: bellGeo(), blade: bladeGeo(), halo: bladeGeo(0.022), mat: lac() })
const trailMat = () => new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, uniforms: { uK: { value: 0 } }, vertexShader: 'attribute vec2 aT; varying vec2 vT; void main(){ vT=aT; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 vT; uniform float uK; void main(){ float a=pow(vT.x,1.8)*smoothstep(0.,.6,vT.y)*(.35+.65*smoothstep(.75,1.,vT.y)); vec3 c=uK<.5?vec3(1.5,1.0,1.05):uK<1.5?vec3(.50,.28,1.5):vec3(.9,1.05,1.6); gl_FragColor=vec4(c*a*.7,1.); }' })

/** サクラの刀「待宵桜」。人物の体には手を入れず、手と腰の骨について動く、別の道具 */
export class Matsuyoi {
  root = new Mesh(); private hilt: Mesh; private saya: Mesh; private bell: Mesh; private blade: Mesh<BufferGeometry, ShaderMaterial>; private halo: Mesh<BufferGeometry, ShaderMaterial>; private arc: Mesh<BufferGeometry, ShaderMaterial>; private M = new Matrix4(); private q = new Quaternion(); private s = new Vector3(); private p = new Vector3(); private a = new Vector3(); private b = new Vector3(); private swing = new Vector3(); private old = new Vector3(); private tail: number[][] = []; private lit = 0; private was = false
  /** 抜いているか。kind は 0 光、1 闇、2 境目 */
  out = false; kind = 0; /** もう待たなくていい。刀は、静かに花を散らして眠る */ sleep = false; glow = 0
  constructor() {
    const K = kit(), u = { ...L, uK: { value: 0 }, uG: { value: 0.5 } }; this.hilt = new Mesh(K.hilt, K.mat); this.saya = new Mesh(K.saya, K.mat); this.bell = new Mesh(K.bell, K.mat)
    this.blade = new Mesh(K.blade, new ShaderMaterial({ side: DoubleSide, uniforms: u, vertexShader: BV, fragmentShader: `varying vec2 vU; varying vec3 vN,vW; uniform float uK,uG; ${HEAD} void main(){ float h=.60+.10*sin(vU.y*46.)+.05*sin(vU.y*113.+1.),k=smoothstep(h-.05,h+.05,vU.x); vec3 V=normalize(uEye-vW); float f=pow(abs(dot(reflect(-V,normalize(vN)),normalize(vec3(.3,.9,.25)))),6.); vec3 T=uK<.5?vec3(1.,.80,.84):uK<1.5?vec3(.50,.36,1.05):vec3(.78,.88,1.15); vec3 c=mix(vec3(.30,.36,.50),vec3(.80,.86,.98),k)+f*.5; c=mix(c,T,.2+.3*uG); c+=T*uG*(.06+.42*k); gl_FragColor=vec4(c,1.); }` }))
    this.halo = new Mesh(K.halo, new ShaderMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: u, vertexShader: BV, fragmentShader: `varying vec2 vU; varying vec3 vN,vW; uniform float uK,uG; ${HEAD} void main(){ vec3 V=normalize(uEye-vW); float f=pow(abs(dot(normalize(vN),V)),2.); vec3 T=uK<.5?vec3(1.,.62,.68):uK<1.5?vec3(.36,.18,1.):vec3(.45,.62,1.1); gl_FragColor=vec4(T*f*uG*.42*smoothstep(1.,.86,vU.y)*(.85+.15*sin(uT*2.6+vU.y*7.)),1.); }` }))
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
