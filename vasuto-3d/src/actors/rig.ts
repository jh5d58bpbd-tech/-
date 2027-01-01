import { Matrix4, Mesh, Object3D, Vector3 } from 'three'
import type { BufferGeometry, Color, ShaderMaterial } from 'three'
import { BONES, neon } from '../world/material'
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
  private plain: ShaderMaterial | null = null; private flat: ShaderMaterial | null = null; private wrap: ShaderMaterial | null = null
  /** 人物の体に着替える。まだ読めていなければ隠す。光や被弾の値は同じものを使い続ける */
  wear(h: Hull | null) {
    this.mesh.visible = !!h; if (!h) return
    const b = h.bind; this.splay = h.splay; this.turn = h.turn; this.plain ??= this.mesh.material; const u = this.plain.uniforms; const mat = h.map ? (this.wrap ??= neon({ hero: true, hull: true, map: true })) : (this.flat ??= neon({ hero: true, hull: true })); mat.uniforms = u
    this.mesh.geometry = h.geo; [u.uEyeL, u.uEyeR].forEach((o, i) => { const e = h.eyes[i], a = h.at?.[i]; if (a) o.value.set(a[0], a[1], a[2], h.er ?? 0.0215); else if (e) o.value.set(e[0] / 512, e[1] / 1024, e[2] / 512, (e[2] * 0.68) / 1024); else o.value.set(0, 0, 0, 0) }); u.uLidL.value.fromArray(h.lid?.[0] ?? [0.74, 0.46, 0.38, 0]); u.uLidR.value.fromArray(h.lid?.[1] ?? [0.9, 0.65, 0.55, 0.5]); u.uTexC.value = h.color; u.uKami.value = h.kami ?? null; u.uKiri.value = h.kiri ? 1 : 0; { const t = h.kami?.image as { width: number; height: number } | undefined; u.uNana.value = t && t.height > t.width ? 1 : 0 } { const m = h.mouth; u.uMouth.value.set(m?.[0] ?? 0, m?.[1] ?? 0, m?.[2] ?? 0, m?.[3] ?? 0); u.uTalk.value.set(0, m?.[4] ?? 0) } u.uPx.value.copy(h.px); this.mesh.material = mat
    if (this.bind !== b) { this.bind = b; NAMES.forEach((n, i) => { const par = PARENT[n], q = par ? b[par] : [0, 0, 0], v = b[n]; this.bones[i].position.set(v[0] - q[0], v[1] - q[1], v[2] - q[2]); this.inv[i].makeTranslation(-v[0], -v[1], -v[2]) }) }
  }
  /** 設定画で足を開いて立つ人は、動くときその分だけ閉じる。絵と見くらべる姿勢では 0 のまま */
  private splay = 0; private turn = 0; asDrawn = false
  /** 四本足なら、腕も足として扱う */
  four = false
  private lid = 2; private eye = [0, 0, 0, 0, 1]; private kuchi = [0, 0, 0]
  /** 見たい向き。x は左右、y は上下（-1 から 1）。null なら、ときどき、ふっと別の所を見る */
  look: [number, number] | null = null; /** あと何秒、話しているか */ talk = 0
  /** 視線は、すぐに切りかえず、少し遅れて滑らかに追う（一次遅れ） */
  private gaze(dt: number) { const e = this.eye, L = this.look, c = (v: number) => Math.max(-1, Math.min(1, v)); e[4] -= dt; if (e[4] < 0) { e[4] = 0.9 + Math.random() * 2.6; const w = L ? 0.22 : 1; e[2] = Math.random() < 0.45 ? 0 : (Math.random() - 0.5) * 1.5 * w; e[3] = Math.random() < 0.6 ? 0 : (Math.random() - 0.6) * 0.8 * w } const k = 1 - Math.exp(-9 * dt); e[0] += (c(e[2] + (L ? L[0] : 0)) - e[0]) * k; e[1] += (c(e[3] + (L ? L[1] : 0)) - e[1]) * k; this.mesh.material.uniforms.uGaze.value.set(e[0], e[1]) }
  /** まばたき。間隔は指数分布で、二秒から六秒。同じ間では繰り返さない。ときどき二度つづけて */
  private blink(dt: number) { this.lid -= dt; const t = -this.lid; this.mesh.material.uniforms.uBlink.value = t < 0 ? 0 : t < 0.07 ? t / 0.07 : t < 0.11 ? 1 : Math.max(0, 1 - (t - 0.11) / 0.13); if (t > 0.24) this.lid = Math.random() < 0.12 ? 0.12 : 2 - 1.8 * Math.log(1 - Math.random() * 0.8916) }
  /** 口。話している間だけ、大きさと長さを変えながら開き、間に閉じる時を残す。開け閉めは、少し遅れて追う */
  private mouth(dt: number) { const m = this.kuchi; if (this.talk > 0) { this.talk -= dt; m[2] -= dt; if (m[2] < 0) { const shut = m[1] > 0 && Math.random() < 0.34; m[1] = shut ? 0 : 0.25 + Math.random() * 0.75; m[2] = shut ? 0.1 + Math.random() * 0.16 : 0.08 + Math.random() * 0.1 } } else m[1] = m[2] = 0; m[0] += (m[1] - m[0]) * (1 - Math.exp(-19 * dt)); this.mesh.material.uniforms.uTalk.value.x = m[0] < 0.02 ? 0 : m[0] }
  get binds() { return this.bind }
  /** step は足と腰の高さだけの追いつく速さ。歩いている間は遅らせない */
  pose(p: Pose, rate: number, dt: number, step = rate) {
    this.blink(dt); this.gaze(dt); this.mouth(dt)
    const k0 = 1 - Math.exp(-rate * dt), k1 = 1 - Math.exp(-step * dt), D = Math.PI / 180
    NAMES.forEach((n, i) => { const v = p[n], k = (i >= 9 && i <= 14) || (this.four && i >= 3 && i <= 8) ? k1 : k0; for (let a = 0; a < 3; a++) { const j = i * 3 + a; this.old[j] = this.cur[j]; this.cur[j] += ((v ? v[a] : 0) * D - this.cur[j]) * k } })
    this.was[0] = this.off[0]; this.was[1] = this.off[1]
    { const u = this.mesh.material.uniforms.uDroop, h = (this.cur[B.hair * 3] + this.cur[B.spine * 3] + this.cur[B.head * 3]) * 1; u.value += (Math.max(0, Math.min(1, h * 0.9)) * 0.42 - u.value) * Math.min(1, dt * 7) }
    this.off[0] += ((p.y ?? 0) - this.off[0]) * k1; this.off[1] += ((p.z ?? 0) - this.off[1]) * k0
  }
  /** 計算は毎秒60回。画面に出すときは、前後の姿勢のあいだを k でつなぐ */
  sync(k = 1) { const c = this.cur, o = this.old, m = (i: number) => o[i] + (c[i] - o[i]) * k; for (let i = 0; i < BONES; i++) this.bones[i].rotation.set(m(i * 3), m(i * 3 + 1), m(i * 3 + 2)); if (this.splay && !this.asDrawn) { const s = this.splay; this.bones[B.legL].rotation.z -= s; this.bones[B.legR].rotation.z += s; this.bones[B.footL].rotation.z += s; this.bones[B.footR].rotation.z -= s } if (this.turn && this.asDrawn) this.bones[B.head].rotation.y += this.turn; this.bones[0].position.set(0, this.bind.hips[1] + this.was[0] + (this.off[0] - this.was[0]) * k, this.bind.hips[2] + this.was[1] + (this.off[1] - this.was[1]) * k); this.root.updateMatrixWorld(true); const u = this.mesh.material.uniforms.uBones.value as Matrix4[]; this.bones.forEach((b, i) => u[i].multiplyMatrices(b.matrixWorld, this.inv[i])) }
  /** 骨から見た点を世界の位置で返す */
  point(n: BoneName, x: number, y: number, z: number, out: Vector3) { return out.set(x, y, z).applyMatrix4(this.bones[B[n]].matrixWorld) }
}
