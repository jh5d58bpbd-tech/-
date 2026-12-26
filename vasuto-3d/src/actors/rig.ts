import { Matrix4, Mesh, Object3D, Vector3 } from 'three'
import type { BufferGeometry, Color, PerspectiveCamera, ShaderMaterial } from 'three'
import { BONES, U, neon } from '../world/material'
import { pickLod } from './scan'
import type { Scan } from './scan'
import type { Hull } from './people'

/** 骨の番号。造形（Sculpt の b）と動き（poses）の両方がこの番号を使う */
export const B = { hips: 0, spine: 1, head: 2, armL: 3, foreL: 4, handL: 5, armR: 6, foreR: 7, handR: 8, legL: 9, shinL: 10, footL: 11, legR: 12, shinR: 13, footR: 14, blade: 15, skirt: 16, hair: 17, saya: 18 } as const
export type BoneName = keyof typeof B
export const NAMES = Object.keys(B) as BoneName[]
type V = [number, number, number]
const HUMAN: Record<BoneName, V> = { hips: [0, 0.95, 0], spine: [0, 1.12, 0], head: [0, 1.5, 0], armL: [0.2, 1.41, 0], foreL: [0.23, 1.14, 0], handL: [0.24, 0.89, 0], armR: [-0.2, 1.41, 0], foreR: [-0.23, 1.14, 0], handR: [-0.24, 0.89, 0], legL: [0.1, 0.92, 0], shinL: [0.11, 0.5, 0], footL: [0.11, 0.1, 0], legR: [-0.1, 0.92, 0], shinR: [-0.11, 0.5, 0], footR: [-0.11, 0.1, 0], blade: [-0.24, 0.87, 0.03], skirt: [0, 1, -0.08], hair: [0, 1.68, -0.1], saya: [0.15, 0.98, 0] }
const PARENT: Record<BoneName, BoneName | null> = { hips: null, spine: 'hips', head: 'spine', armL: 'spine', foreL: 'armL', handL: 'foreL', armR: 'spine', foreR: 'armR', handR: 'foreR', legL: 'hips', shinL: 'legL', footL: 'shinL', legR: 'hips', shinR: 'legR', footR: 'shinR', blade: 'handR', skirt: 'hips', hair: 'head', saya: 'hips' }

export type Pose = Partial<Record<BoneName, V>> & { y?: number; z?: number }
/** 骨組みと見た目。造形を差し替えるときは geometry だけ替えればよい */
export class Rig {
  private bind: Record<BoneName, V>; root = new Object3D(); bones: Object3D[] = []; mesh: Mesh<BufferGeometry, ShaderMaterial>
  private inv: Matrix4[] = []; private cur = new Float32Array(BONES * 3); private old = new Float32Array(BONES * 3); private off = [0, 0]; private was = [0, 0]
  constructor(geo: BufferGeometry, public_: { scale?: number; glow?: number; tint?: Color; bind?: Record<BoneName, V>; thread?: boolean } = {}) {
    const BIND = (this.bind = public_.bind ?? HUMAN)
    NAMES.forEach((n, i) => {
      const o = new Object3D(), par = PARENT[n], b = BIND[n], q = par ? BIND[par] : [0, 0, 0]
      o.position.set(b[0] - q[0], b[1] - q[1], b[2] - q[2]); o.rotation.order = 'YXZ'; (par ? this.bones[B[par]] : this.root).add(o); this.bones[i] = o; this.inv[i] = new Matrix4().makeTranslation(-b[0], -b[1], -b[2])
    })
    this.root.scale.setScalar(public_.scale ?? 1)
    this.mesh = new Mesh(geo, neon({ hero: true, thread: public_.thread, glow: public_.glow, tint: public_.tint })); this.mesh.frustumCulled = false; this.mesh.layers.enable(1)
  }
  private plain: ShaderMaterial | null = null; private fine: ShaderMaterial | null = null; private flat: ShaderMaterial | null = null
  /** 人物の体に着替える。ユキは 3Dデータ、ほかの人は設定画から起こした体。まだ読めていなければ隠す。光や被弾の値は同じものを使い続ける */
  wear(s: Scan | null, h: Hull | null, px: () => number) {
    const b = s?.bind ?? h?.bind ?? this.bind; this.plain ??= this.mesh.material; const u0 = this.plain.uniforms; if (s && !this.fine) { this.fine = neon({ hero: true, scan: true }); this.fine.uniforms = u0 } if (h && !this.flat) { this.flat = neon({ hero: true, hull: true }); this.flat.uniforms = u0 }
    this.mesh.visible = !!(s || h); if (h) { this.mesh.geometry = h.geo; u0.uTexC.value = h.color; u0.uPx.value.copy(h.px) } if (s) this.mesh.geometry = s.geo
    this.mesh.material = s ? this.fine! : h ? this.flat! : this.plain; if (s) { const u = this.plain.uniforms; u.uTexC.value = s.color; u.uTexN.value = s.normal; u.uTexR.value = s.orm }
    this.mesh.onBeforeRender = s ? (_r, _s, cam) => { pickLod(cam as PerspectiveCamera, this.root.position, 1.72 * this.root.scale.x, px(), U.uMir.value > 0.5) } : () => {}
    if (this.bind !== b) { this.bind = b; NAMES.forEach((n, i) => { const par = PARENT[n], q = par ? b[par] : [0, 0, 0], v = b[n]; this.bones[i].position.set(v[0] - q[0], v[1] - q[1], v[2] - q[2]); this.inv[i].makeTranslation(-v[0], -v[1], -v[2]) }) }
  }
  pose(p: Pose, rate: number, dt: number) {
    const k = 1 - Math.exp(-rate * dt), D = Math.PI / 180
    NAMES.forEach((n, i) => { const v = p[n]; for (let a = 0; a < 3; a++) { const j = i * 3 + a; this.old[j] = this.cur[j]; this.cur[j] += ((v ? v[a] : 0) * D - this.cur[j]) * k } })
    this.was[0] = this.off[0]; this.was[1] = this.off[1]
    this.off[0] += ((p.y ?? 0) - this.off[0]) * k; this.off[1] += ((p.z ?? 0) - this.off[1]) * k
  }
  /** 計算は毎秒60回。画面に出すときは、前後の姿勢のあいだを k でつなぐ */
  sync(k = 1) { const c = this.cur, o = this.old, m = (i: number) => o[i] + (c[i] - o[i]) * k; for (let i = 0; i < BONES; i++) this.bones[i].rotation.set(m(i * 3), m(i * 3 + 1), m(i * 3 + 2)); this.bones[0].position.set(0, this.bind.hips[1] + this.was[0] + (this.off[0] - this.was[0]) * k, this.bind.hips[2] + this.was[1] + (this.off[1] - this.was[1]) * k); this.root.updateMatrixWorld(true); const u = this.mesh.material.uniforms.uBones.value as Matrix4[]; this.bones.forEach((b, i) => u[i].multiplyMatrices(b.matrixWorld, this.inv[i])) }
  /** 骨から見た点を世界の位置で返す */
  point(n: BoneName, x: number, y: number, z: number, out: Vector3) { return out.set(x, y, z).applyMatrix4(this.bones[B[n]].matrixWorld) }
}
