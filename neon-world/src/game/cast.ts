import type { BufferGeometry, Texture } from 'three'
import { miko } from '../actors/bodies'
import { cosmos, cosmosTexture, yuki, yukiTexture } from '../actors/two'
import { aya, ayaTexture, hoshi, hoshiTexture, machi, machiTexture, matsu, matsuTexture, neo, neoTexture, oto, otoTexture } from '../actors/seven'
import { faceTexture } from '../world/bakes'
import { scanned } from '../actors/scan'
import { save } from './save'

type RGB3 = [number, number, number]
/** 人ごとの味つけ。1 がふつう。rate は手数（小さいほど速い）、wide は広さ、heal は癒やし、hold は守ったとき通る痛み、tough は体力、roam は相手がいないときの足 */
export type Tune = { rate: number; wide: number; heal: number; hold: number; tough: number; roam: number; hue: RGB3[]; call: [string, string] }
const HUE: RGB3[] = [[0.3, 1.4, 1.5], [0.8, 0.4, 1.7], [1.6, 0.6, 0.35], [1.5, 0.4, 0.9]]
const tune = (t: Partial<Tune> = {}): Tune => ({ rate: 1, wide: 1, heal: 1, hold: 0.18, tough: 100, roam: 1, hue: HUE, call: ['神楽', '零'], ...t })
/** 選ぶ画面に出す五つの目もり。速さ、強さ、広さ、癒やし、守り */
export type Marks = [number, number, number, number, number]
export type Lock = { ok: () => boolean; hint: string; now: () => string }
/** 操作できる人物の表。増やすときは、形、顔、強さ、技（wave＝波動、sword＝近い技、spiral＝渦）を一行足す。lock があると、条件を満たすまで影で出る */
export type Cast = { id: string; name: string; role: string; line: string; body: () => BufferGeometry; face: () => Texture; power: number; speed: number; scale: number; style: 'wave' | 'sword' | 'spiral'; key: string; mark: Marks; tune: Tune; lock?: Lock }
const deep = (n: number): Lock => ({ ok: () => save.best >= n, hint: `一度の舞で、思いを${n}つ見送ると会える`, now: () => `いまの最高 ${save.best}／${n}` }), many = (n: number): Lock => ({ ok: () => save.total >= n, hint: `これまでに見送った思いが${n}になると会える`, now: () => `いま ${Math.min(n, save.total)}／${n}` })
export const CAST: Cast[] = [
  { id: 'yuki', name: 'ユキ', role: '波動', line: '手のひらの灯を、遠くまで放つ', body: yuki, face: yukiTexture, power: 1, speed: 6.6, scale: 1.02, style: 'wave', key: '波', mark: [3, 3, 3, 1, 2], tune: tune() },
  { id: 'miko', name: '剣の巫女', role: '刀', line: '近くへ踏みこみ、速く斬る', body: miko, face: () => faceTexture('miko'), power: 1.05, speed: 6.4, scale: 1.04, style: 'sword', key: '斬', mark: [3, 4, 2, 1, 2], tune: tune() },
  { id: 'aya', name: '青い髪のひと', role: '範囲', line: '流れる色で、広くまとめてほどく', body: aya, face: ayaTexture, power: 1.08, speed: 6, scale: 1.04, style: 'spiral', key: '流', mark: [2, 2, 5, 1, 2], tune: tune({ wide: 1.35, heal: 0.3, tough: 95, hue: [[0.2, 0.5, 1.8], [0.2, 1.4, 1.5], [1.6, 0.35, 0.9], [1.7, 0.75, 0.2]], call: ['流', '彩'] }) },
  { id: 'neo', name: '夜灯の少女', role: '速さ', line: '光の筋を引いて、いちばん速く動く', body: neo, face: neoTexture, power: 0.8, speed: 7.7, scale: 1, style: 'sword', key: '閃', mark: [5, 2, 2, 1, 1], tune: tune({ rate: 0.78, tough: 88, hue: [[1.7, 0.15, 0.8], [1.7, 0.35, 0.15], [0.15, 1, 1.7]], call: ['夜', '閃'] }) },
  { id: 'matsu', name: '松のひと', role: '回復', line: '思い出をほどきながら、力を取りもどす', body: matsu, face: matsuTexture, power: 0.88, speed: 5.9, scale: 1.04, style: 'spiral', key: '松', mark: [2, 1, 3, 5, 3], tune: tune({ heal: 1.8, hue: [[0.6, 1.2, 0.4], [1.5, 0.85, 0.6], [0.45, 0.8, 1.2], [1.4, 1.2, 0.8]], call: ['松', '風'] }), lock: deep(3) },
  { id: 'machi', name: '街をのせたひと', role: '守り', line: '受けとめて、重く返す', body: machi, face: machiTexture, power: 1.12, speed: 5.7, scale: 1.1, style: 'sword', key: '打', mark: [1, 4, 2, 1, 5], tune: tune({ rate: 1.22, hold: 0.04, tough: 130, hue: [[0.2, 0.9, 1.7], [1.7, 0.7, 0.2], [1.6, 0.3, 0.5]], call: ['街', '灯'] }), lock: deep(6) },
  { id: 'cosmos', name: '宇宙のひと', role: '範囲と回復', line: '渦を開いて声を聞き、ほどいて癒やす', body: cosmos, face: cosmosTexture, power: 1, speed: 6, scale: 1.05, style: 'spiral', key: '渦', mark: [2, 2, 4, 3, 3], tune: tune({ call: ['宙', '渦'] }), lock: { ok: () => save.clear, hint: '神域零区を最後まで見送ると会える', now: () => `いちばん進んだとき ${save.best}／8` } },
  { id: 'oto', name: '音のひと', role: '探索', line: '遠くの気配を聞きわけ、道では足が速い', body: oto, face: otoTexture, power: 0.95, speed: 6.5, scale: 1.03, style: 'wave', key: '音', mark: [4, 2, 4, 1, 2], tune: tune({ roam: 1.32, wide: 1.2, hue: [[0.2, 1.4, 1.6], [1.6, 0.3, 1], [1.6, 1.2, 0.2], [0.5, 1.5, 0.3]], call: ['響', '音'] }), lock: many(16) },
  { id: 'hoshi', name: '星の旅人', role: '火力', line: '足は遅いが、一撃がいちばん重い', body: hoshi, face: hoshiTexture, power: 1.3, speed: 5.6, scale: 1.08, style: 'wave', key: '星', mark: [1, 5, 3, 1, 3], tune: tune({ rate: 1.25, tough: 112, hold: 0.14, hue: [[0.2, 1.5, 1.5], [0.8, 0.3, 1.8], [1.7, 0.3, 1.3], [1.7, 0.6, 0.25]], call: ['星', '航'] }), lock: many(24) },
]
/** となりを歩く相棒の表 */
export type Mate = { id: string; name: string; line: string; lock?: Lock }
export const MATES: Mate[] = [
  { id: 'moku', name: 'モク', line: '遠吠えで足を止める犬の精霊' },
  { id: 'cat', name: '額に石の猫', line: '灯をともし、力を分けてくれる猫', lock: { ok: () => save.clears >= 2, hint: '神域零区を二度見送ると会える', now: () => `いま ${Math.min(2, save.clears)}／2` } },
]
export const free = (c: { lock?: Lock }) => !c.lock || c.lock.ok()
/** 選ばれている人物と相棒。検査のときは ?who=miko&mate=cat のように指定できる */
const ask = (k: string) => new URLSearchParams(location.search).get(k)
export const chosen = () => { const q = ask('who'); return CAST.find((c) => c.id === q) ?? CAST.find((c) => c.id === save.who && free(c)) ?? CAST[0] }
export const partner = () => { const q = ask('mate'); return MATES.find((c) => c.id === q) ?? MATES.find((c) => c.id === save.mate && free(c)) ?? MATES[0] }
/** 形と顔は、着るときに作る。使わなくなった古いものから片づけて、端末の記憶を守る */
/** ユキは、読みこめたら 3Dデータの体を着る。読めなかった端末では、組み立てた体のまま遊べる */
const made = new Map<string, { g: BufferGeometry; t: Texture }>()
export const dress = (c: Cast) => { const s = c.id === 'yuki' ? scanned() : null; if (s) return { g: s.geo, t: s.color, scan: s }; let m = made.get(c.id); if (m) made.delete(c.id); else m = { g: c.body(), t: c.face() }; made.set(c.id, m); for (const [k, v] of made) { if (made.size <= 3) break; v.g.dispose(); v.t.dispose(); made.delete(k) } return { ...m, scan: null } }
