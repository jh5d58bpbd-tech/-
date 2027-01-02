/** 道の仕掛け。国ごとに、その国の怨霊の気持ちが、道そのものに残ったもの
 *  どれも、休み → 合図 → 実行 → 隙 の四つでまわる。決まりは一つ：光でおこす（敵だけを巻きこむ）、闇でねむらせる（しばらく止まる）
 *  そばの「消えた灯籠」に灯りを分けると、そのあたりの仕掛けは、もう鳴らない */
import { Mesh, Vector3 } from 'three'
import { sound } from '@hito/core/audio'
import { Build } from './build'
import type { C3 } from './build'
import type { Game } from './game'
import type { Land } from './land'
import { L, WORLD, paint } from './look'
import { COL } from './parts'
type St = 'rest' | 'omen' | 'act' | 'gap' | 'off'
type Ana = { k: number; p: Vector3; /** 道の向き */ y: number; st: St; t: number; m: Mesh; /** だれが動かしたか。自分なら、自分は打たれない */ mine: boolean; n: number; done?: boolean; hp?: boolean; spin: number; seen: boolean }
const RED: C3 = [1, 0.22, 0.28], RED2: C3 = [0.7, 0.1, 0.35], SUN: C3 = [1, 0.72, 0.32], YAMI: C3 = [0.56, 0.42, 1], SNOW: C3 = [0.95, 0.95, 1]
/** [休み, 合図, 実行, 隙] の秒 */
const MA: [number, number, number, number][] = [[1.1, 1.05, 0.5, 1.5], [1.2, 1.1, 3.2, 1.6], [0.8, 1.15, 1.7, 2.2], [1.3, 1.2, 0.5, 1.5], [0.9, 1.2, 0.3, 2.2], [1.3, 1.1, 1.1, 1.6], [0.9, 1, 0.22, 1.5], [1.5, 1.3, 1.5, 1.2]]
export const WANA: { name: string; say: string; tone: C3 }[] = [
  { name: '急ぎ水', say: '水たまりに、急ぎ足の電気が走る。光って、消えたあとが、わたり時。', tone: [0.35, 0.85, 1] },
  { name: '回る月影', say: '灯籠の影が、同じ所をまわる。影の来たほうへ、くぐる。', tone: [0.75, 0.8, 1] },
  { name: 'さみしい花', say: '近づくと、ふくらんで霧をはく花。にげずに、すぐとなりで立ち止まると……。', tone: [0.75, 0.5, 1] },
  { name: '引き潮', say: '道を、潮が横ぎる。線がみちる前に、わたりきる。', tone: [0.45, 0.9, 1] },
  { name: '落ち星', say: '輪の中に、星が落ちる。落ちた星は、光で打てば、怨霊へとんでいく。', tone: [0.6, 0.78, 1] },
  { name: '鳴らない鐘', say: '鐘がふくらんだら、見える音が来る。「よける」で、くぐる。', tone: [0.85, 0.92, 1] },
  { name: '鉄の槌', say: '決まった拍で、槌がおりる。おりたあとは、しばらく上がらない。', tone: [1, 0.55, 0.25] },
  { name: '消える床', say: '床が白くなって、消える。名前を呼ぶように、立ち止まらずに。', tone: [1, 0.9, 0.85] },
]
/** ぬしの核。国の仕掛けを光でおこして当てると、あらわれる（物語 完全版「怨霊と大型ボスの対応表」から） */
const KAKU: [string, string][] = [['動力が 見えた', '走りつづける機械。急ぎ水を光でおこして当てれば、動力が見える。'], ['幻が ほどけた', '月の裏に、本当のすがた。回る月影を光でおこして当てる。'], ['水脈が つながった', '根が、ひとりで立っている。さみしい花を、ともして近くへ。'], ['潮が かわった', '潮を、こちらの光で動かす。引き潮を、ぬしのほうへ。'], ['合図が もどった', '音のない空。落ちた星を光で打てば、ぬしまで届く。'], ['つづきが 鳴った', '曲は、とちゅう。鳴らない鐘を、光で鳴らす。'], ['継ぎ目が 光った', '鎧の継ぎ目は、槌の下。光でおこした槌へ、ぬしをさそう。'], ['名前が のこった', '消える床を、光でともす。名前が残れば、ぬしは立ちどまる。']]
const T6 = 6.2832
/** 仕掛けの立体。動くところだけ */
const katachi = (k: number) => {
  const b = new Build(), W: C3 = [0.34, 0.36, 0.42]
  if (k === 0) { b.at(0, 0.02, 0, 0, () => { const R = [1.72, 1.6, 1.32, 1.24, 0.86, 0.78, 0.4, 0.32, 0.01], n = 26; for (let j = 0; j < 8; j++) b.lathe([[R[j], 0.02 + j * 0.003], [R[j + 1], 0.023 + j * 0.003]], n, j % 2 ? { c: [0.03, 0.07, 0.11], e: [0.008, 0.05, 0.075] } : { c: [0.012, 0.024, 0.05], e: [0.004, 0.022, 0.045] }) }); for (let i = 0; i < 3; i++) b.at(Math.sin(i * 2.1) * 1.75, 0, Math.cos(i * 2.1) * 1.75, 0, () => { b.lathe([[0.16, 0], [0.13, 0.5], [0.17, 0.55], [0.02, 0.6]], 8, { c: [0.1, 0.11, 0.15], k: 6 }); b.at(0, 0.58, 0, 0, () => b.lathe([[0.07, 0], [0.1, 0.1], [0.02, 0.2]], 8, { c: [0.1, 0.3, 0.4], e: [0.2, 1, 1.3] })) }) }
  else if (k === 1) { b.lathe([[0.5, 0], [0.42, 0.2], [0.2, 0.3], [0.17, 1.1], [0.42, 1.25], [0.42, 1.32]], 6, { c: COL.stone, k: 3 }); b.at(0, 1.32, 0, 0, () => b.box(0.42, 0.42, 0.42, { c: [0.1, 0.1, 0.14], e: [0.16, 0.2, 0.42] })); b.at(0, 1.74, 0, 0, () => b.lathe([[0.66, 0], [0.5, 0.15], [0.12, 0.42], [0.01, 0.6]], 6, { c: COL.stone, k: 3 })) }
  else if (k === 2) { for (let i = 0; i < 7; i++) b.at(0, 0.5, 0, (i / 7) * T6, () => b.at(0, 0, 0.1, 0, () => b.lathe([[0.02, 0], [0.24, 0.3], [0.2, 0.7], [0.02, 1]], 5, { c: [0.3, 0.14, 0.5], e: [0.16, 0.06, 0.34] }), 0.75)); b.lathe([[0.1, 0], [0.08, 0.5]], 6, { c: [0.1, 0.25, 0.1] }); b.at(0, 0.55, 0, 0, () => b.lathe([[0.2, 0], [0.24, 0.14], [0.02, 0.3]], 9, { c: [0.6, 0.5, 0.2], e: [0.9, 0.6, 0.9] })); for (let i = 0; i < 5; i++) b.at(0, 0.03, 0, i * 1.26, () => b.at(0, 0, 0.2, 0, () => b.box(0.34, 0.03, 0.8, { c: [0.08, 0.28, 0.1] }, 0.5))) }
  else if (k === 3) { for (const e of [-1, 1]) b.at(e * 3.9, 0, 0, 0, () => { b.lathe([[0.3, -0.3], [0.24, 0.7], [0.3, 0.75], [0.02, 0.9]], 8, { c: [0.4, 0.24, 0.18], k: 2 }); b.at(0, 0.95, 0, 0, () => b.lathe([[0.1, 0], [0.16, 0.14], [0.1, 0.3], [0.01, 0.34]], 8, { c: [0.1, 0.4, 0.5], e: [0.2, 0.9, 1.2] })) }); b.at(0, 0.03, 0, 0, () => b.box(7.4, 0.04, 0.16, { c: [0.6, 0.6, 0.6], e: [0.1, 0.35, 0.45] })) }
  else if (k === 4) b.lathe([[0.02, -0.5], [0.42, 0], [0.02, 0.62]], 6, { c: [0.3, 0.4, 0.7], e: [0.9, 1.3, 2.2] })
  else if (k === 5) { for (const e of [-0.9, 0.9]) b.tube([[e, -0.2, 0], [e * 0.92, 2.5, 0]], 0.1, { c: W, k: 3 }, 6); b.tube([[-1.15, 2.45, 0], [0, 2.68, 0], [1.15, 2.45, 0]], 0.12, { c: W, k: 3 }, 6); b.at(0, 1.2, 0, 0, () => b.lathe([[0.56, 0], [0.5, 0.16], [0.38, 0.72], [0.16, 1.02], [0.04, 1.3]], 14, { c: [0.3, 0.33, 0.4], e: [0.05, 0.07, 0.12], k: 6 }, 1.5, true)) }
  else if (k === 6) { b.box(2.5, 1.1, 2.5, { c: [0.16, 0.165, 0.19], k: 6 }, 0.96, 0.8); b.at(0, 0.06, 0, 0, () => b.box(2.56, 0.14, 2.56, { c: [0.3, 0.12, 0.04], e: [1.1, 0.4, 0.1] })); b.at(0, 1.1, 0, 0, () => b.lathe([[0.42, 0], [0.42, 5]], 10, { c: [0.24, 0.24, 0.28], k: 6 })); for (const e of [-0.85, 0.85]) b.at(e, 1.1, 0, 0, () => b.lathe([[0.12, 0], [0.12, 5]], 7, { c: [0.3, 0.2, 0.12], k: 6 })) }
  else { for (let i = 0; i < 9; i++) b.at(((i % 3) - 1) * 1.15, 0.03, (Math.floor(i / 3) - 1) * 1.15, 0.02 * (i - 4), () => b.box(1.06, 0.05, 1.06, { c: [0.8, 0.76, 0.72], e: [0.1, 0.09, 0.09] })) }
  return b.geo
}
/** 消えた灯籠 */
const toro = (on: boolean) => { const b = new Build(); b.lathe([[0.52, 0], [0.44, 0.22], [0.22, 0.34], [0.18, 1.05], [0.46, 1.2], [0.46, 1.28]], 6, { c: COL.stone, k: 3 }); b.at(0, 1.28, 0, 0, () => b.box(0.46, 0.46, 0.46, on ? { c: [0.8, 0.5, 0.2], e: [2.3, 1.25, 0.42] } : { c: [0.04, 0.04, 0.06] })); b.at(0, 1.74, 0, 0, () => b.lathe([[0.72, 0], [0.56, 0.16], [0.14, 0.46], [0.07, 0.62], [0.01, 0.74]], 6, { c: COL.stone, k: 3 })); return b.geo }

