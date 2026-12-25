// ゲームの形と動きを、ほかの道具で開ける GLB にする。node tools/export/run.cjs から使う
import { AnimationClip, Bone, BufferGeometry, Euler, Float32BufferAttribute, MeshStandardMaterial, Quaternion, QuaternionKeyframeTrack, SkinnedMesh, Skeleton, SRGBColorSpace, Uint16BufferAttribute, VectorKeyframeTrack, Group } from 'three'
import type { CanvasTexture } from 'three'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
import { cosmos, cosmosTexture } from '../../src/actors/cosmos'
import { SPIRAL, sample } from '../../src/actors/poses'
import type { Clip } from '../../src/actors/poses'
import { NAMES, Rig } from '../../src/actors/rig'
import type { Pose } from '../../src/actors/rig'

const src = cosmos(), idx = src.index!.array, emi = src.getAttribute('aE'), ab = src.getAttribute('aB'), col = src.getAttribute('aC'), n = emi.count
const root = new Group(); root.name = 'Cosmos'
// 骨組みはゲームと同じ位置を使う
const rig = new Rig(new BufferGeometry()); rig.root.updateMatrixWorld(true)
const bones = NAMES.map((name, i) => { const b = new Bone(); b.name = name; b.position.copy(rig.bones[i].position); return b })
rig.bones.forEach((o, i) => { const p = rig.bones.indexOf(o.parent!); (p < 0 ? root : bones[p]).add(bones[i]) }); bones[0].position.set(0, 0.95, 0); root.updateMatrixWorld(true)
const skeleton = new Skeleton(bones), tex = cosmosTexture() as CanvasTexture; tex.colorSpace = SRGBColorSpace
const make = (name: string, painted: boolean) => {
  const map = new Map<number, number>(), order: number[] = [], out: number[] = []
  for (let i = 0; i < idx.length; i++) { const v = idx[i], p = Math.abs(emi.getW(v) - 7) < 0.5; if (p !== painted) continue; let m = map.get(v); if (m === undefined) { map.set(v, (m = order.length)); order.push(v) } out.push(m) }
  const g = new BufferGeometry(), pick = (a: string, k: number, f: (v: number, c: number) => number) => g.setAttribute(a, new Float32BufferAttribute(order.flatMap((v) => Array.from({ length: k }, (_, c) => f(v, c))), k))
  const P = src.getAttribute('position'), N = src.getAttribute('normal'), T = src.getAttribute('uv')
  pick('position', 3, (v, c) => P.getComponent(v, c)); pick('normal', 3, (v, c) => N.getComponent(v, c)); if (painted) pick('uv', 2, (v, c) => T.getComponent(v, c)); else pick('color', 3, (v, c) => Math.min(1, col.getComponent(v, c)))
  g.setAttribute('skinIndex', new Uint16BufferAttribute(order.flatMap((v) => [ab.getX(v), ab.getY(v), 0, 0]), 4)); pick('skinWeight', 4, (v, c) => (c === 0 ? 1 - ab.getZ(v) : c === 1 ? ab.getZ(v) : 0)); g.setIndex(out)
  const m = new SkinnedMesh(g, new MeshStandardMaterial({ name, roughness: 0.62, metalness: 0, ...(painted ? { map: tex } : { vertexColors: true }), side: painted ? 2 : 0 })); m.name = name; root.add(m); m.bind(skeleton); return out.length / 3
}
const tris = make('Cosmos_Painted', true) + make('Cosmos_Solid', false)
/** ゲームで足している、編み込みと帯の揺れも焼きこむ */
const bake = (name: string, len: number, f: (t: number) => Pose, sway = 0) => {
  const N = Math.round(len * 30), ts = Array.from({ length: N + 1 }, (_, i) => (i / N) * len), D = Math.PI / 180, q = new Quaternion(), e = new Euler(0, 0, 0, 'YXZ'), P = ts.map((t) => { const p = f(t), a = (t / len) * Math.PI * 2, h = p.hair ?? [0, 0, 0]; p.hair = [h[0] * 0.7 + sway * 4 * Math.sin(a), h[1] + sway * 5 * Math.sin(a + 1), sway * 2 * Math.cos(a)]; p.saya = [sway * 8 * Math.sin(a + 2), 0, sway * 4 * Math.cos(a)]; return p })
  return new AnimationClip(name, len, [...NAMES.map((b) => new QuaternionKeyframeTrack(`${b}.quaternion`, ts, P.flatMap((p) => { const v = p[b] ?? [0, 0, 0]; e.set(v[0] * D, v[1] * D, v[2] * D); return q.setFromEuler(e).toArray() }))), new VectorKeyframeTrack('hips.position', ts, P.flatMap((p) => [0, 0.95 + (p.y ?? 0), p.z ?? 0]))])
}
const clip = (name: string, c: Clip) => bake(name, c.len, (t) => sample(c, t)), TAU = Math.PI * 2
const clips = [bake('Idle', TAU / 1.5, SPIRAL.idle, 0.6), bake('Walk', 1.1, (t) => SPIRAL.run((t / 1.1) * TAU, 0.42), 0.8), bake('Run', 0.66, (t) => SPIRAL.run((t / 0.66) * TAU, 1), 1), clip('Attack1', SPIRAL.slash[0]), clip('Attack2', SPIRAL.slash[1]), clip('Attack3', SPIRAL.slash[2]), bake('Listen', TAU / 2.6, (t) => SPIRAL.listen(t, 1), 0.8), bake('Guard', TAU / 3, (t) => SPIRAL.guard(t, 0), 0.6), clip('Dodge', SPIRAL.dodge as Clip), clip('Special', SPIRAL.kagura), clip('Hurt', SPIRAL.hurt as Clip), clip('Fall', SPIRAL.fall as Clip)]
const data = (await new GLTFExporter().parseAsync(root, { binary: true, animations: clips, onlyVisible: false })) as ArrayBuffer
const u = new Uint8Array(data); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768))
Object.assign(window, { done: { tris, verts: n, clips: clips.map((c) => c.name), glb: btoa(s) } })
