import type { BufferGeometry, Texture } from 'three'
import { miko } from '../actors/bodies'
import { cosmos, cosmosTexture } from '../actors/cosmos'
import { yuki } from '../actors/yuki'
import { faceTexture } from '../world/bakes'
import { save } from './save'

/** 操作できる人物の表。増やすときは、形、顔、強さ、技（wave＝波動、sword＝刀、spiral＝渦）を一行足す。lock があると、条件を満たすまで影で出る */
export type Cast = { id: string; name: string; role: string; body: () => BufferGeometry; face: () => Texture; power: number; speed: number; scale: number; style: 'wave' | 'sword' | 'spiral'; key: string; lock?: { ok: () => boolean; hint: string } }
export const CAST: Cast[] = [
  { id: 'yuki', name: 'ユキ', role: '波動　遠くまで届く', body: yuki, face: () => faceTexture('yuki'), power: 1, speed: 6.6, scale: 1.02, style: 'wave', key: '波' },
  { id: 'miko', name: '剣の巫女', role: '刀　近くで速く強い', body: miko, face: () => faceTexture('miko'), power: 1.05, speed: 6.4, scale: 1.04, style: 'sword', key: '斬' },
  { id: 'cosmos', name: '宇宙のひと', role: '渦　まとめてほどき、癒やす', body: cosmos, face: cosmosTexture, power: 1, speed: 6, scale: 1.05, style: 'spiral', key: '渦', lock: { ok: () => save.clear, hint: '神域零区を最後まで見送ると、会える' } },
]
export const free = (c: Cast) => !c.lock || c.lock.ok()
/** 選ばれている人物。検査のときは ?who=miko のように指定できる */
export const chosen = () => { const q = new URLSearchParams(location.search).get('who'); return CAST.find((c) => c.id === q) ?? CAST.find((c) => c.id === save.who && free(c)) ?? CAST[0] }
/** 形と顔は一度だけ作り、着替えのたびに使いまわす */
const made = new Map<string, { g: BufferGeometry; t: Texture }>()
export const dress = (c: Cast) => { let m = made.get(c.id); if (!m) made.set(c.id, (m = { g: c.body(), t: c.face() })); return m }
