/** 格闘専用の体の型。ため → 当たる形 → ふりきり → もどり。当たる形は、技の表（kata.ts）の「当たるこま」にちょうど来る
 *  角度は度。腕は x がマイナスで前へ上がり、ひざは x がプラスで曲がる。右手の外は z がマイナス、左手の外は z がプラス */
import type { BoneName, Pose } from '@hito/actors/rig'
import { mix } from '@hito/actors/gait'
import type { Te } from './kata.ts'

/** tame ため、ate 当たる形、nobi ふりきり */
export type Kata3 = { tame: Pose; ate: Pose; nobi: Pose }
type Hiki = Record<Te, Kata3> & { /** 跳びながらの弱と強 */ tj: Kata3; tk: Kata3; /** 勝った姿 */ kachi: Pose }

const cl = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x), out = (x: number) => 1 - (1 - cl(x)) ** 2, sm = (x: number) => { const t = cl(x); return t * t * (3 - 2 * t) }
/** 左右を入れかえる。右を向く人も左を向く人も、同じ側の手足が手前に見えるように（刀の人には使わない） */
export const ura = (p: Pose): Pose => { const o: Record<string, unknown> = {}; for (const [k, v] of Object.entries(p)) { if (typeof v === 'number') { o[k] = v; continue } const n = k === 'hair' || k === 'skirt' ? k : k.endsWith('L') ? k.slice(0, -1) + 'R' : k.endsWith('R') ? k.slice(0, -1) + 'L' : k; o[n as BoneName] = [v[0], -v[1], -v[2]] } return o as Pose }
/** f こま目の姿。mo は、技のあとにもどる構え */
export const nagare = (c: Kata3, f: number, de: number, ataru: number, modoru: number, mo: Pose): Pose => {
  const a = de * 0.55; if (f <= a) return mix(mo, c.tame, out(f / a)); if (f <= de) return mix(c.tame, c.ate, cl((f - a) / (de - a)) ** 1.6)
  if (f <= de + ataru) return mix(c.ate, c.nobi, out((f - de) / ataru)); const t = (f - de - ataru) / modoru; return t < 0.35 ? c.nobi : mix(c.nobi, mo, sm((t - 0.35) / 0.65))
}

// ── 足 ──
/** 踏みこみ（左足が前）・低い踏みこみ・ふんばり・腰を落とす */
const FUMI: Pose = { legL: [-46, 0, 7], shinL: [44, 0, 0], legR: [30, 0, -8], shinR: [14, 0, 0], footR: [-16, 0, 0], y: -0.12 }, HIKU: Pose = { legL: [-62, 0, 9], shinL: [66, 0, 0], legR: [40, 0, -10], shinR: [28, 0, 0], footR: [-34, 0, 0], y: -0.24 }
const TAME: Pose = { legL: [-18, 0, 8], shinL: [34, 0, 0], legR: [16, 0, -10], shinR: [40, 0, 0], footR: [-18, 0, 0], y: -0.1 }, OTOSU: Pose = { legL: [-58, 0, 16], shinL: [86, 0, 0], legR: [-14, 0, -18], shinR: [78, 0, 0], footR: [14, 0, 0], y: -0.3 }
const TOBI: Pose = { legL: [-62, 0, 6], shinL: [84, 0, 0], legR: [-8, 0, -8], shinR: [66, 0, 0] }, NOBASU: Pose = { legL: [-20, 0, 6], shinL: [30, 0, 0], legR: [22, 0, -8], shinR: [34, 0, 0] }
const k3 = (tame: Pose, ate: Pose, nobi?: Pose): Kata3 => ({ tame, ate, nobi: { ...ate, ...nobi } })

