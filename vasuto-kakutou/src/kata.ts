/** 戦い手の技の表。長さの単位は 1/1000 m、時間の単位はこま（1秒 = 60こま）。ここの数字だけで強さを調整する */
export type Waza = {
  name: string
  /** 出るまで・当たるあいだ・もどるまで */ de: number; ataru: number; modoru: number
  /** とどく長さ、当たる高さの下と上 */ nagasa: number; y?: [number, number]
  /** 減らす灯り、ひるむこま、まもった時に固まるこま、押す速さ */ ryoku: number; hirumi: number; katamari: number; osu: number
  /** たおす */ taosu?: boolean
  /** 出しながら前へ進む速さ */ susumu?: number
  /** この回数まで、ひるまずに出しきる */ taeru?: number
  /** 波：飛んでいく。結び目：床に残る */ tobi?: { kind: 'nami' | 'musubi'; speed: number; life: number; at: number; /** 働きはじめるまで */ wait?: number; max: number }
  /** まもれない */ tsukami?: boolean
  /** 体の動き。人物ごとの技の型（Moves.hit）の何番目か、または専用の型 */ karada: number | 'manto'
}
export type Te = 'jaku' | 'kyou' | 'waza' | 'ougi' | 'nage'
export type Kata = { id: string; name: string; way: string; iro: [number, number, number]; /** はじめの灯り */ akari: number; mae: number; ato: number; /** 跳ぶ高さの速さ */ haneru: number; te: Record<Te, Waza> }

const nage: Waza = { name: 'つかむ', de: 6, ataru: 2, modoru: 24, nagasa: 950, ryoku: 90, hirumi: 30, katamari: 0, osu: 70, taosu: true, tsukami: true, karada: 0 }
export const KATA: Kata[] = [
  { id: 'yuki', name: 'ユキ', way: '遠くから波動。近づかれたら押しもどす', iro: [0.55, 0.78, 1], akari: 1000, mae: 44, ato: 36, haneru: 165, te: {
    jaku: { name: 'てのひら', de: 5, ataru: 3, modoru: 9, nagasa: 1050, ryoku: 32, hirumi: 16, katamari: 11, osu: 34, karada: 0 },
    kyou: { name: '押し波', de: 11, ataru: 4, modoru: 18, nagasa: 1450, ryoku: 74, hirumi: 22, katamari: 16, osu: 64, karada: 1 },
    waza: { name: '波動', de: 14, ataru: 2, modoru: 24, nagasa: 0, ryoku: 62, hirumi: 22, katamari: 15, osu: 52, karada: 2, tobi: { kind: 'nami', speed: 105, life: 90, at: 900, max: 1 } },
    ougi: { name: '月の帰り道', de: 20, ataru: 24, modoru: 30, nagasa: 6500, ryoku: 270, hirumi: 40, katamari: 26, osu: 96, taosu: true, karada: 2 }, nage } },
  { id: 'aya', name: 'サクラ', way: '刀の間合いと踏みこみ。外すとすきが大きい', iro: [1, 0.66, 0.82], akari: 1000, mae: 54, ato: 42, haneru: 170, te: {
    jaku: { name: '花びら', de: 6, ataru: 3, modoru: 10, nagasa: 1350, ryoku: 35, hirumi: 16, katamari: 11, osu: 30, karada: 0 },
    kyou: { name: '枝垂れ', de: 12, ataru: 4, modoru: 20, nagasa: 1850, ryoku: 86, hirumi: 23, katamari: 15, osu: 58, karada: 1 },
    waza: { name: '待宵の踏みこみ', de: 12, ataru: 8, modoru: 23, nagasa: 1400, ryoku: 76, hirumi: 24, katamari: 14, osu: 46, susumu: 150, karada: 2 },
    ougi: { name: '待宵桜', de: 9, ataru: 10, modoru: 38, nagasa: 2400, ryoku: 265, hirumi: 40, katamari: 24, osu: 90, taosu: true, susumu: 190, karada: 2 }, nage } },
  { id: 'mayoi', name: 'マヨイ', way: '床に結び目を残し、相手の通り道をせばめる', iro: [1, 0.34, 0.36], akari: 1000, mae: 48, ato: 42, haneru: 168, te: {
    jaku: { name: '糸はじき', de: 6, ataru: 3, modoru: 10, nagasa: 1250, ryoku: 30, hirumi: 16, katamari: 11, osu: 32, karada: 0 },
    kyou: { name: '糸車', de: 12, ataru: 5, modoru: 18, nagasa: 1750, ryoku: 78, hirumi: 22, katamari: 16, osu: 56, karada: 1 },
    waza: { name: '結び目', de: 12, ataru: 2, modoru: 19, nagasa: 0, ryoku: 52, hirumi: 30, katamari: 14, osu: 12, karada: 2, tobi: { kind: 'musubi', speed: 0, life: 420, at: 1700, wait: 28, max: 2 } },
    ougi: { name: '迷い糸・一本道', de: 16, ataru: 20, modoru: 32, nagasa: 4200, ryoku: 260, hirumi: 40, katamari: 24, osu: 80, taosu: true, karada: 2 }, nage } },
  { id: 'machi', name: 'マチオ', way: '足は遅いが、一度までなら当たっても止まらない', iro: [0.66, 0.9, 0.72], akari: 1160, mae: 37, ato: 29, haneru: 150, te: {
    jaku: { name: '軒先', de: 7, ataru: 3, modoru: 12, nagasa: 1150, ryoku: 39, hirumi: 17, katamari: 12, osu: 36, karada: 0 },
    kyou: { name: '大通り', de: 14, ataru: 5, modoru: 23, nagasa: 1550, ryoku: 90, hirumi: 25, katamari: 18, osu: 74, karada: 1 },
    waza: { name: '街ごと', de: 22, ataru: 6, modoru: 29, nagasa: 1550, ryoku: 100, hirumi: 28, katamari: 20, osu: 84, susumu: 62, taeru: 1, taosu: true, karada: 2 },
    ougi: { name: '夜の街あかり', de: 18, ataru: 12, modoru: 40, nagasa: 2100, ryoku: 300, hirumi: 40, katamari: 28, osu: 100, taosu: true, susumu: 80, taeru: 2, karada: 2 }, nage: { ...nage, nagasa: 1150, ryoku: 130 } } },
]
