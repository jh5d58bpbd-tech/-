import { BufferGeometry, Mesh, PlaneGeometry, ShaderMaterial, Vector3 } from 'three'
import { Rig } from '@hito/actors/rig'
import type { Pose } from '@hito/actors/rig'
import { loadPerson } from '@hito/actors/people'
import { STYLE, cadence, cadence4, gait, gait4, ground, mix, seat } from '@hito/actors/gait'
import { moves, sample } from '@hito/actors/moves'
import { CAT, DOG } from '@hito/actors/poses'

export const turn = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k
export const shadow = new ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'varying vec2 v; void main(){ v=uv-.5; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; void main(){ float d=length(v*vec2(1.,1.15))*2.; gl_FragColor=vec4(.008,.01,.03,.62*smoothstep(1.,.12,d)); }' })
export const flat = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
/** 歩く者。体・歩き・足もとの影をまとめる。姿は設定画のデータをそのまま使う */
export class Walker {
  rig: Rig; pos = new Vector3(); yaw = Math.PI; v = 0; t = Math.random() * 9; ph = 0; act: Pose | null = null; rate = 14; sh = new Mesh(flat, shadow); ready: Promise<void>; spin = 0; lift = 0; tilt = 0; /** 戦っていない時の、力をぬいた立ち姿 */ easy = false; /** 立ち姿に重ねる芝居 */ ges: Pose | null = null; private ez = 0; private k = 0
  constructor(public id: string, public four = false, public size = four ? 0.62 : 1, private style: 'wave' | 'sword' | 'spiral' = 'wave') { this.rig = new Rig(new BufferGeometry(), { scale: size }); this.rig.four = four; this.rig.wear(null); this.rig.mesh.material.uniforms.uFur.value = four ? 1 : 0; this.ready = loadPerson(id).then((h) => { this.rig.wear(h); this.rig.mesh.material.uniforms.uFur.value = four ? 1 : 0 }); this.sh.scale.set(four ? 0.95 : 1.15, 1, four ? 0.95 : 1.05); this.sh.renderOrder = 1 }
  see(on: boolean) { this.rig.mesh.visible = this.sh.visible = on }
  get moves() { return moves(this.id, this.style) }
  private rest(dt: number): Pose { const i = this.moves.idle(this.t); this.ez += ((this.easy && ['yuki', 'neo', 'cosmos'].includes(this.id) ? 1 : 0) - this.ez) * (1 - Math.exp(-6 * dt)); if (this.ez < 0.01) return i; const b = Math.sin(this.t * 1.3), q = Math.sin(this.t * 0.43); return mix(i, { legL: [-4, 0, 3], shinL: [6, 0, 0], legR: [4, 0, -4], shinR: [4, 0, 0], spine: [b, -3 + q * 2, 0], head: [-2 - b, 5 + q * 9, q * 2], armR: [-5 + b * 2, 0, -7], foreR: [-16, 0, 0], armL: [-6 + b, 0, 7], foreL: [-19, 0, 0], hair: [b * 3, 0, 0], skirt: [b * 2, 0, 0], y: -0.004 }, this.ez) }
  step(dt: number, sit = false) {
    this.t += dt; const B = this.rig.binds, r = this.rig, s = this.v / this.size; this.k += ((s > 0.25 ? 1 : 0) - this.k) * (1 - Math.exp(-12 * dt)); let p: Pose
    if (this.four) { const S = this.id === 'cat' ? CAT : DOG, soft = this.id === 'cat' ? 1 : 0; this.ph += cadence4(s, soft) * 6.2832 * dt; p = this.act ?? (sit && this.k < 0.1 ? seat(B, S.sit(this.t)) : mix(S.stand(this.t), gait4(B, this.ph, s, soft), this.k)) }
    else { const G = STYLE[this.id] ?? STYLE.yuki; this.ph += cadence(s, G) * 6.2832 * dt; p = this.act ? ground(B, this.act, G.robe) : mix(ground(B, this.ges ? { ...this.rest(dt), ...this.ges } : this.rest(dt), G.robe), gait(B, this.ph, s, G), this.k) }
    r.pose(p, this.act ? 26 : this.rate, dt, 14 + 400 * this.k); r.root.position.copy(this.pos); r.root.position.y += this.lift; r.root.rotation.order = 'YXZ'; r.root.rotation.set(this.tilt, this.yaw + this.spin, 0); r.sync(1); this.sh.position.set(this.pos.x, this.pos.y + 0.035, this.pos.z)
  }
}
export { sample }
