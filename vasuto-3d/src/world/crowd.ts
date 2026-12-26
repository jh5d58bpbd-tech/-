import { BufferGeometry, DynamicDrawUsage, Frustum, InstancedBufferAttribute, InstancedMesh, Matrix4, Sphere, Vector3 } from 'three'
import type { BufferAttribute, Group, ShaderMaterial } from 'three'

export type Item = [Matrix4, number[]]
/** 同じ形の物の集まり。近い物は細かい形、遠い物は粗い形へ振り分け、見えない物は描かない */
export class Crowd {
  near: InstancedMesh; far: InstancedMesh; mir: InstancedMesh; private ball: Sphere[]; private mode: Uint8Array; private sig: number[][] = [[-1], [-1], [-1]]; private s = new Sphere()
  constructor(group: Group, private items: Item[], hi: BufferGeometry, lo: BufferGeometry, mat: ShaderMaterial) {
    const make = (src: BufferGeometry, layer: number) => { const g = new BufferGeometry(); for (const n of Object.keys(src.attributes)) g.setAttribute(n, src.getAttribute(n) as BufferAttribute); g.setIndex(src.index); g.setAttribute('aI', new InstancedBufferAttribute(new Float32Array(items.length * 4), 4).setUsage(DynamicDrawUsage)); const e = new InstancedMesh(g, mat, items.length); e.instanceMatrix.setUsage(DynamicDrawUsage); e.frustumCulled = false; e.layers.set(layer); e.matrixAutoUpdate = false; e.count = 0; e.visible = false; group.add(e); return e }
    this.near = make(hi, 0); this.far = make(lo, 0); this.near.renderOrder = 1; this.far.renderOrder = 3; this.mir = make(lo, 1); hi.computeBoundingSphere()
    this.ball = items.map(([m]) => hi.boundingSphere!.clone().applyMatrix4(m)); this.mode = new Uint8Array(items.length)
  }
  private pack(k: number, m: InstancedMesh, list: number[]) { const o = this.sig[k]; if (o.length === list.length && o.every((v, i) => v === list[i])) return; this.sig[k] = list; const a = m.geometry.getAttribute('aI') as InstancedBufferAttribute; list.forEach((i, j) => { m.setMatrixAt(j, this.items[i][0]); a.set(this.items[i][1], j * 4) }); m.count = list.length; m.visible = list.length > 0; m.instanceMatrix.needsUpdate = a.needsUpdate = true }
  update(eye: Vector3, f: Frustum, lod: number, mirror: boolean) {
    const N: number[] = [], F: number[] = [], M: number[] = []
    this.ball.forEach((b, i) => {
      const d = Math.hypot(b.center.x - eye.x, b.center.z - eye.z), edge = Math.max(0, d - b.radius * 0.6), up = f.intersectsSphere(b); this.s.copy(b); this.s.center.y *= -1; if (mirror && edge < 60 && f.intersectsSphere(this.s)) M.push(i); if (!up) return
      // 境目で行ったり来たりしないよう、戻るときは少し余裕を持たせる
      this.mode[i] = edge < lod * (this.mode[i] ? 1.12 : 1) ? 1 : 0; (this.mode[i] ? N : F).push(i)
    })
    this.pack(0, this.near, N); this.pack(1, this.far, F); this.pack(2, this.mir, M)
  }
}
