// みんなの街：街にいる人をタップ → プロフィール → 話しかける・友達申請・チャット・一緒に歩く招待
// 安全の決まり：許可前に送れるのはスタンプと定型文の番号だけ。文章は、お互いに許可した2人の間だけで暗号化し、途中のサーバーは読めない。どこにも保存しない。
// みんなの街では、GPSを使っていなくても位置を約50mのマス目に丸める（friends.js の safePos）。恋愛や交際の相手さがしには使わせない。性別・年齢・写真の欄は作らない。
{
const $ = id => document.getElementById(id), F = self.FRIENDS, W = self.WALK, STREET = 'walkers-1', KEEP = 3, LEN = 100, MEET = [-119, -27], v3 = new THREE.Vector3();
const JOB = ['ひみつ', '飲食', '美容', '建築・内装', 'ものづくり', 'デザイン', '音楽・舞台', '医療・介護', '教育', 'IT', '販売・接客', '事務・営業', '運転・配送', '学生', 'その他'];
const HOB = ['街歩き', '看板さがし', '建物', '写真', '絵とデザイン', '音楽', '食べ歩き', 'お酒', '映画', '野球', 'ゲーム', '旅'];
const WORK = ['今は使わん', '仕事を頼みたい', '仕事を受けられる', '相談に乗れる'], AREA = ['ひみつ', '広島市の中心', '広島市内', '市の近く', '県内どこでも', 'オンライン'];
const SKILL = ['内装・クロス', '大工・家具', '電気・設備', '塗装・左官', '設計・図面', '看板・サイン', '写真・動画', 'デザイン・絵', 'Web・アプリ', '文章・翻訳', '音楽・演奏', '料理', '接客', '美容・着付け', 'イベント運営', '運ぶ・引っ越し', '掃除・片付け', '経理・事務', '教える', 'その他'];
const WANT = ['ぶらぶらしたい', 'イベントを見たい', '看板と灯りをながめたい', '案内してほしい', '案内しちゃる'];
const el = (t, x, c) => { const e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e; };
const btn = (t, f, c) => { const b = el('button', t, c); b.onclick = f; return b; };
const int = (v, n) => Number.isInteger(v) && v >= 0 && v < n, fixF = f => { f = Array.isArray(f) ? f : []; return [int(f[0], JOB.length) ? f[0] : 0, int(f[1], WANT.length) ? f[1] : 0, ...new Set(f.slice(2, 5).filter(v => int(v, HOB.length)))]; };
const fixW = w => { w = Array.isArray(w) ? w : []; return [int(w[0], WORK.length) ? w[0] : 0, int(w[1], AREA.length) ? w[1] : 0, ...new Set(w.slice(2, 5).filter(v => int(v, SKILL.length)))]; }, fixE = e => Array.isArray(e) ? [...new Set(e.slice(0, 5).filter(v => int(v, 200)))] : [];
let work = fixW(F.mem.get('city-work', [])), prof = fixF(F.mem.get('city-prof', [])), pals = F.mem.get('city-pals', []); if (!Array.isArray(pals)) pals = []; // pals：友達になった相手の番号（この端末だけに覚える）

// ---- 鍵：ページを開くたびに作り、閉じると消える
const b64 = u => btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, ''), un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), enc = new TextEncoder(), S = crypto.subtle;
const sha = async s => new Uint8Array(await S.digest('SHA-256', enc.encode(s)));
let pair = null, pub = null; const ready = S ? S.generateKey({name: 'ECDH', namedCurve: 'P-256'}, false, ['deriveBits']).then(async p => { pair = p; pub = b64(new Uint8Array(await S.exportKey('raw', p.publicKey))); }).catch(() => {}) : Promise.resolve();
const ALL = [], ST = new Map(), blank = () => ({ok: false, them: false, no: false, inv: false, themInv: false, noInv: false, got: 0, gotG: null, log: [], new: 0}); // 相手の公開鍵 → 2人だけの状態
async function make(k) {
  const o = blank(), other = await S.importKey('raw', un64(k), {name: 'ECDH', namedCurve: 'P-256'}, false, []), sec = b64(new Uint8Array(await S.deriveBits({name: 'ECDH', public: other}, pair.privateKey, 256)));
  o.key = await S.importKey('raw', await sha('chat|' + sec), 'AES-GCM', false, ['encrypt', 'decrypt']); o.tag = {};
  for (const l of ['pal', 'walk', 'to']) o.tag[l] = await Promise.all([pub, k].map(async q => b64((await sha([l, sec, q].join('|'))).slice(0, 16)))); // [自分が出す印, 相手が出す印]。2人以外には、だれ宛てか分からない
  o.room = 'p' + [...(await sha('room|' + sec)).slice(0, 20)].map(b => b.toString(16).padStart(2, '0')).join(''); ALL.push(o); return o;
}
const state = async k => { if (typeof k !== 'string' || !/^[\w-]{87}$/.test(k)) return null; await ready; if (!pub || k === pub || !ST.has(k) && ST.size > 300) return null; if (!ST.has(k)) ST.set(k, make(k).catch(() => null)); return ST.get(k); };
const has = (l, t) => Array.isArray(l) && l.slice(0, 24).includes(t), pal = o => !!(o?.st?.ok && o.st.them);

