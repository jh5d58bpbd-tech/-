// 長い髪。設定画の髪の束を切り抜いた帯を何本も重ね、体の動きに少し遅れて流す（マヨイ）
import { BufferAttribute, BufferGeometry, ClampToEdgeWrapping, DoubleSide, Matrix4, Mesh, ShaderMaterial, TextureLoader, Vector3 } from 'three'
import type { Texture } from 'three'
import { B } from '@hito/actors/rig'
import type { Rig } from '@hito/actors/rig'
import { HITO, L } from './look'
import taba from './ji/mayoi_taba.webp?url'
import suso from './ji/mayoi_suso.webp?url'
import shiro from './ji/mayoi_shiro.webp?url'
import sode from './ji/mayoi_sode.webp?url'

const U = 1.72 / 1200, CZ = 525, SEG = 20, ROW = 5
/** 一本の束：通る点（設定画の目盛り x,y,奥行き）、幅、束の絵、遅れ */
type Taba = { p: [number, number, number][]; w: number; t: number; d: number; /** 束の面を、たての軸でまわす角 */ r?: number; /** 後ろ頭。つむじから頭の丸みにそう束 */ c?: boolean }
const T: Taba[] = []
{ // 後ろ。頭の丸みから出て、背中の外を腰の下まで
  const r = (s: number) => { const v = Math.sin(s * 91.7) * 4375.5; return v - Math.floor(v) }
  for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2, k = r(i + 1), l = 640 + 90 * (1 - Math.abs(a)) + 50 * (k - 0.5); T.push({ p: [[502 + a * 60, 66 + Math.abs(a) * 34, 574 - a * a * 26], [502 + a * 74, 150, 594 - a * a * 24], [502 + a * 88, 270, 622 - a * a * 22], [502 + a * 108 + k * 10, 430, 656 - a * a * 18], [502 + a * 138 + (k - 0.5) * 40, l, 700 + k * 26]], w: 52 + k * 12, t: i % 4, d: 1 }) }
  for (let i = 0; i < 6; i++) { const a = (i / 5 - 0.5) * 2, k = r(i + 20); T.push({ p: [[502 + a * 52, 50 + Math.abs(a) * 30, 578 - a * a * 24], [502 + a * 66, 160, 604 - a * a * 20], [502 + a * 82, 300, 636 - a * a * 18], [502 + a * 100, 440, 680], [502 + a * 146 + (k - 0.5) * 56, 570 + k * 90, 716 + k * 30]], w: 46 + k * 10, t: (i + 2) % 4, d: 1.25 }) }
  // 横から見える束。面を横へ向け、背中から離れて流れる
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const k = r(i * 3 + s + 40), z = i * 15; T.push({ p: [[502 + s * (62 - i * 6), 84 + i * 6, 548 + z * 0.6], [502 + s * (76 - i * 6), 180, 572 + z], [502 + s * (88 - i * 7), 320, 606 + z * 1.2], [502 + s * (98 - i * 8), 470, 642 + z * 1.4], [502 + s * (104 - i * 10), 650 + 70 * k, 676 + z * 1.9]], w: 40 + k * 8, t: (i + (s > 0 ? 1 : 3)) % 4, d: 1.05 + i * 0.06, r: s * (1.25 - i * 0.16) }) }
  // ほつれ毛。外へ細く流れて、先がはねる
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const k = r(i * 5 + s * 2 + 70), q = r(i * 7 + s + 90), l = 470 + 190 * q; T.push({ p: [[502 + s * (58 + 6 * k), 96 + i * 5, 556 + i * 5], [502 + s * (84 + 8 * k), 200, 590 + i * 9], [502 + s * (112 + 20 * k), 200 + (l - 200) * 0.45, 626 + i * 13], [502 + s * (150 + 34 * k), 200 + (l - 200) * 0.85, 660 + i * 16], [502 + s * (176 + 52 * k), l, 672 + i * 16]], w: 8 + 5 * q, t: i % 4, d: 1.3 }) }
  // 横と前。耳の後ろから、肩の前へ細く落ちる
  for (const s of [-1, 1]) { T.push({ p: [[502 + s * 66, 120, 540], [502 + s * 78, 210, 540], [502 + s * 92, 330, 592], [502 + s * 112, 460, 640], [502 + s * 130, 600, 664]], w: 42, t: s > 0 ? 1 : 2, d: 1.1 }, { p: [[502 + s * 62, 128, 500], [502 + s * 66, 200, 478], [502 + s * 70, 280, 446], [502 + s * 66, 350, 426], [502 + s * 62, s < 0 ? 425 : 390, 416]], w: 14, t: s > 0 ? 3 : 1, d: 0.5 }) }
}
// ゆるい波。まっすぐな板に見えないよう、束ごとに中ほどを左右へふる
for (const [j, q] of T.entries()) if (q.d > 0.6) {
  const hoso = q.w < 16, s = (q.p[4][0] >= 502 ? 1 : -1), n = (k: number) => { const v = Math.sin(j * 12.9 + k * 78.2) * 437.5; return v - Math.floor(v) }
  q.p = q.p.map(([x, y, z], i) => [502 + (x - 502) * [1, 1, 1.14, 1.36, hoso ? 1.22 : 1.62][i] + [0, 0, 1, -1.3, 1][i] * (13 + 10 * n(1)) * (j % 2 ? 1 : -1), y, 525 + (z - 525) * [1, 1, 1.05, 1.12, 1.16][i] + [0, 0, 8, -6, 6][i] * ((j % 3) - 1)])
  const e = q.p[4]; q.p.push([e[0] + (n(2) < 0.7 ? s : -s) * (14 + 24 * n(3)), e[1] + 58 - 50 * n(4), e[2] + 10 + 16 * n(5)]) // 先は、ゆるく外へはねる
}
// 後ろ頭。つむじから放射に出て、頭の丸みにそって下り、後ろ髪へつながる（傘をとじた時に見える）
{ const n = 23, rr = (i: number) => { const v = Math.sin(i * 57.3 + 2) * 917.3; return v - Math.floor(v) }; for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * 2 * 1.48, e = Math.abs(a) / 1.48, k = rr(i), R = 58 + 20 * e, P = (r: number, y: number): [number, number, number] => [500 + Math.sin(a + (k - 0.5) * 0.06) * r, y, 522 + Math.cos(a) * r]; T.push({ p: [P(2, 1), P(R * 0.70, 8 + 6 * e), P(R + 8, 60), P(R + 14 + 22 * (1 - e), 150), P(R + (e > 0.75 ? 16 : 52), e > 0.75 ? 200 + 20 * k : 330 + 60 * k)], w: 20 + 4 * k, t: (i * 3) % 4, d: 0.8, r: a || 0.001, c: true }) } }
for (const q of T.slice()) if (q.d > 0.6 && !q.c && q.w > 30) { q.w *= 0.74; const m = T.length % 2 ? 1 : -1; T.push({ ...q, t: (q.t + 1) % 4, w: q.w * 0.62, d: q.d * 1.08, p: q.p.map(([x, y, z], i) => [x + m * [6, 10, 18, 26, 34, 52][i], y - [0, 0, 10, 30, 60, 84][i], z + [2, 4, 8, 12, 16, 20][i]]) }) }
let MAT: ShaderMaterial | null = null, TEX: Texture | null = null
const mat = () => { if (MAT) return MAT; TEX = new TextureLoader().load(taba); TEX.wrapS = TEX.wrapT = ClampToEdgeWrapping; TEX.anisotropy = 4
  return (MAT = new ShaderMaterial({ side: DoubleSide, uniforms: { ...L, uTaba: { value: TEX } }, vertexShader: 'varying vec3 vN,vW; varying vec2 vT; attribute float aR; varying float vR; void main(){ vT=uv; vR=aR; vec4 q=modelMatrix*vec4(position,1.); vW=q.xyz; vN=normal; gl_Position=projectionMatrix*viewMatrix*q; }',
    fragmentShader: `varying vec3 vN,vW; varying vec2 vT; varying float vR; uniform sampler2D uTaba; ${HITO} void main(){ vec4 t=texture2D(uTaba,vT); if(t.a<.5) discard; vec3 V=normalize(uEye-vW),N=normalize(vN); float bk=dot(N,V)<0.?1.:0.; if(bk>.5) N=-N;
      vec3 la=lamps(vW,N); float m=max(la.r,max(la.g,la.b)); la=la/max(m,.001)*min(m,1.)*.08; float l=smoothstep(-.45,.75,N.y*.5+N.x*.25+.35); vec3 b0=mix(t.rgb,vec3(dot(t.rgb,vec3(.33)))*vec3(.97,1.,1.06),.16)*vec3(.845,.855,.94); vec3 c=b0*(mix(vec3(.80,.80,.84),vec3(1.02,1.0,.99),l)*mix(.80,1.,smoothstep(0.,.25,vR))*(1.-.22*bk)+la); c+=vec3(.30,.36,.62)*pow(1.-abs(dot(N,V)),3.)*.16; gl_FragColor=vec4(mist(pow(max(c,vec3(0.)),vec3(2.2)),vW),1.);\n#include <colorspace_fragment>\n}` })) }
