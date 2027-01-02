/** 戦いの決まり。絵も音も乱数も時計も使わず、整数だけで進む。同じ入力なら、どの端末でも必ず同じ結果になる（巻きもどし・対戦・再生のため） */
import { KATA } from './kata.ts'
import type { Kata, Te, Waza } from './kata.ts'
export const K = { L: 1, R: 2, U: 4, D: 8, jaku: 16, kyou: 32, waza: 64, nage: 128, ougi: 256 } as const
/** 場所の広さ（まん中から端まで）と、ふたりが離れられる長さ（画面に必ず両方うつるように） */
export const HABA = 10000, HANARE = 7600, FULL = 1000, FAT = 420
/** 前へ歩きつづけると走る：走りだすこまと、一こまごとの速まり。つかんでいる長さ */
const HASHI = 14, HAYA = 3, MOTSU = 24, NIGIRU = 780
const GRAV = 9, ZURE = 380, TIME = 60 * 60, MATSU = 7
export type Jotai = 'tatsu' | 'aruku' | 'tobu' | 'waza' | 'mamoru' | 'hirumu' | 'taore' | 'okiru' | 'suwaru' | 'katsu' | /** 相手をつかんで投げる ・ つかまれている */ 'nageru' | 'tsukamare'
export type Hito = { k: number; x: number; y: number; vx: number; vy: number; /** 1 なら右向き */ muki: number; jo: Jotai; /** いまの様子になってからのこま */ t: number; /** 固まりがとけるこま */ toke: number; te: Te | ''; /** この技が当たった */ ata: boolean; tae: number; akari: number; ki: number; kachi: number; /** 受けつづけている数 */ ren: number; mae: number; /** 先に押されたボタン */ saki: number; sakit: number; kara: boolean }
export type Tama = { who: number; kind: 'nami' | 'musubi' | 'hane'; x: number; v: number; life: number; t: number; wait: number }
export type Koto = { t: 'ataru' | 'mamoru' | 'taeru' | 'furu' | 'tobi' | 'nage' | 'ougi' | 'hajime' | 'kimari' | 'tsukamu'; who: number; x: number; y: number; te?: Te }
export type Ba = { f: number; men: 'hajime' | 'tatakau' | 'kimari' | 'owari'; mt: number; jikan: number; kai: number; tome: number; h: [Hito, Hito]; tama: Tama[]; /** このこまに起きたこと（絵と音のため） */ koto: Koto[]; kachi: number }

const hito = (k: number, i: number): Hito => ({ k, x: i ? 1500 : -1500, y: 0, vx: 0, vy: 0, muki: i ? -1 : 1, jo: 'tatsu', t: 0, toke: 0, te: '', ata: false, tae: 0, akari: KATA[k].akari, ki: 0, kachi: 0, ren: 0, mae: 0, saki: 0, sakit: 0, kara: false })
export const hajimeru = (a: number, b: number): Ba => ({ f: 0, men: 'hajime', mt: 0, jikan: TIME, kai: 1, tome: 0, h: [hito(a, 0), hito(b, 1)], tama: [], koto: [{ t: 'hajime', who: -1, x: 0, y: 0 }], kachi: -1 })
/** 走っているか */
export const hashiru = (h: Hito) => h.jo === 'aruku' && h.vx * h.muki > KATA[h.k].mae * 5 / 4
/** 写し。巻きもどしの時に使う */
export const utsusu = (b: Ba): Ba => structuredClone(b)
export const waza = (h: Hito): Waza | null => (h.te ? KATA[h.k].te[h.te] : null)
const naru = (h: Hito, jo: Jotai, toke = 0) => { h.jo = jo; h.t = 0; h.toke = toke; if (jo !== 'waza') h.te = '' }
const JUN: Record<string, number> = { jaku: 1, kyou: 2, waza: 3, ougi: 4 }
const erabu = (h: Hito): Te | '' => { const s = h.saki; if (s & K.ougi && h.ki >= FULL) return 'ougi'; if (s & K.nage) return 'nage'; if (s & K.waza) return 'waza'; if (s & K.kyou) return 'kyou'; if (s & K.jaku) return 'jaku'; return '' }
const dasu = (b: Ba, i: number, te: Te) => { const h = b.h[i]; if (te === 'waza') { const o = KATA[h.k].te.waza.tobi; if (o && o.kind !== 'musubi' && b.tama.filter((q) => q.who === i).length >= o.max) return false } naru(h, 'waza'); h.te = te; h.ata = false; h.tae = waza(h)!.taeru ?? 0; h.saki = 0; h.vx = 0; if (te === 'ougi') { h.ki = 0; b.tome = 22; b.koto.push({ t: 'ougi', who: i, x: h.x, y: 1000 }) } return true }

