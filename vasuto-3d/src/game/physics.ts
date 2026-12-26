import RAPIER from '@dimforge/rapier3d-compat'
import type { Vector3 } from 'three'

const STATIC = 1, CHAR = 2, DEBRIS = 4
const groups = (member: number, filter: number) => (member << 16) | filter
export type Mover = { body: RAPIER.RigidBody; col: RAPIER.Collider; ctl: RAPIER.KinematicCharacterController }

/** Rapier の窓口。地形・人物の移動・破片・カメラの当たりをここに集める */
export class Physics {
  world!: RAPIER.World
  static async create() { await RAPIER.init(); const p = new Physics(); p.world = new RAPIER.World({ x: 0, y: -18, z: 0 }); return p }
  box(x: number, y: number, z: number, hx: number, hy: number, hz: number, ry: number, rz = 0) { const d = RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setRotation({ x: Math.sin(ry / 2) * 0, y: Math.sin(ry / 2) * Math.cos(rz / 2), z: Math.cos(ry / 2) * Math.sin(rz / 2), w: Math.cos(ry / 2) * Math.cos(rz / 2) }).setCollisionGroups(groups(STATIC, CHAR | DEBRIS)); return this.world.createCollider(d) }
  cylinder(x: number, y: number, z: number, r: number, h: number) { return this.world.createCollider(RAPIER.ColliderDesc.cylinder(h / 2, r).setTranslation(x, y, z).setCollisionGroups(groups(STATIC, CHAR | DEBRIS))) }
  /** 反り橋の踏み面を、短い板の連なりで近似する */
  arch(cx: number, cz: number, half: number, rise: number, w: number) { const n = 12; for (let i = 0; i < n; i++) { const a = (i / n) * 2 - 1, b = ((i + 1) / n) * 2 - 1, ya = rise * (1 - a * a), yb = rise * (1 - b * b), dx = (b - a) * half; this.box(cx + ((a + b) / 2) * half, (ya + yb) / 2 - 0.15, cz, Math.hypot(dx, yb - ya) / 2 + 0.03, 0.15, w, 0, Math.atan2(yb - ya, dx)) } for (const s of [-1, 1]) this.box(cx, 1.6, cz + s * (w + 0.05), half - 2, 1.6, 0.08, 0) }
  mover(p: Vector3, r: number, half: number): Mover {
    const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(p.x, p.y + half + r, p.z)), col = this.world.createCollider(RAPIER.ColliderDesc.capsule(half, r).setCollisionGroups(groups(CHAR, STATIC | CHAR | DEBRIS)), body)
    const ctl = this.world.createCharacterController(0.02); ctl.enableAutostep(0.42, 0.15, false); ctl.enableSnapToGround(0.45); ctl.setMaxSlopeClimbAngle(0.9); ctl.setApplyImpulsesToDynamicBodies(true); return { body, col, ctl }
  }
  /** 地形にだけ触れ、人や敵とは重なれるようにする */
  phantom(m: Mover) { m.col.setCollisionGroups(groups(8, STATIC)) }
  move(m: Mover, x: number, y: number, z: number, ghost = false) { m.ctl.computeColliderMovement(m.col, { x, y, z }, undefined, groups(CHAR, ghost ? STATIC : STATIC | CHAR)); const d = m.ctl.computedMovement(), p = m.body.translation(); m.body.setNextKinematicTranslation({ x: p.x + d.x, y: p.y + d.y, z: p.z + d.z }); return m.ctl.computedGrounded() }
  /** 角や柱に引っかかったとき、すぐ横があいていれば、そちらへ回りこむ向きを返す。平らな壁では動かない */
  round(p: Vector3, x: number, z: number, l: number) {
    const o = { x: p.x, y: p.y + 0.95, z: p.z }, dx = x / l, dz = z / l, hit = (a: { x: number; y: number; z: number }, vx: number, vz: number, len: number) => this.world.castShape(a, { x: 0, y: 0, z: 0, w: 1 }, { x: vx, y: 0, z: vz }, new RAPIER.Ball(0.29), 0, len, true, undefined, groups(CHAR, STATIC))
    if (!hit(o, dx, dz, 0.3)) return 0
    for (const w of [0.4, 0.8]) for (const s of [1, -1]) { const sx = dz * s, sz = -dx * s; if (hit(o, sx, sz, w)) continue; if (!hit({ x: o.x + sx * w, y: o.y, z: o.z + sz * w }, dx, dz, 0.95)) return s }
    return 0
  }
  /** 視線の途中に壁があるか。あれば距離を返す */
  sweep(from: Vector3, dir: Vector3, len: number, r: number) { const h = this.world.castShape(from, { x: 0, y: 0, z: 0, w: 1 }, dir, new RAPIER.Ball(r), 0, len, true, undefined, groups(CHAR, STATIC)); return h ? h.time_of_impact : len }
  shard(r: number) { const b = this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(0, -90, 0).setAngularDamping(0.6)); this.world.createCollider(RAPIER.ColliderDesc.cuboid(r, r * 0.4, r).setRestitution(0.35).setCollisionGroups(groups(DEBRIS, STATIC)), b); b.setEnabled(false); return b }
}
