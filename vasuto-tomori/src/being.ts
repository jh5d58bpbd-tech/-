import { BufferGeometry, Mesh, PlaneGeometry, ShaderMaterial, Vector3 } from 'three'
import { Rig } from '@hito/actors/rig'
import type { Pose } from '@hito/actors/rig'
import { loadPerson } from '@hito/actors/people'
import { STYLE, cadence, cadence4, gait, gait4, ground, mix, seat } from '@hito/actors/gait'
import { moves, sample } from '@hito/actors/moves'
import { TACHI } from './tachi'
import { CAT, DOG, SWORD } from '@hito/actors/poses'
import { B as BN } from '@hito/actors/rig'
import { Matsuyoi } from './katana'
import { Komono } from './komono'
import { Nagagami, Sode, Suso } from './nagagami'
// すその長い人は、歩幅を小さく。よろいの人は、重く
for (const [id, o] of [['yoi', { lean: 6, arm: 0.45, out: 11, elbow: 36, bounce: 0.5, robe: 1 }], ['ena', { lean: 6, arm: 0.45, out: 11, elbow: 36, bounce: 0.5, robe: 1 }], ['mayoi', { lean: 9, arm: 0.6, out: 12, bounce: 0.7 }], ['ren', { lean: 11, arm: 0.8, out: 12, bounce: 0.7, pace: 0.95 }], ['rino', { lean: 15, arm: 1.1, bounce: 1.25, pace: 1.1 }]] as const) STYLE[id] ??= { ...STYLE.yuki, ...o }

/** 等身。1 は、旅と戦いの可愛い等身。0 は、設定画のままの等身（ムービー）。顔も服も色も同じで、比率だけが変わる */
const plus = (a: Pose, b: Pose): Pose => { const o: Pose = { ...a }; for (const [k, v] of Object.entries(b) as [keyof Pose, number[]][]) { const p = (o[k] as number[] | undefined) ?? [0, 0, 0]; (o as Record<string, unknown>)[k] = [p[0] + v[0], p[1] + v[1], p[2] + v[2]] } return o }
export const LOOK = { cute: 1, /** ムービーの風 */ kaze: 0, /** 戦いの最中か。そうでなければ、設定画の立ち姿で立つ */ tatakai: false }
const CUT = { head: 0.62, leg: 0.2, foot: 0.2, hand: 0.2, body: 0.1, all: 0.1, hair: 0.12 }