const X = new Vector3(), Y = new Vector3(), Z = new Vector3(), M1 = new Matrix4(), M2 = new Matrix4(), TR = new Matrix4()
export class Nagagami {
  mesh: Mesh; private P: BufferAttribute; private N: BufferAttribute; private rest: Vector3[][]; private past: { t: number; p: Vector3; y: number }[] = []; private t = 0
  constructor() {
    const n = T.length * (SEG + 1) * ROW, g = new BufferGeometry(), uv = new Float32Array(n * 2), ar = new Float32Array(n), ix: number[] = []
    this.rest = T.map(({ p, d: lg, c: cap, w: wd }, jj) => { const P = p.map(([x, y, z]) => new Vector3((x - 500) * U, (1200 - y) * U, (CZ - z) * U)), o: Vector3[] = []; for (let i = 0; i <= SEG; i++) { const q = (i / SEG) * (P.length - 1), k = Math.min(P.length - 2, Math.floor(q)), f = q - k, a = P[Math.max(0, k - 1)], b = P[k], c = P[k + 1], d = P[Math.min(P.length - 1, k + 2)], h = (u: number, v: number, w: number, x: number) => 0.5 * (2 * v + (w - u) * f + (2 * u - 5 * v + 4 * w - x) * f * f + (3 * v - u - 3 * w + x) * f * f * f), kk = i / SEG, nami = cap || lg < 0.6 ? 0 : Math.sin(kk * 8.5 + jj * 2.1) * (wd < 16 ? 17 : 12) * Math.min(1, kk * 1.6) * U; o.push(new Vector3(nami + h(a.x, b.x, c.x, d.x), h(a.y, b.y, c.y, d.y), h(a.z, b.z, c.z, d.z))) } return o })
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
        const k = i / SEG, a = A[i], s = q.c ? Math.max(0, (k - 0.72) / 0.28) * 0.6 : Math.min(1, Math.max(0, (k - 0.05) / 0.4)), w = s * s * (3 - 2 * s); a.copy(this.rest[j][i]).applyMatrix4(M1); X.copy(this.rest[j][i]).applyMatrix4(M2); a.lerp(X, w)
        // 過去の体の場所へ引かれる（先ほど遅い）。前へは出さず、体に食いこませない
        const d = 0.20 * q.d * Math.pow(k, 1.4); let h = H[0], g = H[H.length - 1]; for (let m = 0; m < H.length - 1; m++) if (H[m + 1].t <= this.t - d) { h = H[m]; g = H[m + 1]; break } const f = h.t > g.t ? Math.min(1, Math.max(0, (h.t - (this.t - d)) / (h.t - g.t))) : 0
        let dx = h.p.x + (g.p.x - h.p.x) * f - pos.x, dz = h.p.z + (g.p.z - h.p.z) * f - pos.z; const dy = Math.atan2(Math.sin(h.y + Math.atan2(Math.sin(g.y - h.y), Math.cos(g.y - h.y)) * f - yaw), Math.cos(h.y + Math.atan2(Math.sin(g.y - h.y), Math.cos(g.y - h.y)) * f - yaw)), e = Math.max(-0.5, Math.min(0.5, dy)) * k; dx *= 0.5; dz *= 0.5
        const rx = a.x - pos.x, rz = a.z - pos.z; dx += Math.cos(e) * rx + Math.sin(e) * rz - rx; dz += -Math.sin(e) * rx + Math.cos(e) * rz - rz
        const u = this.t * 1.5 + j * 0.7 - k * 2.2; dx += wind.x * k * k * 0.9 + Math.sin(u) * 0.016 * k * cy; dz += wind.z * k * k * 0.9 - Math.sin(u) * 0.016 * k * sy; let fw = dx * sy + dz * cy; if (q.d > 0.6 && fw > 0) { dx -= fw * sy; dz -= fw * cy; fw = 0 } const m = Math.hypot(dx, dz), lim = 0.42 * k; if (m > lim) { dx *= lim / m; dz *= lim / m } if (q.c) { const f = Math.max(0, (k - 0.7) / 0.3) * 0.5; dx *= f; dz *= f }
        a.x += dx; a.z += dz; a.y += Math.hypot(dx, dz) * 0.35 + Math.sin(u * 0.8 + 1) * 0.004 * k - wind.y * k * 0.25
      }
      for (let i = 0; i <= SEG; i++) {
        const a = A[i]; Y.copy(A[Math.min(SEG, i + 1)]).sub(A[Math.max(0, i - 1)]).normalize(); Z.set(a.x - pos.x, 0, a.z - pos.z).normalize(); if (q.r) { const e = yaw + Math.PI - q.r; Z.set(Math.sin(e), q.c ? Math.max(0, 1.6 - (i / SEG) * 4) : 0, Math.cos(e)).normalize() } X.crossVectors(Y, Z).normalize(); Z.crossVectors(X, Y).normalize(); const W = q.w * U * (q.d < 0.6 ? 0.25 + 0.75 * Math.min(1, i / SEG / 0.3) : 0.6 + 0.4 * Math.min(1, i / SEG / 0.15)) * (0.72 + 0.5 * Math.sin(Math.PI * Math.min(1, i / SEG + 0.12))) * (q.c ? 0.3 + 0.7 * Math.min(1, i / SEG / 0.3) : 1)
        for (let r = 0; r < ROW; r++) { const v = ((j * (SEG + 1) + i) * ROW + r) * 3, s = (r / (ROW - 1)) * 2 - 1, b = -s * s * W * (q.d < 0.6 ? 0.42 : 0.80); p[v] = a.x + X.x * s * W + Z.x * b; p[v + 1] = a.y + X.y * s * W + Z.y * b; p[v + 2] = a.z + X.z * s * W + Z.z * b; n[v] = Z.x + X.x * s * 0.75; n[v + 1] = Z.y + X.y * s * 0.75; n[v + 2] = Z.z + X.z * s * 0.75 }
      }
    }); this.P.needsUpdate = this.N.needsUpdate = true
  }
}

