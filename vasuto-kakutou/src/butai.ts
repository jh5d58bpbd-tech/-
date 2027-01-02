/** 舞台。決まり（tatakai.ts）の今を読んで、人・国・光・音にする。ここから決まりを書きかえない */
import { BufferAttribute, Group, MeshLambertMaterial, Plane, Vector3 } from 'three'
import type { Mesh, ShaderMaterial } from 'three'
import { sound } from '@hito/core/audio'
import { noiseTexture } from '@hito/world/noise'
import { U } from '@hito/world/material'
import { STYLE, cadence, mix } from '@hito/actors/gait'
import type { Pose } from '@hito/actors/rig'
import { LOOK, Walker } from '@tomori/being'
import { petals } from '@tomori/katana'
import { makeLand } from '@tomori/land'
import { makeTown } from '@tomori/town'
import { SKIN } from '@tomori/place'
import type { Place } from '@tomori/place'
import { L } from '@tomori/look'
import { View } from '@tomori/view'
import { KATA } from './kata.ts'
import { Hikari } from './hikari.ts'
import { HIKI, SHIRI, chuu, hirumu, nagare, nageru, suwaru, tobu, tsukamare, ura } from './ugoki.ts'
import { hako, waza } from './tatakai.ts'
import type { Ba, Hito } from './tatakai.ts'
/** 戦う場所。国の番号（-1 は街）、まん中の位置、線の向き（度）。長さ 20m がまっすぐ平らで、物に当たらない所を計算で選んだ（tools/hirosa.cjs）。動かす時は、画面でも確かめる */
export const BASHO: { name: string; land: number; at: [number, number]; kaku: number }[] = [{ name: 'ネムラの街', land: -1, at: [2, 6], kaku: 20 }, { name: 'ツキシロ', land: 1, at: [0.5, -49.5], kaku: 290 }, { name: 'ミドリネ', land: 2, at: [-4, 0], kaku: 130 }, { name: 'アカネ', land: 3, at: [-8.5, 19.5], kaku: 310 }, { name: 'ホシナ', land: 4, at: [6.5, 4.5], kaku: 280 }, { name: 'シジマ', land: 5, at: [-2.5, -3], kaku: 300 }, { name: 'クロガネ', land: 6, at: [0.5, -64.5], kaku: 350 }, { name: 'カゲロウ', land: 7, at: [-4, 6], kaku: 300 }]
/** いまの姿。hayai は追いつく速さ。nama は、足を床へつける計算を通さず、そのまま使う。koshi は腰の高さ（座る時） */
type Sugata = { p: Pose; hayai: number; nama?: boolean; koshi?: number }
/** 人の布と小物には、国の墨の色をかけない（人物の色は変えない決まり） */
const KESU = { value: 0 }
const cl = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x), sm = (x: number) => { const t = cl(x); return t * t * (3 - 2 * t) }
/** うすい布（ミライのすそ）は、表と裏の向きが平均されて真横を向き、全体が「ふち」と見なされて白く光る。面の本当の傾きと大きく食いちがう所だけ、本当の傾きを使う。この舞台の写しだけを替え、元のソースは書きかえない */
const MUKI_A = 'if(dot(n,v)<0.) n=-n;', MUKI_B = `${MUKI_A} { vec3 g_=normalize(cross(dFdx(vW),dFdy(vW))+1e-12); if(dot(g_,v)<0.) g_=-g_; n=normalize(mix(n,g_,smoothstep(.1,.32,dot(g_,v)-dot(n,v)))); }`
const mukinaosu = (m: ShaderMaterial) => { if (m.fragmentShader.includes(MUKI_A) && !m.fragmentShader.includes(MUKI_B)) { m.fragmentShader = m.fragmentShader.replace(MUKI_A, MUKI_B); m.needsUpdate = true } }
export class Butai {
  v: View; w: Walker[] = []; hi = new Hikari(); private places = new Map<number, Place>(); private now: Place | null = null; at = new Vector3(); kaku = 0; private yoko = new Vector3(1, 0, 0); private mae = new Vector3(0, 0, 1)
  private time = 0; private yure = 0; private cam = new Vector3(0, 1.4, 9); private look = new Vector3(0, 1, 0); private was: [number, number] = [-1, -1]; private tk = 0; private sg: (Sugata | null)[] = [null, null]; private ashi = [0, 0]; private men: [Plane, Plane] = [new Plane(), new Plane(new Vector3(0, -1, 0))]
  /** 奥義の寄り。だれに、どれだけ（0〜1） */ yoru = { i: -1, k: 0 }; /** 練習：当たる範囲を出す */ hani = false
  constructor(cv: HTMLCanvasElement) { L.uNz.value = noiseTexture(); this.v = new View(cv); this.v.r.localClippingEnabled = true; this.v.scene.add(petals.m, this.hi.root, new Group()); LOOK.tatakai = true; LOOK.cute = 1 }
  /** 線の上の x（m）、高さ、手前への出っぱりから、世界の位置へ */
  private sekai(x: number, y: number, z = 0, o = new Vector3()) { return o.copy(this.at).addScaledVector(this.yoko, x).addScaledVector(this.mae, z).setY(y) }
  basho(i: number) {
    const B = BASHO[i], a = B.at; let p = this.places.get(i); this.kaku = (B.kaku * Math.PI) / 180; this.yoko.set(Math.cos(this.kaku), 0, -Math.sin(this.kaku)); this.mae.set(Math.sin(this.kaku), 0, Math.cos(this.kaku))
    const first = !p; if (!p) { p = B.land < 0 ? (makeTown() as Place) : makeLand(B.land).P; p.skin ??= SKIN; this.places.set(i, p); this.v.scene.add(p.root) } this.now?.show(false); this.now = p; p.show(true); this.at.set(a[0], p.h(a[0], a[1]), a[1])
    // 手前の物は、腰より上だけ消す。戦うふたりが、家や木にかくれないように
    this.men[0].setFromNormalAndCoplanarPoint(this.mae.clone().negate(), this.at.clone().addScaledVector(this.mae, 1.7)); this.men[1].constant = this.at.y + 0.55
    p.root.traverse((o) => { const m = (o as Mesh).material; for (const q of Array.isArray(m) ? m : m ? [m] : []) if (q instanceof MeshLambertMaterial) { q.clippingPlanes = this.men; q.clipIntersection = true } })
    if (first) { const g = p.glow?.geometry, P = g?.getAttribute('position'), S = g?.getAttribute('aS') as BufferAttribute | undefined; if (P && S) { const v = new Vector3(); for (let n = 0; n < P.count; n++) if (v.fromBufferAttribute(P, n).sub(this.at).dot(this.mae) > 1.6 && v.y > 0.5) S.setX(n, 0); S.needsUpdate = true } }
    this.v.shade(p.cx, p.cz, B.land < 0 ? 42 : 74, p.skin); this.sekai(0, this.at.y + 1.6, 9, this.cam); this.sekai(0, this.at.y + 1, 0, this.look); this.hi.root.position.copy(this.at).setY(0); this.hi.root.rotation.y = this.kaku
  }
  async hito(a: number, b: number) {
    const k: [number, number] = [a, b]
    for (const i of [0, 1]) {
      if (this.was[i] === k[i]) continue; const o = this.w[i]; if (o) this.v.scene.remove(o.rig.mesh, o.sh); const id = KATA[k[i]].id, w = new Walker(id, false, 1, id === 'aya' ? 'sword' : id === 'mayoi' ? 'spiral' : 'wave'); w.tojiru = true; this.w[i] = w; this.v.scene.add(w.rig.mesh, w.sh)
      w.rig.mesh.traverse((m) => { const q = (m as Mesh).material as ShaderMaterial | undefined; if (m !== w.rig.mesh && q?.uniforms?.uInk && q.uniforms.uInk !== KESU) q.uniforms = { ...q.uniforms, uInk: KESU } }) // 国と同じ入れ物を使う素材があるので、写してから替える
      // 型の追いつく速さと、座る・宙にいる時の足を、ここで差しかえる（元の Walker は書きかえない）
      const pose = w.rig.pose.bind(w.rig); w.rig.pose = (p, rate, dt, step) => { const s = this.sg[i]; if (!s) return pose(p, rate, dt, step); let q = p; if (s.nama) { const B = w.rig.binds, r = s.p; q = { ...p, hips: r.hips, legL: r.legL, shinL: r.shinL, footL: r.footL, legR: r.legR, shinR: r.shinR, footR: r.footR, y: r.y, z: r.z }; if (s.koshi) { const drop = (B.legL[1] - B.footL[1]) * 0.2 - B.footL[1] * 0.2; q.y = (r.y ?? 0) * (1 - s.koshi) + (0.17 - B.hips[1] + drop) * s.koshi } } pose(q, s.hayai, dt, s.hayai) }
    } this.was = k; await Promise.all(this.w.map((w) => w.ready))
    for (const [i, w] of this.w.entries()) if (KATA[k[i]].id === 'neo') mukinaosu(w.rig.mesh.material as ShaderMaterial)
  }
  /** 地面の高さ。足もとは、その場の地面に合わせる */
  private yuka(x: number) { const p = this.sekai(x, 0); return this.now ? this.now.h(p.x, p.z) : 0 }
  /** 手前に見えるほうの手の位置。線にそった x と、高さ */
  private te(i: number, h: Hito): [number, number] { const w = this.w[i], p = w.rig.point(h.muki < 0 && !w.sword ? 'handL' : 'handR', 0, 0, 0, new Vector3()); return [p.clone().sub(this.at).dot(this.yoko), p.y] }
  /** その人の色。同じ人どうしの時は、右の人を淡くする */
  private iro(b: Ba, i: number): number[] { const c = KATA[b.h[i].k].iro; return i && b.h[0].k === b.h[1].k ? c.map((v, n) => v * 0.45 + [1, 0.86, 0.5][n] * 0.55) : c }
  private sugata(b: Ba, i: number, w: Walker): Sugata | null {
    const h = b.h[i]; if (h.jo === 'tatsu' || h.jo === 'aruku') return null
    const H = HIKI[KATA[h.k].id], m = w.moves, mo = m.idle(w.t), u = h.muki < 0 && !w.sword ? ura : (p: Pose) => p, q = waza(h), s = (p: Pose, hayai = 70): Sugata => ({ p: u(p), hayai }), n = (p: Pose, hayai = 60, koshi = 0): Sugata => ({ p: u(p), hayai, nama: true, koshi })
    if (q && h.jo === 'tobu') return n(nagare(h.te === 'kyou' ? H.tk : H.tj, h.t - h.toke, 5, 11, 12, tobu(h.vy)))
    if (q) return s(nagare(H[h.te as 'jaku'], h.t, q.de, q.ataru, q.modoru, mo))
    switch (h.jo) {
      case 'nageru': return s(nageru(h.t, h.toke, mo)); case 'tsukamare': return s(tsukamare(h.t), 40); case 'tobu': return n(tobu(h.vy), 24); case 'mamoru': return s(mix(m.guard(this.time, 1), mo, sm((h.t - h.toke + 5) / 5)), 60)
      case 'hirumu': { const o = b.h[1 - i].te; return s(hirumu(h.t, o === 'kyou' || o === 'waza', mo), 60) }
      case 'taore': return h.y > 0 ? n(chuu(cl(h.t / 20)), 34) : n(SHIRI, 26, 1); case 'okiru': { const k = sm(h.t / 20); return n(mix(SHIRI, mo, k), 60, 1 - k) }
      case 'suwaru': return n(suwaru(this.time, sm((h.t - 92) / 40)), 9, 1); case 'katsu': return s(H.kachi, 8)
    } return null
  }
  /** 起きたことを、光と音に */
  koto(b: Ba) { const gy = this.at.y; for (const e of b.koto) {
    const x = e.x / 1000, y = gy + e.y / 1000, z = 0.45, h = e.who >= 0 ? b.h[e.who] : null, c = e.who < 0 ? [1, 0.9, 0.7] : this.iro(b, e.t === 'ataru' || e.t === 'nage' || e.t === 'tsukamu' ? 1 - e.who : e.who), big = e.te === 'ougi' ? 0.78 : e.te === 'kyou' ? 0.5 : e.te === 'waza' ? 0.54 : 0.34
    if (e.t === 'ataru') { const m = h!.muki, X = x + m * 0.12; this.hi.dasu(1, c, X, y + 0.24, z, big, e.te === 'jaku' ? 0.2 : 0.28); if (big > 0.4) this.hi.dasu(0, c, X, y + 0.24, z, big * 1.15, 0.26); this.yure = Math.max(this.yure, big * 0.8); sound.play(big > 0.4 ? 'heavy' : 'hit'); sound.body(big > 0.4, big > 0.7 ? 1 : 0.6); petals.burst(this.sekai(x, y - 0.3), Math.round(8 * big), 2, 0, 0.05) }
    if (e.t === 'mamoru') { const m = e.who >= 0 ? h!.muki : 1; this.hi.dasu(6, [0.62, 0.86, 1], e.who >= 0 ? h!.x / 1000 + m * 0.18 : x, y + 0.05, z, 0.62, 0.24, m); sound.play('guard') }
    if (e.t === 'taeru') { this.hi.dasu(9, c, h!.x / 1000, y + 0.1, z, 0.62, 0.34); sound.play('guard'); sound.body(true, 0.7) }
    if (e.t === 'tsukamu') { this.hi.dasu(8, [1, 0.86, 0.5], b.h[1 - e.who].x / 1000 + b.h[1 - e.who].muki * 0.45, y + 0.1, z, 0.5, 0.36); sound.play('swirl', 0.7) }
    if (e.t === 'nage') { this.hi.dasu(0, c, x, y, z, 0.6, 0.26); this.yure = 0.5; sound.play('heavy'); sound.body(true, 0.9) }
    if (e.t === 'furu') { const w = waza(h!), m = h!.muki, id = KATA[h!.k].id, n = (w?.nagasa ?? 0) / 1000; if (e.te === 'nage') { sound.play('dodge'); continue } sound.play('swing', e.te === 'jaku' ? 1.25 : 1)
      if (id === 'mayoi' && !w?.tobi) { const r = e.te === 'ougi'; this.hi.ito(c, x + m * 0.35, y + 0.12, x + m * (n + 0.35), y + (r ? 0 : 0.05), z, r ? 0.34 : e.te === 'kyou' ? 0.15 : 0.08, r ? w!.ataru / 60 + 0.3 : 0.24); if (r) { this.hi.ito(c, x + m * 0.3, y + 0.3, x + m * (n + 0.3), y + 0.45, z, 0.16, w!.ataru / 60 + 0.25); this.hi.ito(c, x + m * 0.3, y - 0.1, x + m * (n + 0.3), y - 0.6, z, 0.16, w!.ataru / 60 + 0.25); this.yure = 0.6; sound.play('swirl') } }
      else if (id === 'neo' && e.te === 'ougi') { const N = 6; for (let j = 0; j < N; j++) for (const g of [1, -1]) this.hi.ito(g > 0 ? c : [0.3, 0.85, 1], x + m * (0.5 + (n * j) / N), y + g * (j % 2 ? 0.5 : -0.3), x + m * (0.5 + (n * (j + 1)) / N), y + g * (j % 2 ? -0.3 : 0.5), z, 0.13, w!.ataru / 60 + 0.2); this.yure = 0.6; sound.play('beam') }
      else if (id === 'neo' && !w?.tobi) this.hi.dasu(2, c, x + m * 0.55, y, z, e.te === 'kyou' ? 0.62 : 0.34, 0.16, m)
      else if (e.te === 'ougi' && !w!.susumu) { const l = n - 0.1; this.hi.dasu(5, c, x + m * (0.55 + l / 2), y + 0.1, z, 0.6, w!.ataru / 60 + 0.16, m, l / 2 / 0.6); this.yure = 0.6; sound.play('beam') }
      else if (e.te === 'ougi') { this.hi.dasu(2, c, x + m * 0.75, y, z, 0.85, 0.3, m); this.yure = 0.5; sound.play('swirl') }
      else if (id === 'yuki' && !w?.tobi) this.hi.dasu(0, c, x + m * (e.te === 'kyou' ? 0.95 : 0.8), y + 0.12, z, e.te === 'kyou' ? 0.42 : 0.24, 0.2)
      else if (id === 'machi') this.hi.dasu(2, c, x + m * 0.6, y, z, e.te === 'jaku' ? 0.4 : 0.6, 0.2, m) }
    if (e.t === 'ougi') { this.hi.dasu(0, c, x, y, z, 0.9, 0.42); sound.play('special') }
    if (e.t === 'kimari') sound.play('clear') } }
  /** こまを進めるたびに変わらない光：飛ぶ波、床の結び目、糸、分ける灯り */
  private tsuzuki(b: Ba, dt: number) {
    if (this.hani) for (const i of [0, 1]) for (const q of hako(b, i)) this.hi.dasu(11, q.seme ? [1, 0.35, 0.3] : [0.4, 0.8, 1], (q.x0 + q.x1) / 2000, this.at.y + (q.y0 + q.y1) / 2000, 0.5, (q.y1 - q.y0) / 2000, 1e-3, 1, (q.x1 - q.x0) / (q.y1 - q.y0))
    this.tk += dt; if (this.tk < 0.045) return; this.tk = 0; const l = 0.05 * 1.4, gy = this.at.y
    for (const t of b.tama) { const c = this.iro(b, t.who), x = t.x / 1000, h = b.h[t.who]; if (t.kind === 'nami') { this.hi.dasu(3, c, x, gy + 1.05, 0.3, 0.4, l, Math.sign(t.v)); continue }
      // 跳ねる光：ひし形が、折れ線の尾を引いて、行ってもどる
      if (t.kind === 'hane') { const g = Math.sign(t.v), z = (n: number) => gy + 1.05 + 0.2 * Math.abs(((((x + n) * 0.9) % 2) + 2) % 2 - 1) * 2 - 0.2; this.hi.dasu(9, c, x, z(0), 0.3, 0.3, l, g); const e = KATA[h.k].te.waza.tobi!.life >> 1, ita = (Math.abs(t.v) / 1000) * (t.t < e ? t.t : t.t - e); for (let n = 0; n < 3 && (n + 1) * 0.34 <= ita; n++) this.hi.ito(c, x - g * n * 0.34, z(-g * n * 0.34), x - g * (n + 1) * 0.34, z(-g * (n + 1) * 0.34), 0.3, 0.06 - n * 0.015, l); continue } const y = this.yuka(x) + 0.22, on = t.t > t.wait; this.hi.dasu(4, c, x, y, 0.3, on ? 0.46 : 0.26, l); if (h.te === 'waza' && h.jo === 'waza' && t.t < 26) this.hi.ito(c, ...this.te(t.who, h), x, y, 0.35, 0.05, l) }
    // 勝った人が、灯りを分ける
    if (b.kachi >= 0 && (b.men === 'kimari' || b.men === 'owari')) { const p = b.h[b.kachi], q = b.h[1 - b.kachi]; if (p.jo === 'katsu' && q.jo === 'suwaru') { const k = sm((p.t - 26) / 66), [tx, ty] = this.te(b.kachi, p), x0 = tx + p.muki * 0.08, x1 = q.x / 1000 + q.muki * 0.34, y0 = ty + 0.1, y1 = this.yuka(x1) + 0.62; this.hi.dasu(10, [1, 0.74, 0.36], x0 + (x1 - x0) * k, y0 + (y1 - y0) * k + Math.sin(k * Math.PI) * 0.55, 0.4, 0.26 + 0.02 * Math.sin(this.time * 5), l); if (k > 0) this.hi.dasu(10, [1, 0.74, 0.36], x0, y0, 0.4, 0.24, l) } }
  }
  draw(b: Ba | null, dt: number) {
    this.time += dt; L.uT.value = this.time; U.uTime.value = this.time; const stop = !!b && (b.tome > 0 || this.yoru.i >= 0), d = stop ? dt * 0.06 : dt, gy = this.at.y
    this.w.forEach((w, i) => {
      const h = b?.h[i], m = h ? h.muki : i ? -1 : 1, hit = h && b!.tome > 0 && ['hirumu', 'mamoru', 'taore'].includes(h.jo) && h.t === 0 ? Math.sin(b!.tome * 2.4) * 0.03 : 0, x = (h ? h.x / 1000 : i ? 1.25 : -1.25) + hit
      this.sekai(x, this.yuka(x) + (h ? h.y : 0) / 1000, 0, w.pos); const s = (this.sg[i] = h ? this.sugata(b!, i, w) : null); w.act = s?.p ?? null; w.rate = 20
      const naname = !h ? 0.5 : h.jo === 'katsu' || h.jo === 'suwaru' ? 0.85 : ['waza', 'nageru', 'tobu'].includes(h.jo) ? 0.2 : 0.45; w.yaw = this.kaku + m * (Math.PI / 2 - naname)
      const o = b?.h[1 - i]; w.watch = this.sekai(o ? o.x / 1000 : i ? -1.25 : 1.25, gy + (o?.jo === 'suwaru' ? 0.7 : 1.3), 0, w.watch ?? new Vector3())
      w.v = h?.jo === 'aruku' ? Math.abs(h.vx) * 0.066 : 0; if (w.sword && h && h.te && h.te !== 'nage' && (h.jo === 'waza' || h.jo === 'tobu')) w.draw(0, 0.5)
      // うしろへ下がる時は、歩みの順を逆に送る
      const step = stop && !w.act ? d : dt; if (h && h.jo === 'aruku' && h.vx * m < 0) w.ph -= 2 * cadence(w.v, STYLE[w.id] ?? STYLE.yuki) * 6.2832 * step
      // 足もとの音
      if (h?.jo === 'aruku' && !stop) { const n = Math.floor(w.ph / Math.PI); if (n !== this.ashi[i]) { this.ashi[i] = n; sound.foot(8) } } w.step(step)
    })
    this.hi.step(stop ? dt * 0.45 : dt); if (b) this.tsuzuki(b, dt); petals.step(d); this.yure = Math.max(0, this.yure - dt * 3)
    const V = this.v, c = V.cam, X = this.w.map((_, i) => (b ? b.h[i].x / 1000 : i ? 1.25 : -1.25)), mid = (X[0] + X[1]) / 2, gap = Math.abs(X[0] - X[1]), hi = b ? Math.max(b.h[0].y, b.h[1].y) / 1000 : 0, half = Math.tan((c.fov * Math.PI) / 360), need = Math.max((V.port ? 3.4 : 3.5) / (2 * half), (gap + (V.port ? 1.9 : 3)) / (2 * half * c.aspect)), H = 2 * half * need, k = 1 - Math.exp(-6 * dt)
    const P = this.sekai(mid, gy + H * (V.port ? 0.1 : 0.25) + 0.12 + hi * 0.22), Q = this.sekai(mid, gy + H * 0.25 + 0.75 + hi * 0.2, need); this.look.lerp(P, k); this.cam.lerp(Q, k)
    const y = this.yoru, yk = sm(y.k), T = this.time, s = this.yure * 0.05; c.position.copy(this.cam); const lk = this.look.clone()
    if (y.i >= 0 && b) { const h = b.h[y.i], n = V.port ? 5.4 : 3.5, px = h.x / 1000; c.position.lerp(this.sekai(px + h.muki * n * 0.55, gy + 1.15, n * 0.84), yk); lk.lerp(this.sekai(px + h.muki * (V.port ? 0 : 0.75), gy + 1.12), yk) }
    c.position.addScaledVector(this.yoko, Math.sin(T * 63) * s); c.position.y += Math.sin(T * 71) * s; c.lookAt(lk); (L.uMan.value as Vector3).copy(lk).setY(0); V.at.copy(lk); V.draw(dt)
  }
}
export type { Hito }
