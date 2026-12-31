import { BufferAttribute, BufferGeometry, Vector3 } from 'three'
import type { Texture } from 'three'
import { picture, unpack } from '../world/art'
import type { BoneName } from './rig'

const bins = import.meta.glob<string>('../people/*.bin', { query: '?inline', import: 'default' }), pics = import.meta.glob<string>('../people/*.webp', { query: '?url', import: 'default', eager: true })
/** 軽い端末のための、小さめの絵。入れておくと、こちらを使う */
export const USU: { pics: Record<string, string> | null } = { pics: null }
type Head = { v: number; i: number; bind: Record<BoneName, [number, number, number]>; px: [number, number, number]; uv?: number; /** 髪が、設定画から切り抜いた面の人 */ kiri?: number; eye?: [number, number, number][]; /** まぶたの色と傾き */ lid?: number[][]; er?: number; /** 設定画の立ち姿で足が開いている人の、その角度 */ splay?: number; /** 設定画で顔を横に向けている人の、首の角度 */ turn?: number }
/** 設定画の四方向の輪郭から起こした体。絵はそのまま四方から写す */
/** 目の場所（設定画の点）。中心 x,y と、横の半径。描かれた目のない人や、毛に隠れた目は入れない */
const EYES: Record<string, [number, number, number][]> = { yuki: [[234, 108, 14], [284, 95, 14]], aya: [[214, 134, 9], [244, 131, 13]], neo: [[212, 138, 10], [248, 132, 12]], matsu: [[237, 125, 13], [276, 125, 13]], cosmos: [[240, 144, 13], [282, 143, 13]], machi: [[241, 111, 12], [282, 111, 12]] }
export type Hull = { map: boolean; kiri: boolean; at: Head['eye']; lid?: number[][]; er?: number; splay: number; turn: number; eyes: [number, number, number][]; geo: BufferGeometry; color: Texture; /** 設定画の髪（四方向） */ kami?: Texture | null; bind: Head['bind']; px: Vector3 }
const done = new Map<string, Hull>(), going = new Map<string, Promise<Hull>>()
export const person = (id: string) => done.get(id) ?? null
export const loadPerson = (id: string) => { let p = going.get(id); if (!p) going.set(id, (p = open(id).catch((e: unknown) => { going.delete(id); throw e }))); return p }
const open = async (id: string) => {
  const [{ head: h, body }, color, kami] = await Promise.all([bins[`../people/${id}.bin`]().then((u) => unpack<Head>(u)), picture(USU.pics?.[id] ?? pics[`../people/${id}.webp`], false, true), pics[`../people/${id}_kami.webp`] ? picture(USU.pics?.[`${id}_kami`] ?? pics[`../people/${id}_kami.webp`], false, true) : null]), n = h.v, d = new DataView(body), b = new Uint8Array(body)
  const pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), s = new Uint8Array(n), k = new Uint8Array(n * 4), w = new Uint8Array(n * 4), a = new Float32Array(n), uv = new Uint8Array(n * 2)
  for (let i = 0; i < n; i++) { const o = i * 20; for (let c = 0; c < 3; c++) { pos[i * 3 + c] = (d.getInt16(o + c * 2, true) / 32767) * 2; nor[i * 4 + c] = d.getInt8(o + 6 + c) } s[i] = b[o + 9]; for (let c = 0; c < 4; c++) { k[i * 4 + c] = b[o + 10 + c]; w[i * 4 + c] = b[o + 14 + c] } a[i] = b[o + 18] / 255; uv[i * 2] = h.uv ? (b[o + 19] >> 2) * 4 : b[o + 19] & 1 ? 255 : 0; uv[i * 2 + 1] = b[o + 19] & 2 ? 255 : 0 }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(pos, 3)); g.setAttribute('normal', new BufferAttribute(nor, 4, true)); g.setAttribute('uv', new BufferAttribute(uv, 2, true)); g.setAttribute('aS', new BufferAttribute(s, 1, true)); g.setAttribute('aK', new BufferAttribute(k, 4)); g.setAttribute('aWt', new BufferAttribute(w, 4, true)); g.setAttribute('aW', new BufferAttribute(a, 1)); g.setIndex(new BufferAttribute(n > 65535 ? new Uint32Array(body.slice(n * 20, n * 20 + h.i * 4)) : new Uint16Array(body.slice(n * 20, n * 20 + h.i * 2)), 1))
  // 一枚の絵を巻きつけた体（ユキ）は、絵の場所も持っている
  const io = n * 20 + h.i * (n > 65535 ? 4 : 2); if (h.uv) g.setAttribute('aT', new BufferAttribute(new Uint16Array(body.slice(io + ((4 - (io % 4)) % 4) * 1, io + ((4 - (io % 4)) % 4) + n * 4)), 2, true))
  const r = { map: !!h.uv, kiri: !!h.kiri, at: h.eye, lid: h.lid, er: h.er, splay: h.splay ?? 0, turn: h.turn ?? 0, eyes: EYES[id] ?? [], geo: g, color, kami, bind: h.bind, px: new Vector3(...h.px) }; done.set(id, r); return r
}