/** 裂けたすそ。設定画の布を一枚ずつ切り抜き、腰と足の骨について、先ほど遅れてゆれる（切り抜き：tate/sr/suso9.py） */
type Nuno = { a: number; w: number; t: number; f: boolean; y0: number; y1: number; r: number; d: number }
const NUNO: Nuno[] = [], LY = [735, 1072]
{ const D = Math.PI / 180, put = (a: number, w: number, t: number, f = false) => NUNO.push({ a: a * D, w: w * D, t, f, y0: LY[0], y1: LY[1] - [0, 26, 8, 40, 14][NUNO.length % 5], r: 1, d: 1 })
  put(-53, 24, 0); put(-32, 22, 1); put(32, 22, 2); put(53, 24, 3); for (const s of [1, -1]) { put(s * 76, 25, 4, s < 0); put(s * 99, 25, 5, s < 0); put(s * 121, 25, 6, s < 0) } for (let i = 0; i < 5; i++) put(216 - i * 18, 21, 7 + i)
  // 内がわの布。すきまから見える、もう一枚
  for (const [i, a] of [-64, -42, 42, 64, 88, 110, 131, 153, 171, 189, 207, 229, 250, 272].entries()) NUNO.push({ a: a * D, w: 24 * D, t: [9, 1, 2, 10, 5, 8, 9, 10, 8, 10, 9, 8, 5, 9][i], f: i % 2 > 0, y0: LY[0] + 30, y1: LY[1] - 30 - (i * 5 % 4) * 20, r: 0.88, d: 0.8 }) }
