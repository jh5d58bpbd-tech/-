// 長い髪。設定画の髪の束を切り抜いた帯を何本も重ね、体の動きに少し遅れて流す（マヨイ）
import { BufferAttribute, BufferGeometry, ClampToEdgeWrapping, DoubleSide, Matrix4, Mesh, ShaderMaterial, TextureLoader, Vector3 } from 'three'
import type { Texture } from 'three'
import { B } from '@hito/actors/rig'
import type { Rig } from '@hito/actors/rig'
import { HEAD, L } from './look'
import taba from './ji/mayoi_taba.webp?url'

const U = 1.72 / 1200, CZ = 525, SEG = 12, ROW = 5
/** 一本の束：通る点（設定画の目盛り x,y,奥行き）、幅、束の絵、遅れ */
type Taba = { p: [number, number, number][]; w: number; t: number; d: number }
const T: Taba[] = []
{ // 後ろ。頭の丸みから出て、背中の外を腰の下まで
  const r = (s: number) => { const v = Math.sin(s * 91.7) * 4375.5; return v - Math.floor(v) }
  for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2, k = r(i + 1), l = 640 + 90 * (1 - Math.abs(a)) + 50 * (k - 0.5); T.push({ p: [[502 + a * 60, 66 + Math.abs(a) * 34, 574 - a * a * 26], [502 + a * 74, 150, 594 - a * a * 24], [502 + a * 88, 270, 622 - a * a * 22], [502 + a * 108 + k * 10, 430, 656 - a * a * 18], [502 + a * 138 + (k - 0.5) * 40, l, 726 + k * 34]], w: 42 + k * 12, t: i % 4, d: 1 }) }
  for (let i = 0; i < 6; i++) { const a = (i / 5 - 0.5) * 2, k = r(i + 20); T.push({ p: [[502 + a * 52, 50 + Math.abs(a) * 30, 578 - a * a * 24], [502 + a * 66, 160, 604 - a * a * 20], [502 + a * 82, 300, 636 - a * a * 18], [502 + a * 100, 440, 680], [502 + a * 146 + (k - 0.5) * 56, 570 + k * 90, 748 + k * 40]], w: 34 + k * 10, t: (i + 2) % 4, d: 1.25 }) }
  // 横と前。耳の後ろから、肩の前へ細く落ちる
  for (const s of [-1, 1]) { T.push({ p: [[502 + s * 66, 120, 540], [502 + s * 78, 210, 540], [502 + s * 92, 330, 592], [502 + s * 112, 460, 640], [502 + s * 130, 600, 672]], w: 34, t: s > 0 ? 1 : 2, d: 1.1 }, { p: [[502 + s * 62, 128, 500], [502 + s * 66, 200, 478], [502 + s * 68, 290, 442], [502 + s * 62, 380, 420], [502 + s * 58, s < 0 ? 470 : 430, 412]], w: 21, t: s > 0 ? 3 : 1, d: 0.5 }) }
}
let MAT: ShaderMaterial | null = null, TEX: Texture | null = null
const mat = () => { if (MAT) return MAT; TEX = new TextureLoader().load(taba); TEX.wrapS = TEX.wrapT = ClampToEdgeWrapping; TEX.anisotropy = 4
  return (MAT = new ShaderMaterial({ side: DoubleSide, uniforms: { ...L, uTaba: { value: TEX } }, vertexShader: 'varying vec3 vN,vW; varying vec2 vT; attribute float aR; varying float vR; void main(){ vT=uv; vR=aR; vec4 q=modelMatrix*vec4(position,1.); vW=q.xyz; vN=normal; gl_Position=projectionMatrix*viewMatrix*q; }',
    fragmentShader: `varying vec3 vN,vW; varying vec2 vT; varying float vR; uniform sampler2D uTaba; ${HEAD} void main(){ vec4 t=texture2D(uTaba,vT); if(t.a<.5) discard; vec3 V=normalize(uEye-vW),N=normalize(vN); float bk=dot(N,V)<0.?1.:0.; if(bk>.5) N=-N;
      vec3 la=lamps(vW,N); float m=max(la.r,max(la.g,la.b)); la=la/max(m,.001)*min(m,1.)*.22; float l=smoothstep(-.45,.75,N.y*.5+N.x*.25+.35); vec3 b0=mix(t.rgb,vec3(dot(t.rgb,vec3(.33)))*vec3(.94,1.,1.14),.14); vec3 c=b0*(mix(vec3(.80,.80,.84),vec3(1.02,1.0,.99),l)*mix(.80,1.,smoothstep(0.,.25,vR))*(1.-.22*bk)+la); c+=vec3(.30,.36,.62)*pow(1.-abs(dot(N,V)),3.)*.16; gl_FragColor=vec4(mist(c,vW),1.); }` })) }
