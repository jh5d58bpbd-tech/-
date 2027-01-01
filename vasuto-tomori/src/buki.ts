/** 武器の五段階。「怨霊をほどく」「国の境目を越える」「灯りを分ける」の三つがそろった時だけ進化する。倒すだけでは、進まない
 *  絵は本人の設定画「VASUTO 武器・五段階進化」を、そのまま切り抜いたもの（tools/buki/kiru.py） */
import { ClampToEdgeWrapping, DoubleSide, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace, TextureLoader, Vector3 } from 'three'
import type { Texture } from 'three'
import { sound } from '@hito/core/audio'
import type { Battle } from './battle'
import type { Walker } from './being'
import type { C3 } from './build'
import { petals } from './katana'
const E = import.meta.glob<string>('./buki/*.webp', { eager: true, import: 'default', query: '?url' })
export const ART = (id: string) => E[`./buki/${id}.webp`] ?? ''
/** 光は道を示す、闇は迷いを聞く、境目は待つ */
export type Zoku = '光' | '闇' | '境目'
type Waza = 'michi' | 'mamori' | 'miyaburi' | 'tome' | 'iyashi' | 'wakeru' | 'koe' | 'shizume' | 'hiki' | 'tobu' | 'kaeru'
export type Dan = { n: string; t: string; z: Zoku; w: Waza }
const d = (n: string, t: string, z: Zoku, w: Waza): Dan => ({ n, t, z, w })
/** kari は、絵はあるが段の名前の文章が無く、仮に付けたもの */
export const BUKI: Record<string, { name: string; kari?: boolean; dan: Dan[] }> = {
  yuki: { name: '帰り灯の鞄', dan: [d('帰り灯の鞄', '灯りを、ひとつ運べる。', '光', 'michi'), d('二灯', '灯りを二つ運べる。光で、道が少し見える。', '光', 'michi'), d('分け灯', '灯りを、仲間に分けられる。', '光', 'wakeru'), d('帰り道', '境目で、帰り道をひらく。', '境目', 'shizume'), d('月の帰り道', '光と闇を、いっしょに運ぶ。怨霊の本当の言葉が、きこえる。', '境目', 'kaeru')] },
  moku: { name: '聞き鈴', dan: [d('聞き鈴', '怨霊の気配が、わかる。', '闇', 'miyaburi'), d('二音', '光と闇の気配を、聞き分ける。', '境目', 'miyaburi'), d('迷い音', '迷った仲間の場所が、わかる。', '光', 'wakeru'), d('境目音', '争いが、少し止まる。', '境目', 'tome'), d('帰り音', '帰り道の音が、きこえる。', '光', 'kaeru')] },
  aya: { name: '待宵桜', dan: [d('待宵桜', '桜の花びらで、守る。', '光', 'mamori'), d('月桜', '月明かりで、幻を見破る。', '光', 'miyaburi'), d('影桜', '影の花びらで、動きを止める。', '闇', 'tome'), d('鈴桜', '鈴の音で、怨霊の本当の言葉を聞く。', '境目', 'koe'), d('帰り桜', '別れの夜に、再会の道を示す。', '境目', 'kaeru')] },
  mayoi: { name: '迷い糸', dan: [d('迷い糸', '通った道に、糸を残す。', '闇', 'michi'), d('赤糸', '仲間が糸をたどって、帰れる。', '光', 'wakeru'), d('傘糸', '傘と糸で、雨と闇を防ぐ。', '境目', 'shizume'), d('鬼糸', '鬼の力で、境目を越える。怖さではなく、守る力。', '境目', 'mamori'), d('帰り糸', '自分の帰り道と、仲間の帰り道をつなぐ。', '境目', 'kaeru')] },
  rino: { name: '止まった時計', dan: [d('止まった時計', '母の帰りを待つ、しるし。', '境目', 'tome'), d('星留め', '星の髪どめが、光る。', '光', 'michi'), d('目覚め', '壊れたドローンが、少しだけ飛んで、まわりを見る。', '光', 'miyaburi'), d('雨目', 'ネオンの雨の中で、道を見る。', '闇', 'tobu'), d('帰り時計', '止まった時間が少し動き、帰りの知らせが届く。', '境目', 'kaeru')] },
  ena: { name: '余白の記録帳', dan: [d('余白の記録帳', '記憶を、書きとめる。', '光', 'koe'), d('紙札', '紙札で、迷いを止める。', '闇', 'tome'), d('忘却', '忘れたい記憶を、余白に置く。', '闇', 'shizume'), d('境目', '光と闇の記録を、分けられる。', '境目', 'wakeru'), d('語り直し', '余白から、物語を語り直す。', '境目', 'kaeru')] },
  ren: { name: '帰り鳥の剣', dan: [d('帰り鳥の剣', '戦うための、剣。', '闇', 'hiki'), d('鉄鳥', '左胸の鉄の鳥が、鳴く。', '光', 'tobu'), d('守り鳥', '仲間を守る、盾になる。', '光', 'mamori'), d('境目鳥', '争いを止める音を、出す。', '境目', 'tome'), d('帰り鳥', '戦うためでなく、帰るために飛ぶ鳥。', '境目', 'kaeru')] },
  mori: { name: '石の大剣', dan: [d('石の大剣', '森を守る、剣。', '闇', 'mamori'), d('苔石', '守りが、つよくなる。', '闇', 'shizume'), d('芽の灯り', '仲間を、少し癒す。', '光', 'iyashi'), d('金継ぎ', 'ほおの金のひびとつながり、壊れたものを直す。', '境目', 'iyashi'), d('森の帰り剣', '森と人の、帰り道をひらく。', '境目', 'kaeru')] },
  neo: { name: '雨よけの傘', kari: true, dan: [d('雨よけの傘', '藍の傘で、雨をうける。', '闇', 'mamori'), d('波の傘', '傘に、波のもようがうかぶ。', '闇', 'shizume'), d('花びらの傘', 'かさねた花びらが、灯りをまもる。', '光', 'mamori'), d('宵飾りの傘', '飾りが鳴って、幻をはらう。', '境目', 'miyaburi'), d('夜明けの傘', 'とじても、ひらいても、帰る道の上。', '境目', 'kaeru')] },
  matsu: { name: '藍の筆', kari: true, dan: [d('藍の筆', '見たものを、線にする。', '闇', 'koe'), d('房の筆', '墨が、よくのびる。', '闇', 'hiki'), d('金巻の筆', '光る線を、ひく。', '光', 'tobu'), d('風の筆', '線が、風になる。', '光', 'shizume'), d('波の筆', '描いた波が、帰る人をはこぶ。', '境目', 'kaeru')] },
  machi: { name: '街灯の杖', kari: true, dan: [d('街灯の杖', '足もとを、てらす。', '光', 'michi'), d('大街灯の杖', '灯りが、大きくなる。', '光', 'mamori'), d('帯の街灯', '灯りを、つないでいく。', '光', 'wakeru'), d('花の街灯', '灯りのまわりに、人があつまる。', '境目', 'iyashi'), d('八つ灯の杖', '八つの街の灯りが、ひとつの杖に。', '境目', 'kaeru')] },
  hoshi: { name: '星の羅針盤', kari: true, dan: [d('星の羅針盤', '帰る方角を、さす。', '光', 'michi'), d('星鎖の羅針盤', '星を、つなぎとめる。', '光', 'tobu'), d('輪の羅針盤', '星の輪が、まわる。', '闇', 'hiki'), d('白夜の羅針盤', '夜のない空でも、迷わない。', '境目', 'miyaburi'), d('銀河の羅針盤', '遠くの人にも、方角がとどく。', '境目', 'kaeru')] },
  oto: { name: '鈴の笛', kari: true, dan: [d('鈴の笛', 'ひとつの音を、とどける。', '光', 'michi'), d('木の竪琴', '音が、かさなる。', '光', 'wakeru'), d('波の竪琴', '音の波が、争いをほどく。', '闇', 'tome'), d('鈴の竪琴', '鈴が、本当の言葉にこたえる。', '境目', 'koe'), d('帰り歌の琴', '未完の曲が、さいごまで鳴る。', '境目', 'kaeru')] },
  cat: { name: '猫の木札', kari: true, dan: [d('猫の木札', 'ここにいる、というしるし。', '闇', 'hiki'), d('耳の木札', '小さな足音も、ききのがさない。', '闇', 'miyaburi'), d('目の札', '暗がりで、目がひかる。', '闇', 'tome'), d('尾の剣', 'しっぽのように、しなる剣。', '境目', 'tobu'), d('月輪の剣', '気ままに出て、かならず帰る。', '境目', 'kaeru')] },
  cosmos: { name: '貝の杖', kari: true, dan: [d('貝の杖', '海の音が、きこえる。', '闇', 'koe'), d('真珠の杖', '真珠が、灯りをためる。', '光', 'iyashi'), d('波の杖', '波が、争いをさらう。', '闇', 'hiki'), d('潮の杖', '満ちて、引いて、守る。', '境目', 'shizume'), d('凪の杖', '帰る舟のために、海がしずまる。', '境目', 'kaeru')] },
}
/** さいごの姿になった時の、その人のひとこと */
export const KOE: Record<string, string> = { yuki: '光も、闇も。ぜんぶ持って、帰ろう。', moku: 'わん。（帰る音が、する）', aya: 'お別れの夜にも、桜は咲くのですね。', mayoi: 'わたしの道と、みんなの道。……つながった。', rino: '時計、うごいた。……まってる時間も、いっしょだったね。', ena: '空いた所に、つづきを書こう。みんなで。', ren: '行け。今度は、帰るために。', mori: '折れた所から、芽が出るんだ。', neo: '雨のむこうに、ちゃんと朝があるよ。', matsu: '描けたわ。帰ってくる人の、背中。', machi: '街のみんなが、手をふってるよ。', hoshi: '返事が来た。……記録しておく。', oto: 'つづき、できたよ。', cat: '……にゃ。', cosmos: '海が、しずかね。おかえり、って言ってる。' }
/** 段ごとに要る、[ほどいた怨霊, 越えた境目, 分けた灯り] */
export const IRU: [number, number, number][] = [[12, 1, 1], [50, 2, 4], [120, 4, 8], [220, 6, 14]]
/** [ほどいた, 越えた, 分けた, いまの段 0〜4] */
export type Ayumi = [number, number, number, number]
export const IRO: Record<Zoku, C3> = { 光: [1, 0.72, 0.32], 闇: [0.56, 0.42, 1], 境目: [0.95, 0.85, 0.8] }
/** つぎの段へ、三つともそろったか */
export const mitita = (a: Ayumi) => a[3] < 4 && IRU[a[3]].every((n, i) => a[i] >= n)
const TEX: Record<string, Texture> = {}
const tex = (id: string) => (TEX[id] ??= (() => { const t = new TextureLoader().load(ART(id)); t.colorSpace = SRGBColorSpace; t.wrapS = t.wrapT = ClampToEdgeWrapping; return t })())
/** 長物は手に、そのほかは胸の前に現れる */
const NAGA = new Set(['aya', 'ren', 'mori', 'neo', 'matsu', 'machi', 'hoshi', 'cosmos'])
type Kage = { m: Mesh<PlaneGeometry, MeshBasicMaterial>; w: Walker; t: number; l: number; k: number; hold: boolean }
/** 武器の姿。ため（合図と溜め）でうかび、はなすと（実行）ふりおろされ、うすれて消える（隙） */
export class Buki {
  private pool: Kage[] = []; private cd: Record<string, number> = {}
  constructor(private b: Battle, private dan: (id: string) => number) {}
  private get(w: Walker) { const id = w.id; if (!BUKI[id]) return null; let q = this.pool.find((o) => o.w === w && o.l > 0); if (!q) { q = this.pool.find((o) => o.l <= 0); if (!q) { const g = new PlaneGeometry(1, 1.25); g.translate(0, NAGA.has(id) ? 0.35 : 0, 0); q = { m: new Mesh(g, new MeshBasicMaterial({ transparent: true, depthWrite: false, side: DoubleSide, fog: false })), w, t: 0, l: 0, k: 0, hold: false }; q.m.renderOrder = 7; this.pool.push(q); this.b.g.view.scene.add(q.m) } q.w = w; const t = tex(id).clone(); t.needsUpdate = true; t.repeat.set(0.2, 0.5); q.m.material.map?.dispose(); q.m.material.map = t; q.m.material.needsUpdate = true; q.t = 0; q.k = 0 } q.m.material.map!.offset.set(this.dan(id) * 0.2, 0.5); return q }
  /** ためているあいだ、うかぶ */
  tame(w: Walker, lv: number) { const q = this.get(w); if (!q) return; q.hold = true; q.l = 1; q.t = 0; q.k += (Math.min(1, 0.45 + lv * 0.3) - q.k) * 0.14 }
  /** はなす。段に応じた力が、ひとつ出る */
  hanasu(w: Walker, lv: number, mine: boolean) {
    const q = this.get(w), D = BUKI[w.id]; if (!D) return; if (q) { q.hold = false; q.t = 0; q.l = 0.7; q.k = 1 } const k = this.dan(w.id), o = D.dan[k], c = IRO[o.z]; if (!mine || ((this.cd[w.id] ?? 0) > this.b.g.time && lv < 3)) return; this.cd[w.id] = this.b.g.time + 5; const b = this.b, p = w.pos.clone()
    b.blaze.ring(p, 3.2 + k * 0.5, c, o.z === '境目' ? [0.35, 0.3, 1] : c, 0.7); b.g.ui.tier(`${o.n}　${o.z}`); this.waza(o.w, w, k, lv); b.g.teach(`buki-${w.id}`, `${o.n}。${o.t}`, 4.5)
  }
  private waza(n: Waza, w: Walker, k: number, lv: number) {
    const b = this.b, g = b.g, p = w.pos.clone(), r = 3.6 + k * 0.5
    if (n === 'michi') { const to = g.saki, L = Math.hypot(to[0] - p.x, to[1] - p.z) || 1; for (let i = 1; i < 9; i++) b.wait(i * 0.07, () => { const x = p.x + ((to[0] - p.x) / L) * i * 1.1, z = p.z + ((to[1] - p.z) / L) * i * 1.1; g.dots.add(x, g.ground(x, z) + 0.25, z, 0, 0.25, 0, 0.55, IRO.光, 2.6) }); b.gauge = Math.min(1, b.gauge + 0.06) }
    else if (n === 'mamori') { b.bless(); b.guard(0.5) }
    else if (n === 'miyaburi') { b.unveil(); b.hush(p, r, 0.9); b.blaze.ring(p, r, [0.9, 0.92, 1], [0.5, 0.6, 1], 0.9) }
    else if (n === 'tome') { b.hush(p, r + 0.6, 1.5 + lv * 0.3); b.dusk(p, r, 0.9, 0.7) }
    else if (n === 'iyashi') b.heal(p, [0.6, 1, 0.7])
    else if (n === 'wakeru') { for (const m of g.mates) { m.cd = Math.min(m.cd, 0.15); b.blaze.ring(m.w.pos, 1.6, IRO.光, IRO.光, 0.5) } b.gauge = Math.min(1, b.gauge + 0.12) }
    else if (n === 'koe') { const f = b.near(p); if (f) { b.blaze.ring(f.pos, 2.4, [1, 0.86, 0.6], [0.45, 0.4, 1], 0.8); b.hit(f.pos, 0.6, f.shells[0] === 'gold' ? 'dark' : 'light', 2.2, 2); g.ui.say('', `「${f.words.replace(/[「」]/g, '')}」`, 2.4) } }
    else if (n === 'shizume') { b.drink(p, r + 2); b.shocks = b.shocks.filter((s) => s.p.distanceTo(p) > r + 5); b.guard(0.4) }
    else if (n === 'hiki') { b.pull(p, r + 1, 0.5); b.dusk(p, r, 0.6, 0.5) }
    else if (n === 'tobu') { for (const o of [-0.35, 0, 0.35]) { const f = b.near(p), y = (f ? Math.atan2(f.pos.x - p.x, f.pos.z - p.z) : w.yaw) + o; b.shots.push({ p: p.clone().setY(p.y + 1), vx: Math.sin(y) * 16, vz: Math.cos(y) * 16, t: 0, mine: true, c: IRO.光 }) } }
    else { this.waza('koe', w, k, lv); this.waza('shizume', w, k, lv); b.hush(p, r, 1.4); this.waza('wakeru', w, k, lv); petals.burst(p, 26, 4, 0, 0.1, 2.6); b.blaze.pillar(p, 1.2, 6, IRO.光, IRO.闇, 1.1); sound.chime(6) }
  }
  step(dt: number) {
    const cam = this.b.g.view.cam, R = new Vector3(1, 0, 0).applyQuaternion(cam.quaternion)
    for (const q of this.pool) { if (q.l <= 0) { q.m.visible = false; continue } const w = q.w, id = w.id, L = NAGA.has(id), t = this.b.g.time; if (q.hold) { q.t += dt; if (q.t > 0.12) { q.hold = false; q.t = 0; q.l = 0.3 } } else { q.t += dt; if (q.t >= q.l) { q.l = 0; continue } }
      const u = q.hold ? 0 : q.t / q.l, e = 1 - Math.pow(1 - u, 3), s = (L ? 1.75 : 1.15) * (0.75 + 0.25 * q.k); q.m.visible = w.rig.mesh.visible; q.m.quaternion.copy(cam.quaternion); const side = Math.sin(w.yaw) * R.x + Math.cos(w.yaw) * R.z >= 0 ? 1 : -1; q.m.rotateZ(q.hold ? -side * 0.25 + Math.sin(t * 3) * 0.05 : L ? -side * (0.25 + e * 1.5) : -side * e * 0.35)
      q.m.position.copy(w.pos).addScaledVector(R, side * (q.hold ? 0.62 : 0.62 + e * 0.5)); q.m.position.y += (L ? 0.95 : 1.15) + (q.hold ? Math.sin(t * 2.4) * 0.04 : e * 0.1); q.m.scale.setScalar(s * (q.hold ? 1 : 1 + e * 0.2)); q.m.material.opacity = q.hold ? 0.35 + 0.65 * q.k : 1 - Math.pow(u, 3) }
  }
  clear() { for (const q of this.pool) { q.l = 0; q.m.visible = false } }
}