const ugoku = (b: Ba, i: number, now: number) => {
  const h = b.h[i], o = b.h[1 - i], q: Kata = KATA[h.k], push = now & ~h.mae & (K.jaku | K.kyou | K.waza | K.nage | K.ougi); h.mae = now
  if (push) { h.saki = push; h.sakit = MATSU } else if (h.sakit > 0 && --h.sakit === 0) h.saki = 0
  h.t++; const mae = h.muki > 0 ? K.R : K.L, ato = h.muki > 0 ? K.L : K.R
  if (h.jo === 'tatsu' || h.jo === 'aruku') {
    h.muki = o.x >= h.x ? 1 : -1; const te = erabu(h); if (te && dasu(b, i, te)) return
    if (now & K.U) { naru(h, 'tobu'); h.vy = q.haneru; h.vx = now & mae ? Math.max(q.mae * 5 / 4 | 0, h.vx * h.muki) * h.muki : now & ato ? -(q.ato * 5 / 4 | 0) * h.muki : 0; h.kara = false; return }
    const u = now & K.D ? 0 : now & mae ? h.muki : now & ato ? -h.muki : 0; if (u && (h.jo !== 'aruku' || Math.sign(h.vx) !== u)) naru(h, 'aruku')
    const v = !u ? 0 : u === h.muki ? (q.mae + Math.max(0, Math.min(q.hashiri - q.mae, (h.t - HASHI) * HAYA))) * u : -q.ato * h.muki; h.vx = v; if (!v && h.jo !== 'tatsu') naru(h, 'tatsu')
  } else if (h.jo === 'tobu') {
    h.vy -= GRAV; const w = waza(h); if (!w && !h.kara && h.saki & (K.jaku | K.kyou)) { h.te = h.saki & K.kyou ? 'kyou' : 'jaku'; h.saki = 0; h.ata = false; h.kara = true; h.toke = h.t }
    if (h.y + h.vy <= 0 && h.vy < 0) { h.y = 0; h.vy = 0; h.vx = 0; naru(h, 'tatsu') }
  } else if (h.jo === 'waza') {
    const w = waza(h)!; h.vx = w.susumu && h.t > w.de - 4 && h.t <= w.de + w.ataru ? w.susumu * h.muki : 0
    if (h.t === w.de) { b.koto.push({ t: 'furu', who: i, x: h.x, y: 1000, te: h.te as Te }); if (w.tobi) { const t = w.tobi, mine = b.tama.filter((a) => a.who === i); if (mine.length >= t.max) b.tama.splice(b.tama.indexOf(mine[0]), 1); b.tama.push({ who: i, kind: t.kind, x: Math.max(-HABA, Math.min(HABA, h.x + t.at * h.muki)), v: t.speed * h.muki, life: t.life, t: 0, wait: t.wait ?? 0 }); b.koto.push({ t: 'tobi', who: i, x: h.x, y: 1000 }) } }
    // 当たった技は、より大きな技へつなげられる（弱 → 強 → 技 → 奥義）
    if (h.ata && h.te !== 'nage') { const te = erabu(h); if (te && te !== 'nage' && JUN[te] > JUN[h.te] && dasu(b, i, te)) return }
    if (h.t >= w.de + w.ataru + w.modoru) naru(h, 'tatsu')
  } else if (h.jo === 'mamoru' || h.jo === 'hirumu') { h.vx = h.vx * 84 / 100 | 0; if (h.t >= h.toke) { naru(h, 'tatsu'); h.ren = 0 } }
  else if (h.jo === 'taore') { h.vx = h.vx * 90 / 100 | 0; if (h.y > 0 || h.vy > 0) h.vy -= GRAV; if (h.t >= h.toke && h.y === 0) { naru(h, 'okiru', 20); h.ren = 0 } }
  else if (h.jo === 'nageru') { h.vx = 0; if (h.t >= h.toke) naru(h, 'tatsu') }
  else if (h.jo === 'tsukamare') { h.vx = 0; if (h.t >= h.toke) { const w = KATA[o.k].te.nage; if (b.men === 'tatakau') h.akari = Math.max(0, h.akari - w.ryoku); h.ren = 1; naru(h, 'taore', 46); h.y = 1; h.vx = w.osu * o.muki; h.vy = 62; b.koto.push({ t: 'nage', who: i, x: h.x, y: 900, te: 'nage' }) } }
  else if (h.jo === 'okiru') { h.vx = 0; if (h.t >= h.toke) naru(h, 'tatsu') }
  else h.vx = 0
}
/** いま、技が当たるこまか */
const deteru = (h: Hito, ato = false) => { const w = waza(h); if (!w || (h.ata && !ato) || w.tobi) return false; const air = h.jo === 'tobu', t = air ? h.t - h.toke : h.t; return t >= (air ? 5 : w.de) && t <= (air ? 16 : w.de + w.ataru) }
const NAMI = 560, MUSUBI = 620
/** 当たる範囲を、四角で返す（練習で見せるため）。seme は技、そうでないものは体 */
export const hako = (b: Ba, i: number) => { const h = b.h[i], a: { seme: boolean; x0: number; x1: number; y0: number; y1: number }[] = []; if (!['taore', 'okiru', 'suwaru', 'katsu'].includes(h.jo)) a.push({ seme: false, x0: h.x - FAT, x1: h.x + FAT, y0: h.y, y1: h.y + 1700 }); if (deteru(h, true)) { const n = h.x + (waza(h)!.nagasa) * h.muki; a.push({ seme: true, x0: Math.min(h.x, n), x1: Math.max(h.x, n), y0: h.y + 500, y1: h.y + 1400 }) } for (const t of b.tama) if (t.who === i && t.t > t.wait) { const r = (t.kind === 'musubi' ? MUSUBI : NAMI) - FAT; a.push({ seme: true, x0: t.x - r, x1: t.x + r, y0: t.kind === 'musubi' ? 0 : 500, y1: t.kind === 'musubi' ? 350 : 1400 }) } return a }
/** 練習：時間を止め、立ちなおったら灯りをもどし、奥義をいつでも出せるようにする */
export const renshu = (b: Ba) => { if (b.men !== 'tatakau') return; b.jikan = TIME; for (const h of b.h) { if (h.jo === 'tatsu' || h.jo === 'aruku') h.akari = KATA[h.k].akari; else h.akari = Math.max(h.akari, 400); if (h.jo !== 'waza') h.ki = FULL } }
/** 当てる。もどり値が真なら、とどいた */
const ateru = (b: Ba, i: number, w: Waza, now: number, x: number, y: number, tobi = false) => {
  const a = b.h[i], o = b.h[1 - i], dir = tobi ? Math.sign(o.x - x) || a.muki : a.muki; if (o.jo === 'taore' || o.jo === 'okiru' || o.jo === 'suwaru' || o.jo === 'tsukamare' || o.jo === 'nageru') return false
  if (w.tsukami) { if (o.jo === 'tobu' || o.jo === 'hirumu' || o.jo === 'mamoru') return false
    // つかんだら、少しのあいだ持って、投げる。相手は目の前に来る。壁ぎわなら、つかんだ人のほうが下がる
    a.ki = Math.min(FULL, a.ki + 60 + (w.ryoku >> 1)); o.ki = Math.min(FULL, o.ki + 40); naru(a, 'nageru', MOTSU + 22); naru(o, 'tsukamare', MOTSU); o.y = o.vy = o.vx = a.vx = 0; o.muki = -a.muki; o.x = Math.max(-HABA, Math.min(HABA, a.x + NIGIRU * a.muki)); a.x = o.x - NIGIRU * a.muki; b.tome = 6; b.koto.push({ t: 'tsukamu', who: 1 - i, x: o.x, y: 1100, te: 'nage' }); return true }
  const ato = o.muki > 0 ? K.L : K.R, mamoru = !w.tsukami && (o.jo === 'mamoru' || ((o.jo === 'tatsu' || o.jo === 'aruku') && !!(now & (ato | K.D))))
  if (mamoru) { naru(o, 'mamoru', w.katamari); o.vx = w.osu * dir; o.akari = Math.max(1, o.akari - (w.ryoku >> 4)); o.ki = Math.min(FULL, o.ki + 30); a.ki = Math.min(FULL, a.ki + 25); b.tome = 5; b.koto.push({ t: 'mamoru', who: 1 - i, x, y }); if (!tobi && Math.abs(o.x) >= HABA) a.x -= 60 * dir; return true }
  const r = Math.max(40, 100 - o.ren * 12), d = w.ryoku * r / 100 | 0; o.akari = Math.max(0, o.akari - d); a.ki = Math.min(FULL, a.ki + 60 + (w.ryoku >> 1)); o.ki = Math.min(FULL, o.ki + 40)
  if (o.jo === 'waza' && o.tae > 0 && !w.tsukami && o.akari > 0) { o.tae--; b.tome = 8; b.koto.push({ t: 'taeru', who: 1 - i, x, y }); return true }
  o.ren++; const air = o.y > 0, down = !!w.taosu || air || o.ren > 6; naru(o, down ? 'taore' : 'hirumu', w.taosu || air ? 46 : Math.max(8, w.hirumi - o.ren)); o.vx = w.osu * dir; o.vy = down ? 70 : 0; if (down) o.y = Math.max(o.y, 1); b.tome = w.ryoku > 200 ? 16 : w.ryoku > 60 ? 10 : 7; b.koto.push({ t: 'ataru', who: 1 - i, x, y, te: a.te || 'waza' }); return true
}
/** 一こま進める。a と b は、ふたりの入力（K の足し合わせ） */
export const susumeru = (b: Ba, a0: number, a1: number): Ba => {
  b.f++; b.koto = []; b.mt++; const ina = [a0, a1]
  if (b.men === 'hajime') { if (b.mt >= 80) { b.men = 'tatakau'; b.mt = 0 } return b }
  if (b.men === 'owari') return b
  if (b.tome > 0) { b.tome--; for (const i of [0, 1]) { const h = b.h[i], p = ina[i] & ~h.mae & ~15; if (p) { h.saki = p; h.sakit = MATSU } h.mae = ina[i] } return b }
  const on = b.men === 'tatakau'; if (!on) ina[0] = ina[1] = 0
  ugoku(b, 0, ina[0]); ugoku(b, 1, ina[1])
  for (const h of b.h) { h.x += h.vx; h.y = Math.max(0, h.y + (h.y > 0 || h.vy > 0 ? h.vy : 0)); if (h.y === 0 && h.vy < 0) h.vy = 0; h.x = Math.max(-HABA, Math.min(HABA, h.x)) }
  // 離れすぎない。遠ざかろうとした人のほうが止まる
  { const [p, q] = b.h, d = q.x - p.x, over = Math.abs(d) - HANARE; if (over > 0) { const s = d > 0 ? 1 : -1, pa = p.vx * s < 0, qa = q.vx * s > 0; if (pa && !qa) p.x += over * s; else if (qa && !pa) q.x -= over * s; else { const g = over >> 1; p.x += g * s; q.x -= (over - g) * s } } }
  // 重ならない
  { const [p, q] = b.h, d = q.x - p.x, m = ZURE * 2; if (Math.abs(d) < m && Math.abs(p.y - q.y) < 1100 && [p, q].every((h) => h.jo !== 'taore' && h.jo !== 'tsukamare')) { const s = d >= 0 ? 1 : -1, g = (m - Math.abs(d)) >> 1; p.x -= g * s; q.x += g * s; if (p.x < -HABA) { q.x += -HABA - p.x; p.x = -HABA } if (p.x > HABA) { q.x -= p.x - HABA; p.x = HABA } if (q.x < -HABA) { p.x += -HABA - q.x; q.x = -HABA } if (q.x > HABA) { p.x -= q.x - HABA; q.x = HABA } } }
  if (on) {
    // ふたり同時に当たることもある。先に届いたかどうかは両方見てから決める
    const hits: [number, Waza, number, number][] = []
    for (const i of [0, 1]) { const h = b.h[i], o = b.h[1 - i], w = waza(h); if (!w || !deteru(h)) continue; const d = (o.x - h.x) * h.muki; if (d > -FAT && d - FAT < w.nagasa && Math.abs(o.y - h.y) < (h.jo === 'tobu' ? 1700 : 1200)) hits.push([i, w, o.x - FAT * h.muki, 1000 + Math.min(700, (o.y + h.y) >> 1)]) }
    for (const [i, w, x, y] of hits) { if (w.tsukami && hits.length > 1) continue; if (ateru(b, i, w, ina[1 - i], x, y)) b.h[i].ata = true }
    for (const t of [...b.tama]) { t.t++; if (t.kind === 'hane' && t.t === KATA[b.h[t.who].k].te.waza.tobi!.life >> 1) t.v = -t.v; t.x += t.v; const o = b.h[1 - t.who], w = KATA[b.h[t.who].k].te.waza, near = Math.abs(o.x - t.x) < (t.kind === 'musubi' ? MUSUBI : NAMI) && o.y < (t.kind === 'musubi' ? 350 : 900); let end = t.t > t.life || Math.abs(t.x) > HABA + 900; if (!end && t.t > t.wait && near && ateru(b, t.who, w, ina[1 - t.who], t.x, 900, true)) end = true; if (!end && t.kind !== 'musubi') { const c = b.tama.find((q) => q.who !== t.who && q.kind !== 'musubi' && Math.abs(q.x - t.x) < 320); if (c) { b.tama.splice(b.tama.indexOf(c), 1); b.koto.push({ t: 'mamoru', who: -1, x: t.x, y: 1000 }); end = true } } if (end && b.tama.includes(t)) b.tama.splice(b.tama.indexOf(t), 1) }
    b.jikan--; const [p, q] = b.h
    if (p.akari <= 0 || q.akari <= 0 || b.jikan <= 0) { b.men = 'kimari'; b.mt = 0; b.tama = []; const P = p.akari * KATA[q.k].akari, Q = q.akari * KATA[p.k].akari; b.kachi = P === Q ? -1 : P > Q ? 0 : 1; if (b.kachi >= 0) b.h[b.kachi].kachi++; else { p.kachi++; q.kachi++ } b.koto.push({ t: 'kimari', who: b.kachi, x: 0, y: 1000 }) }
  } else {
    if (b.mt > 50) for (const i of [0, 1]) { const h = b.h[i]; if (h.y > 0 || h.jo === 'suwaru' || h.jo === 'katsu') continue; naru(h, i === b.kachi ? 'katsu' : 'suwaru') }
    if (b.mt > 200) { const [p, q] = b.h; if (p.kachi >= 2 || q.kachi >= 2) { b.men = 'owari'; b.mt = 0; b.kachi = p.kachi === q.kachi ? -1 : p.kachi > q.kachi ? 0 : 1 } else { b.h = [p, q].map((h, i) => ({ ...hito(h.k, i), kachi: h.kachi, ki: h.ki })) as [Hito, Hito]; b.men = 'hajime'; b.mt = 0; b.jikan = TIME; b.kai++; b.koto.push({ t: 'hajime', who: -1, x: 0, y: 0 }) } }
  }
  return b
}
/** いまの様子を短い数にする。ふたつの端末がずれていないか、これをくらべる */
export const shirushi = (b: Ba) => { let n = 2166136261; for (const c of JSON.stringify([b.f, b.men, b.jikan, b.h, b.tama])) n = Math.imul(n ^ c.charCodeAt(0), 16777619) >>> 0; return n }
