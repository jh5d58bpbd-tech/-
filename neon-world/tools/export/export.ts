// ゲームの形と動きを、ほかの道具で開ける GLB にする。node tools/export/run.cjs から使う（?id=人物&lod=0〜2。lod はユキだけ）
import { AnimationClip, Bone, BufferGeometry, Euler, Float32BufferAttribute, MeshStandardMaterial, Quaternion, QuaternionKeyframeTrack, SkinnedMesh, Skeleton, SRGBColorSpace, NoColorSpace, CanvasTexture, Uint16BufferAttribute, VectorKeyframeTrack, Group } from 'three'
import type { MeshStandardMaterialParameters, Texture } from 'three'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
import { moves, sample } from '../../src/actors/moves'
import type { Clip } from '../../src/actors/poses'
import { NAMES, Rig } from '../../src/actors/rig'
import type { Pose } from '../../src/actors/rig'
import { loadScan } from '../../src/actors/scan'
import { CAST, dress } from '../../src/game/cast'

const ask = new URLSearchParams(location.search), who = CAST.find((c) => c.id === ask.get('id')) ?? CAST[0], lod = Number(ask.get('lod') ?? 0)
if (who.id === 'yuki') await loadScan()
const { g: src, t: face, scan } = dress(who), S = moves(who.id, who.style), idx = src.index!.array, ab = src.getAttribute('aB'), n = src.getAttribute('position').count
const root = new Group(); root.name = who.id
// 骨組みはゲームと同じ位置を使う
const rig = new Rig(new BufferGeometry()); rig.wear(scan, () => 0); rig.root.updateMatrixWorld(true)
const bones = NAMES.map((name, i) => { const b = new Bone(); b.name = name; b.position.copy(rig.bones[i].position); return b }), hip = scan ? scan.bind.hips : [0, 0.95, 0]
rig.bones.forEach((o, i) => { const p = rig.bones.indexOf(o.parent!); (p < 0 ? root : bones[p]).add(bones[i]) }); bones[0].position.set(hip[0], hip[1], hip[2]); root.updateMatrixWorld(true)
const skeleton = new Skeleton(bones), P = src.getAttribute('position'), N = src.getAttribute('normal'), T = src.getAttribute('uv')
/** 選んだ面だけを、使う点だけ持つ部品にする */
const part = (name: string, tri: ArrayLike<number>, mat: MeshStandardMaterialParameters, uv: boolean, tint: boolean) => {
  const map = new Map<number, number>(), order: number[] = [], out: number[] = []
  for (let i = 0; i < tri.length; i++) { const v = tri[i]; let m = map.get(v); if (m === undefined) { map.set(v, (m = order.length)); order.push(v) } out.push(m) }
  const g = new BufferGeometry(), pick = (a: string, k: number, f: (v: number, c: number) => number) => g.setAttribute(a, new Float32BufferAttribute(order.flatMap((v) => Array.from({ length: k }, (_, c) => f(v, c))), k)), col = src.getAttribute('aC')
  pick('position', 3, (v, c) => P.getComponent(v, c)); pick('normal', 3, (v, c) => N.getComponent(v, c)); if (uv) pick('uv', 2, (v, c) => T.getComponent(v, c)); if (tint) pick('color', 3, (v, c) => Math.min(1, col.getComponent(v, c)))
  g.setAttribute('skinIndex', new Uint16BufferAttribute(order.flatMap((v) => [ab.getX(v), ab.getY(v), 0, 0]), 4)); pick('skinWeight', 4, (v, c) => (c === 0 ? 1 - ab.getZ(v) : c === 1 ? ab.getZ(v) : 0)); g.setIndex(out)
  const m = new SkinnedMesh(g, new MeshStandardMaterial({ name, metalness: 0, roughness: 0.62, ...mat })); m.name = name; root.add(m); m.bind(skeleton); return out.length / 3
}
/** GLB の決まりに合わせた絵。orm の青は金属の意味になるので、消しておく */
const image = (t: Texture, srgb: boolean, orm = false) => { const m = t.image as HTMLImageElement, c = document.createElement('canvas'); c.width = m.width; c.height = m.height; const g = c.getContext('2d')!; g.drawImage(m, 0, 0); if (orm) { g.globalCompositeOperation = 'multiply'; g.fillStyle = '#ffff00'; g.fillRect(0, 0, c.width, c.height) } const o = new CanvasTexture(c); o.flipY = false; o.colorSpace = srgb ? SRGBColorSpace : NoColorSpace; if (!ask.has('png')) o.userData.mimeType = 'image/webp'; return o }
let tris = 0
if (scan) { const from = scan.lod.slice(0, lod).reduce((a, b) => a + b, 0), orm = image(scan.orm, false, true); tris = part(`${who.id}_LOD${lod}`, idx.slice(from, from + scan.lod[lod]), { map: image(scan.color, true), normalMap: image(scan.normal, false), aoMap: orm, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1, side: 2 }, true, false) }
else { const emi = src.getAttribute('aE'), a: number[] = [], b: number[] = []; for (let i = 0; i < idx.length; i++) (Math.abs(emi.getW(idx[i]) - 7) < 0.5 ? a : b).push(idx[i]); face.colorSpace = SRGBColorSpace; tris = part(`${who.id}_Painted`, a, { map: face, side: 2 }, true, false) + part(`${who.id}_Solid`, b, { vertexColors: true }, false, true) }
/** ゲームで足している、編み込みと帯の揺れも焼きこむ */
const bake = (name: string, len: number, f: (t: number) => Pose, sway = 0) => {
  const N = Math.round(len * 30), ts = Array.from({ length: N + 1 }, (_, i) => (i / N) * len), D = Math.PI / 180, q = new Quaternion(), e = new Euler(0, 0, 0, 'YXZ'), P = ts.map((t) => { const p = f(t), a = (t / len) * Math.PI * 2, h = p.hair ?? [0, 0, 0]; p.hair = [h[0] * 0.7 + sway * 4 * Math.sin(a), h[1] + sway * 5 * Math.sin(a + 1), sway * 2 * Math.cos(a)]; p.saya = [sway * 8 * Math.sin(a + 2), 0, sway * 4 * Math.cos(a)]; return p })
  return new AnimationClip(name, len, [...NAMES.map((b) => new QuaternionKeyframeTrack(`${b}.quaternion`, ts, P.flatMap((p) => { const v = p[b] ?? [0, 0, 0]; e.set(v[0] * D, v[1] * D, v[2] * D); return q.setFromEuler(e).toArray() }))), new VectorKeyframeTrack('hips.position', ts, P.flatMap((p) => [hip[0], hip[1] + (p.y ?? 0), hip[2] + (p.z ?? 0)]))])
}
const clip = (name: string, c: Clip) => bake(name, c.len, (t) => sample(c, t)), TAU = Math.PI * 2
const clips = [bake('Idle', TAU / 1.5, S.idle, 0.6), bake('Walk', 1.1, (t) => S.run((t / 1.1) * TAU, 0.42), 0.8), bake('Run', 0.66, (t) => S.run((t / 0.66) * TAU, 1), 1), clip('Attack1', S.hit[0]), clip('Attack2', S.hit[1]), clip('Attack3', S.hit[2]), bake('Charge', TAU / 2.6, (t) => (who.style === 'spiral' ? S.listen!(t, 1) : who.style === 'wave' ? S.charge!(t, 1) : S.guard(t, 0)), 0.8), bake('Guard', TAU / 3, (t) => S.guard(t, 0), 0.6), clip('Dodge', S.dodge as Clip), clip('Special', S.kagura), clip('Hurt', S.hurt as Clip), clip('Fall', S.fall as Clip)]
const data = (await new GLTFExporter().parseAsync(root, { binary: true, animations: clips, onlyVisible: false })) as ArrayBuffer
const u = new Uint8Array(data); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768))
Object.assign(window, { done: { tris, verts: n, clips: clips.map((c) => c.name), glb: btoa(s) } })