// ── だれでも同じ形 ──
const TSUKAMU = k3({ ...TAME, spine: [2, -16, 0], head: [0, 10, 0], armR: [-44, 0, -42], foreR: [-58, 0, 0], armL: [-44, 0, 42], foreL: [-58, 0, 0] }, { ...FUMI, spine: [18, 0, 0], head: [-12, 0, 0], armR: [-82, 14, -6], foreR: [-16, 0, 0], handR: [-20, 0, 0], armL: [-82, -14, 6], foreL: [-16, 0, 0], handL: [-20, 0, 0], hair: [18, 0, 0], skirt: [12, 0, 0] })
/** つかんだ人：引きよせ → 体をひねって持ち上げ → 前へ送り出す */
export const nageru = (f: number, all: number, mo: Pose): Pose => {
  const A: Pose = { ...TAME, spine: [6, 0, 0], head: [-4, 0, 0], armR: [-74, 10, -4], foreR: [-50, 0, 0], armL: [-74, -10, 4], foreL: [-50, 0, 0] }, B: Pose = { ...OTOSU, y: -0.16, spine: [-16, -34, 0], head: [8, 26, 0], armR: [-66, -2, -8], foreR: [-50, 0, 0], armL: [-70, 8, 6], foreL: [-40, 0, 0], hair: [-14, -12, 0] }, C: Pose = { ...HIKU, spine: [26, 30, 0], head: [-18, -22, 0], armR: [-88, -18, -4], foreR: [-4, 0, 0], handR: [-46, 0, 0], armL: [-80, -22, 8], foreL: [-10, 0, 0], handL: [-46, 0, 0], hair: [34, 16, 0], skirt: [24, 0, 0] }
  if (f < 8) return mix(TSUKAMU.ate, A, out(f / 8)); if (f < 17) return mix(A, B, sm((f - 8) / 9)); if (f < 24) return mix(B, C, cl((f - 17) / 7) ** 1.7); return mix(C, mo, sm((f - 32) / (all - 32)))
}
/** つかまれた人：かかとが浮き、体がしなる */
export const tsukamare = (f: number): Pose => { const s = Math.sin(f * 0.55) * 4, k = sm((f - 8) / 9); return { legL: [-10 - 16 * k + s, 0, 5], shinL: [22 + 24 * k, 0, 0], footL: [26, 0, 0], legR: [6 - s, 0, -5], shinR: [26 + 20 * k, 0, 0], footR: [30, 0, 0], spine: [-10 - 14 * k, 8 + s, 0], head: [10 + 12 * k, 0, s], armR: [-34, 0, -38 - s], foreR: [-62, 0, 0], armL: [-34, 0, 38 + s], foreL: [-62, 0, 0], hair: [-14 * k, 0, 0], skirt: [-10 * k, 0, 0] } }
/** 送り出されて、宙にいる間。まるくなって、しりもちへ */
export const chuu = (k: number): Pose => ({ legL: [-30 - 46 * k, 0, 8], shinL: [44, 0, 0], legR: [-14 - 50 * k, 0, -8], shinR: [46, 0, 0], spine: [-22 + 14 * k, 0, 0], head: [-10 + 26 * k, 0, 0], armR: [-38 + 30 * k, 0, -58], foreR: [-28, 0, 0], armL: [-38 + 30 * k, 0, 58], foreL: [-28, 0, 0], hair: [-30, 0, 0], skirt: [-26, 0, 0] })
/** しりもち。両手をうしろについて、座りこむ */
export const SHIRI: Pose = { legL: [-82, 0, 11], shinL: [52, 0, 0], footL: [6, 0, 0], legR: [-76, 0, -12], shinR: [34, 0, 0], footR: [8, 0, 0], spine: [-16, 0, 0], head: [14, 0, 0], armR: [34, 0, -22], foreR: [-6, 0, 0], handR: [-40, 0, 0], armL: [34, 0, 22], foreL: [-6, 0, 0], handL: [-40, 0, 0], hair: [8, 0, 0], skirt: [-40, 0, 0] }
/** 負けた姿。ひざをたたんで静かに座り、小さくなった灯りを、両手でかこむ。age は、灯りを分けてもらって顔を上げる度合い */
export const suwaru = (t: number, age: number): Pose => { const b = Math.sin(t * 1.4) * 1.5; return { legL: [-88, 0, 7], shinL: [152, 0, 0], footL: [34, 0, 0], legR: [-88, 0, -7], shinR: [152, 0, 0], footR: [34, 0, 0], spine: [20 - 14 * age + b, 0, 0], head: [26 - 36 * age - b, 0, 0], armR: [-38 - 14 * age, 12, -4], foreR: [-62 - 8 * age, 34, 0], handR: [-24, 0, 0], armL: [-38 - 14 * age, -12, 4], foreL: [-62 - 8 * age, -34, 0], handL: [-24, 0, 0], hair: [10 - 8 * age + b, 0, 0], skirt: [-46, 0, 0] } }
/** ひるむ。弱は顔がそれ、強は体が折れる */
export const hirumu = (f: number, omoi: boolean, mo: Pose): Pose => { const A: Pose = omoi ? { ...TAME, spine: [34, -12, 0], head: [16, 8, 0], armR: [-46, 0, -26], foreR: [-50, 0, 0], armL: [-52, 0, 26], foreL: [-54, 0, 0], hair: [40, 0, 0], skirt: [22, 0, 0], z: -0.06 } : { ...TAME, spine: [-16, 24, 6], head: [-18, 22, 8], armR: [-8, 0, -34], foreR: [-40, 0, 0], armL: [-22, 0, 36], foreL: [-44, 0, 0], hair: [-22, 12, 0], z: -0.05 }; return mix(A, mo, sm((f - 5) / 15)) }
/** 跳ぶ */
export const tobu = (vy: number): Pose => { const k = Math.max(-1, Math.min(1, vy / 120)), q = (k + 1) / 2; return { legL: [-34 - 24 * q, 0, 6], shinL: [44 + 36 * q, 0, 0], legR: [-4 - 8 * q, 0, -8], shinR: [30 + 30 * q, 0, 0], footL: [16, 0, 0], footR: [26, 0, 0], spine: [8 + 6 * q, -8, 0], head: [-6, 6, 0], armR: [-24 - 24 * k, 0, -36 - 14 * (1 - q)], foreR: [-46, 0, 0], armL: [-30 - 24 * k, 0, 36 + 14 * (1 - q)], foreL: [-46, 0, 0], hair: [-22 * k, 0, 0], skirt: [-16 * k, 0, 0] } }