// ---- 文章。連絡先や住所らしいものは、送る前と受け取った後の両方で止める
const tidy = s => s.normalize('NFKC').replace(/[\p{Cc}\p{Cf}\p{Co}\p{Cs}]/gu, '').replace(/\s+/g, ' ').trim();
const flat = s => tidy(s).replace(/[〇零]/g, '0').replace(/[一二三四五六七八九]/g, c => '一二三四五六七八九'.indexOf(c) + 1);
const risky = s => { const t = flat(s), d = t.replace(/[\s\-ー－―‐()（）.・,、_]/g, ''); return /https?:|www\.|[\w-]\.(com|jp|net|org|me|io|app|gg)\b|@/i.test(t) || /\d{8,}/.test(d) || /〒|\d+(丁目|番地|番\d|号室)/.test(d) || /(line|ライン|らいん|カカオ|kakao|インスタ|insta|ディスコ|discord|テレグラム|telegram).{0,6}(id|交換|教え|おしえ|やって|:|[a-z0-9_]{4,})/i.test(d); };
// ---- お店チェックイン：選んだ友達ごとに、店の番号と終わる時刻だけを暗号にして置く。やめるか時間が来たら消す
let ck = null; const CKMAX = 65 * 6e4, ckAd = (k, n) => enc.encode(k + '|ck|' + n);
async function checkin(L, id, until) { checkout(); const q = [], bots = L.filter(o => o.bot && pal(o)); for (const o of L.filter(o => !o.bot && pal(o)).slice(0, 6)) { const iv = crypto.getRandomValues(new Uint8Array(12)), n = seq = Math.max(seq + 1, Date.now()), ct = new Uint8Array(await S.encrypt({name: 'AES-GCM', iv, additionalData: ckAd(pub, n)}, o.st.key, enc.encode(JSON.stringify([id, until]).padEnd(48)))); q.push([n, o.st.tag.to[0], b64(iv) + '.' + b64(ct)]); }
  if (!q.length && !bots.length) return 0; ck = {id, until, q}; F.send(); return q.length + bots.length; }
function checkout() { ck = null; F.send(); }
function tick() { if (ck && Date.now() > ck.until) { checkout(); F.note('チェックインの時間が来たけえ、自動で消えたよ'); } for (const o of seen) if (o.st?.ck && Date.now() > o.st.ck.until) o.st.ck = null; }
async function readCk(o, d, s) { const m = Array.isArray(d.q) ? d.q.slice(0, 6).find(m => Array.isArray(m) && m[1] === s.tag.to[1]) : null; if (!pal(o) || !m) { s.ck = null; s.ckq = ''; return; } if (typeof m[2] !== 'string' || m[2].length > 120 || m[2] === s.ckq) return; s.ckq = m[2];
  try { const [iv, ct] = m[2].split('.').map(un64), [id, until] = JSON.parse(new TextDecoder().decode(await S.decrypt({name: 'AES-GCM', iv, additionalData: ckAd(d.k, m[0])}, s.key, ct))); if (typeof id !== 'string' || id.length > 16 || !(until > Date.now()) || until > Date.now() + CKMAX) return; s.ck = {id, until}; const c = [...self.SHOPS.list(), ...(self.BUB?.B || []).flatMap(b => b.L)].find(c => c.id === id); if (c) F.note(`${o.name}さん「${c.permission === true && c.realName || c.name}におるよ」`); } catch (e) {} }