export class Wana {
  ana: Ana[] = []; toro: { p: Vector3; on: boolean; m: Mesh; ray: number }[] = []; /** 速さ。刻がすすむほど、せわしなくなる。ほどけた国では、みな眠る */ pace = 0.8; asleep = false
  constructor(private g: Game, private D: Land, lit: number) {
    const w = D.seeds, id = D.id, acc: number[] = [0]; for (let i = 1; i < w.length; i++) acc.push(acc[i - 1] + Math.hypot(w[i][0] - w[i - 1][0], w[i][1] - w[i - 1][1]))
    const ok = ([x, z]: [number, number]) => z < 22 && Math.hypot(x - D.A[0], z - D.A[1]) > 11.2 && Math.hypot(x - D.B[0], z - D.B[1]) > 9.8 && Math.hypot(x - D.C[0], z - D.C[1]) > 12 && Math.abs(z + 31) > 7.6 && D.toro.every(([a, b]) => Math.hypot(a - x, b - z) > 2.6) && !(D.id < 4 && Math.hypot(x, z - 18) < 3)
    const gap = [5.2, 7.5, 6, 6.4, 5.4, 8, 5.4, 4.8, 7][id]; let last = -9; w.forEach((q, i) => { if (acc[i] - last < gap || !ok(q)) return; last = acc[i]; const n = this.ana.length; this.put(id === 8 ? n % 8 : id, q, i, n) })
    // 枝道にも
    for (const e of D.michi.eda ?? []) for (let i = 1; i < e.length; i++) { const q: [number, number] = [(e[i - 1][0] + e[i][0]) / 2, (e[i - 1][1] + e[i][1]) / 2]; if (ok(q) && this.ana.every((a) => Math.hypot(a.p.x - q[0], a.p.z - q[1]) > 4.6)) this.put(id === 8 ? this.ana.length % 8 : id, q, -1, this.ana.length, Math.atan2(e[i][0] - e[i - 1][0], e[i][1] - e[i - 1][1])) }
    // はじめの三つの国は、広場のふちにも二つ。敵を呼びこめば、仕掛けが味方になる
    if (id < 3 || id === 6) for (const [x, z] of [D.A, D.B, D.C]) for (const s of [-1, 1]) this.put(id, [x + s * 4.6, z + s * 1.6], -1, this.ana.length, 0)
    else for (const s of [-1, 1]) this.put(id === 8 ? (s < 0 ? 4 : 5) : id, [D.C[0] + s * 5.2, D.C[1] + s * 1.8], -1, this.ana.length, 0)
    D.toro.forEach(([x, z], i) => { const on = !!(lit & (1 << i)), m = new Mesh(toro(on), paint(WORLD)); m.position.set(x, g.ground(x, z), z); m.castShadow = true; g.view.scene.add(m); D.P.hits.push({ x, z, r: 0.5 }); D.P.lm.add(x, z, 11, [0.95, 0.55, 0.2], 11 + i); D.P.lm.add(x, z, 4, [0.5, 0.35, 0.18], 11 + i); this.toro.push({ p: m.position.clone(), on, m, ray: 0 }) }); this.lamps()
  }
  private put(k: number, [x, z]: [number, number], i: number, n: number, y = 0) {
    const w = this.D.seeds; if (i >= 0) { const a = w[Math.max(0, i - 2)], b = w[Math.min(w.length - 1, i + 2)]; y = Math.atan2(b[0] - a[0], b[1] - a[1]) } const off = k === 1 ? 1.3 * (n % 2 ? 1 : -1) : k === 5 ? 2.5 * (n % 2 ? 1 : -1) : k === 2 ? 1.1 * (n % 2 ? 1 : -1) : k === 3 ? 0 : 0.5 * (n % 2 ? 1 : -1); const P = this.D.P, aki = (o: number) => { const X = x + Math.cos(y) * o, Z = z - Math.sin(y) * o; return Math.min(2.6, ...P.hits.map((h) => Math.hypot(h.x - X, h.z - Z) - ('r' in h ? h.r : Math.max(h.w, h.d) / 2))) + Math.min(0, this.D.inside(X, Z) - 1) * 2 }, kouho = off ? [off, -off, off * 0.6, -off * 0.6] : [0], o = kouho.reduce((m, q) => (aki(q) > aki(m) + 0.3 ? q : m)); const p = new Vector3(x + Math.cos(y) * o, 0, z - Math.sin(y) * o); p.y = this.g.ground(p.x, p.z)
    const m = new Mesh((GEO[k] ??= katachi(k)), (MAT ??= paint(WORLD))); m.position.copy(p); m.rotation.y = y; m.castShadow = false; this.g.view.scene.add(m); if (k === 1) this.D.P.hits.push({ x: p.x, z: p.z, r: 0.45 }); if (k === 5) this.D.P.hits.push({ x: p.x, z: p.z, w: 2, d: 0.4, ry: y }); const a: Ana = { k, p, y, st: 'rest', t: (n * 0.83) % 2.2, m, mine: false, n, spin: n % 2 ? 1 : -1, seen: false }; if (k === 6) this.D.P.hits.push({ x: p.x, z: p.z, w: 2.3, d: 2.3, ry: y, on: () => a.st === 'gap' && a.t < 1 }); this.ana.push(a)
  }
  /** 灯籠の灯りを、地面の明かりへ */
  private lamps() { const on = L.uOn.value as Float32Array; this.toro.forEach((q, i) => { on[11 + i] = q.on ? 1 : 0 }); this.D.P.lm.bake(on) }
  /** いちばん近い、消えた灯籠 */
  get dark() { const p = this.g.me.pos; return this.toro.findIndex((q) => !q.on && Math.hypot(q.p.x - p.x, q.p.z - p.z) < 2.3) }
  light(i: number) { const q = this.toro[i], g = this.g; q.on = true; q.m.geometry.dispose(); q.m.geometry = toro(true); this.lamps(); g.bt.blaze.ring(q.p, 9, SUN, [0.35, 0.75, 1], 1.4); g.bt.blaze.ring(q.p, 5, SUN, SUN, 0.9); g.bt.blaze.pillar(q.p, 1, 6, SUN, [1, 0.5, 0.3], 1.6); g.dots.burst(q.p, 46, 4, SUN, 0.45, 3); for (const a of this.ana) if (this.near_(a, q.p)) this.sleep(a) }
  private near_(a: Ana, p: Vector3) { return Math.hypot(a.p.x - p.x, a.p.z - p.z) < 17 }
  private quiet(a: Ana) { return this.asleep || this.toro.some((q) => q.on && this.near_(a, q.p)) }
  private sleep(a: Ana) { a.st = 'off'; a.t = 0; a.mine = false }
  private len(a: Ana) { const q = MA[a.k], k = a.st === 'rest' ? q[0] / this.pace : a.st === 'omen' ? Math.max(0.85, q[1] / this.pace) : a.st === 'act' ? q[2] : a.st === 'gap' ? q[3] : 7.5; return a.k === 7 && a.st === 'act' ? 1.5 : k }
  /** 打つ。自分でおこした時は、敵だけ */
  private hit(a: Ana, p: Vector3, r: number, dmg = 2) { const b = this.g.bt; if (b.foes.length) this.utu(p, r, a.mine ? 'light' : 'dark', a.mine ? dmg * 1.6 : dmg, 9, 4); if (!a.mine) this.ouch(p, r) }
  private kaku = -9
  private utu(p: Vector3, r: number, el: 'light' | 'dark', dmg: number, kb = 5, up = 0) { const b = this.g.bt; if (el === 'light' && this.g.time - this.kaku > 5) { const f = b.foes.find((q) => q.big && q.live && q.gap <= 0 && Math.hypot(q.pos.x - p.x, q.pos.z - p.z) < r + q.k.r); if (f) { this.kaku = this.g.time; f.crack(2.6); this.g.ui.tier(KAKU[this.D.id]?.[0] ?? '帰り道が 見えた'); b.blaze.ring(f.pos, 6, SUN, SNOW, 0.8); b.blaze.pillar(f.pos, 1.4, 6, SUN, [0.35, 0.75, 1], 0.9); sound.chime(6) } } b.mute = true; b.hit(p, r, el, dmg, kb, up); b.mute = false }
  /** 道の仕掛けでは、さいごの一つの心は、とられない */
  private ouch(p: Vector3, r: number) { const g = this.g, m = g.me.pos, d = Math.hypot(m.x - p.x, m.z - p.z); if (d > r + 0.1 || g.safe > 0 || g.bt.busy) return; if (g.bt.hearts > 1 || g.bt.run) g.bt.burn(p, r); else { g.safe = 1.2; g.kick.set(((m.x - p.x) / (d || 1)) * 9, 0, ((m.z - p.z) / (d || 1)) * 9); sound.play('guard') } }
  private omen(a: Ana) {
    const g = this.g, B = g.bt.blaze, l = this.len(a), c: [C3, C3] = a.mine ? [SUN, [0.35, 0.75, 1]] : [RED, RED2], dead = (q: { t: number; l: number }) => { if (a.st !== 'omen') q.t = q.l }, put = (f: 4 | 17, l_ = l) => B.put(f, c[0], c[1], l_, dead)
    if (a.k === 0) { const o = put(4); o.m.scale.set(1.8, 1, 1.8); o.m.position.set(a.p.x, a.p.y + 0.12, a.p.z); sound.play('pulse', 1.5) }
    else if (a.k === 1) { const o = put(17); o.m.position.set(a.p.x, a.p.y + 0.12, a.p.z); o.m.rotation.y = a.y + a.spin * 1.2; o.m.scale.set(0.9, 1, 4.3); B.suke(o, ...c); sound.play('listen', 0.5) }
    else if (a.k === 2) { const o = put(4); o.m.scale.set(2.5, 1, 2.5); o.m.position.set(a.p.x, a.p.y + 0.12, a.p.z); sound.play('gather', 1.5) }
    else if (a.k === 3) { const o = put(17); o.m.scale.set(1.9, 1, 7.6); o.m.rotation.y = a.y + 1.5708 * a.spin; const s = a.y + 1.5708 * a.spin; o.m.position.set(a.p.x - Math.sin(s) * 3.8, a.p.y + 0.14, a.p.z - Math.cos(s) * 3.8); sound.play('beam', 0.6) }
    else if (a.k === 4) { const o = put(4); o.m.scale.set(1.9, 1, 1.9); o.m.position.set(a.p.x, a.p.y + 0.12, a.p.z); sound.play('listen', 1.8) }
    else if (a.k === 5) { const o = B.put(12, SNOW, [0.5, 0.6, 1], l, (q, k) => { q.m.scale.setScalar(1.3 * (1 - k * 0.6)); dead(q) }); o.m.position.set(a.p.x, a.p.y + 1.6, a.p.z); sound.play('gather', 0.8) }
    else if (a.k === 6) { const o = put(4); o.m.scale.set(1.75, 1, 1.75); o.m.position.set(a.p.x, a.p.y + 0.12, a.p.z); sound.play('guard', 0.5) }
    else { const o = put(4); o.m.scale.set(1.9, 1, 1.9); o.m.position.set(a.p.x, a.p.y + 0.14, a.p.z); sound.play('memory', 1.3) }
  }
  private fire(a: Ana) {
    const g = this.g, b = g.bt, B = b.blaze, c = WANA[a.k].tone, p = a.p; a.hp = false
    if (a.k === 0) { const r = a.mine ? 3 : 1.75; B.pillar(p, 1.4, 3.4, c, [0.2, 0.3, 1], 0.45); B.ring(p, r + 0.6, c, [0.2, 0.4, 1], 0.4); B.lamp(p, 3, c, 0.35); this.hit(a, p, r); sound.play('just', 0.7); for (let i = 0; i < 14; i++) g.dots.add(p.x + (Math.random() - 0.5) * 3, p.y + Math.random() * 1.6, p.z + (Math.random() - 0.5) * 3, 0, 1, 0, 0.3, c, 0.35) }
    else if (a.k === 1) { const o = B.put(17, a.mine ? SUN : RED, a.mine ? [0.4, 0.7, 1] : RED2, this.len(a) + 0.2, (q) => { q.m.rotation.y = a.y + a.spin * (1.2 + a.t * 1.95); q.m.material.uniforms.uG.value = 0.6; if (a.st !== 'act') q.t = q.l }); o.m.position.set(p.x, p.y + 0.13, p.z); o.m.scale.set(0.9, 1, 4.3); B.suke(o, a.mine ? SUN : RED, a.mine ? [0.4, 0.7, 1] : RED2); sound.play('swing', 0.5) }
    else if (a.k === 2) { if (a.mine) { this.bloom(a); return } sound.play('swirl', 0.8); for (let i = 0; i < 26; i++) { const q = Math.random() * T6, v = 1 + Math.random() * 2; g.dots.add(p.x, p.y + 0.9, p.z, Math.sin(q) * v, 0.4, Math.cos(q) * v, 0.9, [0.55, 0.3, 0.9], 1.6) } const o = B.put(4, c, [0.4, 0.1, 0.6], 1.7); o.m.scale.set(2.5, 1, 2.5); o.m.position.set(p.x, p.y + 0.12, p.z) }
    else if (a.k === 3) { const s = a.y + 1.5708 * a.spin, sx = Math.sin(s), cz = Math.cos(s), r = B.put(7, c, [0.05, 0.4, 0.75], 0.6, (q, k) => { const u = (k - 0.5) * 9; q.m.position.set(p.x + sx * u, p.y, p.z + cz * u) }); r.m.rotation.y = s; r.m.scale.set(1.6, 1.5, 1.7); sound.play('beam', 0.9); const r_ = a.mine ? 2 : 1.05; for (let i = 0; i < 5; i++) b.wait(i * 0.09, () => { const u = (i - 2) * 1.75, q = new Vector3(p.x + sx * u, p.y, p.z + cz * u); this.hit(a, q, r_, 1); if (!a.mine && Math.hypot(g.me.pos.x - q.x, g.me.pos.z - q.z) < 1.1) g.kick.set(sx * 8, 0, cz * 8) }) }
    else if (a.k === 4) { B.pillar(p, 1.3, 4, c, [0.3, 0.3, 1], 0.5); B.ring(p, 3, c, [0.4, 0.4, 1], 0.45); b.shake += 0.25; this.hit(a, p, a.mine ? 3 : 1.85); sound.play('heavy', 1.4) }
    else if (a.k === 5) { for (let k = 0; k < 2; k++) b.wait(k * 0.55, () => { B.ring(p, 7.6, a.mine ? SUN : SNOW, [0.5, 0.6, 1], 0.8, 0.14, 0.08); if (a.mine) this.utu(p, 6, 'light', 1.6, 8, 2); else b.shocks.push({ p: p.clone(), r: 0.6, max: 7.4, hit: false }); sound.play('listen', 0.55 + k * 0.1) }) }
    else if (a.k === 6) { B.ring(p, 3, c, [1, 0.3, 0.1], 0.4); g.dots.burst(p, 18, 5, c, 0.35, 1.4); b.shake += 0.3; this.hit(a, p, a.mine ? 2.6 : 1.7, 3); sound.play('heavy', 0.8) }
    else { const o = B.put(4, a.mine ? SUN : SNOW, a.mine ? [0.4, 0.7, 1] : [0.8, 0.7, 0.9], 1.5); o.m.scale.set(1.9, 1, 1.9); o.m.position.set(p.x, p.y + 0.14, p.z); B.pillar(p, 1.4, 3, SNOW, [0.8, 0.7, 0.9], 0.8); sound.play('swirl', 1.6); this.hit(a, p, a.mine ? 2.6 : 1.9, 1.5) }
  }
  /** さみしい花が、咲く。心が、ひとつもどる（一輪につき、いちど） */
  private bloom(a: Ana) { const g = this.g; if (!a.done) { a.done = true; g.bt.heal(a.p, [0.6, 1, 0.7]); g.ui.say('', '花が、ひらいた。だれかを、待っていただけだった。', 3) } g.bt.blaze.pillar(a.p, 1, 4, [0.6, 1, 0.7], [1, 0.6, 0.9], 1); g.bt.blaze.ring(a.p, 3.6, [0.6, 1, 0.7], SUN, 0.8); if (g.bt.foes.length) { this.utu(a.p, 4, 'light', 2.4, 3, 1); g.bt.hush(a.p, 4, 1.6) } sound.chime(4); this.sleep(a); a.t = -14 }
  private nuku = 0
  /** ぬしの前では、仲間の闇で仕掛けが眠りっぱなしにならないよう、いちど眠ったら、しばらくは眠らない */
  private sameta = new Map<Ana, number>()
  step(dt: number, play: boolean) {
    const g = this.g, b = g.bt, me = g.me.pos, taps = b.taps.splice(0); for (const q of b.bolts) taps.push({ p: q.p, r: q.w * 0.5, el: q.el ?? 'light' })
    const nushi = b.foes.some((q) => q.big && q.live)
    if (play && KAKU[this.D.id] && b.foes.some((q) => q.big && q.live && q.t > 2.5)) g.teach(`kaku${this.D.id}`, KAKU[this.D.id][1], 6)
    for (const q of this.toro) if (Math.hypot(q.p.x - me.x, q.p.z - me.z) < 22 && Math.random() < (q.on ? 0.25 : 0.1)) g.dots.add(q.p.x + (Math.random() - 0.5) * 0.5, q.p.y + (q.on ? 1.6 : 0.3), q.p.z + (Math.random() - 0.5) * 0.5, 0, 0.5, 0, q.on ? 0.34 : 0.2, q.on ? SUN : [0.35, 0.5, 1], 1.4)
    // ともした灯籠は、分けた人をあたためる
    if (play && !b.fighting && b.hearts < b.full && this.toro.some((q) => q.on && Math.hypot(q.p.x - me.x, q.p.z - me.z) < 3)) { if ((this.nuku += dt) > 2.2) { this.nuku = 0; b.heal(me, SUN); sound.chime(2); g.teach('nuku', '分けた灯りが、こんどは、こちらをあたためてくれる。', 4) } } else this.nuku = 0
    for (const a of this.ana) {
      const d = Math.hypot(a.p.x - me.x, a.p.z - me.z), M = a.m; M.visible = d < 34; if (d > 20) { if (a.st !== 'off') { a.st = 'rest' } continue } const c = WANA[a.k].tone; if (!play) { if (a.st === 'act' || a.st === 'omen') { a.st = 'rest'; a.t = 0; a.mine = false } }
      if (a.st !== 'off' && this.quiet(a)) this.sleep(a); if (play && a.st !== 'off' && d < 7.5 && !a.seen) { a.seen = true; g.teach(`wana${a.k}`, WANA[a.k].say, 5.5) }
      for (const q of taps) if (a.st !== 'off' && Math.hypot(q.p.x - a.p.x, q.p.z - a.p.z) < q.r + 1.1) { if (q.el === 'dark') { if (nushi) { if (a.mine || g.time < (this.sameta.get(a) ?? -1)) continue; this.sameta.set(a, g.time + 8) } this.sleep(a); if (nushi) a.t = 5.5; b.gauge = Math.min(1, b.gauge + 0.03); b.blaze.ring(a.p, 2.6, YAMI, [0.25, 0.14, 0.72], 0.6); g.dots.burst(a.p, 10, 1.6, YAMI, 0.3); g.ui.tier('ねむらせた'); sound.play('swirl', 1.3) } else if ((a.st === 'rest' || a.st === 'omen') && !a.mine) { a.mine = true; a.st = 'omen'; a.t = this.len(a) - 0.3; b.blaze.ring(a.p, 2.4, SUN, c, 0.4); g.ui.tier(a.k === 2 ? '花を ともした' : '光で おこした'); sound.play('just', 1.1) } else if (a.k === 4 && a.st === 'gap' && a.t > 0.25) { const f = b.foes.filter((s) => s.live && s.pos.distanceTo(a.p) < 13).sort((s, t) => s.pos.distanceTo(a.p) - t.pos.distanceTo(a.p))[0], y = f ? Math.atan2(f.pos.x - a.p.x, f.pos.z - a.p.z) : Math.atan2(a.p.x - me.x, a.p.z - me.z); for (const o of [-0.22, 0, 0.22]) b.shots.push({ p: a.p.clone().setY(a.p.y + 0.9), vx: Math.sin(y + o) * 19, vz: Math.cos(y + o) * 19, t: 0, mine: true, c }); sound.play('special', 1.4); this.sleep(a) } break }
      a.t += dt; const l = this.len(a)
      // 近づいた時だけ、目をさます花。すぐとなりで立ち止まれば、霧をはかない
      if (a.k === 2 && a.st === 'rest' && !a.mine) { if (d > 3.3) a.t = Math.min(a.t, l - 0.05) } if (a.k === 2 && a.st === 'omen' && !a.mine && d < 1.75 && g.me.v < 0.3 && a.t > l - 0.12) { this.bloom(a); continue }
      if (a.t >= l) { a.t = 0; a.st = a.st === 'rest' ? 'omen' : a.st === 'omen' ? 'act' : a.st === 'act' ? 'gap' : 'rest'; if (a.st === 'omen') { if (play) this.omen(a); else a.st = 'rest' } else if (a.st === 'act') this.fire(a); else if (a.st === 'rest') a.mine = false; else if (a.st === 'gap' && a.k !== 4 && a.k !== 6) b.blaze.ring(a.p, 2, [1, 0.8, 0.4], [1, 0.6, 0.3], 0.5) }
      // つづけて効くもの
      if (a.st === 'act') { if (a.k === 1) { const y = a.y + a.spin * (1.2 + a.t * 1.95), dx = me.x - a.p.x, dz = me.z - a.p.z, v = dx * Math.sin(y) + dz * Math.cos(y), u = Math.abs(dx * Math.cos(y) - dz * Math.sin(y)); if (!a.mine && v > 0.4 && v < 4.3 && u < 0.5 && b.dash <= 0) this.ouch(new Vector3(me.x - Math.cos(y) * a.spin * 0.1, me.y, me.z + Math.sin(y) * a.spin * 0.1), 0.6); if (b.foes.length && Math.floor(a.t * 5) !== Math.floor((a.t - dt) * 5)) for (const r of [1.4, 3]) this.utu(new Vector3(a.p.x + Math.sin(y) * r, a.p.y, a.p.z + Math.cos(y) * r), 0.9, a.mine ? 'light' : 'dark', 0.5, 5) } else if (a.k === 2 && !a.mine) { if (d < 2.5) this.ouch(a.p, 2.5); if (b.foes.length && Math.floor(a.t * 3) !== Math.floor((a.t - dt) * 3)) this.utu(a.p, 2.4, 'dark', 0.5, 1) } else if (a.k === 7 && !a.mine && d < 1.8) this.ouch(a.p, 1.9) }
      // 見た目
      const k = Math.min(1, a.t / l), s = a.st, t = g.time
      if (a.k === 0) { M.scale.setScalar(1); if (s === 'omen' && Math.random() < 0.3 + k * 0.6) { const q = Math.random() * T6, r = Math.random() * 1.6; g.dots.add(a.p.x + Math.sin(q) * r, a.p.y + 0.15, a.p.z + Math.cos(q) * r, 0, 1.2 + k * 2, 0, 0.22 + k * 0.2, c, 0.3) } }
      else if (a.k === 2) { const e = s === 'omen' ? 1 + k * 0.55 : s === 'act' ? 1.55 - k * 0.5 : s === 'off' && a.done ? 1.15 : 0.9; M.scale.setScalar(M.scale.x + (e - M.scale.x) * Math.min(1, dt * 9)); M.rotation.z = Math.sin(t * 2 + a.n) * 0.05 + (s === 'omen' ? Math.sin(t * 34) * 0.05 * k : 0) }
      else if (a.k === 4) { const h = s === 'omen' ? 11 * (1 - Math.pow(k, 2.4)) + 0.4 : 0.4; M.position.y = a.p.y + h; M.visible = M.visible && (s === 'omen' && k > 0.15 || s === 'act' || s === 'gap' || s === 'off'); M.rotation.y = t * 3; M.scale.setScalar(s === 'gap' ? 0.9 - k * 0.5 : s === 'off' ? 0.45 : 1); if (s === 'omen' && k > 0.15) g.dots.add(M.position.x, M.position.y + 0.5, M.position.z, 0, 2, 0, 0.5, c, 0.4) }
      else if (a.k === 5) M.rotation.z = s === 'omen' ? Math.sin(t * 20) * 0.05 * k : s === 'act' ? Math.sin(t * 12) * 0.1 * (1 - k) : 0
      else if (a.k === 6) { const h = s === 'rest' ? 3.1 : s === 'omen' ? 3.1 + 0.35 * k + Math.sin(t * 40) * 0.04 * k : s === 'act' ? 3.4 * Math.max(0, 1 - a.t / 0.1) : s === 'gap' ? (k < 0.66 ? 0 : ((k - 0.66) / 0.34) * 3.1) : 3.3; M.position.y = a.p.y + 0.02 + h; M.visible = M.visible }
      else if (a.k === 7) { const e = s === 'omen' ? 1 - 0.14 * k : s === 'act' ? 0.02 : s === 'gap' ? k : 1; M.scale.set(e, 1, e); M.position.y = a.p.y + (s === 'omen' ? Math.sin(t * 26) * 0.025 * k : 0); if (s === 'omen' && Math.random() < 0.5) g.dots.add(a.p.x + (Math.random() - 0.5) * 3, a.p.y + 0.1, a.p.z + (Math.random() - 0.5) * 3, 0, 1.4, 0, 0.3, SNOW, 0.8) }
    }
  }
  drop() { for (const a of this.ana) a.m.removeFromParent(); for (const q of this.toro) { q.m.removeFromParent(); q.m.geometry.dispose() } }
}
const GEO: (ReturnType<typeof katachi> | undefined)[] = []; let MAT: ReturnType<typeof paint> | null = null
