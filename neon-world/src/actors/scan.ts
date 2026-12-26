import { BufferAttribute, BufferGeometry, NoColorSpace, PerspectiveCamera, SRGBColorSpace, Texture, Vector3 } from 'three'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import type { BoneName } from './rig'
import color from '../assets/yuki/color.webp?url'
import normal from '../assets/yuki/normal.webp?url'
import orm from '../assets/yuki/orm.webp?url'

type Head = { v: number; min: number[]; ex: number; i: number[]; b: number[]; bind: Record<BoneName, [number, number, number]> }
/** 3Dデータ（GLB）から作った人物。形は近景、通常、遠景の三段で、点は共有する */
export type Scan = { geo: BufferGeometry; color: Texture; normal: Texture; orm: Texture; bind: Head['bind']; lod: number[] }
let scan: Scan | null = null
export const scanned = () => scan
const picture = async (url: string, srgb: boolean) => { const m = new Image(); m.src = url; await m.decode(); const t = new Texture(m); t.colorSpace = srgb ? SRGBColorSpace : NoColorSpace; t.flipY = false; t.anisotropy = 8; t.needsUpdate = true; return t }

/** 絵と形を同時に読む。形は meshopt で圧縮してあり、読みながら元へ戻す */
export const loadScan = async () => {
  const [bin, c, n, o] = await Promise.all([import('../assets/yuki/body.bin?inline'), picture(color, false), picture(normal, false), picture(orm, false), MeshoptDecoder.ready])
  const s = atob((bin.default as string).split(',')[1]), raw = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) raw[i] = s.charCodeAt(i)
  const hl = new DataView(raw.buffer).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + hl))) as Head; let at = 4 + hl
  const take = (k: number) => { const r = raw.subarray(at, at + h.b[k]); at += h.b[k]; return r }
  const v = new Uint8Array(h.v * 20); MeshoptDecoder.decodeVertexBuffer(v, h.v, 20, take(0)); const u16 = new Uint16Array(v.buffer), i8 = new Int8Array(v.buffer)
  const pos = new Float32Array(h.v * 3), nor = new Int8Array(h.v * 4), uv = new Uint16Array(h.v * 2), bone = new Float32Array(h.v * 3), wind = new Float32Array(h.v)
  for (let i = 0; i < h.v; i++) { for (let k = 0; k < 3; k++) { pos[i * 3 + k] = (u16[i * 10 + k] / 65535) * h.ex + h.min[k]; nor[i * 4 + k] = i8[i * 20 + 8 + k] } uv[i * 2] = u16[i * 10 + 6]; uv[i * 2 + 1] = u16[i * 10 + 7]; bone[i * 3] = v[i * 20 + 16]; bone[i * 3 + 1] = v[i * 20 + 17]; bone[i * 3 + 2] = v[i * 20 + 18] / 255; wind[i] = v[i * 20 + 6] / 255 }
  const idx = new Uint32Array(h.i[0] + h.i[1] + h.i[2]); let p = 0; h.i.forEach((c, k) => { const out = new Uint8Array(c * 4); MeshoptDecoder.decodeIndexBuffer(out, c, 4, take(k + 1)); idx.set(new Uint32Array(out.buffer), p); p += c })
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(pos, 3)); g.setAttribute('normal', new BufferAttribute(nor, 4, true)); g.setAttribute('uv', new BufferAttribute(uv, 2, true)); g.setAttribute('aB', new BufferAttribute(bone, 3)); g.setAttribute('aW', new BufferAttribute(wind, 1)); g.setIndex(new BufferAttribute(idx, 1)); g.setDrawRange(0, h.i[0])
  scan = { geo: g, color: c, normal: n, orm: o, bind: h.bind, lod: h.i }; return scan
}
const eye = new Vector3()
/** 画面の上で何画素の背丈に見えるかで、三段のどれを描くか決める。水たまりの映りこみは、いつも遠景用 */
export const pickLod = (cam: PerspectiveCamera, at: Vector3, tall: number, px: number, mirror: boolean) => {
  if (!scan) return 0; const d = Math.max(0.3, cam.getWorldPosition(eye).distanceTo(at) - 0.3), h = (tall / (2 * d * Math.tan((cam.fov * Math.PI) / 360))) * px, k = mirror || h < 130 ? 2 : h < 400 ? 1 : 0, L = scan.lod
  scan.geo.setDrawRange(k === 0 ? 0 : k === 1 ? L[0] : L[0] + L[1], L[k]); return k
}
