import { Vector3 } from 'three'
import type { PerspectiveCamera } from 'three'
import { sound } from '@hito/core/audio'
import type { Blaze } from './waza'
import type { Dots } from './fx'
import { LOOK } from './being'
import { L } from './look'
import { petals } from './katana'
/** 監督の台帳。場面ごとに、映像の核、舞台、光と質感、空気を決める。撮り方の秒わりは film.ts、読める形は docs/enshutsu.md */
export type Kuki = 'shizuku' | 'hana' | 'hokori' | 'yuge' | 'hinoko' | 'kiri' | 'ame'
export type En = { /** 映像の核 */ kaku: string; /** 被写体と舞台 */ butai: string; /** 光と質感 */ hikari: string; /** 石のぬれ、灯りのちらつき、風。0 から 1 */ nure: number; yure: number; kaze: number; /** 空気。毎秒の数 */ kuki: Partial<Record<Kuki, number>> }
const K = (kaku: string, butai: string, hikari: string, nure: number, yure: number, kaze: number, kuki: En['kuki']): En => ({ kaku, butai, hikari, nure, yure, kaze, kuki })
/** 国の空気。着いた時と、章のおわりで使う */
const KUNI: [string, string, number, number, number, En['kuki']][] = [
  ['雨のネオン通り。下を向いて歩く人の間', '看板の桃と青が、ぬれた石に縦にのびて映る。雨粒が石で跳ね、小さな輪になる', 1, 0.6, 0.35, { ame: 16, shizuku: 2, yuge: 1.2 }],
  ['墨で描いたような松の山道。結ばれた紙', '月明かりは冷たく白い。提灯だけが橙で、火がときどき細る。低い霧が足もとを流れる', 0.35, 0.8, 0.6, { kiri: 1.6, hana: 1.2 }],
  ['苔と木の根の奥。だれの声もしない森', '葉のすきまから青緑の光。枝先のしずくが落ち、胞子がゆっくり横へ流れる', 0.7, 0.3, 0.3, { shizuku: 2, hokori: 7 }],
  ['夕日の桟橋。待つ人の背中', '低い日が真横から当たり、影が長い。潮風で裾と髪が流れ、火の粉のような光が水ぎわを舞う', 0.6, 0.4, 0.95, { hokori: 5, hinoko: 1.5 }],
  ['星屑の荒野。遠くで黙っている機械', '灯りは足もとの小さな火と星だけ。乾いた砂ぼこりが、風の道を見せる', 0, 0.3, 0.75, { hokori: 8 }],
  ['音のない町。湯気は立つのに、鍋は鳴らない', '障子ごしのやわらかな光。湯気がまっすぐのぼり、風だけがない', 0.45, 0.35, 0.08, { yuge: 2.2, shizuku: 0.8 }],
  ['黒い鉄の壁と、閉じた倉', '炉の赤が下から当たる。さびた鉄に水がつたい、火の粉が横へ流れる', 0.5, 0.9, 0.5, { hinoko: 6, kiri: 0.8, shizuku: 0.8 }],
  ['輪郭のうすれた町。だれかのいない席', '灰まじりの白い光。灯りが消えかけては戻り、紙くずのような灰がゆっくり落ちる', 0.25, 1, 0.25, { hokori: 7, kiri: 1.4 }],
]
const TSUKU = ['急ぐ人の中で、二人だけが立ち止まる', '結ばれた言葉が、風で鳴っている', 'きれいなのに、だれの声もしない', '海が燃えるのは、だれかを待っているから', '空が広いほど、人は小さく、道は長い', '足音がきこえない、という音', '壁の中にも、帰りたい人がいる', '忘れられた席にも、灯りはともる'], OWARI = ['立ち止まっても、よかった', '言えた言葉は、軽い', '遠くても、声はとどく', '別れたあとの海は、やさしい', '見えないのは、無いからではない', 'はじめの一音は、だれかの息', '剣を置いた手が、いちばん重い', '名前をよばれて、輪郭がもどる']
const kuni = (i: number, kaku: string, yami = 0): En => { const [b, h, n, y, w, k] = KUNI[i]; return K(kaku, b, h, n, Math.max(0, y - yami), w, k) }
const MACHI = '夜明け前の小さな街。止まった時計塔と、ぬれた石畳'
/** 番号は FILMS の並び */
export const EN: Record<number, En> = {
  0: K('何年も鳴らなかった鐘が鳴り、灯りがゆれる', MACHI, '月は青く低い。軒からしずくが落ち、水たまりに輪ができる。鐘のあと、灯りだけが遅れてゆれる', 0.95, 0.9, 0.3, { shizuku: 4, kiri: 1.4 }),
  ...Object.fromEntries(TSUKU.map((k, i) => [i + 1, kuni(i, k)])), ...Object.fromEntries(OWARI.map((k, i) => [i + 14, kuni(i, k, 0.25)])),
  9: K('八つの灯りを背おって、暗いほうへ歩く', '古代塔へのびる石段', '塔の冷たい光が上から、背中の灯りが後ろから当たる。石のほこりが光の筋に浮く', 0.3, 0.6, 0.5, { hokori: 6, kiri: 1.4 }),
  10: K('鏡のように向きあう、同じ顔', '塔の奥。白い髪の少女', '二人の間にだけ、光と闇の境目がある', 0.5, 0.7, 0.2, { hokori: 5, kiri: 1.2 }),
  11: K('月がかけ、灯りが一つずつ細る', '塔の頂。かけていく月', '紫の空。灯りが息をするように弱くなる。風が強まり、裾が大きくゆれる', 0.35, 1, 0.95, { hokori: 6, kiri: 1.6 }),
  12: K('ただいま、と言える場所がある', '灯りのもどった街。迎える人たち', '窓の橙がぬれた石に映る。湯気と花びら。灯りはもう、ふるえない', 0.8, 0.2, 0.35, { yuge: 1.6, hana: 2.4, shizuku: 0.8 }),
  13: K('窓辺の小さな灯りが、いつもの夜になる', '数年後の街の、一つの窓', '手もとの灯りだけが暖かく、外は青い。ときどき、しずくの音', 0.6, 0.25, 0.25, { shizuku: 1.6, hana: 1 }),
  22: K('二度結んだ、鞄のひも', '朝の街。パン屋の前', '日は低く、石畳がぬれて光る。パンを焼く湯気が、斜めの光に浮く', 0.9, 0.3, 0.35, { shizuku: 2, yuge: 2.2, hokori: 4 }),
  23: K('だれもが急ぐ通りで、その人だけが止まっている', '雨のネムラの通り。サクラ', '雨は、まっすぐ。石の上で跳ね、ネオンが足もとで縦にのびる', 1, 0.55, 0.15, { ame: 20, shizuku: 2 }),
  24: K('てのひらの灯りが、息でゆれる', '門の外の紫の夜。ミライ', '手もとの小さな灯りが顔を下から照らす。星は多く、風はほとんどない', 0.4, 0.7, 0.2, { hokori: 7 }),
  25: K('消えかけた墨が、灯りで一度だけ動く', '森の中の画架。ウキヨ', '行灯の橙が横から紙に当たる。乾ききらない墨のつや。紙のほこり', 0.35, 0.75, 0.25, { hokori: 6, shizuku: 1 }),
  26: K('昼でも消さない、いちばん上の窓', 'マチオと、頭の上の街', '小さな窓の光が顔に落ちる。夕飯の湯気が、上からおりてくる', 0.5, 0.6, 0.2, { yuge: 2.2, hokori: 3 }),
  27: K('見えないのは、遠いから', '草の荒野。ソラとモク', '光は星だけ。乾いた草のほこりが、ゆっくり流れる', 0, 0.2, 0.6, { hokori: 7 }),
  28: K('声になる前の、息', '音のない町の広場。オト', '提灯が、歌の一音ごとにふるえる。湯気がまっすぐ。水たまりに輪', 0.7, 0.8, 0.08, { yuge: 1.8, shizuku: 1.6 }),
  29: K('待っている、ということは、わかる', '水路のそばの灯りと、猫', '月の冷たい光に、足もとの灯りが一つ。水ぎわの低い霧', 0.8, 0.45, 0.12, { kiri: 1.6, shizuku: 1.2 }),
  30: K('振っていた手を、おろすところ', '夕日の岸。アカリ', '日は真横。逆光で髪のふちが光る。潮風で裾が流れ、願いの光が水からあがる', 0.75, 0.35, 0.95, { hokori: 5, hinoko: 1.2 }),
  31: K('ひとつではなく、となりになる', '行灯をかこむ七人の手', '中心の火が、手と顔を下から照らす。茶の湯気。外は青く沈む', 0.55, 0.85, 0.15, { yuge: 2.4, hinoko: 1.4 }),
  32: K('鈴がひとつ鳴り、月の光が道になる', '祭りのあとの松の広場。サクラと待宵桜', '月は白く硬い。花びらは風下へ流れ、刃の上だけ光が走る', 0.5, 0.5, 0.65, { hana: 5, kiri: 1.4 }),
  33: K('置いた剣の音が、思ったより小さい', '黒鉄の倉の前。レン', '炉の赤が下から、扉のすきまの金が前から。火の粉と、鉄をつたう水', 0.5, 0.95, 0.4, { hinoko: 6, shizuku: 1.2 }),
}
/** 名シーン「序章と旅立ち」の十場面 */
export const EN2: En[] = [...[0, 1, 2, 3].map((i) => K(['小さな荷物を、両手で受けとる', '見なれた通りを、今日だけゆっくり歩く', 'ぶつかりそうな距離で、月を見ている人', '門をくぐる、最初の一歩'][i], MACHI, '窓の橙がぬれた石に映る。軒のしずくと、朝の湯気', 0.85, 0.45, 0.3, { shizuku: 1.8, yuge: 1.6, hokori: 3 })), ...['世界は、思っていたより広い', 'せかす声の正体と、目があう', '息をととのえる、その一秒', 'はい、半分こ', '三つの想いが、一つの火に重なる'].map((k) => kuni(0, k)), kuni(1, '月は、だれの道も同じ明るさで照らす')]
for (const i of [7, 8]) EN2[i] = { ...EN2[i], kuki: { ...EN2[i].kuki, hinoko: 5 }, yure: 1 }
/** レンズ。寄るほど長く、引くほど広く。写る大きさは変えず、奥ゆきだけが変わる */
export const lens = (far: number) => far < 0.2 ? 0.72 : far < 0.45 ? 0.84 : far > 1.25 ? 1.24 : far > 0.8 ? 1.12 : 1
/** 35mm フィルムに直した時の、およその長さ */
export const mm = (far: number) => Math.round(12 / Math.tan((17 * lens(far) * Math.PI) / 180))
/** 台詞のあとの、音と景色だけの間（秒）。切りかえの前は短く、場面のおわりは二秒 */
export const YOIN = { cut: 0.7, end: 2 }
type Drop = { p: Vector3; t: number; ring: boolean }
/** 場面のあいだだけ働く。空気を出し、風と灯りをゆらす */
export class Kantoku {
  private en: En | null = null; private d: Drop[] = []; private due: Partial<Record<Kuki, number>> = {}; private t = 0; private oto = 0
  constructor(private dots: Dots, private blaze: Blaze, private floor: (x: number, z: number) => number) {}
  call(e: En | null) { this.en = e; this.d = []; this.due = {}; L.uNure.value = e?.nure ?? 0; L.uYure.value = e?.yure ?? 0; LOOK.kaze = 0 }
  /** 手で持ったカメラの、息。寄るほど小さく、見えるか見えないか */
  breathe(c: PerspectiveCamera, far: number, k: number) { if (!k) return; const t = this.t, a = 0.0021 * k * (0.7 + Math.min(1, far) * 0.5); c.rotateX((Math.sin(t * 1.42) + 0.35 * Math.sin(t * 2.9 + 1)) * a); c.rotateY((Math.sin(t * 0.83 + 2) + 0.4 * Math.sin(t * 1.9)) * a * 0.9); c.rotateZ(Math.sin(t * 0.61 + 4) * a * 0.55) }
  step(dt: number, at: Vector3, far: number) {
    const t = (this.t += dt), E = this.en; if (!E) return; const R = Math.random, w = Math.min(9, 1.5 + far * 7), sp = (y0: number, y1: number) => { const x = at.x + (R() - 0.5) * 2 * w, z = at.z + (R() - 0.5) * 2 * w; return new Vector3(x, this.floor(x, z) + y0 + R() * (y1 - y0), z) }, g = E.kaze * (0.55 + 0.3 * Math.sin(t * 0.71) + 0.15 * Math.sin(t * 2.13 + 1)); LOOK.kaze = g; const s = 0.6 + Math.min(1, far) * 0.6
    for (const k of Object.keys(E.kuki) as Kuki[]) {
      let n = (this.due[k] ?? R()) + E.kuki[k]! * dt; while (n >= 1) { n--
        if (k === 'shizuku') { const p = sp(0, 0), h = 2.6; this.dots.add(p.x, p.y + h, p.z, 0, -0.6, 0, 0.07 * s, [0.6, 0.78, 1], 0.62, 11); this.d.push({ p, t: 0.63, ring: true }) }
        if (k === 'ame') this.d.push({ p: sp(0, 0), t: R() * 0.2, ring: R() < 0.55 })
        if (k === 'hana') petals.add(sp(1, 2.8), new Vector3(0.5 + g * 1.6, -0.1, 0.25), 0, 0.075, 4.5)
        if (k === 'hokori') { const p = sp(0.2, 2.4); this.dots.add(p.x, p.y, p.z, 0.1 + g * 1.1, (R() - 0.5) * 0.14, 0.05, (0.035 + R() * 0.045) * s, [0.8, 0.7, 0.52], 4) }
        if (k === 'yuge') { const p = sp(0.2, 0.7); this.dots.add(p.x, p.y, p.z, g * 0.7, 0.42, 0, 0.9 * s, [0.075, 0.07, 0.075], 3.6, -0.03) }
        if (k === 'hinoko') { const p = sp(0.1, 1); this.dots.add(p.x, p.y, p.z, g * 1.6 + (R() - 0.5) * 0.4, 0.7 + R() * 0.7, (R() - 0.5) * 0.4, (0.035 + R() * 0.035) * s, [1.7, 0.66, 0.2], 1.6 + R(), -0.1) }
        if (k === 'kiri') { const p = sp(0.05, 0.4); this.dots.add(p.x, p.y, p.z, 0.18 + g * 0.5, 0.02, 0, 2.2 * s, [0.05, 0.062, 0.1], 5.5) }
      } this.due[k] = n }
    // 落ちた水は、輪と、小さな跳ねになる
    this.oto -= dt; this.d = this.d.filter((o) => { if ((o.t -= dt) > 0) return true; const p = o.p, c: [number, number, number] = [0.42, 0.55, 0.8]; if (o.ring) this.blaze.ring(p, 0.34 * s, c, c, 0.6, 0.03); for (let i = 0; i < 3; i++) { const a = R() * 6.28; this.dots.add(p.x, p.y + 0.04, p.z, Math.cos(a) * 0.7, 0.9 + R() * 0.6, Math.sin(a) * 0.7, 0.04 * s, [0.5, 0.65, 0.95], 0.28, 6) } if (E.kuki.shizuku && !E.kuki.ame && this.oto < 0) { this.oto = 0.9 + R() * 1.6; sound.shizuku() } return false })
  }
}