// ── 人ごと ──
const YUKI: Hiki = { nage: TSUKAMU,
  jaku: k3({ ...TAME, spine: [0, -30, 0], head: [0, 26, 0], armR: [22, 0, -20], foreR: [-116, 0, 0], handR: [-34, 0, 0], armL: [-58, 10, 10], foreL: [-52, 0, 0] }, { ...FUMI, spine: [12, 42, -3], head: [-8, -34, 0], armR: [-84, -38, 4], foreR: [-2, 0, 0], handR: [-72, 0, 0], armL: [14, 0, 30], foreL: [-88, 0, 0], hair: [26, 16, 0], skirt: [18, 0, 0], z: 0.06 }),
  kyou: k3({ ...TAME, y: -0.16, spine: [-10, 0, 0], head: [6, 0, 0], armR: [-20, 0, -32], foreR: [-128, 0, 0], handR: [-30, 0, 0], armL: [-20, 0, 32], foreL: [-128, 0, 0], handL: [-30, 0, 0], hair: [-8, 0, 0] }, { ...HIKU, y: -0.2, spine: [20, 0, 0], head: [-16, 0, 0], armR: [-106, 12, 0], foreR: [-2, 0, 0], handR: [-70, 0, 0], armL: [-106, -12, 0], foreL: [-2, 0, 0], handL: [-70, 0, 0], hair: [50, 0, 0], skirt: [36, 0, 0], z: 0.14 }),
  // 波動：下から大きくすくい上げ、片手で前へ送り出す
  waza: k3({ ...OTOSU, y: -0.2, spine: [16, -46, 0], head: [-10, 38, 0], armR: [34, 0, -30], foreR: [-22, 0, 0], handR: [-30, 0, 0], armL: [-64, 20, 8], foreL: [-30, 0, 0], handL: [-50, 0, 0], hair: [14, -14, 0] }, { ...FUMI, spine: [2, 48, -4], head: [-4, -40, 0], armR: [-104, -44, 2], foreR: [-4, 0, 0], handR: [-60, 0, 0], armL: [30, 0, 52], foreL: [-18, 0, 0], handL: [-30, 0, 0], hair: [44, 28, 0], skirt: [34, 12, 0], z: 0.1 }, { armR: [-120, -44, 2], spine: [-4, 52, -4] }),
  ougi: k3({ ...TAME, y: -0.02, spine: [-14, 0, 0], head: [-18, 0, 0], armR: [-152, 0, -20], foreR: [-26, 0, 0], handR: [-30, 0, 0], armL: [-152, 0, 20], foreL: [-26, 0, 0], handL: [-30, 0, 0], hair: [-10, 0, 0] }, { ...HIKU, spine: [18, 0, 0], head: [-14, 0, 0], armR: [-104, 18, -2], foreR: [-4, 0, 0], handR: [-64, 0, 0], armL: [-88, -18, 2], foreL: [-6, 0, 0], handL: [66, 0, 0], hair: [66, 0, 0], skirt: [52, 0, 0], z: 0.12 }),
  tj: k3({ ...TOBI, spine: [0, -30, 0], head: [0, 22, 0], armR: [10, 0, -30], foreR: [-110, 0, 0], armL: [-50, 0, 34], foreL: [-40, 0, 0] }, { ...NOBASU, spine: [26, 34, 0], head: [-18, -26, 0], armR: [-66, -32, 0], foreR: [-4, 0, 0], handR: [-60, 0, 0], armL: [20, 0, 50], foreL: [-40, 0, 0], hair: [-20, 0, 0] }),
  tk: k3({ ...TOBI, spine: [-20, 0, 0], head: [4, 0, 0], armR: [-160, 0, -16], foreR: [-50, 0, 0], armL: [-160, 0, 16], foreL: [-50, 0, 0] }, { ...NOBASU, spine: [38, 0, 0], head: [-28, 0, 0], armR: [-56, 10, -4], foreR: [-4, 0, 0], handR: [-64, 0, 0], armL: [-56, -10, 4], foreL: [-4, 0, 0], handL: [-64, 0, 0], hair: [-34, 0, 0] }),
  kachi: { legL: [-5, 0, 3], shinL: [8, 0, 0], legR: [5, 0, -4], shinR: [5, 0, 0], spine: [-2, 0, 0], head: [4, 0, 0], armR: [-50, 20, 0], foreR: [-70, 30, 0], handR: [-40, 0, 0], armL: [-50, -20, 0], foreL: [-70, -30, 0], handL: [-40, 0, 0] } }