let outbox = [], hail = null, seq = 0, lastAt = 0, hiAt = 0, who = null, seen = [];
async function sendText(o, text) {
  const t = [...tidy(text)].slice(0, LEN).join(''), s = o.st; if (!t) return '';
  if (!pal(o)) return 'お互いに友達になると送れます。';
  if (risky(t)) return '連絡先や住所らしい文字が入っているので、送っていません。';
  if (Date.now() - lastAt < 700) return 'ちいと待って、もう一度送ってみて。'; lastAt = Date.now();
  if (o.bot) { s.log.push([1, t]); setTimeout(() => push(s, o, /へ行こうや?$/.test(t) ? 'ええね、行こうや' : ['ええ灯りじゃねえ', '次の角、曲がってみようや', 'この通り、夜がいちばん好きなんよ'][s.i++ % 3]), 1400); return null; }
  const iv = crypto.getRandomValues(new Uint8Array(12)), n = seq = Math.max(seq + 1, Date.now()), ct = new Uint8Array(await S.encrypt({name: 'AES-GCM', iv, additionalData: enc.encode(pub + n)}, s.key, enc.encode(t)));
  outbox = [...outbox, [n, s.tag.to[0], b64(iv) + '.' + b64(ct)]].slice(-KEEP); s.log.push([1, t]); if (s.log.length > 100) s.log.shift(); F.send(); return null;
}
function push(s, o, t) { s.log.push([0, t]); if (s.log.length > 100) s.log.shift(); if ($('d-chat').open && who === o.peer) drawLog(); else { s.new++; F.note(`${o.name}さんからチャットが来たよ`); } ui(); }
function greet(o, kind, i) { if (Date.now() - hiAt < 1200) return F.note('ちいと待ってね'); hiAt = Date.now(); F.note(`${o.name}さんに「${kind ? (kind === 1 ? F.STAMP[i][0] : F.PHRASE[i]) : '手を振る'}」を送ったよ`);
  if (o.bot) return setTimeout(() => { if (F.others.has(o.peer)) F.act(o, kind === 1 ? 1 : 0, 2); }, 1200); if (!o.st) return; hail = [Math.max(seq + 1, Date.now()), o.st.tag.to[0], kind, i]; seq = hail[0]; F.send(); }