/** 外がわの白い長い布。白いすその切れ目の上から垂れ、あいだに藍をのぞかせる */
const SHIRO: Nuno[] = Array.from({ length: 13 }, (_, i) => ({ a: (50 + i * 21.7) * Math.PI / 180, w: [21, 17, 20, 16][i % 4] * Math.PI / 180, t: [4, 2, 0, 5, 1, 3][i % 6], f: i % 3 === 1, y0: 704 + (i * 7 % 5) * 20, y1: [1052, 968, 1088, 1000, 1070, 940][i % 6], r: 1.05, d: 1.1 }))
const SS = 10, SR = 5
let SM: ShaderMaterial | null = null
const nuno = (url: string, kage = 0.5, ai = 0) => { const t = new TextureLoader().load(url); t.wrapS = t.wrapT = ClampToEdgeWrapping; t.anisotropy = 4; const m = mat().clone(); m.uniforms = { ...L, uTaba: { value: t } }
  m.fragmentShader = `varying vec3 vN,vW; varying vec2 vT; varying float vR; uniform sampler2D uTaba; ${HITO} void main(){ vec4 t=texture2D(uTaba,vT); if(t.a<.5) discard; vec3 V=normalize(uEye-vW),N=normalize(vN); float bk=dot(N,V)<0.?1.:0.; if(bk>.5) N=-N; float in_=step(1.5,vR),q=vR-in_*2.;
    vec3 la=lamps(vW,N); float m=max(la.r,max(la.g,la.b)); la=la/max(m,.001)*min(m,1.)*.2; float l=smoothstep(-.5,.8,N.y*.5+N.x*.25+N.z*.1+.35); ${ai ? 'if(vR>3.5){ q=vR-4.; float w=.5+.5*sin(vT.x*13.+sin(vT.x*41.)*1.4),f=.5+.5*sin(vT.x*57.+q*3.); if(q>1.-.34*abs(sin(vT.x*17.+1.))*w-.10*abs(sin(vT.x*49.))-.05*abs(sin(vT.x*131.))) discard; t.rgb=mix(vec3(.24,.32,.56),vec3(.56,.65,.84),f*.6+.4*t.g)*(.78+.3*q); in_=0.; } else if(in_>.5){ float y=mix(dot(t.rgb,vec3(.3,.55,.15)),.72,smoothstep(.03,.14,t.r-t.b)),n=.5+.5*sin(vT.x*88.+sin(vT.y*7.+vT.x*20.)*1.6); t.rgb=mix(vec3(.07,.08,.24),vec3(.30,.36,.66),smoothstep(.40,.90,y))*(.72+.42*n*n); in_=0.; } t.rgb=mix(t.rgb,vec3(.17,.19,.50)*(.5+.75*t.g),'+ai.toFixed(2)+'*(1.-mix(smoothstep(.0,.15,q),smoothstep(.06,.36,q),step(1.5,vR))));' : ''} vec3 c=t.rgb*(mix(vec3(.93,.92,.98),vec3(1.10,1.08,1.07),l)*(1.-.34*bk)*(1.-.30*in_)*mix(1.,.90,q)+la); c*=mix(vec3(${kage.toFixed(2)},${kage.toFixed(2)},${Math.min(1, kage + 0.1).toFixed(2)}),vec3(.95),smoothstep(.20,.52,q)); gl_FragColor=vec4(mist(pow(max(c,vec3(0.)),vec3(2.2)),vW),1.);\n#include <colorspace_fragment>\n}`; return m }