const SAKURA: Hiki = { nage: TSUKAMU,
  // 花びら：腰の高さを、手首から小さく払う
  jaku: k3({ ...TAME, spine: [4, 40, 0], head: [-2, -32, 0], armR: [-64, 52, 12], foreR: [-58, 0, 0], handR: [40, 20, 0], armL: [-10, 0, 30], foreL: [-50, 0, 0] }, { ...FUMI, spine: [8, -14, 0], head: [-6, 10, 0], armR: [-92, -8, -12], foreR: [-4, 0, 0], handR: [62, 0, 0], armL: [-14, 0, 44], foreL: [-46, 0, 0], hair: [16, -18, 0], skirt: [16, -10, 0] }, { spine: [6, -36, 0], head: [-6, 28, 0], armR: [-92, -34, -34] }),
  // 枝垂れ：上から斜めに、大きく
  kyou: k3({ ...TAME, spine: [-10, -44, 6], head: [2, 36, 0], armR: [-164, -10, -26], foreR: [-50, 0, 0], handR: [-20, 0, 0], armL: [-60, 0, 32], foreL: [-60, 0, 0], hair: [-10, -14, 0] }, { ...HIKU, spine: [22, 30, -6], head: [-16, -22, 0], armR: [-78, 4, 6], foreR: [-4, 0, 0], handR: [56, 0, 0], armL: [18, 0, 50], foreL: [-36, 0, 0], hair: [34, 24, 0], skirt: [30, 16, 0], z: 0.1 }, { spine: [32, 46, -8], armR: [-44, 22, 20], handR: [64, 10, 0] }),
  // 待宵の踏みこみ：体を低く、切っ先から
  waza: k3({ ...OTOSU, y: -0.2, spine: [10, -52, 0], head: [-6, 44, 0], armR: [-18, 0, -28], foreR: [-96, 0, 0], handR: [96, 0, 0], armL: [-76, 10, 12], foreL: [-12, 0, 0], handL: [-30, 0, 0] }, { ...HIKU, spine: [26, 34, 0], head: [-20, -28, 0], armR: [-100, -30, 2], foreR: [-2, 0, 0], handR: [84, 0, 0], armL: [30, 0, 46], foreL: [-24, 0, 0], hair: [54, 20, 0], skirt: [44, 0, 0], z: 0.16 }),
  ougi: k3({ ...TAME, spine: [-18, -16, 0], head: [8, 12, 0], armR: [-176, 0, -10], foreR: [-40, 0, 0], handR: [-30, 0, 0], armL: [-168, 0, 16], foreL: [-54, 0, 0], hair: [-14, 0, 0], y: 0 }, { ...HIKU, spine: [38, 12, 0], head: [-28, -8, 0], armR: [-76, 6, 8], foreR: [-4, 0, 0], handR: [56, 0, 0], armL: [-66, -12, -10], foreL: [-22, 0, 0], hair: [66, 0, 0], skirt: [48, 0, 0], z: 0.16 }, { spine: [46, 16, 0], armR: [-54, 10, 12], handR: [62, 0, 0] }),
  tj: k3({ ...TOBI, spine: [0, 30, 0], head: [0, -24, 0], armR: [-70, 50, 14], foreR: [-50, 0, 0], handR: [30, 0, 0], armL: [-20, 0, 40], foreL: [-40, 0, 0] }, { ...NOBASU, spine: [22, -10, 0], head: [-14, 8, 0], armR: [-66, -10, -14], foreR: [-4, 0, 0], handR: [60, 0, 0], armL: [-20, 0, 56], foreL: [-36, 0, 0], hair: [-20, 0, 0] }, { armR: [-56, -34, -30] }),
  tk: k3({ ...TOBI, spine: [-18, -10, 0], head: [6, 8, 0], armR: [-176, 0, -12], foreR: [-46, 0, 0], handR: [-24, 0, 0], armL: [-150, 0, 20], foreL: [-60, 0, 0] }, { ...NOBASU, spine: [36, 14, 0], head: [-26, -10, 0], armR: [-58, 4, 8], foreR: [-4, 0, 0], handR: [58, 0, 0], armL: [-30, 0, 44], foreL: [-30, 0, 0], hair: [-34, 0, 0] }, { armR: [-32, 10, 14] }),
  kachi: { legL: [-4, 0, 2], shinL: [6, 0, 0], legR: [4, 0, -3], shinR: [4, 0, 0], spine: [2, -10, 0], head: [6, 14, 4], armR: [-52, 30, 0], foreR: [-96, 30, 0], handR: [-16, 0, 0], armL: [-14, 0, 12], foreL: [-44, -24, 0], handL: [-20, 0, 0] } }