// ---- 届いた印を読む
async function read(o, d) {
  const s = await state(d.k); if (!s || F.others.get(o.peer) !== o) return; o.st = s; s.at = Date.now(); const n = o.name;
  if (o.by && pals.includes(o.by) && !s.auto) { s.auto = true; s.ok = true; }
  const them = has(d.p, s.tag.pal[1]), inv = has(d.i, s.tag.walk[1]);
  if (them !== s.them) { s.them = them; if (!them) { s.themInv = false; if (s.ok) forget(o); } else if (s.ok) { keep(o); F.note(`${n}さんと友達になったよ`); } else if (!s.no) F.note(inv ? `${n}さんが、一緒に歩きたいんじゃって` : `${n}さんから友達申請が来たよ`); ui(); }
  if (inv !== s.themInv) { s.themInv = inv; if (!inv) s.noInv = false; if (inv && pal(o) && !s.inv) F.note(`${n}さんが、一緒に歩こうや言いよるよ`); ui(); }
  if (s.inv && s.themInv && pal(o) && F.net?.pub) meet(o);
  if (Array.isArray(d.g) && d.g[1] === s.tag.to[1] && Number.isSafeInteger(d.g[0])) { const [q, , k, i] = d.g, first = s.gotG === null && q < Date.now() - 20000; if (q !== s.gotG) { s.gotG = q; const t = k === 0 ? '手を振りよるよ' : k === 1 && F.STAMP[i] ? `「${F.STAMP[i][0]}」` : k === 2 && F.PHRASE[i] ? `「${F.PHRASE[i]}」` : null; if (t && !first) { F.act(o, k, i); F.note(`${n}さんがあなたに ${t}`); } } }
  readCk(o, d, s);
  if (!pal(o) || !Array.isArray(d.c)) return;
  s.busy = (s.busy || Promise.resolve()).then(async () => { for (const m of d.c.slice(-KEEP)) { if (!Array.isArray(m) || !Number.isSafeInteger(m[0]) || m[0] <= s.got || m[1] !== s.tag.to[1] || typeof m[2] !== 'string' || m[2].length > 700) continue; s.got = m[0];
    try { const [iv, ct] = m[2].split('.').map(un64), t = [...tidy(new TextDecoder().decode(await S.decrypt({name: 'AES-GCM', iv, additionalData: enc.encode(d.k + m[0])}, s.key, ct)))].slice(0, LEN).join(''); if (t) push(s, o, risky(t) ? '（連絡先や住所らしい文字があるため、隠しました）' : t); } catch (e) {} } });
}
const keep = o => { if (o.by && !pals.includes(o.by)) { pals = [...pals, o.by].slice(-200); F.mem.set('city-pals', pals); } }, forget = o => { if (o.by && pals.includes(o.by)) { pals = pals.filter(b => b !== o.by); F.mem.set('city-pals', pals); } o.st.ok = false; };
const BOT = new Map(), BF = {見本ハル: [1, 0, 6, 7], 見本ナギ: [5, 2, 4, 1], 見本レン: [6, 4, 0, 5]};
// friends.js から：同じ部屋の人の今の姿
function see(others) { seen = [...others.values()]; seen.forEach((o, i) => { o.work = fixW(o.raw?.w); o.join = fixE(o.raw?.e); if (o.peer.startsWith('bot')) { o.bot = true; o.prof = BF[o.name] || [0, 0]; if (!BOT.has(o.name)) { BOT.set(o.name, {...blank(), i: 0}); if (o.name === '見本ハル') setTimeout(() => { const s = BOT.get(o.name); if (!s.ok && F.others.has(o.peer)) { s.them = true; F.note(`${o.name}さんから友達申請が来たよ`); ui(); } }, 7000); } o.st = BOT.get(o.name); } else { o.prof = fixF(o.raw?.f); if (o.raw?.k) read(o, o.raw); } }); ui(); }
const tags = (f, l) => ALL.filter(s => s[f]).sort((a, b) => b.at - a.at).map(s => s.tag[l][0]).slice(0, 12), out = () => pub ? {k: pub, p: tags('ok', 'pal'), i: tags('inv', 'walk'), c: outbox, g: hail, ...(ck?.q.length ? {q: ck.q} : {}), ...more()} : more(), more = () => ({f: prof, ...(work[0] ? {w: work} : {}), ...(self.SOCIAL?.joins().length ? {e: self.SOCIAL.joins()} : {})});
function setPal(o, v) { const s = o.st; if (!s) return; s.no = false; if (v) { s.ok = true; if (s.them) { keep(o); F.note(`${o.name}さんと友達になったよ`); } else { F.note(`${o.name}さんに友達申請を送ったよ`); if (o.bot) setTimeout(() => { if (s.ok) { s.them = true; F.note(`${o.name}さんと友達になったよ`); ui(); botCk(o); } }, 1500); } } else { forget(o); s.inv = false; s.ck = null; if (ck) { ck.q = ck.q.filter(m => m[1] !== s.tag?.to[0]); if (!ck.q.length && !o.bot) ck = null; } if (o.bot) s.them = false; outbox = outbox.filter(m => m[1] !== s.tag?.to[0]); } F.send(); ui(); }
const botCk = o => { if (o.name === '見本ナギ') setTimeout(() => { const c = self.SHOPS.list().find(c => c.name === '貝がら') || self.SHOPS.list()[2]; if (o.st.ok && c && F.others.has(o.peer)) { o.st.ck = {id: c.id, until: Date.now() + 15 * 6e4}; F.note(`${o.name}さん「${c.name}におるよ」`); } }, 4000); };
function invite(o, v) { const s = o.st; s.inv = v; if (v) { if (o.bot) return setTimeout(() => meet(o), 1200), F.note(`${o.name}さんを誘ったよ`); F.note(s.themInv ? `${o.name}さんの部屋へ向かうよ` : `${o.name}さんを誘ったよ`); if (s.themInv) meet(o); } F.send(); ui(); }
let going = false; async function meet(o) { // 両方が「一緒に歩く」：2人だけが知る名前の部屋へ。相手にも返事が届くまで少し待つ
  if (going) return; going = true; F.send(); const s = o.st, n = o.name; for (const d of document.querySelectorAll('dialog[open]')) d.close(); $('h-t').textContent = `${n}さんと\n歩こうや`; $('h-w').textContent = why(o).join('　') || 'はじめまして、から'; F.portrait($('h-me'), F.av); F.portrait($('h-you'), o.av || F.av); $('d-hit').showModal(); await new Promise(k => setTimeout(k, 2600)); $('d-hit').close(); s.inv = s.themInv = false;
  if (o.bot) F.bots(n); else if (!await F.enterRoom(s.room, `${n}さんと歩く部屋`)) { going = false; return F.note('部屋につながらんかった。もう一度誘ってみて。'); }
  going = false; if (!self.LINK.exposed) W.place({x: MEET[0] + Math.random() * 3 - 1.5, z: MEET[1] + Math.random() * 3 - 1.5, yaw: 180}); F.note(`${n}さんと歩くよ。待ち合わせはアリスガーデンじゃけえね`); self.GUIDE?.meet(n, s);
}

