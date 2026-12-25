// イベントの一覧と地図の印。中身は events.json。お店のイベント＝琥珀色のひし形、みんなのイベント＝藤色の丸
{
const W = self.WALK, U = self.SHOPS, $ = id => document.getElementById(id), WD = '日月火水木金土', JST = 9 * 36e5, el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
const dlg = $('d-ev'), ul = $('ev-l'), KIND = [['すべて', null], ['お店', 'shop'], ['みんな', 'user']], INK = {shop: '#ffb03a', user: '#b9a2ff'}, NAME = {shop: 'お店のイベント', user: 'みんなのイベント'};
let all = [], sel = null, kind = 0, memo = null, memoT = 0; const type = e => e.kind === 'user' ? 'user' : 'shop';
// 場所：お店（shop に cards の id）か、目印（place に目印の名前）。見つからない予定は出さない
function spot(e) { if (e.shop) { const c = U.list().find(c => c.id === e.shop); return c && {x: c.door[0], z: c.door[1], name: c.permission === true && c.realName || c.name, card: c}; } const p = W.C?.PLACES.find(p => p.name === e.place); return p && {x: p.x, z: p.z, name: p.name, place: p}; }
// 次の回。weekly は毎週同じ曜日。終わったものは出さない。時刻は日本時間
function next(e, now = Date.now()) { let a = Date.parse(e.start + ':00+09:00'), b = Date.parse(e.end + ':00+09:00'); if (!(b > a)) return null; if (e.repeat === 'weekly' && b <= now) { const k = Math.ceil((now - b + 1) / 6048e5); a += k * 6048e5; b += k * 6048e5; } return b > now ? {e, a, b, live: a <= now} : null; }
const p2 = n => String(n).padStart(2, '0'), when = o => { const d = new Date(o.a + JST), f = new Date(o.b + JST); return `${d.getUTCMonth() + 1}月${d.getUTCDate()}日（${WD[d.getUTCDay()]}）${d.getUTCHours()}:${p2(d.getUTCMinutes())}〜${f.getUTCHours()}:${p2(f.getUTCMinutes())}`; };
const coming = () => { const t = Date.now(); if (!W.C) return []; if (!memo || t - memoT > 1000) { memoT = t; memo = [...all.map(e => { const o = next(e), s = o && spot(e); return s ? {...o, s, k: type(e)} : null; }).filter(Boolean), ...(self.PARTY?.all() || [])].sort((a, b) => a.a - b.a); } return memo; };
const go = s => { dlg.close(); W.big(false); if (s.card) return U.goto(s.card); W.onJump?.(); W.warp(s.place); };
const guide = o => { dlg.close(); if (o.s.card) self.NAV.card(o.s.card); else self.NAV.go({name: o.s.name, x: o.s.x, z: o.s.z}); };
const bt = (c, t, f) => { const b = el('button', c, t); b.onclick = f; return b; };
function list(id) { sel = id || null; const L = coming(), V = L.filter(o => sel ? o.e.id === sel : !KIND[kind][1] || o.k === KIND[kind][1]);
  $('ev-kind').hidden = !!sel; $('ev-kind').replaceChildren(...KIND.map(([t, k], i) => { const b = bt(k || '', t, () => { kind = i; list(); $('ev-kind').children[i].focus(); }); b.setAttribute('aria-pressed', i === kind); return b; }));
  $('ev-lead').textContent = !V.length ? 'いまは、予定されとるイベントはないんよ。' : V.some(o => o.e.sample) ? '「見本」は、画面を確かめるための架空の予定です。実際には行われません。' : '';
  ul.replaceChildren(...V.map(o => { const li = el('li', o.k), t = el('time', '', (o.live ? '開催中 ' : '') + when(o)), h = el('h3', '', o.e.title), two = el('div', 'pair'); if (o.e.sample) h.append(el('span', 'tag', '見本')); two.append(bt('', 'この場所へ行く', () => go(o.s)), bt('', 'ここまで案内', () => guide(o))); li.append(el('p', 'kind', o.e.p ? '友達のイベント' : NAME[o.k]), t, h, el('p', '', o.e.text), el('p', 'small', `場所：${o.s.name}　主催：${o.e.host}${o.e.repeat === 'weekly' ? '　毎週' : ''}`), self.SOCIAL?.joinBar(o, () => { const y = dlg.scrollTop; list(sel); dlg.scrollTop = y; }) || '', two, self.PARTY?.extra(o) || ''); return li; }));
  if (sel) { const li = el('li'); li.append(bt('row', 'すべてのイベントを見る', () => { kind = 0; list(); })); ul.append(li); } if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; }
const open = id => { if (!W.C || !$('stopwalk').hidden || document.querySelector('dialog[open]')) return; self.SHEET?.hide(); W.big(false); list(id); };
U.extra = (c, box) => { for (const o of coming()) if (o.e.shop === c.id) { const s = el('section', o.k); s.append(el('time', '', (o.live ? '開催中 ' : '') + when(o)), el('b', '', o.e.title + (o.e.sample ? '（見本）' : ''))); box.prepend(s); } };
// 地図の印。大きい地図で印を押すと、そのイベントが開く
let pins = []; const ov = W.overlay; W.overlay = (g, v, k) => { ov?.(g, v, k); pins = []; const r = v.s > 300 ? 12 : 20; g.strokeStyle = '#0d0f1a'; g.lineWidth = 4;
  for (const o of coming()) { const x = (o.s.x - v.x) * k, z = (o.s.z - v.z) * k; if (x < 0 || z < 0 || x > 640 || z > 640) continue; pins.push([x, z, o.e.id]); g.fillStyle = INK[o.k]; g.beginPath(); if (o.k === 'user') g.arc(x, z, r * .85, 0, 7); else { g.moveTo(x, z - r); g.lineTo(x + r, z); g.lineTo(x, z + r); g.lineTo(x - r, z); g.closePath(); } g.stroke(); g.fill(); } };
const map = $('map'); map.addEventListener('click', e => { if (!map.classList.contains('big')) return; const r = map.querySelector('canvas').getBoundingClientRect(), q = 640 / r.width, x = (e.clientX - r.left) * q, z = (e.clientY - r.top) * q, p = pins.map(p => [Math.hypot(p[0] - x, p[1] - z), p[2]]).sort((a, b) => a[0] - b[0])[0]; if (!p || p[0] > 22 * q) return; e.stopImmediatePropagation(); open(p[1]); }, true);
const fr = W.frame; W.frame = (...a) => { fr?.(...a); if (dlg.open && !$('stopwalk').hidden) dlg.close(); };
self.EVENTS = {reset() { memo = null; if (dlg.open) { const y = dlg.scrollTop; list(sel); dlg.scrollTop = y; } }, index: id => all.findIndex(e => e.id === id), next, when, coming, list, open, ready: fetch('events.json').then(r => r.json()).then(d => { all = d.events; memo = null; }).catch(() => {})};
}