const MAYOI: Hiki = { nage: TSUKAMU,
  // 糸はじき：胸の前から、指先を弾く
  jaku: k3({ ...TAME, spine: [2, 24, 0], head: [0, -20, 0], armR: [-70, 46, 10], foreR: [-96, 20, 0], handR: [20, 0, 0], armL: [-26, -10, 8], foreL: [-66, -20, 0] }, { ...FUMI, spine: [8, -6, 0], head: [-6, 4, 0], armR: [-88, -4, -8], foreR: [-4, 0, 0], handR: [-34, 0, 0], armL: [-20, 0, 26], foreL: [-60, 0, 0], hair: [14, -10, 0], skirt: [12, 0, 0] }, { armR: [-90, -24, -24], spine: [6, -20, 0], head: [-4, 16, 0] }),
  // 糸車：両腕を輪のように回して、外から巻きこむ
  kyou: k3({ ...TAME, spine: [-6, -50, 4], head: [0, 42, 0], armR: [-20, 0, -84], foreR: [-20, 0, 0], armL: [-120, 0, 40], foreL: [-34, 0, 0], hair: [-4, -20, 0] }, { ...HIKU, y: -0.18, spine: [16, 38, -6], head: [-12, -30, 0], armR: [-88, 4, -16], foreR: [-14, 0, 0], handR: [-20, 0, 0], armL: [-10, 0, 78], foreL: [-16, 0, 0], hair: [28, 34, 0], skirt: [30, 20, 0], z: 0.08 }, { spine: [14, 62, -6], head: [-12, -48, 0], armR: [-80, 40, 10], armL: [20, 0, 70] }),
  // 結び目：腰を落とし、片手で糸を床へ押さえて結ぶ。もう片方の手は、糸を引いて張る
  waza: k3({ ...TAME, spine: [-4, -22, 0], head: [2, 18, 0], armR: [-112, 30, -4], foreR: [-62, 0, 0], handR: [-10, 0, 0], armL: [-20, -20, 6], foreL: [-84, -20, 0] }, { ...HIKU, y: -0.34, legL: [-84, 0, 12], shinL: [96, 0, 0], legR: [26, 0, -12], shinR: [62, 0, 0], spine: [54, 20, 0], head: [-34, -14, 0], armR: [-62, -14, 0], foreR: [-2, 0, 0], handR: [-50, 0, 0], armL: [30, 0, 34], foreL: [-62, 0, 0], handL: [-10, 0, 0], hair: [30, 0, 0], skirt: [30, 0, 0] }, { armL: [44, 0, 40], foreL: [-80, 0, 0] }),
  ougi: k3({ ...TAME, spine: [-10, 0, 0], head: [-4, 0, 0], armR: [-44, 0, -76], foreR: [-22, 0, 0], armL: [-44, 0, 76], foreL: [-22, 0, 0], hair: [-8, 0, 0] }, { ...HIKU, y: -0.2, spine: [18, 20, 0], head: [-14, -16, 0], armR: [-98, -14, 0], foreR: [-4, 0, 0], handR: [-30, 0, 0], armL: [-38, -24, 2], foreL: [-104, -30, 0], handL: [0, 0, 0], hair: [50, 0, 0], skirt: [40, 0, 0], z: 0.1 }, { armL: [6, 0, 30], foreL: [-110, 0, 0] }),
  tj: k3({ ...TOBI, spine: [4, 24, 0], head: [-4, -18, 0], armR: [-80, 40, 8], foreR: [-90, 0, 0], armL: [-30, 0, 40], foreL: [-50, 0, 0] }, { ...NOBASU, spine: [26, -4, 0], head: [-18, 4, 0], armR: [-62, -6, -10], foreR: [-4, 0, 0], handR: [-30, 0, 0], armL: [-30, 0, 56], foreL: [-40, 0, 0], hair: [-20, 0, 0] }),
  tk: k3({ ...TOBI, spine: [-16, -30, 0], head: [2, 24, 0], armR: [-140, 0, -50], foreR: [-20, 0, 0], armL: [-140, 0, 50], foreL: [-20, 0, 0] }, { ...NOBASU, spine: [34, 20, 0], head: [-24, -14, 0], armR: [-58, 8, -10], foreR: [-6, 0, 0], armL: [-58, -8, 10], foreL: [-6, 0, 0], hair: [-34, 0, 0] }),
  kachi: { legL: [-4, 0, 3], shinL: [6, 0, 0], legR: [4, 0, -4], shinR: [5, 0, 0], spine: [4, 6, 0], head: [12, -6, -5], armR: [-44, 24, 0], foreR: [-78, 40, 0], handR: [-10, 0, 0], armL: [-34, -20, 0], foreL: [-84, -36, 0], handL: [-10, 0, 0] } }