// ---- 気の合いそうな人：好きなもの・気分・仕事の重なりで並べる。性別や年齢は聞かず、使わない
const why = o => { const a = prof, b = o.prof || [0, 0], L = b.slice(2).filter(h => a.slice(2).includes(h)).map(h => HOB[h]); if (a[1] === 3 && b[1] === 4) L.unshift('案内してくれるって'); else if (a[1] === 4 && b[1] === 3) L.unshift('案内してほしいんじゃって'); else if (a[1] === b[1]) L.push(`気分が同じ「${WANT[a[1]]}」`); if (a[0] && a[0] === b[0]) L.push(`仕事が同じ「${JOB[a[0]]}」`); const w = o.work || [0]; if (work[0] === 1 && w[0] > 1) L.unshift(`${WORK[w[0]]}んじゃって`); else if (work[0] > 1 && w[0] === 1) L.unshift('仕事を頼みたいんじゃって'); return L; };
const score = o => { const a = prof, b = o.prof || [0, 0]; return b.slice(2).filter(h => a.slice(2).includes(h)).length * 3 + (a[1] + b[1] === 7 && a[1] !== b[1] ? 4 : a[1] === b[1] ? 2 : 0) + (a[0] && a[0] === b[0] ? 1 : 0) + (o.st?.them ? 5 : 0) + (work[0] && o.work?.[0] && (work[0] === 1) !== (o.work[0] === 1) ? 4 : 0); };
const later = new Set(); let top = null, dsig = '';
const deck = () => seen.filter(o => o.st && !o.st.inv && !o.st.no && !later.has(o.st)).sort((a, b) => score(b) - score(a) || (a.peer < b.peer ? -1 : 1));
function drawDeck() { if (!$('d-deck').open) { dsig = ''; top = null; return; } const L = deck(); if (!L.includes(at(top))) top = L[0]?.peer ?? null; const o = at(top), k = JSON.stringify([top, o?.name, o?.prof, L.length, o?.st.them, o?.st.themInv]); if (k === dsig) return; dsig = k; $('k-on').hidden = !o; $('k-off').hidden = !!o; if (!o) return;
  F.portrait($('k-av'), o.av || F.av); $('k-name').textContent = o.name; $('k-sub').textContent = `${JOB[o.prof[0]]}・${WANT[o.prof[1]]}`; const w = why(o); $('k-why').replaceChildren(...(w.length ? w : ['話してみんとわからんね']).map(t => el('span', t))); $('k-they').hidden = !(o.st.them || o.st.themInv); }
const step = (f, c) => { const o = at(top); if (!o) return; const e = $('k-card'); e.className = c; setTimeout(() => { e.className = ''; f(o); top = null; dsig = ''; drawDeck(); }, matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 260); };
$('k-no').onclick = () => step(o => later.add(o.st), 'no'); $('k-yes').onclick = () => step(like, 'yes'); $('k-more').onclick = () => { const o = at(top); if (o) { $('d-deck').close(); card(o); } }; $('k-re').onclick = () => { later.clear(); dsig = ''; drawDeck(); };
function like(o) { const s = o.st; if (s.inv) return; s.no = s.noInv = false; s.ok = true; s.inv = true; if (s.them) keep(o); F.send(); if (o.bot) { F.note(`${o.name}さんに「歩きたい」を送ったよ`); setTimeout(() => { if (s.inv && F.others.has(o.peer)) { s.them = true; meet(o); } }, 1600); } else if (s.them && s.themInv) meet(o); else F.note(`${o.name}さんに「歩きたい」を送ったよ。相手も押したら、つながるけえ`); ui(); }
function openDeck() { if ($('d-walk').open) $('d-walk').close(); $('d-deck').showModal(); dsig = ''; drawDeck(); } $('w-deck').onclick = openDeck;

