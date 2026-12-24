// 動きの軽さ：1こまにかかった時間を見て、人数・影・映り込み・吹き出し・細かさを4段階で間引く
// 測った値は端末の中だけで使い、送らない
{
const W = self.WALK, $ = id => document.getElementById(id), KEY = 'city-lite', MODE = ['自動', 'きれい', '軽い'];
// pr 細かさの上限 / mir 映り込みの細かさ（0は描かない） / npc 通行人の上限（スマホの夜・パソコンの夜・昼） / rain 雨粒 / mark 「○軒」の数 / rows 開いた時の行数 / tag 人と入口の名札 / far 小物を描く距離 / map 地図を描く間隔
const L = [{pr: 2, mir: 2.6, npc: [42, 56, 24], rain: 1, mark: 4, rows: 5, tag: [2, 2], far: 1, map: 3}, {pr: 1.5, mir: 3.2, npc: [30, 40, 18], rain: .7, mark: 3, rows: 5, tag: [2, 2], far: .85, map: 4}, {pr: 1.15, mir: 4, npc: [20, 26, 12], rain: .5, mark: 2, rows: 4, tag: [2, 1], far: .7, map: 6}, {pr: .85, mir: 0, npc: [12, 16, 8], rain: .3, mark: 1, rows: 4, tag: [1, 1], far: .55, map: 8}];
let mode = 0, lv = 0, forced = null; try { const v = JSON.parse(localStorage.getItem(KEY)); if ([0, 1, 2].includes(v)) mode = v; } catch (e) {}
const guess = matchMedia('(pointer:coarse)').matches && ((navigator.deviceMemory || 8) <= 3 || (navigator.hardwareConcurrency || 8) <= 4) ? 1 : 0;
let S = [], skip = 40, good = 0, back = 0, capped = false, fps = 0; const mid = (a, q = .5) => [...a].sort((x, y) => x - y)[Math.floor((a.length - 1) * q)];
function go(n) { n = Math.max(0, Math.min(3, n)); S = []; skip = 24; good = 0; if (n === lv && W.level === n) return; lv = n; W.setLevel(L[n], n); }
const base = () => forced ?? [guess, 0, 3][mode], reset = () => { capped = false; back = 0; go(base()); ui(); };
// 間引く目安は1秒に約42こま。30こまに固定された端末（省電力など）は、間引いても変わらないので軽くしすぎない
function tick(raw) { if (raw > 500 || document.hidden || document.querySelector('dialog[open]')) { S = []; skip = 10; return; } if (skip > 0) { skip--; return; } S.push(raw); if (S.length < 30 || S.reduce((a, b) => a + b, 0) < 1100) return; const m = mid(S); S = []; fps = Math.round(1000 / m); if ($('d-set').open) ui(); if (forced !== null || mode) return;
  if (m > (capped ? 40 : 24)) { good = 0; if (lv === 3) { if (!capped && Math.abs(m - 33.3) < 1.6) { capped = true; go(1); } } else go(lv + (m > 45 ? 2 : 1)); }
  else if (m < 17.7 && lv > guess && back < 2) { if (++good > 25) { back++; go(lv - 1); } } else good = 0; }
function ui() { $('lite').replaceChildren(...MODE.map((t, i) => { const b = document.createElement('button'); b.textContent = t; b.setAttribute('aria-pressed', i === mode); b.onclick = () => { mode = i; try { localStorage.setItem(KEY, i); } catch (e) {} reset(); }; return b; })); $('lite-now').textContent = `いま：${['きれい', '少し軽く', '軽く', 'いちばん軽く'][lv]}${fps ? `・1秒に約${fps}こま` : ''}。「自動」は、重い時だけ、人の数・影・路面の映り込み・吹き出しを減らします。`; }
$('open-set').addEventListener('click', ui);
self.LITE = {tick, L, get now() { return L[lv]; }, get level() { return lv; }, get fps() { return fps; }, get mode() { return mode; }, get capped() { return capped; }, force(n) { forced = n; if (n === null) reset(); else go(n); }, start: reset};
}
