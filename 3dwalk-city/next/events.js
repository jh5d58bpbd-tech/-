// 段階2の後半（試作）：イベントの一覧と地図。中身は events.json。いまの公開ページには入れていない
{
const W = self.WALK, U = self.SHOPS, WD = '日月火水木金土', JST = 9 * 36e5, el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
const css = el('style'); css.textContent = `#open-ev{width:100%}#ev-seg button{width:120px}#d-ev li{list-style:none}#ev-l{padding:0;margin:0}#ev-l li{padding:14px 0;border-top:1px solid var(--line);margin:0}
#ev-l time{color:#ffb03a;font-weight:600}#ev-l h3{font:700 19px/1.35 "Zen Old Mincho",serif;margin:2px 0 4px}#ev-l p{margin:0 0 4px;font-size:15px}#ev-l .row{margin-top:8px}.tag{border:1px solid var(--line);border-radius:6px;padding:0 6px;font-size:13px;color:var(--dim);margin-left:8px;font-weight:400}#s-more section{padding:0 0 12px}#s-more b{display:block}#s-more time{color:#ffb03a;font-size:14px}`; document.head.append(css);
const seg = el('div', 'seg'), btn = el('button', '', 'イベント'); seg.id = 'ev-seg'; btn.id = 'open-ev'; seg.append(btn); document.getElementById('tools').append(seg);
const dlg = el('dialog'); dlg.id = 'd-ev'; dlg.setAttribute('aria-label', 'イベント'); const ul = el('ul'), lead = el('p', 'small'), close = el('button', 'main', '街に戻る'); ul.id = 'ev-l'; close.onclick = () => dlg.close(); dlg.append(el('h2', '', 'イベント'), lead, ul, close); document.body.append(dlg);
let all = [], sel = null; const shop = e => U.list().find(c => c.id === e.shop);
// 次の回。weekly は毎週同じ曜日。終わったものは出さない。時刻は日本時間
function next(e, now = Date.now()) { let a = Date.parse(e.start + ':00+09:00'), b = Date.parse(e.end + ':00+09:00'); if (!(b > a)) return null; if (e.repeat === 'weekly' && b <= now) { const k = Math.ceil((now - b + 1) / 6048e5); a += k * 6048e5; b += k * 6048e5; } return b > now ? {e, a, b, live: a <= now} : null; }
const p2 = n => String(n).padStart(2, '0'), when = o => { const d = new Date(o.a + JST), f = new Date(o.b + JST); return `${d.getUTCMonth() + 1}月${d.getUTCDate()}日（${WD[d.getUTCDay()]}）${d.getUTCHours()}:${p2(d.getUTCMinutes())}〜${f.getUTCHours()}:${p2(f.getUTCMinutes())}`; };
const coming = () => all.filter(shop).map(e => next(e)).filter(Boolean).sort((a, b) => a.a - b.a);
const go = c => { dlg.close(); W.big(false); U.goto(c); };
function list(id) { sel = id || null; const L = coming(); lead.textContent = L.length ? (L.some(o => o.e.sample) ? '「見本」は、画面を確かめるための架空の予定です。' : '') : '予定されているイベントはありません。';
  ul.replaceChildren(...L.filter(o => !sel || o.e.id === sel).map(o => { const li = el('li'), t = el('time', '', (o.live ? '開催中 ' : '') + when(o)), c = shop(o.e), h = el('h3', '', o.e.title), b = el('button', 'row', 'この場所へ行く'); if (o.e.sample) h.append(el('span', 'tag', '見本')); b.onclick = () => go(c); li.append(t, h, el('p', '', o.e.text), el('p', 'small', `場所：${c.name}　主催：${o.e.host}${o.e.repeat === 'weekly' ? '　毎週' : ''}`), b); return li; }));
  if (sel) { const b = el('button', 'row', 'すべてのイベントを見る'); b.onclick = () => list(); const li = el('li'); li.append(b); ul.append(li); } if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; }
btn.onclick = () => list();
U.extra = (c, box) => { for (const o of coming()) if (o.e.shop === c.id) { const s = el('section'); s.append(el('time', '', (o.live ? '開催中 ' : '') + when(o)), el('b', '', o.e.title + (o.e.sample ? '（見本）' : ''))); box.append(s); } };
// 地図の印。大きい地図で印を押すと、そのイベントが開く
let pins = []; const ov = W.overlay; W.overlay = (g, v, k) => { ov?.(g, v, k); pins = []; for (const o of coming()) { const c = shop(o.e), x = (c.door[0] - v.x) * k, z = (c.door[1] - v.z) * k; if (x < 0 || z < 0 || x > 640 || z > 640) continue; pins.push([x, z, o.e.id]); const r = v.s > 300 ? 12 : 20; g.fillStyle = '#ffb03a'; g.strokeStyle = '#0d0f1a'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, z - r); g.lineTo(x + r, z); g.lineTo(x, z + r); g.lineTo(x - r, z); g.closePath(); g.stroke(); g.fill(); } };
const map = document.getElementById('map'); map.addEventListener('click', e => { if (!map.classList.contains('big')) return; const r = map.querySelector('canvas').getBoundingClientRect(), q = 640 / r.width, x = (e.clientX - r.left) * q, z = (e.clientY - r.top) * q, p = pins.map(p => [Math.hypot(p[0] - x, p[1] - z), p[2]]).sort((a, b) => a[0] - b[0])[0]; if (!p || p[0] > 22 * q) return; e.stopImmediatePropagation(); W.big(false); list(p[1]); }, true);
self.EVENTS = {next, when, coming, list, ready: fetch('events.json').then(r => r.json()).then(d => { all = d.events; }).catch(() => {})};
}