const sm = () => (SM ??= nuno(suso))
let SH: ShaderMaterial | null = null
const shiroE = () => { const m = nuno(shiro, 0.94); m.fragmentShader = m.fragmentShader.replace('vec3(.95),smoothstep', 'vec3(.98),smoothstep').replace('vec3(.93,.92,.98)', 'vec3(1.08,1.07,1.10)').replace('vec3(1.10,1.08,1.07)', 'vec3(.90,.89,.90)').replace('*.2;', '*.06;'); return m }
export const shiroi = () => new Suso(SHIRO, (SH ??= shiroE()), 1020)
export class Suso {
  mesh: Mesh; private P: BufferAttribute; private N: BufferAttribute; private R: Vector3[] = []; private W: number[][] = []; private past: { t: number; p: Vector3; y: number }[] = []; private t = 0
  constructor(private L_: Nuno[] = NUNO, m: ShaderMaterial = sm(), tw = 2048) {
    const n = this.L_.length * (SS + 1) * SR, g = new BufferGeometry(), uv = new Float32Array(n * 2), ar = new Float32Array(n), ix: number[] = [], hip = (1200 - 590) * U
    this.L_.forEach((q, j) => { for (let i = 0; i <= SS; i++) for (let r = 0; r < SR; r++) { const k = i / SS, s = (r / (SR - 1)) * 2 - 1, y = q.y0 + (q.y1 - q.y0) * k, g_ = Math.pow(Math.min(1, Math.max(0, (y - 735) / 330)), 1.1), a = q.a + s * q.w * 0.5, v = (j * (SS + 1) + i) * SR + r
      // すその輪。下へ行くほど広がる。布は一枚ずつ、ゆるく丸い
      const hida = 1 + 0.030 * Math.sin(j * 2.4) * k, e0 = q.r > 1 ? 1 : 0.84 + 0.16 * sm01(800, 900, y), m_ = q.r * hida * e0, rx = (190 + 40 * g_ + (q.r > 1 ? 82 : 46) * g_) * m_, rf = (146 + 14 * g_) * m_, rb = (178 + 56 * g_) * m_, c = Math.cos(a), R = new Vector3(Math.sin(a) * rx * U, (1200 - y) * U, (c > 0 ? c * rf : c * rb) * U); this.R.push(R)
      const d = Math.min(1, Math.max(0, (hip - R.y) / 0.55)), l0 = Math.min(1, Math.max(0, (R.x + 0.09) / 0.18)), l = l0 * l0 * (3 - 2 * l0), e = 0.42 * d; this.W.push([1 - e, e * l, e * (1 - l)])
      uv[v * 2] = ((q.t + 0.01 + 0.98 * (q.f ? 1 - r / (SR - 1) : r / (SR - 1))) * 170) / tw; uv[v * 2 + 1] = 1 - k; ar[v] = k + (q.r < 0.95 ? 2 : 0); if (i < SS && r < SR - 1) ix.push(v, v + SR, v + 1, v + 1, v + SR, v + SR + 1) } })
    this.P = new BufferAttribute(new Float32Array(n * 3), 3); this.N = new BufferAttribute(new Float32Array(n * 3), 3); g.setAttribute('position', this.P); g.setAttribute('normal', this.N); g.setAttribute('uv', new BufferAttribute(uv, 2)); g.setAttribute('aR', new BufferAttribute(ar, 1)); g.setIndex(ix); this.mesh = new Mesh(g, m); this.mesh.frustumCulled = false
  }
  step(rig: Rig, dt: number, pos: Vector3, yaw: number, wind: Vector3) {
    this.t += dt; const H = this.past; if (H[0] && H[0].p.distanceTo(pos) > 1.5) H.length = 0; H.unshift({ t: this.t, p: pos.clone(), y: yaw }); while (H.length > 2 && H[H.length - 1].t < this.t - 0.4) H.pop()
    const M = ([['hips', B.hips], ['legL', B.legL], ['legR', B.legR]] as const).map(([n, i], k) => { const b = rig.binds[n]; return SMT[k].copy(rig.bones[i].matrixWorld).multiply(TR.makeTranslation(-b[0], -b[1], -b[2])) }), p = this.P.array as Float32Array, n = this.N.array as Float32Array
    const lag = Array.from({ length: SS + 1 }, (_, i) => { const d = 0.16 * Math.pow(i / SS, 1.3); let h = H[0], g = H[H.length - 1]; for (let m = 0; m < H.length - 1; m++) if (H[m + 1].t <= this.t - d) { h = H[m]; g = H[m + 1]; break } const f = h.t > g.t ? Math.min(1, Math.max(0, (h.t - (this.t - d)) / (h.t - g.t))) : 0, t = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), y = h.y + t(h.y, g.y) * f; return [(h.p.x + (g.p.x - h.p.x) * f - pos.x) * 0.45, (h.p.z + (g.p.z - h.p.z) * f - pos.z) * 0.45, Math.max(-0.45, Math.min(0.45, t(yaw, y)))] })
    let v = 0; for (let j = 0; j < this.L_.length; j++) for (let i = 0; i <= SS; i++) { const k = i / SS, q = this.L_[j], [lx, lz, le] = lag[i], u = this.t * 1.7 + j * 1.3 - k * 2.4, sw = Math.sin(u) * 0.014 * k * k, c = Math.cos(le * k), s = Math.sin(le * k)
      for (let r = 0; r < SR; r++, v++) { const R = this.R[v], W = this.W[v]; X.set(0, 0, 0); for (let m = 0; m < 3; m++) if (W[m] > 0) X.addScaledVector(Y.copy(R).applyMatrix4(M[m]), W[m]); let x = X.x - pos.x, z = X.z - pos.z; const x1 = c * x + s * z, z1 = -s * x + c * z, l = Math.hypot(x1, z1) || 1; x = x1 + (x1 / l) * sw * 1.6 + lx * q.d + wind.x * k * k * 0.7; z = z1 + (z1 / l) * sw * 1.6 + lz * q.d + wind.z * k * k * 0.7; const o = v * 3; p[o] = pos.x + x; p[o + 1] = X.y + Math.hypot(lx, lz) * 0.25 * k - wind.y * k * 0.2; p[o + 2] = pos.z + z } }
    // 面の向き
    for (let j = 0; j < this.L_.length; j++) for (let i = 0; i <= SS; i++) for (let r = 0; r < SR; r++) { const b = j * (SS + 1) * SR, at = (a: number, c: number) => (b + a * SR + c) * 3, l = at(i, Math.max(0, r - 1)), h = at(i, Math.min(SR - 1, r + 1)), t = at(Math.max(0, i - 1), r), d = at(Math.min(SS, i + 1), r), o = at(i, r); X.set(p[h] - p[l], p[h + 1] - p[l + 1], p[h + 2] - p[l + 2]); Y.set(p[t] - p[d], p[t + 1] - p[d + 1], p[t + 2] - p[d + 2]); Z.crossVectors(X, Y).normalize(); n[o] = Z.x; n[o + 1] = Z.y; n[o + 2] = Z.z }
    this.P.needsUpdate = this.N.needsUpdate = true
  }
}
const SMT = [new Matrix4(), new Matrix4(), new Matrix4()]