// ---- プロフィールカード
let cur = null, csig = ''; const at = p => seen.find(o => o.peer === p);
function card(o) { cur = o.peer; csig = ''; if (!$('d-card').open) $('d-card').showModal(); F.portrait($('p-av'), o.av || F.av); drawCard(); $('d-card').scrollTop = 0; }
function drawCard() {
  if (!$('d-card').open) return; const o = at(cur); if (!o) { $('d-card').close(); return; } const s = o.st, w = o.work || [0], k = JSON.stringify([cur, o.name, o.prof, w, s?.ck?.id, s && [s.ok, s.them, s.no, s.inv, s.themInv, s.noInv, s.new], F.net?.pub]); if (k === csig) return; csig = k;
  $('p-name').textContent = o.name; $('p-rel').textContent = !s ? 'プロフィールを読み込んでいます' : pal(o) ? '友達' : s.them && s.themInv && !s.no ? 'あなたと歩きたいんじゃって' : s.them && !s.no ? 'あなたに友達申請が来とるよ' : s.ok ? '友達申請中（返事待ち）' : o.bot ? '見本の人（コンピューター）' : 'まだ友達ではありません';
  $('p-job').textContent = JOB[o.prof[0]]; $('p-hob').textContent = o.prof.slice(2).map(i => HOB[i]).join('・') || 'ひみつ'; $('p-want').textContent = WANT[o.prof[1]];
  $('p-wd').hidden = $('p-wk').hidden = $('p-wh').hidden = !w[0]; if (w[0]) { $('p-ws').textContent = WORK[w[0]]; $('p-wa').textContent = AREA[w[1]]; $('p-wl').textContent = w.slice(2).map(i => SKILL[i]).join('・') || 'まだ選んでいません'; }
  const L = []; if (s) { if (pal(o)) { L.push(btn(s.new ? `チャット（新しい文章 ${s.new}）` : 'チャット', () => { $('d-card').close(); who = o.peer; openChat(); }, 'main')); if (F.net?.pub || o.bot && seen.length > 1) L.push(...(s.themInv && !s.noInv ? [btn('誘いを受けて、一緒に歩く', () => invite(o, true), 'main'), btn('今回はやめとく', () => { s.noInv = true; ui(); }, 'row')] : [btn(s.inv ? '誘っています（取り消す）' : '一緒に歩こうやと誘う', () => invite(o, !s.inv), 'row')])); L.push(btn('友達をやめる', () => setPal(o, false), 'row')); }
    else if (s.them && s.themInv && !s.no) L.push(btn('わたしも歩きたい', () => like(o), 'main'), btn('友達にだけなる', () => { s.noInv = true; setPal(o, true); }, 'row'), btn('断る', () => { s.no = true; F.note('断ったよ（相手には知らせません）'); ui(); }, 'row'));
    else if (s.them && !s.no) L.push(btn('許可して友達になる', () => setPal(o, true), 'main'), btn('断る', () => { s.no = true; F.note('申請を断ったよ（相手には知らせません）'); ui(); }, 'row'));
    else if (s.ok) L.push(btn('申請を取り消す', () => setPal(o, false), 'row')); else L.push(...(F.net?.pub || o.bot ? [btn('一緒に歩きたい', () => like(o), 'main')] : []), btn('友達申請を送る', () => setPal(o, true), F.net?.pub || o.bot ? 'row' : 'main')); }
  $('p-act').replaceChildren(...L); $('p-bad').hidden = !!o.bot;
}
$('p-hi').append(btn('手を振る', () => at(cur) && greet(at(cur), 0, 0)), ...F.PHRASE.slice(0, 6).map((t, i) => btn(t, () => at(cur) && greet(at(cur), 2, i))), ...F.STAMP.map(([t], i) => { const b = btn(null, () => at(cur) && greet(at(cur), 1, i)), c = el('canvas'); c.width = c.height = 120; F.drawStamp(c.getContext('2d'), i, 120); b.append(c); b.setAttribute('aria-label', `スタンプ ${t}`); return b; }));
$('p-wk').append(...F.PHRASE.slice(8).map((t, i) => btn(t, () => at(cur) && greet(at(cur), 2, i + 8))));
const cut = f => () => { const o = at(who_()); if (!o) return; if (o.st?.ok && !o.bot) setPal(o, false); for (const d of ['d-card', 'd-chat']) if ($(d).open) $(d).close(); f(o); }, who_ = () => $('d-card').open ? cur : who;
$('p-block').onclick = $('c-block').onclick = cut(o => F.block(o)); $('p-rep').onclick = $('c-rep').onclick = cut(o => F.report(o));

