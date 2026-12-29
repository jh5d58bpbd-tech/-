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
// すその長い人は、歩幅を小さく。よろいの人は、重く
for (const [id, o] of [['yoi', { lean: 6, arm: 0.45, out: 11, elbow: 36, bounce: 0.5, robe: 1 }], ['ena', { lean: 6, arm: 0.45, out: 11, elbow: 36, bounce: 0.5, robe: 1 }], ['ren', { lean: 11, arm: 0.8, out: 12, bounce: 0.7, pace: 0.95 }], ['rino', { lean: 15, arm: 1.1, bounce: 1.25, pace: 1.1 }]] as const) STYLE[id] ??= { ...STYLE.yuki, ...o }

/** 等身。1 は、旅と戦いの可愛い等身。0 は、設定画のままの等身（ムービー）。顔も服も色も同じで、比率だけが変わる */
const plus = (a: Pose, b: Pose): Pose => { const o: Pose = { ...a }; for (const [k, v] of Object.entries(b) as [keyof Pose, number[]][]) { const p = (o[k] as number[] | undefined) ?? [0, 0, 0]; (o as Record<string, unknown>)[k] = [p[0] + v[0], p[1] + v[1], p[2] + v[2]] } return o }
export const LOOK = { cute: 1, /** ムービーの風 */ kaze: 0, /** 戦いの最中か。そうでなければ、設定画の立ち姿で立つ */ tatakai: false }
const CUT = { head: 1.42, leg: 0.4, foot: 0.36, hand: 0.4, body: 0.2, all: 0.2 }

export const turn = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k
export const shadow = new ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'varying vec2 v; void main(){ v=uv-.5; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; void main(){ float d=length(v*vec2(1.,1.15))*2.; gl_FragColor=vec4(.008,.01,.03,.62*smoothstep(1.,.12,d)); }' })
export const flat = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
/** 歩く者。体・歩き・足もとの影をまとめる。姿は設定画のデータをそのまま使う */
export class Walker {
  rig: Rig; pos = new Vector3(); yaw = Math.PI; v = 0; t = Math.random() * 9; ph = 0; act: Pose | null = null; rate = 14; sh = new Mesh(flat, shadow); ready: Promise<void>; spin = 0; lift = 0; tilt = 0; /** 戦っていない時の、力をぬいた立ち姿 */ easy = false; /** 立ち姿に重ねる芝居 */ ges: Pose | null = null; /** サクラだけが持つ、待宵桜 */ sword: Matsuyoi | null = null; private hold = 0; private ez = 0; private k = 0
  constructor(public id: string, public four = false, public size = four ? 0.62 : 1, private style: 'wave' | 'sword' | 'spiral' = 'wave') { this.rig = new Rig(new BufferGeometry(), { scale: size }); this.rig.four = four; this.rig.wear(null); this.rig.mesh.material.uniforms.uFur.value = four ? 1 : 0; this.ready = loadPerson(id).then((h) => { this.rig.wear(h); this.rig.mesh.material.uniforms.uFur.value = four ? 1 : 0 }); this.sh.scale.set(four ? 0.95 : 1.15, 1, four ? 0.95 : 1.05); this.sh.renderOrder = 1; if (id === 'aya') { this.sword = new Matsuyoi(); this.rig.mesh.add(this.sword.root) } }
  /** 刀をぬく。s 秒のあいだ、手に持つ */
  draw(kind: number, s: number) { if (!this.sword) return; this.sword.kind = kind; this.sword.glow = 1; this.hold = Math.max(this.hold, s) }
  private tz = 1
  /** 骨の大きさで、等身をかえる。返すのは、足が縮んだぶんの高さ */
  private shape() { const b = this.rig.bones, q = LOOK.cute, S = (i: number, x: number, y = x, z = x) => b[i].scale.set(x, y, z); if (this.four) { S(BN.head, 1 + 0.34 * q); return 0 } const h = 1 + CUT.head * q * (this.id === 'hoshi' ? 0.7 : 1), l = 1 - CUT.leg * q, f = 1 + CUT.foot * q, w = 1 + CUT.body * q; S(BN.head, h / w); S(BN.hair, 1, 1 - 0.32 * q, 1); S(BN.hips, w, 1, w); S(BN.handL, 1 + CUT.hand * q); S(BN.handR, 1 + CUT.hand * q); for (const i of [BN.legL, BN.legR]) S(i, 1, l, 1); for (const i of [BN.footL, BN.footR]) S(i, f, f / l, f); return (this.rig.binds.legL[1] - this.rig.binds.footL[1]) * (1 - l) - this.rig.binds.footL[1] * (f - 1) }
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
    this.hold -= dt; if (this.sword) this.sword.out = this.hold > 0; const big = this.size * (1 + CUT.all * LOOK.cute), drop = this.shape(); r.root.scale.setScalar(big); r.pose(p, this.act ? 26 : this.rate, dt, 14 + 400 * this.k); r.root.position.copy(this.pos); r.root.position.y += this.lift - drop * big; r.root.rotation.order = 'YXZ'; r.root.rotation.set(this.tilt, this.yaw + this.spin, 0); r.sync(1); this.sword?.step(r, dt, 1 + 0.18 * LOOK.cute); this.sh.position.set(this.pos.x, this.pos.y + 0.035, this.pos.z)
  }
}
export { sample }