/** 足を開いた、重い踏みこみ */
const OMOI: Pose = { legL: [-50, 0, 16], shinL: [52, 0, 0], legR: [26, 0, -18], shinR: [22, 0, 0], footR: [-20, 0, 0], y: -0.17 }
const MACHIO: Hiki = { nage: TSUKAMU,
  // 軒先：ひじから先を、ひさしのように突き出す
  jaku: k3({ ...TAME, spine: [4, -26, 0], head: [0, 22, 0], armR: [-20, 0, -40], foreR: [-120, 0, 0], armL: [-60, -10, 8], foreL: [-80, 0, 0] }, { ...OMOI, spine: [14, 44, 0], head: [-10, -36, 0], armR: [-92, 22, -4], foreR: [-92, 20, 0], armL: [-10, 0, 30], foreL: [-90, 0, 0], skirt: [12, 0, 0], z: 0.1 }),
  // 大通り：腕をまっすぐ、大きく横からまわす
  kyou: k3({ ...OMOI, spine: [4, -62, 0], head: [0, 50, 0], armR: [-40, 0, -88], foreR: [-20, 0, 0], armL: [-70, 0, 20], foreL: [-60, 0, 0] }, { ...OMOI, y: -0.22, spine: [16, 36, 0], head: [-12, -30, 0], armR: [-90, -6, -10], foreR: [-8, 0, 0], armL: [20, 0, 46], foreL: [-60, 0, 0], skirt: [26, 16, 0], z: 0.14 }, { spine: [18, 66, 0], head: [-12, -52, 0], armR: [-84, 26, 8] }),
  // 街ごと：肩から、体ごと押していく
  waza: k3({ ...OTOSU, y: -0.22, spine: [20, -44, 0], head: [-12, 38, 0], armR: [-20, 0, -24], foreR: [-96, 0, 0], armL: [-40, 0, 24], foreL: [-90, 0, 0] }, { ...OMOI, y: -0.24, spine: [30, 58, 0], head: [-22, -48, 0], armR: [-52, 46, 2], foreR: [-116, 20, 0], armL: [-58, -6, 12], foreL: [-104, -10, 0], skirt: [34, 0, 0], z: 0.2 }),
  ougi: k3({ ...OMOI, y: -0.04, spine: [-22, 0, 0], head: [6, 0, 0], armR: [-170, 0, -10], foreR: [-56, 0, 0], armL: [-170, 0, 10], foreL: [-56, 0, 0] }, { ...OMOI, y: -0.3, legL: [-74, 0, 18], shinL: [84, 0, 0], spine: [46, 0, 0], head: [-34, 0, 0], armR: [-66, 10, -4], foreR: [-6, 0, 0], armL: [-66, -10, 4], foreL: [-6, 0, 0], skirt: [44, 0, 0], z: 0.16 }),
  tj: k3({ ...TOBI, spine: [4, -20, 0], head: [0, 16, 0], armR: [-60, 0, -40], foreR: [-110, 0, 0], armL: [-40, 0, 36], foreL: [-60, 0, 0] }, { ...NOBASU, spine: [30, 30, 0], head: [-20, -22, 0], armR: [-74, 24, 0], foreR: [-84, 10, 0], armL: [0, 0, 44], foreL: [-60, 0, 0] }),
  tk: k3({ ...TOBI, spine: [-22, 0, 0], head: [6, 0, 0], armR: [-170, 0, -12], foreR: [-60, 0, 0], armL: [-170, 0, 12], foreL: [-60, 0, 0] }, { ...NOBASU, spine: [42, 0, 0], head: [-32, 0, 0], armR: [-58, 8, -2], foreR: [-6, 0, 0], armL: [-58, -8, 2], foreL: [-6, 0, 0] }),
  kachi: { legL: [-4, 0, 9], shinL: [6, 0, 0], legR: [3, 0, -9], shinR: [5, 0, 0], spine: [-3, -6, 0], head: [-4, 8, 0], armR: [-44, 40, 0], foreR: [-98, 34, 0], handR: [-10, 0, 0], armL: [-6, 0, 12], foreL: [-26, 0, 0] } }
