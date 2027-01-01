/** 旅の手紙。育てた人の写しを、短い合い言葉にして、ほかの人のゲームへ送る。通信はしない。名前などの個人の情報は入れない */
export const SEND = ['yuki', 'neo', 'aya', 'matsu', 'machi', 'cosmos', 'hoshi', 'oto', 'ame', 'tsuki', 'mori', 'nami', 'yoi'] as const
export const NAMES: Record<string, string> = { yuki: 'ユキ', neo: 'ミライ', aya: 'サクラ', matsu: 'ウキヨ', machi: 'マチオ', cosmos: 'アカリ', hoshi: 'ソラ', oto: 'オト', ame: 'シグレ', tsuki: 'オボロ', mori: 'コノハ', nami: 'ナギ', yoi: 'ヨイ', ren: 'レン', ena: 'エナ', rino: 'リノ', mayoi: 'マヨイ' }
/** trail は、前の人たちが残したひとことと、その灯りの色（0 闇、1 境目、2 光）。新しいものが後ろ */
export type Guest = { id: string; lv: number[]; no: number; trail: [number, number][] }
const A = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
const sum = (b: number[]) => b.reduce((a, v, i) => (a * 31 + v + i) % 1021, 7) % 256
export const pack = (g: Guest) => {
  const t = g.trail.slice(-5), b = [SEND.indexOf(g.id as (typeof SEND)[number]) | (t.length << 4), g.lv[0] | (g.lv[1] << 2) | (g.lv[2] << 4), g.no & 255, ...t.map(([w, f]) => (w << 2) | f)]; b.push(sum(b))
  let s = '', v = 0, n = 0; for (const x of b) { v = (v << 8) | x; n += 8; while (n >= 5) { s += A[(v >> (n - 5)) & 31]; n -= 5 } v &= (1 << n) - 1 } if (n) s += A[(v << (5 - n)) & 31]
  return 'VASUTO-' + s.match(/.{1,4}/g)!.join('-')
}
export const open = (q: string): Guest | null => {
  const m = q.normalize('NFKC').toUpperCase().match(/VASUTO((?:[\s\-ー‐–—]*[0-9A-Z]){7,24})/); if (!m) return null; const s = m[1].replace(/[^0-9A-Z]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1'), b: number[] = []; let v = 0, n = 0
  for (const c of s) { const i = A.indexOf(c); if (i < 0) return null; v = (v << 5) | i; n += 5; if (n >= 8) { b.push((v >> (n - 8)) & 255); n -= 8 } v &= (1 << n) - 1 }
  const k = b[0] >> 4, id = SEND[b[0] & 15], c = b.slice(0, 4 + k); if (!id || k < 1 || k > 5 || c.length !== 4 + k || c[3 + k] !== sum(c.slice(0, -1))) return null; const t = c.slice(3, 3 + k).map((x) => [x >> 2, x & 3] as [number, number]); if (t.some(([w, f]) => w > 7 || f > 2)) return null
  return { id, lv: [c[1] & 3, (c[1] >> 2) & 3, (c[1] >> 4) & 3], no: c[2], trail: t }
}