const X = new Vector3(), Y = new Vector3(), Z = new Vector3(), M1 = new Matrix4(), M2 = new Matrix4(), TR = new Matrix4()
export class Nagagami {
  mesh: Mesh; private P: BufferAttribute; private N: BufferAttribute; private rest: Vector3[][]; private past: { t: number; p: Vector3; y: number }[] = []; private t = 0
  constructor() {
    const n = T.length * (SEG + 1) * ROW, g = new BufferGeometry(), uv = new Float32Array(n * 2), ar = new Float32Array(n), ix: number[] = []
    this.rest = T.map(({ p }) => { const P = p.map(([x, y, z]) => new Vector3((x - 500) * U, (1200 - y) * U, (CZ - z) * U)), o: Vector3[] = []; for (let i = 0; i <= SEG; i++) { const q = (i / SEG) * (P.length - 1), k = Math.min(P.length - 2, Math.floor(q)), f = q - k, a = P[Math.max(0, k - 1)], b = P[k], c = P[k + 1], d = P[Math.min(P.length - 1, k + 2)], h = (u: number, v: number, w: number, x: number) => 0.5 * (2 * v + (w - u) * f + (2 * u - 5 * v + 4 * w - x) * f * f + (3 * v - u - 3 * w + x) * f * f * f); o.push(new Vector3(h(a.x, b.x, c.x, d.x), h(a.y, b.y, c.y, d.y), h(a.z, b.z, c.z, d.z))) } return o })
    T.forEach((q, j) => { for (let i = 0; i <= SEG; i++) for (let r = 0; r < ROW; r++) { const v = (j * (SEG + 1) + i) * ROW + r; uv[v * 2] = (q.t + 0.015 + 0.97 * (r / (ROW - 1))) / 4; uv[v * 2 + 1] = 1 - i / SEG; ar[v] = i / SEG; if (i < SEG && r < ROW - 1) ix.push(v, v + ROW, v + 1, v + 1, v + ROW, v + ROW + 1) } })
    this.P = new BufferAttribute(new Float32Array(n * 3), 3); this.N = new BufferAttribute(new Float32Array(n * 3), 3); g.setAttribute('position', this.P); g.setAttribute('normal', this.N); g.setAttribute('uv', new BufferAttribute(uv, 2)); g.setAttribute('aR', new BufferAttribute(ar, 1)); g.setIndex(ix); this.mesh = new Mesh(g, mat()); this.mesh.frustumCulled = false
  }
  /** 根もとは頭、先は背中について動き、先ほど過去の体の場所を追う。wind は体の加速のばね */
  step(rig: Rig, dt: number, pos: Vector3, yaw: number, wind: Vector3) {
    this.t += dt; const H = this.past; const l = H[0]; if (l && l.p.distanceTo(pos) > 1.5) H.length = 0; H.unshift({ t: this.t, p: pos.clone(), y: yaw }); while (H.length > 2 && H[H.length - 1].t < this.t - 0.5) H.pop()
    const hb = rig.binds.head, sb = rig.binds.spine; M1.copy(rig.bones[B.head].matrixWorld).multiply(TR.makeTranslation(-hb[0], -hb[1], -hb[2])); M2.copy(rig.bones[B.spine].matrixWorld).multiply(TR.makeTranslation(-sb[0], -sb[1], -sb[2]))
    const A: Vector3[] = Array.from({ length: SEG + 1 }, () => new Vector3()); const p = this.P.array as Float32Array, n = this.N.array as Float32Array, cy = Math.cos(yaw), sy = Math.sin(yaw)
    T.forEach((q, j) => {
      for (let i = 0; i <= SEG; i++) {
        const k = i / SEG, a = A[i], s = Math.min(1, Math.max(0, (k - 0.05) / 0.4)), w = s * s * (3 - 2 * s); a.copy(this.rest[j][i]).applyMatrix4(M1); X.copy(this.rest[j][i]).applyMatrix4(M2); a.lerp(X, w)
        // 過去の体の場所へ引かれる（先ほど遅い）。前へは出さず、体に食いこませない
        const d = 0.20 * q.d * Math.pow(k, 1.4); let h = H[0], g = H[H.length - 1]; for (let m = 0; m < H.length - 1; m++) if (H[m + 1].t <= this.t - d) { h = H[m]; g = H[m + 1]; break } const f = h.t > g.t ? Math.min(1, Math.max(0, (h.t - (this.t - d)) / (h.t - g.t))) : 0
        let dx = h.p.x + (g.p.x - h.p.x) * f - pos.x, dz = h.p.z + (g.p.z - h.p.z) * f - pos.z; const dy = Math.atan2(Math.sin(h.y + Math.atan2(Math.sin(g.y - h.y), Math.cos(g.y - h.y)) * f - yaw), Math.cos(h.y + Math.atan2(Math.sin(g.y - h.y), Math.cos(g.y - h.y)) * f - yaw)), e = Math.max(-0.5, Math.min(0.5, dy)) * k; dx *= 0.5; dz *= 0.5
        const rx = a.x - pos.x, rz = a.z - pos.z; dx += Math.cos(e) * rx + Math.sin(e) * rz - rx; dz += -Math.sin(e) * rx + Math.cos(e) * rz - rz
        const u = this.t * 1.5 + j * 0.7 - k * 2.2; dx += wind.x * k * k * 0.9 + Math.sin(u) * 0.016 * k * cy; dz += wind.z * k * k * 0.9 - Math.sin(u) * 0.016 * k * sy; let fw = dx * sy + dz * cy; if (q.d > 0.6 && fw > 0) { dx -= fw * sy; dz -= fw * cy; fw = 0 } const m = Math.hypot(dx, dz), lim = 0.42 * k; if (m > lim) { dx *= lim / m; dz *= lim / m }
        a.x += dx; a.z += dz; a.y += Math.hypot(dx, dz) * 0.35 + Math.sin(u * 0.8 + 1) * 0.004 * k - wind.y * k * 0.25
      }
      for (let i = 0; i <= SEG; i++) {
        const a = A[i]; Y.copy(A[Math.min(SEG, i + 1)]).sub(A[Math.max(0, i - 1)]).normalize(); Z.set(a.x - pos.x, 0, a.z - pos.z).normalize(); X.crossVectors(Y, Z).normalize(); Z.crossVectors(X, Y).normalize(); const W = q.w * U * (q.d < 0.6 ? 0.25 + 0.75 * Math.min(1, i / SEG / 0.3) : 0.6 + 0.4 * Math.min(1, i / SEG / 0.15)) * (0.72 + 0.5 * Math.sin(Math.PI * Math.min(1, i / SEG + 0.12)))
        for (let r = 0; r < ROW; r++) { const v = ((j * (SEG + 1) + i) * ROW + r) * 3, s = (r / (ROW - 1)) * 2 - 1, b = -s * s * W * 0.42; p[v] = a.x + X.x * s * W + Z.x * b; p[v + 1] = a.y + X.y * s * W + Z.y * b; p[v + 2] = a.z + X.z * s * W + Z.z * b; n[v] = Z.x + X.x * s * 0.75; n[v + 1] = Z.y + X.y * s * 0.75; n[v + 2] = Z.z + X.z * s * 0.75 }
      }
    }); this.P.needsUpdate = this.N.needsUpdate = true
  }
}