/** ミライ：低くかまえ、手と足で休まず。まわしげりは、軸足で立つ */
const KARUI: Pose = { legL: [-22, 0, 7], shinL: [30, 0, 0], legR: [16, 0, -8], shinR: [22, 0, 0], footR: [-16, 0, 0], y: -0.06 }
const MIRAI: Hiki = { nage: TSUKAMU,
  jaku: k3({ ...KARUI, spine: [8, -28, 0], head: [-6, 24, 0], armR: [-30, 0, -24], foreR: [-120, 0, 0], armL: [-64, 0, 14], foreL: [-80, 0, 0] }, { ...KARUI, spine: [14, 36, 0], head: [-10, -30, 0], armR: [-86, -32, 2], foreR: [-2, 0, 0], handR: [-20, 0, 0], armL: [-40, 0, 24], foreL: [-110, 0, 0], skirt: [10, 0, 0], z: 0.05 }),
  kyou: k3({ ...KARUI, spine: [10, -56, 0], head: [0, 46, 0], armR: [-50, 0, -40], foreR: [-90, 0, 0], armL: [-60, 0, 30], foreL: [-90, 0, 0], legR: [20, 0, -12], shinR: [72, 0, 0] }, { legL: [4, 0, 4], shinL: [10, 0, 0], legR: [-92, 0, -14], shinR: [6, 0, 0], footR: [26, 0, 0], spine: [-20, 38, 8], head: [10, -30, 0], armR: [20, 0, -66], foreR: [-40, 0, 0], armL: [-44, 0, 54], foreL: [-60, 0, 0], hair: [20, 20, 0], skirt: [-30, 0, 0], y: 0 }, { legR: [-80, 0, 22], spine: [-16, 72, 6], head: [8, -58, 0] }),
  waza: k3({ ...KARUI, spine: [2, -40, 0], head: [-2, 34, 0], armR: [-20, 0, -60], foreR: [-70, 0, 0], armL: [-80, 0, 10], foreL: [-10, 0, 0] }, { ...KARUI, spine: [10, 40, -4], head: [-8, -34, 0], armR: [-84, -30, 0], foreR: [-4, 0, 0], handR: [20, 0, 0], armL: [26, 0, 40], foreL: [-50, 0, 0], hair: [20, 14, 0], skirt: [16, 0, 0] }, { armR: [-90, -52, -20] }),
  ougi: k3({ ...KARUI, y: -0.14, spine: [20, -40, 0], head: [-14, 34, 0], armR: [-30, 30, 0], foreR: [-100, 30, 0], armL: [-30, -30, 0], foreL: [-100, -30, 0] }, { ...KARUI, y: -0.1, spine: [10, 20, 0], head: [-10, -16, 0], armR: [-88, -10, -24], foreR: [-4, 0, 0], handR: [-40, 0, 0], armL: [-88, 10, 24], foreL: [-4, 0, 0], handL: [-40, 0, 0], hair: [40, 0, 0], skirt: [30, 0, 0], z: 0.1 }),
  tj: k3({ ...TOBI, spine: [10, -24, 0], head: [-6, 20, 0], armR: [-40, 0, -30], foreR: [-110, 0, 0], armL: [-50, 0, 34], foreL: [-60, 0, 0] }, { ...NOBASU, spine: [26, 30, 0], head: [-18, -24, 0], armR: [-70, -24, 0], foreR: [-4, 0, 0], armL: [-20, 0, 50], foreL: [-60, 0, 0] }),
  tk: k3({ ...TOBI, spine: [6, -30, 0], head: [0, 24, 0], armR: [-40, 0, -50], foreR: [-50, 0, 0], armL: [-60, 0, 40], foreL: [-60, 0, 0] }, { legL: [-50, 0, 6], shinL: [96, 0, 0], legR: [-62, 0, -6], shinR: [4, 0, 0], footR: [24, 0, 0], spine: [-10, 26, 0], head: [6, -20, 0], armR: [20, 0, -60], foreR: [-30, 0, 0], armL: [-30, 0, 60], foreL: [-40, 0, 0], hair: [-20, 0, 0], skirt: [-30, 0, 0] }),
  kachi: { legL: [-6, 0, 5], shinL: [8, 0, 0], legR: [8, 0, -8], shinR: [4, 0, 0], spine: [-2, -14, 0], head: [0, 16, 3], armR: [-54, 10, 0], foreR: [-62, 10, 0], handR: [-60, 0, 0], armL: [-4, 0, 26], foreL: [-84, -50, 0], handL: [0, 0, 0] } }
export const HIKI: Record<string, Hiki> = { neo: MIRAI, yuki: YUKI, aya: SAKURA, mayoi: MAYOI, machi: MACHIO }
