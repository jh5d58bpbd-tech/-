import type { BufferGeometry, Texture } from 'three'
import { miko } from '../actors/bodies'
import { yuki } from '../actors/yuki'
import { faceTexture } from '../world/bakes'

/** 操作できる人物の表。増やすときは、形、顔、強さ、技（wave＝波動、sword＝刀）を一行足す */
export type Cast = { id: string; name: string; body: () => BufferGeometry; face: () => Texture; power: number; speed: number; scale: number; style: 'wave' | 'sword' }
export const CAST: Cast[] = [
  { id: 'yuki', name: 'ユキ', body: yuki, face: () => faceTexture('yuki'), power: 1, speed: 6.6, scale: 1.02, style: 'wave' },
  { id: 'miko', name: '剣の巫女', body: miko, face: () => faceTexture('miko'), power: 1.05, speed: 6.4, scale: 1.04, style: 'sword' },
]
/** いまは最初の一人。アドレスに ?who=miko を付けると二人目になる */
export const chosen = () => CAST.find((c) => c.id === new URLSearchParams(location.search).get('who')) ?? CAST[0]