export const turn = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k
export const shadow = new ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'varying vec2 v; void main(){ v=uv-.5; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; void main(){ float d=length(v*vec2(1.,1.15))*2.; gl_FragColor=vec4(.008,.01,.03,.62*smoothstep(1.,.12,d)); }' })
export const flat = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
/** 歩く者。体・歩き・足もとの影をまとめる。姿は設定画のデータをそのまま使う */
export class Walker {
  rig: Rig; pos = new Vector3(); yaw = Math.PI; v = 0; t = Math.random() * 9; ph = 0; act: Pose | null = null; rate = 14; sh = new Mesh(flat, shadow); ready: Promise<void>; spin = 0; lift = 0; tilt = 0; /** 戦っていない時の、力をぬいた立ち姿 */ easy = false; /** 立ち姿に重ねる芝居 */ ges: Pose | null = null; /** サクラだけが持つ、待宵桜 */ sword: Matsuyoi | null = null; /** 手や腰の小物 */ private mono: Komono | null = null; /** マヨイの長い髪 */ private naga: Nagagami | null = null; /** マヨイの裂けたすそ */ private suso: Suso | null = null; private sode: Sode | null = null; /** 傘をとじたまま */ tojiru = false; private hold = 0; private ez = 0; private k = 0
  constructor(public id: string, public four = false, public size = four ? 0.62 : 1, private style: 'wave' | 'sword' | 'spiral' = 'wave') { this.rig = new Rig(new BufferGeometry(), { scale: size }); this.rig.four = four; this.rig.wear(null); this.rig.mesh.material.uniforms.uFur.value = four ? 1 : 0; this.ready = loadPerson(id).then((h) => { this.rig.wear(h); this.rig.mesh.material.uniforms.uFur.value = four ? 1 : 0 }); this.sh.scale.set(four ? 0.95 : 1.15, 1, four ? 0.95 : 1.05); this.sh.renderOrder = 1; if (id === 'aya') { this.sword = new Matsuyoi(); this.rig.mesh.add(this.sword.root) } if (Komono.has(id)) { this.mono = new Komono(id); this.rig.mesh.add(this.mono.root) } if (id === 'mayoi') { this.naga = new Nagagami(); this.rig.mesh.add(this.naga.mesh); this.suso = new Suso(); this.rig.mesh.add(this.suso.mesh); this.sode = new Sode(); this.rig.mesh.add(this.sode.mesh); this.rig.mesh.material.uniforms.uTsuya.value = 0.2 } }
  /** 刀をぬく。s 秒のあいだ、手に持つ */
  draw(kind: number, s: number) { if (!this.sword) return; this.sword.kind = kind; this.sword.glow = 1; this.hold = Math.max(this.hold, s) }
  /** 見つめる相手（世界の位置）。目が先に、頭が少し遅れて追う。null なら、前を向く */
  watch: Vector3 | null = null; private nod = [0, 0, 0]; private was = new Vector3(NaN, 0, 0); private vy = NaN; private ly = 0; private lag = new Vector3(); private lv = new Vector3(); private sw = [0, 0]
  /** 目と頭を、相手へ向ける。真後ろの相手は追わない */
  private eyes(p: Pose, dt: number): Pose { const n = this.nod, r = this.rig; let y = 0, x = 0; if (this.watch) { const dx = this.watch.x - this.pos.x, dz = this.watch.z - this.pos.z, d = Math.hypot(dx, dz), a = Math.atan2(Math.sin(Math.atan2(dx, dz) - this.vy), Math.cos(Math.atan2(dx, dz) - this.vy)); if (d > 0.3 && Math.abs(a) < 1.9) { y = a; x = Math.max(-0.45, Math.min(0.45, Math.atan2(this.pos.y + (this.four ? 0.75 : 1.3) * this.size - this.watch.y, d))) } r.look = [Math.max(-1, Math.min(1, (y - n[0]) * 2.2)), Math.max(-1, Math.min(1, -(x - n[1]) * 2.2))] } else r.look = null
    const k = 1 - Math.exp(-4.5 * dt), h = Math.max(-0.5, Math.min(0.5, y * 0.6)); n[0] += (h - n[0]) * k; n[1] += (x * 0.7 - n[1]) * k; n[2] += ((this.act ? 0 : 1) - n[2]) * (1 - Math.exp(-8 * dt)); if (Math.abs(n[0]) + Math.abs(n[1]) < 0.004) return p; const D = (57.3 * n[2]) as number, q = p.head ?? [0, 0, 0], s = p.spine ?? [0, 0, 0]; return { ...p, head: [q[0] + n[1] * D, q[1] + n[0] * D * 0.8, q[2]], spine: [s[0], s[1] + n[0] * D * 0.2, s[2]] } }
  /** 髪・すそ・しっぽ。体の動きに少し遅れて追い、止まると行きすぎてから戻る（ばね） */
  private yure(p: Pose, dt: number): Pose { const P = this.pos, w = this.was, L = this.lag, V = this.lv, s = this.sw; dt = Math.max(dt, 1e-3); let vx = (P.x - w.x) / dt, vy = (P.y + this.lift - w.y) / dt, vz = (P.z - w.z) / dt, ty = Math.atan2(Math.sin(this.vy - this.ly), Math.cos(this.vy - this.ly)) / dt; if (!(Math.hypot(vx, vz) < 30)) vx = vy = vz = ty = 0; w.set(P.x, P.y + this.lift, P.z); this.ly = this.vy; const c = (v: number, m: number) => Math.max(-m, Math.min(m, v)), h = Math.min(dt, 1 / 40), n = Math.ceil(dt / h - 1e-6)
    for (let i = 0; i < n; i++) { V.x += ((c(-vx * 0.022, 0.2) - L.x) * 95 - V.x * 9) * h; V.y += ((c(-vy * 0.02, 0.16) - L.y) * 95 - V.y * 9) * h; V.z += ((c(-vz * 0.022, 0.2) - L.z) * 95 - V.z * 9) * h; L.addScaledVector(V, h); s[1] += ((c(-ty * 2.6, 26) - s[0]) * 80 - s[1] * 8) * h; s[0] += s[1] * h } this.rig.mesh.material.uniforms.uWind.value.copy(L); if (Math.abs(s[0]) < 0.05) return p; const a = p.hair ?? [0, 0, 0], b = p.skirt ?? [0, 0, 0]; return { ...p, hair: [a[0], a[1] + s[0] * (this.four ? 0.25 : 1), a[2]], skirt: [b[0], b[1] + s[0] * (this.four ? 1.3 : 0.6), b[2]] } }
  /** 話す。字の数だけ、口を動かす */
  speak(t: string) { this.rig.talk = Math.min(5, 0.35 + t.replace(/[「」…。、\s]/g, '').length * 0.115) }
  private tz = 1
  /** 骨の大きさで、等身をかえる。返すのは、足が縮んだぶんの高さ */
  private shape() { const b = this.rig.bones, q = LOOK.cute, S = (i: number, x: number, y = x, z = x) => b[i].scale.set(x, y, z); if (this.four) { S(BN.head, 1 + 0.34 * q); return 0 } const h = 1 + CUT.head * q * (this.id === 'hoshi' ? 0.7 : 1), l = 1 - CUT.leg * q, f = 1 + CUT.foot * q, w = 1 + CUT.body * q; S(BN.head, h / w); S(BN.hair, 1, 1 - CUT.hair * q, 1); S(BN.hips, w, 1, w); S(BN.handL, 1 + CUT.hand * q); S(BN.handR, 1 + CUT.hand * q); for (const i of [BN.legL, BN.legR]) S(i, 1, l, 1); for (const i of [BN.footL, BN.footR]) S(i, f, f / l, f); return (this.rig.binds.legL[1] - this.rig.binds.footL[1]) * (1 - l) - this.rig.binds.footL[1] * (f - 1) }
  /** 陰陽のとき、体の左が光、右が闇に染まる */
  private yy: { value: number } | null = null; private yx = { value: 0 }
  dye(k: number, x: number) { const m = this.rig.mesh.material; if (!m.uniforms.uYy) { if (k <= 0) return; this.yy = { value: 0 }; m.uniforms.uYy = this.yy; m.uniforms.uYx = this.yx; const s = m.fragmentShader, i = s.lastIndexOf('}'); m.fragmentShader = `uniform float uYy,uYx;\n${s.slice(0, i)} { float yl=dot(gl_FragColor.rgb,vec3(.3,.55,.15)); vec3 yc=mix(vec3(1.25,.86,.36),vec3(.62,.5,1.3),smoothstep(-6.,6.,gl_FragCoord.x-uYx)); gl_FragColor.rgb=mix(gl_FragColor.rgb,yc*(.22+yl*2.1),uYy); } }`; m.needsUpdate = true } m.uniforms.uYy.value = k; m.uniforms.uYx.value = x }
  see(on: boolean) { this.rig.mesh.visible = this.sh.visible = on }
  get moves() { const m = moves(this.id, this.style); return this.sword ? { ...m, hit: SWORD.slash } : m }
  private rest(dt: number): Pose { const i = this.moves.idle(this.t), T = TACHI[this.id]; if (T) { const on = LOOK.cute < 0.5 || (!LOOK.tatakai && !['oto', 'hoshi'].includes(this.id)) ? 1 : 0; this.tz += (on - this.tz) * (1 - Math.exp(-6 * dt)); if (this.tz > 0.01) { const b = Math.sin(this.t * 1.3), q = Math.sin(this.t * 0.43); return mix(i, plus(T, { spine: [b * 0.9, q * 1.2, 0], head: [-b * 0.8, q * 3, q], armR: [b * 1.2, 0, 0], armL: [-b * 1.2, 0, 0], hair: [b * 2.5, 0, 0], skirt: [b * 1.6, 0, 0] }), this.tz) } } this.ez += ((this.easy && ['yuki', 'neo', 'cosmos'].includes(this.id) ? 1 : 0) - this.ez) * (1 - Math.exp(-6 * dt)); if (this.ez < 0.01) return i; const b = Math.sin(this.t * 1.3), q = Math.sin(this.t * 0.43); return mix(i, { legL: [-4, 0, 3], shinL: [6, 0, 0], legR: [4, 0, -4], shinR: [4, 0, 0], spine: [b, -3 + q * 2, 0], head: [-2 - b, 5 + q * 9, q * 2], armR: [-5 + b * 2, 0, -7], foreR: [-16, 0, 0], armL: [-6 + b, 0, 7], foreL: [-19, 0, 0], hair: [b * 3, 0, 0], skirt: [b * 2, 0, 0], y: -0.004 }, this.ez) }
  step(dt: number, sit = false) {
    this.t += dt; const B = this.rig.binds, r = this.rig, s = this.v / this.size; this.k += ((s > 0.25 ? 1 : 0) - this.k) * (1 - Math.exp(-12 * dt)); let p: Pose
    if (this.four) { const S = this.id === 'cat' ? CAT : DOG, soft = this.id === 'cat' ? 1 : 0; this.ph += cadence4(s, soft) * 6.2832 * dt; p = this.act ?? (sit && this.k < 0.1 ? seat(B, S.sit(this.t)) : mix(S.stand(this.t), gait4(B, this.ph, s, soft), this.k)) }
    else { const G = STYLE[this.id] ?? STYLE.yuki; this.ph += cadence(s, G) * 6.2832 * dt; p = this.act ? ground(B, this.act, G.robe) : mix(ground(B, this.ges ? { ...this.rest(dt), ...this.ges } : this.rest(dt), G.robe), gait(B, this.ph, s, G), this.k) }
    if (LOOK.kaze > 0.01) { const w = LOOK.kaze * (this.four ? 0.35 : 1), u = Math.sin(this.t * 3.1 + this.pos.x) * 0.5 + Math.sin(this.t * 5.3) * 0.25, s = Math.sin(this.yaw), a = (q?: readonly number[]) => q ?? [0, 0, 0], h = a(p.hair), k = a(p.skirt); p = { ...p, hair: [h[0] - (5 + 6 * u) * w, h[1], h[2] + (9 + 6 * u) * w * (s < 0 ? -1 : 1)], skirt: [k[0] - (3 + 4 * u) * w, k[1], k[2] + (4 + 4 * u) * w * (s < 0 ? -1 : 1)] } }
    { const d = Math.atan2(Math.sin(this.yaw - this.vy), Math.cos(this.yaw - this.vy)); this.vy = Number.isFinite(d) ? this.vy + d * (1 - Math.exp(-(this.act || this.v > 0.3 ? 40 : 10) * dt)) : this.yaw } // 立ち止まって振り向く時は、少し遅れて回る
    if (this.naga && this.mono) { const m = this.mono, on = LOOK.cute < 0.5 && !LOOK.tatakai && !this.act && !this.tojiru ? 1 : 0; m.open += (on - m.open) * (1 - Math.exp(-7 * dt)); if (Math.abs(on - m.open) < 0.01) m.open = on; if (m.open > 0.5) { const b = Math.sin(this.t * 1.3); p = { ...p, armR: [17 + b, 0, -3], foreR: [-124 - b, 0, 0], handR: [-14, 0, 0] } } }
    p = this.yure(this.eyes(p, dt), dt)
    this.hold -= dt; if (this.sword) this.sword.out = this.hold > 0; const big = this.size * (1 + CUT.all * LOOK.cute), drop = this.shape(); r.root.scale.setScalar(big); r.pose(p, this.act ? 26 : this.rate, dt, 14 + 400 * this.k); r.root.position.copy(this.pos); r.root.position.y += this.lift - drop * big; r.root.rotation.order = 'YXZ'; r.root.rotation.set(this.tilt, this.vy + this.spin, 0); r.sync(1); this.sword?.step(r, dt, 1 + 0.18 * LOOK.cute); this.mono?.step(r, LOOK.tatakai); this.naga?.step(r, dt, this.pos, this.vy + this.spin, this.lag); this.suso?.step(r, dt, this.pos, this.vy + this.spin, this.lag); this.sode?.step(r, dt); this.sh.position.set(this.pos.x, this.pos.y + 0.035, this.pos.z)
  }
}
export { sample }