// ---- 街の人をタップ（店の入口より先に見る）
function person(x, y, look) { if (!W.C || !look && document.querySelector('dialog[open]')) return false; const L = seen.map(o => { const d = Math.hypot(o.x - W.P.x, o.z - W.P.z); if (!o.g || d > 70) return null; const p = h => { v3.set(o.x, h, o.z).project(W.cam); return v3.z > 1 ? null : [(v3.x + 1) / 2 * innerWidth, (1 - v3.y) / 2 * innerHeight]; }, a = p(1.8), b = p(0), t = p(o.top); if (!a || !b || !t) return null; const w = Math.max(44, (b[1] - a[1]) * .24); return Math.abs(a[0] - x) < w && y > a[1] - 24 && y < b[1] + 24 || Math.abs(t[0] - x) < 52 && Math.abs(t[1] - y) < 22 ? [d, o] : null; }).filter(Boolean).sort((a, b) => a[0] - b[0])[0]; if (L && !look) card(L[1]); return !!L; }
const pre = self.SHOPS.pre; self.SHOPS.pre = (x, y, look) => person(x, y, look) || !!pre?.(x, y, look);

// ---- お知らせの札・画面の更新
const asks = () => seen.filter(o => o.st && !pal(o) && o.st.them && !o.st.no), invs = () => seen.filter(o => pal(o) && o.st.themInv && !o.st.noInv && !o.st.inv);
function ui() { const a = asks(), i = invs(), n = seen.reduce((q, o) => q + (o.st?.new || 0), 0), r = $('req'), m = i[0] || a[0]; $('open-chat').textContent = n ? `チャット ${n}` : 'チャット'; r.hidden = !m; if (m) { r.textContent = i[0] ? `${m.name}さんが、一緒に歩こうや言いよるよ` : m.st.themInv ? `${m.name}さんが、一緒に歩きたいんじゃって` : `${m.name}さんから友達申請${a.length > 1 ? `（ほか${a.length - 1}件）` : ''}`; r.onclick = () => card(m); } const w = $('open-walk'); if (w) { const p = !!F.net?.pub; w.textContent = p ? `みんなの街 ${seen.length + 1}人` : 'みんなの街'; w.setAttribute('aria-pressed', p); } drawCard(); drawChat(); drawStreet(); drawDeck(); }

// ---- チャットの画面
function drawLog() { const o = at(who), u = $('c-log'); u.replaceChildren(...(o?.st ? o.st.log.map(([me, t]) => el('li', t, me ? 'me' : '')) : [])); u.scrollTop = 1e6; if (o?.st) o.st.new = 0; }
let sig = ''; function drawChat() {
  if (!$('d-chat').open) { sig = ''; return; } const L = seen.filter(pal); if (!L.some(o => o.peer === who)) who = L[0]?.peer ?? null; const o = at(who), k = JSON.stringify([L.map(x => [x.peer, x.name]), who]); if (k === sig) return; sig = k;
  $('c-who').replaceChildren(...L.map(x => { const b = btn(x.name, () => { who = x.peer; $('c-msg').textContent = ''; ui(); }); b.setAttribute('aria-pressed', x.peer === who); return b; }));
  $('c-state').textContent = !o ? 'チャットできる友達が、この街にいません。街の人をタップして、友達申請を送ってください。' : o.bot ? '見本の相手です。文章はこの端末から出ません。' : `${o.name}さんと2人だけのチャットです。`; $('c-form').hidden = $('c-log').hidden = $('c-quick').hidden = !o; $('c-bad').hidden = !o || !!o.bot; drawLog();
}
function openChat() { $('d-chat').showModal(); $('c-msg').textContent = ''; ui(); } $('open-chat').onclick = openChat;
$('c-form').onsubmit = async e => { e.preventDefault(); const o = at(who); if (!o) return; const r = await sendText(o, $('c-in').value); if (r === null) { $('c-in').value = ''; $('c-msg').textContent = ''; drawLog(); } else $('c-msg').textContent = r; };