/** 長い袖。腕を下ろすと筒、上げると重さで下へ垂れる。左は白に赤い糸、右は藍（切り抜き：tate/sr/sode9.py） */
const SODE_R = [[335, 596, 680, 502, 618], [420, 602, 700, 505, 632], [500, 606, 736, 500, 645], [560, 604, 764, 494, 655], [640, 596, 794, 486, 666]], UDE = [[602, 235], [650, 430], [664, 630]], SN = 14, SC = 11
const PATCH: { a: number; b: number; t: number; u0: number; u1: number }[][] = [[{ a: 0, b: 0.75, t: 0, u0: 0, u1: 1 }, { a: 0.75, b: 1.25, t: 1, u0: 0, u1: 1 }, { a: 1.25, b: 2, t: 2, u0: 0, u1: 1 }], [{ a: 0, b: 0.75, t: 1, u0: 0, u1: 1 }, { a: 0.75, b: 1.25, t: 1, u0: 1, u1: 0 }, { a: 1.25, b: 2, t: 1, u0: 0, u1: 1 }]]
/** 袖に重なる、雨装の薄い布。白い袖の切り抜きのひだで、濃い所と透ける所を作る。右は下の藍が透け、赤い糸はかすかに。左は白地と赤い糸がそのまま見える */
let UM: ShaderMaterial | null = null
const usu = () => { if (UM) return UM; const m = (UM = nuno(sode)); m.transparent = true; m.depthWrite = false; m.fragmentShader = `varying vec3 vN,vW; varying vec2 vT; varying float vR; uniform sampler2D uTaba; ${HITO} void main(){ float mg=step(1.5,vR),k=vR-mg*2.; vec4 t=texture2D(uTaba,vT); if(t.a<.5) discard; vec3 V=normalize(uEye-vW),N=normalize(vN); float bk=dot(N,V)<0.?1.:0.; if(bk>.5) N=-N;
  float y=dot(t.rgb,vec3(.3,.55,.15)),red=smoothstep(.06,.30,t.r-t.b); y=mix(y,.72,mg*smoothstep(.03,.14,t.r-t.b)); vec3 la=lamps(vW,N); float m=max(la.r,max(la.g,la.b)); la=la/max(m,.001)*min(m,1.)*.16; float l=smoothstep(-.5,.8,N.y*.5+N.x*.25+N.z*.1+.35);
  float hi=smoothstep(.42,.86,y+.16*(texture2D(uTaba,vec2(vT.x,.55)).g-.7)); vec3 c=mix(vec3(.46,.55,.82),vec3(.87,.91,.99),hi); c=mix(c,vec3(.46,.55,.88),mg*.50); c=mix(c,mix(vec3(.72,.20,.24),vec3(.66,.24,.36),mg),red*mix(.75,.55,mg)); c=c*(mix(vec3(.88,.88,.95),vec3(1.05,1.04,1.04),l)*(1.-.25*bk)+la);
  float a=smoothstep(.16,.60,k)*mix(.30,mix(.08,.40,hi)+.24*smoothstep(.55,1.,k),mg); gl_FragColor=vec4(mist(pow(max(c,vec3(0.)),vec3(2.2)),vW),a);\n#include <colorspace_fragment>\n}`; return m }
