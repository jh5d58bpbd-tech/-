/** 画面なしの確かめ。node tools/tashikame.ts（数秒）。同じ入力で同じ結果か・試合が終わるか・強さのかたより */
import { KATA } from '../src/kata.ts'
import { hajimeru, shirushi, susumeru, utsusu, HABA } from '../src/tatakai.ts'
import { Aite } from '../src/aite.ts'
let ng = 0; const ok = (c: boolean, t: string) => { console.log(c ? '○' : '×', t); if (!c) ng++ }
const play = (a: number, b: number, seed: number, t: 0 | 1 | 2 = 2) => { const g = hajimeru(a, b), p = new Aite(t, seed), q = new Aite(t, seed * 7 + 3), log: [number, number][] = []; let bad = ''; while (g.men !== 'owari' && g.f < 60 * 60 * 6) { const x = p.think(g, 0), y = q.think(g, 1); log.push([x, y]); susumeru(g, x, y); for (const h of g.h) if (![h.x, h.y, h.akari, h.ki].every(Number.isInteger) || Math.abs(h.x) > HABA || h.y > 3500 || h.akari < 0) bad = JSON.stringify(h) } return { g, log, bad } }
{ const { g, log, bad } = play(0, 2, 5), r = hajimeru(0, 2); for (const [x, y] of log) susumeru(r, x, y); ok(shirushi(g) === shirushi(r), '同じ入力なら、同じ結果'); ok(!bad, `数がこわれない ${bad}`); ok(JSON.stringify(log).length > 9 && g.men === 'owari', `試合が終わる（${(g.f / 60) | 0}秒）`)
  const s = hajimeru(0, 2); for (const [x, y] of log.slice(0, 900)) susumeru(s, x, y); const c = utsusu(s); for (const [x, y] of log.slice(900, 960)) susumeru(s, x ^ 32, y); for (const [x, y] of log.slice(900)) susumeru(c, x, y); ok(shirushi(c) === shirushi(g), '巻きもどして進めなおしても、同じ結果') }
const N = 48, win = KATA.map(() => 0), all = KATA.map(() => 0); let sec = 0, cnt = 0, over = 0
console.log('\n勝つ割合（左の人から見て）'); console.log('        ' + KATA.map((k) => k.name.padEnd(5, '　')).join(''))
KATA.forEach((k, a) => console.log(k.name.padEnd(5, '　') + KATA.map((_, b) => { if (a === b) return '  ―   '; let w = 0; for (let s = 1; s <= N; s++) { const f = s % 2, { g, bad } = f ? play(a, b, s * 31) : play(b, a, s * 31); if (bad || g.men !== 'owari') over++; const k = g.kachi < 0 ? 0.5 : g.kachi === (f ? 0 : 1) ? 1 : 0; w += k; win[a] += k; all[a]++; sec += g.f / 60 / g.kai; cnt++ } return `${String(Math.round((w / N) * 100)).padStart(4)}% ` }).join(' ')))
KATA.forEach((k, a) => { const r = win[a] / all[a]; ok(r > 0.35 && r < 0.65, `${k.name}　全体 ${Math.round(r * 100)}%`) }); ok(!over, '途中で止まる試合がない'); ok(sec / cnt > 14 && sec / cnt < 55, `一本の長さ 平均${(sec / cnt).toFixed(0)}秒`)
console.log(ng ? `\n× が ${ng}` : '\nすべて ○'); if (ng) throw new Error('ng')
