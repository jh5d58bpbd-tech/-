// つながり：お店チェックイン・仕事の声かけ・イベントの参加表明・掲載の申し込み・困ったときの連絡
// チェックインは、自分で選んだ友達にだけ、2人の間の暗号で届く（match.js）。時間が来たら消え、どこにも保存しない。ここから文章や連絡先を送ることはない
{
const $ = id => document.getElementById(id), W = self.WALK, F = self.FRIENDS, U = self.SHOPS, M = self.MATCH, mem = F.mem;
const el = (t, x, c) => { const e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e; }, btn = (t, f, c) => { const b = el('button', t, c); b.onclick = f; return b; };
const nm = c => c.permission === true && c.realName || c.name, cards = () => [...U.list(), ...(self.BUB?.B || []).flatMap(b => b.L)], card = id => cards().find(c => c.id === id), at = c => c.to || c.door, dist = c => { const p = at(c); return Math.hypot(p[0] - W.P.x, p[1] - W.P.z); };
const left = u => `あと${Math.max(1, Math.ceil((u - Date.now()) / 6e4))}分`, MY = ['d-ck', 'd-work', 'd-apply'];
for (const id of MY) for (const b of $(id).querySelectorAll('[data-close]')) b.onclick = () => $(id).close();
const show = id => { for (const d of document.querySelectorAll('dialog[open]')) d.close(); $(id).showModal(); $(id).scrollTop = 0; };

// ---- お店チェックイン：お店の前で、知らせる友達と時間を自分で選ぶ
const MIN = [15, 30, 60]; let min = 0, to = new Set(), place = null;
function ckUI() { const L = M.pals(); $('ck-s').textContent = nm(place); $('ck-to').replaceChildren(...L.map(o => { const b = btn(o.name, () => { to.has(o.peer) ? to.delete(o.peer) : to.add(o.peer); ckUI(); }); b.setAttribute('aria-pressed', to.has(o.peer)); return b; })); $('ck-none').hidden = !!L.length; $('ck-go').hidden = !L.length; $('ck-go').disabled = !L.some(o => to.has(o.peer));
  $('ck-min').replaceChildren(...MIN.map((m, i) => { const b = btn(m < 60 ? `${m}分` : '1時間', () => { min = i; ckUI(); }); b.setAttribute('aria-pressed', i === min); return b; })); }
function ckOpen(c) { place = c; to = new Set(); show('d-ck'); ckUI(); } // 最初は、だれも選んでいない
$('ck-go').onclick = async () => { const L = M.pals().filter(o => to.has(o.peer)); if (!L.length) return; $('ck-go').disabled = true; const n = await M.checkin(L, place.id, Date.now() + MIN[min] * 6e4); $('d-ck').close(); F.note(n ? `${n}人に「${nm(place)}におるよ」と知らせたよ` : '知らせられんかった。もう一度やってみて'); sig = ''; };
const off = () => { M.checkout(); F.note('チェックインを終わったよ。友達の画面からも消えるけえ'); sig = ''; };
const ex = U.extra; U.extra = (c, box) => { ex?.(c, box); if (!c.id) return; for (const {o, id, until} of M.checkins()) if (id === c.id) box.prepend(el('p', `${o.name}さんが、ここにおるよ（${left(until)}）`, 'ckhere')); if (dist(c) > 12) return; const m = M.mine; box.append(m?.id === c.id ? btn(`チェックインをやめる（${left(m.until)}）`, () => { $('d-shop').close(); off(); }, 'row') : btn('友達に「ここにおるよ」と知らせる', () => ckOpen(c), 'row')); };
let sig = '', shut = ''; function drawCk() { const m = M.mine, L = M.checkins().filter(q => card(q.id)), who = L.map(q => q.o.peer + q.id).join(), k = JSON.stringify([m && [m.id, left(m.until)], L.map(q => [q.o.name, q.id, left(q.until)]), shut === who]); if (k === sig) return; sig = k; const R = [];
  if (m && card(m.id)) { const d = el('div'); d.append(el('span', `自分：${nm(card(m.id))}\n${left(m.until)}`), btn('やめる', off)); R.push(d); }
  if (shut !== who) for (const q of L.slice(0, 2)) { const c = card(q.id), d = el('div'); d.append(el('span', `${q.o.name}：${nm(c)}\n${left(q.until)}`), btn('案内', () => { shut = who; self.NAV.card(c); })); R.push(d); }
  $('ckin').replaceChildren(el('p', 'ここにおるよ'), ...R); $('ckin').dataset.n = R.length; }
const ov = W.overlay; W.overlay = (g, v, k) => { ov?.(g, v, k); for (const q of M.checkins()) { const c = card(q.id); if (!c) continue; const p = at(c), x = (p[0] - v.x) * k, z = (p[1] - v.z) * k; g.font = '600 20px "Hiragino Sans","Noto Sans JP",sans-serif'; g.textAlign = 'center'; const t = q.o.name, w = g.measureText(t).width / 2 + 10; g.fillStyle = '#ff8fb4'; g.beginPath(); g.moveTo(x, z); g.lineTo(x - 8, z - 14); g.lineTo(x + 8, z - 14); g.fill(); g.fillRect(x - w, z - 42, w * 2, 30); g.fillStyle = '#0d0f1a'; g.fillText(t, x, z - 20); } };

// ---- 仕事の声かけ：番号だけのプロフィール。仲介も手数料もない
function workUI() { const w = M.work, chip = (id, L, on, f) => $(id).replaceChildren(...L.map((t, i) => { const b = btn(t, () => { f(i); workUI(); }); b.setAttribute('aria-pressed', on(i)); return b; })), set = v => { M.work = v; };
  chip('wk-st', M.WORK, i => w[0] === i, i => set([i, ...w.slice(1)])); chip('wk-ar', M.AREA, i => w[1] === i, i => set([w[0], i, ...w.slice(2)])); chip('wk-sk', M.SKILL, i => w.slice(2).includes(i), i => { const s = w.slice(2); set([w[0], w[1], ...(s.includes(i) ? s.filter(x => x !== i) : [...s, i].slice(-3))]); }); $('wk-job').value = M.job; $('wk-more').hidden = !w[0]; }
$('wk-job').replaceChildren(...M.JOB.map((t, i) => { const o = el('option', t); o.value = i; return o; })); $('wk-job').onchange = () => { M.job = +$('wk-job').value; }; const work = () => { show('d-work'); workUI(); }; $('set-work').onclick = $('w-work').onclick = work;

// ---- イベントの参加表明：番号だけを、同じ部屋の人に見せる。次の週の回には持ち越さない
let going = mem.get('city-join', {}); if (!going || typeof going !== 'object' || Array.isArray(going)) going = {};
const on = o => going[o.e.id] === o.a, joins = () => (self.EVENTS?.coming() || []).filter(on).map(o => self.EVENTS.index(o.e.id)).filter(i => i >= 0 && i < 200).sort((a, b) => a - b).slice(0, 5);
const joined = o => { if (o.e.p) return self.PARTY.going(o); const i = self.EVENTS.index(o.e.id); return [...F.others.values()].filter(q => q.join?.includes(i)); };
function join(o, v) { if (v) going[o.e.id] = o.a; else delete going[o.e.id]; for (const e of self.EVENTS.coming()) if (going[e.e.id] && going[e.e.id] !== e.a) delete going[e.e.id]; mem.set('city-join', going); F.send(); F.note(v ? F.net ? '「行くよ」と伝えたよ。同じ部屋の人に見えとるけえね' : '「行くよ」にしたよ。みんなの街か友達の部屋に入ると、ほかの人にも見えるけえ' : '参加をやめたよ'); }
const joinBar = (o, again) => { const L = joined(o), me = on(o), d = el('div', null, 'join'), b = btn(me ? '行くのをやめる' : '行くよ！', () => { join(o, !me); again(); }, me ? '' : 'hot'); const N = [...(me ? [F.nick === '友達' ? '自分' : F.nick] : []), ...L.map(q => q.name)]; d.append(el('p', N.length ? `行く人 ${N.length}人：${N.slice(0, 6).join('、')}${N.length > 6 ? ' ほか' : ''}` : '行く人は、まだおらんよ。いちばん乗りじゃ。'), b); return d; };

// ---- 掲載の申し込みと、困ったときの連絡。届け先は contact.json に書く。空のあいだは文をコピーするだけ
let CT = {}; const ready = fetch('contact.json').then(r => r.ok ? r.json() : {}).then(j => { CT = j || {}; }).catch(() => {});
const dest = k => { const v = String(CT[k] || '').trim(); if (/^[^\s@?&]+@[^\s@?&]+\.[^\s@?&]+$/.test(v)) return {mail: v}; try { const u = new URL(v); return u.protocol === 'https:' ? {url: u.href} : null; } catch (e) { return null; } };
const sendTo = (a, k, title, text) => { const d = dest(k); a.hidden = !d; if (!d) return false; a.href = d.mail ? `mailto:${d.mail}?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(text)}` : d.url; a.textContent = d.mail ? 'メールで送る' : '受付の画面を開く（文を貼り付けてね）'; return true; };
const copy = async (b, ta, back) => { try { await navigator.clipboard.writeText(ta.value); b.textContent = 'コピーしたよ'; } catch (e) { ta.focus(); ta.select(); b.textContent = '文を選んだけえ、コピーしてね'; } setTimeout(() => { b.textContent = back; }, 2500); };
const one = s => s.normalize('NFKC').replace(/[\p{C}]/gu, ' ').replace(/\s+/g, ' ').trim(); let where = '';
function applyText() { const v = id => one($(id).value), url = v('ap-url'), miss = !v('ap-name') ? 'お店の名前を書いてください。' : url && !/^https:\/\/[^\s.]+\.\S+/.test(url) ? '公式リンクは https:// から書いてください。' : !$('ap-ok').checked ? '掲載の許可について、チェックを入れてください。' : ''; $('ap-msg').textContent = miss; const ok = !miss; $('ap-out').hidden = !ok; if (!ok) return;
  $('ap-text').value = `【流川3Dウォーク 掲載の申し込み】\n店名：${v('ap-name')}\n業種：${v('ap-genre') || '未記入'}\n場所：${v('ap-where') || '未記入'}${where ? `\n街の中の位置：${where}` : ''}\n営業時間：${v('ap-hours') || '未記入'}\n公式リンク：${url || 'なし'}\nひとこと：${v('ap-note') || 'なし'}\n掲載の許可：あり（お店の責任者、または許可をもらった人からの申し込み）`; const s = sendTo($('ap-send'), 'apply', '掲載の申し込み', $('ap-text').value); $('ap-how').textContent = s ? 'この画面からは送っていません。上のボタンで、自分で送ってください。' : '受付の窓口は、いま準備中です。文をコピーして、この街のページを教えてくれた人へ渡してください。'; }
for (const e of $('d-apply').querySelectorAll('input')) e.addEventListener(e.type === 'checkbox' ? 'change' : 'input', () => { if (!$('ap-out').hidden || e.type === 'checkbox') applyText(); }); $('ap-make').onclick = () => { applyText(); if (!$('ap-out').hidden) $('ap-out').scrollIntoView({block: 'nearest'}); }; $('ap-copy').onclick = () => copy($('ap-copy'), $('ap-text'), '文をコピー');
const apply = id => { where = id || ''; show('d-apply'); $('ap-out').hidden = true; $('ap-msg').textContent = ''; }; $('set-apply').onclick = () => apply(); $('s-apply').onclick = () => apply($('s-apply').dataset.id);
const op = U.open; U.open = c => { op(c); $('s-apply').hidden = c.permission === true; $('s-apply').dataset.id = c.id || ''; };
F.onReport = text => { const s = sendTo($('r-send'), 'report', '通報', text); $('r-how').textContent = s ? '送る前に、文を確かめてください。この画面からは勝手に送りません。' : '届け先は、いま準備中です。文をコピーして、この部屋に誘ってくれた人か、ページを教えてくれた人へ渡してください。'; }; $('set-rep').onclick = () => { $('d-set').close(); F.report(null); };

let n = 0; const fr = W.frame; W.frame = (dt, now, cam) => { fr?.(dt, now, cam); if (n++ % 15 === 0) { M.tick(); drawCk(); } if (!$('stopwalk').hidden) for (const d of MY) if ($(d).open) $(d).close(); };
self.SOCIAL = {send: sendTo, copy, ckOpen, joins, joined, join, on, joinBar, work, apply, ready, dest, get bar() { return +$('ckin').dataset.n > 0; }, set contact(v) { CT = v; }};
}