/** 袖のひだ。すそへ行くほど深い */
const hida = (h: number, k: number, s: number) => 1 + k * (0.05 * Math.sin(h * 5 + s * 2) + 0.075 * Math.sin(h * 11 + s * 1.3 + k * 1.2))
let DM: ShaderMaterial | null = null
const lerp = (T_: number[][], y: number, c: number) => { let i = 0; while (i < T_.length - 2 && T_[i + 1][0] < y) i++; const a = T_[i], b = T_[i + 1], f = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0]))); return a[c] + (b[c] - a[c]) * f }
const sm01 = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
type Ten = { p: Vector3; c: Vector3; k: number; f: number; side: number }
export class Sode {
  mesh: Mesh; private P: BufferAttribute; private N: BufferAttribute; private V_: Ten[] = []; private past: Vector3[][] = [[], []]; private lag = [new Vector3(), new Vector3()]; private vel = [new Vector3(), new Vector3()]
  constructor() {
    const ix: number[] = [], uv: number[] = [], ar: number[] = []
    for (const s of [0, 1]) for (const q of PATCH[s]) { const b = this.V_.length; for (let i = 0; i <= SN; i++) for (let j = 0; j < SC; j++) { const k = i / SN, y = 335 + k * 305, e = j / (SC - 1), h = Math.PI * (q.a + (q.b - q.a) * e), x0 = lerp(SODE_R, y, 1), x1 = lerp(SODE_R, y, 2), z0 = lerp(SODE_R, y, 3), z1 = lerp(SODE_R, y, 4), hi = hida(h, k, s), g = s ? -1 : 1, x = (x0 + x1) / 2 - Math.cos(h) * ((x1 - x0) / 2) * hi, z = (z0 + z1) / 2 - Math.sin(h) * ((z1 - z0) / 2) * hi, u = y < 430 ? UDE[0][0] + ((UDE[1][0] - UDE[0][0]) * (y - 235)) / 195 : UDE[1][0] + ((UDE[2][0] - UDE[1][0]) * (y - 430)) / 200
      this.V_.push({ p: new Vector3((x - 500) * U * g, (1200 - y) * U, (CZ - z) * U), c: new Vector3((u - 500) * U * g, (1200 - y) * U, (CZ - 556 + 22 * k) * U), k, f: sm01(385, 475, y), side: s }); uv.push((q.t + 0.01 + 0.98 * (q.u0 + (q.u1 - q.u0) * e)) / 4, 1 - k); ar.push(s * 2 + k); if (i < SN && j < SC - 1) { const v = b + i * SC + j; if (s) ix.push(v, v + 1, v + SC, v + 1, v + SC + 1, v + SC); else ix.push(v, v + SC, v + 1, v + 1, v + SC, v + SC + 1) } } }
    // 左の袖の下からのぞく、青い裂けた布
    for (const w of PATCH[0]) { const b = this.V_.length; for (let i = 0; i <= SN; i++) for (let j = 0; j < SC; j++) { const k = i / SN, y = 430 + k * 262, yy = Math.min(640, y), e = j / (SC - 1), h = Math.PI * (w.a + (w.b - w.a) * e), x0 = lerp(SODE_R, yy, 1), x1 = lerp(SODE_R, yy, 2), z0 = lerp(SODE_R, yy, 3), z1 = lerp(SODE_R, yy, 4), q = hida(h, k, 2), x = (x0 + x1) / 2 - Math.cos(h) * ((x1 - x0) / 2 - 7) * q, z = (z0 + z1) / 2 - Math.sin(h) * ((z1 - z0) / 2 - 7) * q, u = y < 430 ? UDE[1][0] : UDE[1][0] + ((UDE[2][0] - UDE[1][0]) * (y - 430)) / 200
      this.V_.push({ p: new Vector3((x - 500) * U, (1200 - y) * U, (CZ - z) * U), c: new Vector3((u - 500) * U, (1200 - y) * U, (CZ - 556 + 22 * k) * U), k, f: sm01(385, 475, y), side: 0 }); uv.push((w.t + 0.01 + 0.98 * e) / 4, 0.95 - k * 0.5); ar.push(4 + k); if (i < SN && j < SC - 1) { const v = b + i * SC + j; ix.push(v, v + SC, v + 1, v + 1, v + SC, v + SC + 1) } } }
    // 薄い布。下の袖にそわせて、ほんの少し外。すそは少しだけ長い
    const ui: number[] = []; for (const s of [0, 1]) for (const w of PATCH[0]) { const b = this.V_.length; for (let i = 0; i <= SN; i++) for (let j = 0; j < SC; j++) { const k = i / SN, y = 335 + k * 318, yy = 335 + k * 305, e = j / (SC - 1), h = Math.PI * (w.a + (w.b - w.a) * e), g = s ? -1 : 1, x0 = lerp(SODE_R, yy, 1), x1 = lerp(SODE_R, yy, 2), z0 = lerp(SODE_R, yy, 3), z1 = lerp(SODE_R, yy, 4), q = hida(h, k, s), x = (x0 + x1) / 2 - Math.cos(h) * (((x1 - x0) / 2) * q + 3 + 2 * k), z = (z0 + z1) / 2 - Math.sin(h) * (((z1 - z0) / 2) * q + 3 + 2 * k), u = y < 430 ? UDE[0][0] + ((UDE[1][0] - UDE[0][0]) * (y - 235)) / 195 : UDE[1][0] + ((UDE[2][0] - UDE[1][0]) * (y - 430)) / 200
      this.V_.push({ p: new Vector3((x - 500) * U * g, (1200 - y) * U, (CZ - z) * U), c: new Vector3((u - 500) * U * g, (1200 - y) * U, (CZ - 556 + 22 * k) * U), k, f: sm01(385, 475, y), side: s }); uv.push((w.t + 0.01 + 0.98 * e) / 4, 1 - k); ar.push(s * 2 + k); if (i < SN && j < SC - 1) { const v = b + i * SC + j; if (s) ui.push(v, v + 1, v + SC, v + 1, v + SC + 1, v + SC); else ui.push(v, v + SC, v + 1, v + 1, v + SC, v + SC + 1) } } }
    const n = this.V_.length, g = new BufferGeometry(); this.P = new BufferAttribute(new Float32Array(n * 3), 3); this.N = new BufferAttribute(new Float32Array(n * 3), 3); g.setAttribute('position', this.P); g.setAttribute('normal', this.N); g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)); g.setAttribute('aR', new BufferAttribute(new Float32Array(ar), 1)); g.setIndex(ix); this.mesh = new Mesh(g, (DM ??= nuno(sode, 0.86, 0.7))); this.mesh.frustumCulled = false; const ug = new BufferGeometry(); for (const a in g.attributes) ug.setAttribute(a, g.attributes[a]); ug.setIndex(ui); const um = new Mesh(ug, usu()); um.frustumCulled = false; um.renderOrder = 2; this.mesh.add(um)
  }
  step(rig: Rig, dt: number) {
    const p = this.P.array as Float32Array, n = this.N.array as Float32Array, big = rig.root.scale.x; dt = Math.min(Math.max(dt, 1e-3), 0.05)
    const J = ([['L', B.armL, B.foreL], ['R', B.armR, B.foreR]] as const).map(([s, a, f], i) => { const A = rig.binds[`arm${s}`], F = rig.binds[`fore${s}`]; DMT[i * 2].copy(rig.bones[a].matrixWorld).multiply(TR.makeTranslation(-A[0], -A[1], -A[2])); DMT[i * 2 + 1].copy(rig.bones[f].matrixWorld).multiply(TR.makeTranslation(-F[0], -F[1], -F[2]))
      // 手首の動きに、布の重さだけ遅れる
      const w = new Vector3(i ? -0.235 : 0.235, 0.82, 0).applyMatrix4(DMT[i * 2 + 1]), o = this.past[i], v = o[0] ? w.clone().sub(o[0]).divideScalar(dt) : new Vector3(); if (v.length() > 12) v.set(0, 0, 0); o[0] = w; const L_ = this.lag[i], Q = this.vel[i]; for (let m = 0; m < 2; m++) { const h = dt / 2; Q.x += ((-v.x * 0.035 - L_.x) * 120 - Q.x * 11) * h; Q.y += ((-v.y * 0.03 - L_.y) * 120 - Q.y * 11) * h; Q.z += ((-v.z * 0.035 - L_.z) * 120 - Q.z * 11) * h; L_.addScaledVector(Q, h) } if (L_.length() > 0.16) L_.setLength(0.16); const d = new Vector3(0, -1, 0).transformDirection(DMT[i * 2 + 1]); return { d } })
    this.V_.forEach((q, i) => { const A = DMT[q.side * 2], F = DMT[q.side * 2 + 1], D = J[q.side].d; X.copy(q.p).applyMatrix4(A).lerp(Y.copy(q.p).applyMatrix4(F), q.f); Z.copy(q.c).applyMatrix4(A).lerp(Y.copy(q.c).applyMatrix4(F), q.f); X.sub(Z)
      const r = X.length(), dy = D.y, h = Math.sqrt(Math.max(0, 1 - dy * dy)) * q.f, gx = dy * D.x, gy = -1 + dy * D.y, gz = dy * D.z, gl = Math.hypot(gx, gy, gz) || 1, t = h > 0.02 ? (X.x * gx + X.y * gy + X.z * gz) / gl / (r || 1) : 0, gr = r * t
      // 重さの向きは伸び、上は腕にのり、横はつぶれる
      const up = t < 0 ? -gr * (1 - Math.min(1, (0.040 * big) / (-gr || 1))) * h : 0, dn = t > 0 ? gr * h * (0.35 + 1.25 * q.k) : 0, side = 1 - 0.5 * h; const lx = X.x - (gx / gl) * gr, ly = X.y - (gy / gl) * gr, lz = X.z - (gz / gl) * gr, a = gr + up + dn; const o = i * 3, w = q.k * q.k * (0.5 + 0.5 * (1 - h) + 0.5 * Math.max(0, t))
      p[o] = Z.x + lx * side + (gx / gl) * a + this.lag[q.side].x * w; p[o + 1] = Z.y + ly * side + (gy / gl) * a - Math.max(0, t) * h * q.k * 0.05 * big + this.lag[q.side].y * w * 0.6; p[o + 2] = Z.z + lz * side + (gz / gl) * a + this.lag[q.side].z * w })
    for (let b = 0; b < this.V_.length; b += (SN + 1) * SC) for (let i = 0; i <= SN; i++) for (let r = 0; r < SC; r++) { const at = (a: number, c: number) => (b + a * SC + c) * 3, l = at(i, Math.max(0, r - 1)), h = at(i, Math.min(SC - 1, r + 1)), t = at(Math.max(0, i - 1), r), d = at(Math.min(SN, i + 1), r), o = at(i, r), g = this.V_[b].side ? -1 : 1; X.set(p[h] - p[l], p[h + 1] - p[l + 1], p[h + 2] - p[l + 2]); Y.set(p[t] - p[d], p[t + 1] - p[d + 1], p[t + 2] - p[d + 2]); Z.crossVectors(X, Y).normalize().multiplyScalar(g); n[o] = Z.x; n[o + 1] = Z.y; n[o + 2] = Z.z }
    this.P.needsUpdate = this.N.needsUpdate = true
  }
}
const DMT = [new Matrix4(), new Matrix4(), new Matrix4(), new Matrix4()]