// ---- みんなの街に入る
const say = t => { $('w-msg').textContent = t; };
const chips = (id, L, on, f) => $(id).replaceChildren(...L.map((t, i) => { const b = btn(t, () => { f(i); F.mem.set('city-prof', prof); form(); }); b.setAttribute('aria-pressed', on(i)); return b; }));
function form() { chips('w-want', WANT, i => prof[1] === i, i => { prof = [prof[0], i, ...prof.slice(2)]; }); chips('w-hob', HOB, i => prof.slice(2).includes(i), i => { const h = prof.slice(2); prof = [prof[0], prof[1], ...(h.includes(i) ? h.filter(x => x !== i) : [...h, i].slice(-3))]; }); }
$('w-job').replaceChildren(...JOB.map((t, i) => { const o = el('option', t); o.value = i; return o; })); $('w-job').onchange = () => { prof = fixF([+$('w-job').value, ...prof.slice(1)]); F.mem.set('city-prof', prof); };
let ssig = ''; function drawStreet() { if (!$('d-walk').open) { ssig = ''; return; } const p = !!F.net?.pub || seen.some(o => o.bot); $('w-out').hidden = p; $('w-deck').hidden = !seen.length; $('w-in').hidden = !p; if (!p) return; const L = [...seen].sort((a, b) => (b.st?.them && !pal(b) && !b.st.no) - (a.st?.them && !pal(a) && !a.st.no)), k = JSON.stringify(L.map(o => [o.peer, o.name, o.prof, o.st?.ok, o.st?.them, o.st?.no])); if (k === ssig) return; ssig = k; $('w-none').hidden = !!L.length;
  $('w-list').replaceChildren(...L.map(o => { const li = el('li'), b = btn(null, () => { $('d-walk').close(); card(o); }), i = el('i', [...o.name][0]), d = el('span'); i.style.background = F.colors[o.av?.[4]] || F.colors[0]; d.append(el('b', o.name), el('small', `${JOB[o.prof[0]]}・${WANT[o.prof[1]]}`)); b.append(i, d, el('em', pal(o) ? '友達' : o.st?.them && !o.st.no ? '申請が来とるよ' : o.st?.ok ? '申請中' : '')); li.append(b); return li; })); }
$('w-go').onclick = async () => {
  const n = $('w-nick').value.trim(); if (!n) return say('あだ名を入れてください。'); if (!$('w-ok').checked) return say('約束を読んで、チェックを入れてください。'); F.nick = n; $('w-go').disabled = true; say('みんなの街につなぎよるよ…'); await ready;
  if (await F.enterRoom(STREET, 'みんなの街', true)) { say(''); $('d-walk').close(); openDeck(); F.note('みんなの街に入ったよ'); } else say('つながりません。いまは、claude.ai にログインしていて、このページに名前で招待された人だけが使えます。下の見本なら、だれでも試せます。'); $('w-go').disabled = false; ui();
};
$('w-try').onclick = () => { F.nick = $('w-nick').value.trim() || '自分'; $('d-walk').close(); F.bots(); setTimeout(openDeck, 900); };
$('w-end').onclick = () => { $('d-walk').close(); $('leave').click(); };
const open = () => { if (F.SV.on) return; if ($('d-friends').open) $('d-friends').close(); $('w-nick').value = F.nick === '友達' ? '' : F.nick; $('w-job').value = prof[0]; form(); say(''); $('d-walk').showModal(); ui(); }; $('f-walk').onclick = open;
const MY = ['d-walk', 'd-chat', 'd-card', 'd-deck']; for (const id of MY) for (const b of $(id).querySelectorAll('[data-close]')) b.onclick = () => $(id).close();
const fr = W.frame; W.frame = (dt, now, cam) => { fr?.(dt, now, cam); if (!$('stopwalk').hidden) for (const d of MY) if ($(d).open) $(d).close(); }; // 歩きながらは開けない
$('c-quick').append(...['こんばんは！', 'この景色ええね', '貝がらへ行こうや', 'ちいと待って'].map(t => btn(t, async () => { const o = at(who); if (!o) return; const r = await sendText(o, t); $('c-msg').textContent = r || ''; drawLog(); })));
self.MATCH = {checkin, checkout, tick, pals: () => seen.filter(pal), checkins: () => seen.filter(o => pal(o) && o.st.ck).map(o => ({o, ...o.st.ck})), get mine() { return ck; }, WORK, AREA, SKILL, JOB, get job() { return prof[0]; }, set job(v) { prof = fixF([v, ...prof.slice(1)]); F.mem.set('city-prof', prof); F.send(); }, get work() { return work; }, set work(v) { work = fixW(v); F.mem.set('city-work', work); F.send(); }, sendText, out, see, why, score, deck, openDeck, like, risky, open, card, get seen() { return seen; }, reset() { ck = null; outbox = []; hail = null; seen = []; ui(); }, server() { document.body.classList.add('server'); $('f-walk').hidden = true; }, log: o => (o.st?.log || []).filter(m => !m[0]).slice(-5).map(m => m[1])};
if (F.SV.on) self.MATCH.server();
}
