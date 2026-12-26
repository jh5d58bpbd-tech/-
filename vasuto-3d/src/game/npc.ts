import { BufferGeometry, Vector3 } from 'three'
import type { Scene } from 'three'
import { loadPerson, person } from '../actors/people'
import { Rig } from '../actors/rig'
import type { Pose } from '../actors/rig'
import { CAST } from './cast'
import { turn } from './player'

/** 話を聞くときの、力を抜いた立ち姿 */
export const quiet = (t: number): Pose => { const b = Math.sin(t * 1.5); return { spine: [1 + b * 0.8, 0, 0], head: [3 - b * 0.8, 0, 0], armL: [3 + b, 0, 7], foreL: [-13, 0, 0], armR: [2 + b, 0, -7], foreR: [-11, 0, 0], legL: [0, 0, 2], legR: [0, 0, -2.5], hair: [b * 2, b * 2, 0], y: b * 0.004 } }
/** 精神世界の奥で待つ人。話を聞き、怨霊が出たら脇へ退く */
export class Npc {
  rig = new Rig(new BufferGeometry()); view = new Vector3(); yaw = 0; on = false; private want = 0; private clock = 0; private id = ''; private bare = false
  constructor(scene: Scene) { scene.add(this.rig.mesh); this.rig.mesh.visible = false }
  /** shade なら、顔の見えない影で立つ */
  show(id: string, at: Vector3, shade: boolean) {
    const c = CAST.find((o) => o.id === id)!; this.id = id; this.on = true; this.bare = false; this.rig.root.scale.setScalar(c.scale); const u = this.rig.mesh.material.uniforms, wear = () => { if (this.id !== id || !this.on) return; this.rig.wear(person(id)); this.rig.mesh.material.uniforms.uSil.value = shade ? 1 : 0 }
    u.uSil.value = shade ? 1 : 0; this.place(at, 0); if (person(id)) wear(); else { this.rig.mesh.visible = false; void loadPerson(id).then(wear, () => {}) }
  }
  /** 影が、ゆっくり人の姿に戻る */
  unveil() { this.bare = true }
  hide() { this.on = false; this.rig.mesh.visible = false }
  place(at: Vector3, yaw: number) { this.view.copy(at); this.yaw = this.want = yaw }
  face(p: Vector3) { this.want = Math.atan2(p.x - this.view.x, p.z - this.view.z) }
  step(dt: number) { if (!this.on) return; this.clock += dt; if (this.bare) { const u = this.rig.mesh.material.uniforms.uSil; u.value = Math.max(0, u.value - dt / 1.6) } this.yaw = turn(this.yaw, this.want, 1 - Math.exp(-5 * dt)); this.rig.pose(quiet(this.clock), 8, dt) }
  sync(k: number) { if (!this.on) return; const r = this.rig.root; r.position.copy(this.view); r.rotation.y = this.yaw; this.rig.sync(k) }
}
