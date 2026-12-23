// 友達と歩く：アバター・合言葉の部屋・スタンプと定型文・ブロックと通報・環境音
// 安全の決まり：自由文は送らない（番号だけ送る）。実際の現在地は約50mのマス目に丸め、向きも送らない。何も保存しない。
{
const $ = id => document.getElementById(id), W = self.WALK, MAX = 6, CELL = 50, HOLD = 45000;
const mem = {get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }};
const PHRASE = ['こんばんは', 'こっちに来て', 'ここに集まろう', 'ちょっと待って', 'この景色いいね', 'おつかれさま', 'そろそろ帰るね', 'また歩こう'];
const STAMP = [['乾杯', '#e9b23a'], ['最高', '#c2261c'], ['いいね', '#0f7f8c'], ['笑', '#e8447a'], ['感謝', '#5a6a2c'], ['またね', '#2f4fa8']];
const OPT = [
  {n: '肌', c: ['#f3cfb0', '#e0ac84', '#b97f56', '#7a4d33']}, {n: '髪型', t: ['短い', '長い', 'まとめ髪', 'なし']}, {n: '髪の色', c: ['#1a1614', '#4b2f20', '#a8743a', '#d9d4cc', '#c0455f', '#3f66b0']},
  {n: '上の服', t: ['シャツ', 'パーカー', 'コート']}, {n: '上の色', c: ['#efeae0', '#20232b', '#5a6a2c', '#c2261c', '#2f4fa8', '#e9b23a', '#e8447a', '#0f7f8c']}, {n: '下の色', c: ['#22252e', '#3b5378', '#8a7a62', '#d9d4c8', '#4a2f2a']},
  {n: '帽子', t: ['なし', 'ニット帽', 'キャップ']}, {n: '帽子の色', c: ['#111114', '#5a6a2c', '#efeae0', '#c2261c', '#2f4fa8', '#e9b23a']}, {n: '小物', t: ['なし', 'めがね', 'ヘッドホン', '傘']}];
const count = o => (o.c || o.t).length, fixAv = a => OPT.map((o, i) => { const v = Array.isArray(a) ? a[i] : 0; return Number.isInteger(v) && v >= 0 && v < count(o) ? v : 0; });
const fixName = s => (typeof s === 'string' ? s : '').normalize('NFKC').replace(/[\p{C}\p{Z}\/.:@<>]/gu, '').slice(0, 8) || '友達';
let av = fixAv(mem.get('city-av', OPT.map(o => Math.floor(Math.random() * count(o))))), nick = mem.get('city-nick', ''), noteT = 0;
const note = t => { $('note').textContent = t; $('note').hidden = false; clearTimeout(noteT); noteT = setTimeout(() => { $('note').hidden = true; }, 3500); };

// ---- アバター（1.65mほどの簡単な人形。-z が前）
const AV_V = 'varying vec3 P, N; void main(){ vec4 w = modelMatrix * vec4(position, 1.); P = vec3(w.x, abs(w.y), w.z); N = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }';
const AV_F = GLSL + 'varying vec3 P, N; uniform vec3 col; void main(){ vec3 V = normalize(P - eye), c; float rim = pow(1. - abs(dot(V, N)), 3.); if (night < .5) c = col * (vec3(.46,.5,.58) * (.8 + .2 * N.y) + vec3(1.15,1.05,.9) * max(dot(N, SUN), 0.)); else c = col * (vec3(.10,.10,.13) + spill(P.xz) * .9) + rim * vec3(.16,.15,.22); gl_FragColor = vec4(fin(c, P), 1.); }';
function avatar(a, uni) {
  const g = new THREE.Group(), M = {}, mat = c => M[c] ??= new THREE.ShaderMaterial({vertexShader: AV_V, fragmentShader: AV_F, side: THREE.DoubleSide, uniforms: {...uni, col: {value: new THREE.Color(c).convertSRGBToLinear()}}});
  const put = (geo, c, x, y, z, p = g) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); m.frustumCulled = false; p.add(m); return m; }, C = i => OPT[i].c[a[i]];
  const skin = C(0), hair = C(2), top = C(4), low = C(5), hat = C(7), coat = a[3] === 2, limb = (x, y, len, r, c, foot) => { const p = new THREE.Group(); p.position.set(x, y, 0); g.add(p); put(new THREE.CapsuleGeometry(r, len - r * 2, 4, 10), c, 0, -len / 2, 0, p); foot(p, len); return p; };
  const shoe = (p, l) => { const s = put(new THREE.SphereGeometry(.085, 10, 8), '#1b1c20', 0, -l + .01, -.04, p); s.scale.set(.85, .6, 1.5); }, hand = (p, l) => put(new THREE.SphereGeometry(.052, 10, 8), skin, 0, -l, 0, p);
  const legs = [-.09, .09].map(x => limb(x, .80, .76, .078, low, shoe)), arms = [-.245, .245].map(x => limb(x, 1.31, .56, coat ? .066 : .058, top, hand));
  const bodyH = coat ? .78 : .56, b = put(new THREE.CylinderGeometry(.185, coat ? .245 : .19, bodyH, 16), top, 0, 1.33 - bodyH / 2, 0); b.scale.z = .68; const sh = put(new THREE.SphereGeometry(.19, 16, 10), top, 0, 1.31, 0); sh.scale.set(1.12, .42, .7);
  if (a[3] === 1) { const h = put(new THREE.TorusGeometry(.125, .055, 8, 16), top, 0, 1.36, .035); h.rotation.x = 1.35; }
  put(new THREE.CylinderGeometry(.052, .058, .12, 10), skin, 0, 1.4, 0); put(new THREE.SphereGeometry(.15, 20, 16), skin, 0, 1.55, 0).scale.set(.93, 1.08, .96);
  for (const x of [-.052, .052]) put(new THREE.SphereGeometry(.014, 8, 6), '#17130f', x, 1.555, -.140);
  if (a[1] < 3) { const h = put(new THREE.SphereGeometry(.166, 20, 12, 0, 6.3, 0, 1.75), hair, 0, 1.575, .022); h.rotation.x = .34; if (a[1] === 1) { const l = put(new THREE.CapsuleGeometry(.12, .2, 4, 12), hair, 0, 1.44, .075); l.scale.z = .55; } if (a[1] === 2) put(new THREE.SphereGeometry(.075, 12, 10), hair, 0, a[6] ? 1.5 : 1.735, a[6] ? .18 : .07); }
  if (a[6]) { put(new THREE.SphereGeometry(.18, 20, 12, 0, 6.3, 0, 1.5), hat, 0, 1.6, .008).scale.y = a[6] === 1 ? 1.12 : .9; if (a[6] === 1) { const c = put(new THREE.CylinderGeometry(.186, .184, .085, 20), hat, 0, 1.625, .008); c.rotation.x = .1; } else { const v = put(new THREE.CylinderGeometry(.13, .13, .016, 18), hat, 0, 1.615, -.18); v.scale.z = .95; } }
  if (a[8] === 1) for (const x of [-.055, .055]) put(new THREE.TorusGeometry(.04, .0075, 6, 18), '#17130f', x, 1.555, -.150);
  if (a[8] === 2) { put(new THREE.TorusGeometry(.19, .014, 6, 20, Math.PI), '#e9e6de', 0, 1.57, 0); for (const x of [-.165, .165]) put(new THREE.CylinderGeometry(.055, .055, .05, 14), '#e9e6de', x, 1.55, 0).rotation.z = Math.PI / 2; }
  let um = null; if (a[8] === 3) { um = new THREE.Group(); g.add(um); put(new THREE.CylinderGeometry(.01, .01, .95, 6), '#c9c6be', .28, 1.55, -.16, um); put(new THREE.SphereGeometry(.62, 16, 6, 0, 6.3, 0, .95), top, .22, 1.48, -.10, um).scale.y = .92; }
  g.userData = {legs, arms, um, dispose: () => { g.traverse(o => o.geometry?.dispose()); Object.values(M).forEach(m => m.dispose()); }}; return g;
}
function pose(g, t, v, wave) { const {legs, arms, um} = g.userData, s = Math.sin(t * 7.5) * Math.min(1, v / 1.6) * .55; legs[0].rotation.x = s; legs[1].rotation.x = -s; arms[0].rotation.x = -s * .8; arms[1].rotation.x = um ? 1.25 : s * .8; arms[0].rotation.z = -.07; arms[1].rotation.z = .07; if (wave) { arms[0].rotation.x = 0; arms[0].rotation.z = -2.65 + Math.sin(t * 9) * .32; } }

// ---- 名札・スタンプ・ひとこと（空中の札）
function drawStamp(g, i, s) { const [t, c] = STAMP[i]; g.save(); g.translate(s / 2, s / 2); g.rotate(-.1); g.fillStyle = '#fbf6ea'; g.beginPath(); g.arc(0, 0, s * .46, 0, 7); g.fill(); g.strokeStyle = g.fillStyle = c; g.lineWidth = s * .035; g.beginPath(); g.arc(0, 0, s * .40, 0, 7); g.stroke(); const f = s * Math.min(.42, .74 / t.length); g.font = `${f}px "Yuji Boku","Zen Old Mincho",serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 0, f * .04); g.restore(); }
function board(w, h, draw, wm) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; const s = new THREE.Sprite(new THREE.SpriteMaterial({map: t, transparent: true, depthWrite: false, toneMapped: false})); s.scale.set(wm, wm * h / w, 1); s.renderOrder = 5; s.frustumCulled = false; return s; }
const plate = (text, col = '#f3eee6', bg = 'rgba(13,15,26,.78)', wm = 1.1) => { const w = Math.max(200, text.length * 46 + 60); return board(w, 84, g => { g.fillStyle = bg; g.beginPath(); g.moveTo(42, 4); g.arcTo(w - 4, 4, w - 4, 80, 38); g.arcTo(w - 4, 80, 4, 80, 38); g.arcTo(4, 80, 4, 4, 38); g.arcTo(4, 4, w - 4, 4, 38); g.fill(); g.fillStyle = col; g.font = '600 42px "Hiragino Sans","Noto Sans JP",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, 44); }, wm * w / 260); };
const drop = s => { s.parent?.remove(s); s.material.map.dispose(); s.material.dispose(); };

// ---- 見えている友達
const others = new Map(); let net = null, myAct = null, seq = 0, blocks = new Set(mem.get('city-block', [])), session = new Set(), full = false;
const isBlocked = p => { if (p.by && blocks.has(p.by)) session.add(p.peer); return session.has(p.peer); };
const num = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : null;
function show(list) { // 受け取った内容は信用せず、番号と範囲を確かめてから使う
  const me = net?.me?.(), keep = new Set(), w = W.D.walk; let n = 0;
  const seats = list.filter(p => p.kind !== 'agent' && p.presence?.v === 1).sort((a, b) => (num(a.presence.j, 0, 1e15) ?? 1e15) - (num(b.presence.j, 0, 1e15) ?? 1e15) || (a.peer < b.peer ? -1 : 1));
  if (seats.findIndex(p => p.sameTab) >= MAX) { leave('この部屋は満員（6人）です。別の合言葉で入ってください。'); return; }
  for (const p of seats.slice(0, MAX)) { if (p.sameTab) continue; const d = p.presence, x = num(d.x, w[0], w[2]), z = num(d.z, w[1], w[3]); if (x === null || z === null || isBlocked(p) || Array.isArray(d.h) && me && d.h.includes(me)) continue; n++; keep.add(p.peer);
    const a = fixAv(d.a), name = fixName(d.n), blur = d.b === 1, key = a.join() + name + blur; let o = others.get(p.peer);
    if (!o) { o = {x, z, yaw: 0, v: 0, wave: 0, bub: null, bubT: 0, seq: Array.isArray(d.act) ? d.act[2] : null}; others.set(p.peer, o); note(`${name}さんが来ました`); }
    if (o.key !== key) { if (o.g) { W.C.scene.remove(o.g); o.g.userData.dispose(); drop(o.tag); if (o.ring) o.ring = null; } o.key = key; o.g = avatar(a, W.C.uni); o.tag = plate(blur ? name + '（このあたり）' : name); o.top = a[8] === 3 ? 2.3 : 2.02; o.tag.position.y = o.top; o.g.add(o.tag); W.C.scene.add(o.g); }
    Object.assign(o, {tx: x, tz: z, tyaw: num(d.y, -1e4, 1e4) ?? 0, name, blur, by: p.by, peer: p.peer});
    if (Array.isArray(d.act) && d.act[2] !== o.seq) { o.seq = d.act[2]; act(o, d.act[0], d.act[1]); } }
  for (const [k, o] of others) if (!keep.has(k)) { W.C.scene.remove(o.g); if (o.bub) drop(o.bub); drop(o.tag); o.g.userData.dispose(); others.delete(k); note(`${o.name}さんが離れました`); }
  $('open-friends').textContent = net ? `友達${n + 1}` : '友達'; if ($('d-friends').open) renderList();
}
function act(o, kind, i) { if (o.bub) { drop(o.bub); o.bub = null; } let s = null; if (kind === 0) { o.wave = 3; note(`${o.name}さんが手を振っています`); return; }
  if (kind === 1 && STAMP[i]) s = board(256, 256, g => drawStamp(g, i, 256), .95); if (kind === 2 && PHRASE[i]) s = plate(PHRASE[i], '#16182a', 'rgba(251,246,234,.96)', 1.25); if (!s) return;
  o.bub = s; o.bubT = 6; s.position.y = o.top + (kind === 1 ? .78 : .5); o.g.add(s); }

// ---- 送る内容。実際の現在地から来た位置は、必ずマス目に丸める
let cell = null, cellT = 0;
function safePos() {
  const P = W.P; if (!self.LINK.exposed) { cell = null; return {x: Math.round(P.x * 10) / 10, z: Math.round(P.z * 10) / 10, y: Math.round(P.yaw), b: 0}; }
  const now = performance.now(), i = Math.floor(P.x / CELL), k = Math.floor(P.z / CELL); // マスが変わっても45秒は知らせない（境目を越えた瞬間を悟らせない）
  if (!cell || (cell.i !== i || cell.k !== k) && (now - cellT > HOLD || Math.abs(cell.i - i) + Math.abs(cell.k - k) > 2)) { const c = self.LINK.snap((i + .5) * CELL, (k + .5) * CELL, 25), w = W.D.walk; cell = {i, k, x: Math.round(Math.max(w[0], Math.min(w[2], c ? c[0] : (i + .5) * CELL))), z: Math.round(Math.max(w[1], Math.min(w[3], c ? c[1] : (k + .5) * CELL)))}; cellT = now; }
  return {x: cell.x, z: cell.z, y: 0, b: 1};
}
let lastSent = '', joinedAt = 0;
function send() { if (!net || !W.C) return; const d = {v: 1, j: joinedAt, n: fixName(nick), a: av, ...safePos(), act: myAct, h: [...session].slice(0, 20)}, s = JSON.stringify(d); if (s === lastSent) return; lastSent = s; net.presence(d); }
setInterval(send, 200);
function mine(kind, i) { myAct = [kind, i, ++seq]; send(); $('pick').hidden = true; note(kind === 0 ? '手を振りました' : kind === 1 ? `スタンプ「${STAMP[i][0]}」を送りました` : `「${PHRASE[i]}」を送りました`); }

// ---- 部屋。合言葉そのものは送らず、変換した番号の部屋に入る
async function roomName(word) { const s = 'nagarekawa-walk:' + word.normalize('NFKC').trim().toLowerCase(), h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return 'w' + [...new Uint8Array(h)].slice(0, 20).map(b => b.toString(16).padStart(2, '0')).join(''); }
let lobby; const getRoom = async () => lobby ??= await Promise.race([self.claude?.use ? self.claude.use('room') : null, new Promise(k => setTimeout(() => k(null), 12000))]);
async function join() {
  nick = $('nick').value.trim(); const word = $('word').value.trim(); if (!nick) return $('f-msg').textContent = '名前を入れてください。'; if ([...word].length < 6) return $('f-msg').textContent = '合言葉は6文字以上にしてください。';
  nick = fixName(nick); mem.set('city-nick', nick); $('join').disabled = true; $('f-msg').textContent = 'つないでいます…';
  try { const r = await getRoom(); if (!r) { lobby = undefined; throw 0; } const nr = await r.join(await roomName(word)); let mePeer = null;
    enter({presence: d => nr.presence(d).catch(() => {}), leave: () => nr.leave().catch(() => {}), me: () => mePeer}, `合言葉「${word}」の部屋`);
    const un = nr.onPeers(c => { mePeer = c.peers.find(p => p.sameTab)?.peer ?? mePeer; if (net?.id === nr) show(c.peers); }, () => { if (net?.id === nr) leave('接続が切れました。もう一度入ってください。'); }); net.id = nr; net.un = un; $('f-msg').textContent = '';
  } catch (e) { $('f-msg').textContent = '友達の部屋につながりません。claude.ai にログインし、招待されたページから開いてください。'; } $('join').disabled = false;
}
function enter(n, title) { leave(); net = n; joinedAt = Date.now(); lastSent = ''; myAct = null; $('f-out').hidden = true; $('f-in').hidden = false; $('f-word').textContent = title; $('acts').hidden = false; send(); renderList(); $('d-friends').close(); note(title + 'に入りました'); }
function leave(msg) { const n = net; net = null; if (n) { n.un?.(); n.leave(); show([]); } session.clear(); $('f-out').hidden = false; $('f-in').hidden = true; $('acts').hidden = $('pick').hidden = true; $('open-friends').textContent = '友達'; if (msg) { note(msg); $('f-msg').textContent = msg; } }
addEventListener('pagehide', () => leave());
function renderList() { if (net?.sv) hostUI(); const u = $('f-list'); u.replaceChildren(); const row = (t, o) => { const li = document.createElement('li'), s = document.createElement('span'); s.textContent = t; li.append(s); if (o) for (const [l, f] of [['ブロック', () => block(o)], ['通報', () => report(o)]]) { const b = document.createElement('button'); b.textContent = l; b.onclick = f; li.append(b); } u.append(li); }; row(fixName(nick) + '（自分）'); for (const o of others.values()) row(o.name + (o.blur ? '（このあたり）' : ''), o); }
function block(o) { session.add(o.peer); if (o.by) { blocks.add(o.by); mem.set('city-block', [...blocks].slice(-200)); } net?.hide?.(); net?.refresh ? net.refresh() : net?.id && show(net.id.peers()); send(); renderList(); note(`${o.name}さんをブロックしました。心配なときは部屋を出て、合言葉を変えてください。`); }
let repO = null; const WHY = ['しつこい', '不快な名前', 'なりすまし', '現実でのつきまとい', 'その他'];
function report(o) { repO = o; const t = new Date(); $('r-who').textContent = `相手：${o.name}`; $('r-why').replaceChildren(...WHY.map(w => { const b = document.createElement('button'); b.textContent = w; b.onclick = () => { for (const c of $('r-why').children) c.setAttribute('aria-pressed', c === b); $('r-text').value = `【流川3Dウォークの通報】\n相手の名前：${o.name}\n理由：${w}\n日時：${t.toLocaleString('ja-JP')}`; }; return b; })); $('r-why').children[0].click(); block(o); $('d-rep').showModal(); }
$('r-copy').onclick = async () => { try { await navigator.clipboard.writeText($('r-text').value); $('r-copy').textContent = 'コピーしました'; } catch (e) { $('r-text').select(); $('r-copy').textContent = '文を選択しました。コピーしてください'; } setTimeout(() => { $('r-copy').textContent = '報告文をコピー'; }, 2500); };

// ---- 専用サーバー（https の自分の公開先）に置いたとき：招待リンクの部屋。GPSと同時に使える
const SV = {on: false, token: mem.get('city-token', null), host: false, code: (location.hash.match(/^#i-([\w-]{20,60})$/) || [])[1] || null};
const ERR = {key: '部屋主の鍵が違います。', wait: '間違いが続いたため、10分ほど待ってください。', invite: 'この招待は使用済みか期限切れです。部屋主に新しい招待をもらってください。', full: '定員（自分と友達5人）です。先に誰かを外してください。', no_key: 'サーバーに部屋主の鍵が設定されていません。', member: 'この端末は部屋から外れています。新しい招待が必要です。'};
const api = async (p, b = {}) => { const r = await fetch('/api/' + p, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({token: SV.token, ...b})}), j = await r.json(); if (!r.ok) { if (j.e === 'member') { SV.token = null; mem.set('city-token', null); serverUI(); } throw Error(ERR[j.e] || 'うまくいきませんでした。時間をおいて試してください。'); } return j; };
function serverUI() { const known = !!SV.token; $('f-lead').textContent = SV.code ? '友達から招待が届いています。名前を決めて入ってください。' : known ? 'この端末は招待済みです。' : '入るには招待リンクが必要です。友達から受け取ったリンクを、この端末で開いてください。'; $('word-l').hidden = $('word-box').hidden = true; $('host-box').hidden = known || !!SV.code; $('join').hidden = !known && !SV.code; $('join').textContent = known && !SV.code ? '部屋に入る' : '招待を使って入る'; }
async function serverStart() { try { const r = await fetch('api/hello'); if (!r.ok || (await r.json()).app !== 'nagarekawa-walk') return; } catch (e) { return; } SV.on = true; serverUI(); if (SV.code) { history.replaceState(null, '', location.pathname); $('nick').value = nick; $('d-friends').showModal(); } }
const needName = () => { nick = $('nick').value.trim(); if (!nick) { $('f-msg').textContent = '名前を入れてください。'; return false; } nick = fixName(nick); mem.set('city-nick', nick); return true; };
async function serverJoin() { if (!needName()) return; $('join').disabled = true; $('f-msg').textContent = 'つないでいます…';
  try { if (SV.code && !SV.token) { SV.token = (await api('join', {code: SV.code})).token; mem.set('city-token', SV.token); } SV.code = null; SV.host = (await api('me')).host; connect(); $('f-msg').textContent = ''; } catch (e) { $('f-msg').textContent = e.message; if (!SV.token) { SV.code = null; } } serverUI(); $('join').disabled = false; }
function connect() { let ws, id = null, last = null, dead = false, tries = 0, got = []; const n = {sv: true, me: () => id, presence: d => { const {h, ...o} = d; last = o; if (id && ws.readyState === 1) ws.send(JSON.stringify({t: 'p', d: o})); }, hide: () => { if (id && ws.readyState === 1) ws.send(JSON.stringify({t: 'h', ids: [...blocks]})); }, refresh: () => show(got), leave: () => { dead = true; ws.close(); }};
  const open = () => { ws = new WebSocket(location.origin.replace(/^http/, 'ws') + '/api/ws'); ws.onopen = () => ws.send(JSON.stringify({t: 'in', token: SV.token}));
    ws.onmessage = e => { const m = JSON.parse(e.data); if (m.t === 'in') { id = m.id; tries = 0; n.hide(); if (last) n.presence(last); } if (m.t === 'all' && net === n) { got = m.list.map(p => ({peer: p.id, by: p.id, kind: 'viewer', sameTab: p.id === id, presence: p.d})); show(got); } };
    ws.onclose = e => { id = null; if (dead) return; if (e.code === 4001) { dead = true; SV.token = null; mem.set('city-token', null); serverUI(); return leave('部屋から外れました。入り直すには新しい招待が必要です。'); } if (e.code === 4002) { dead = true; return leave('別の画面で開いたため、こちらは部屋を出ました。'); } if (tries === 0) note('接続が切れました。つなぎ直しています…'); show([]); got = []; setTimeout(() => { if (!dead) open(); }, Math.min(15000, 800 * 2 ** tries++)); }; };
  open(); enter(n, '友達の部屋'); }
async function hostUI() { $('host-in').hidden = !SV.host; $('quit').hidden = SV.host; if (!SV.host || !$('d-friends').open || hostUI.busy) return; hostUI.busy = true; try { const l = await api('list'); $('m-info').textContent = `登録中の友達 ${l.members.length}人／未使用の招待 ${l.invites}件（合わせて5まで）`; $('m-list').replaceChildren(...l.members.map(m => { const li = document.createElement('li'), s = document.createElement('span'), b = document.createElement('button'); s.textContent = m.n || '（今は不在）'; b.textContent = '外す'; b.onclick = async () => { if (b.textContent === '外す') return b.textContent = '本当に外す'; try { await api('kick', {id: m.id}); } catch (e) { note(e.message); } hostUI(); }; li.append(s, b); return li; })); } catch (e) { $('m-info').textContent = e.message; } setTimeout(() => { hostUI.busy = false; }, 1500); }
$('host-go').onclick = async () => { if (!needName()) return; try { const r = await api('host', {key: $('host-key').value}); $('host-key').value = ''; SV.token = r.token; SV.host = true; mem.set('city-token', r.token); $('f-msg').textContent = ''; serverUI(); connect(); note('部屋を開きました。「友達」から招待リンクを作れます'); } catch (e) { $('f-msg').textContent = e.message; } };
$('inv').onclick = async () => { try { const {code} = await api('invite'); $('inv-url').hidden = $('inv-note').hidden = false; $('inv-url').value = `${location.origin}/#i-${code}`; try { await navigator.clipboard.writeText($('inv-url').value); $('inv').textContent = 'コピーしました（もう1人分を作る）'; } catch (e) { $('inv-url').select(); } hostUI.busy = false; hostUI(); } catch (e) { note(e.message); } };
$('uninv').onclick = async () => { try { await api('uninvite'); $('inv-url').hidden = $('inv-note').hidden = true; hostUI.busy = false; hostUI(); note('未使用の招待をすべて取り消しました'); } catch (e) { note(e.message); } };
$('quit').onclick = async () => { if ($('quit').dataset.ok !== '1') { $('quit').dataset.ok = '1'; $('quit').textContent = '本当に登録を消す（招待が必要になります）'; return; } try { await api('quit'); } catch (e) {} SV.token = null; mem.set('city-token', null); serverUI(); leave('この端末の登録を消しました。'); };

// ---- ひとりで試す：見本の友達（この端末の中だけ。通信しない）
function bots() { const P = W.P, C = W.C, B = [['見本ハル', [0, 0, 1, 1, 2, 0, 1, 1, 0]], ['見本ナギ', [1, 1, 0, 2, 5, 3, 0, 0, 3]], ['見本レン', [2, 2, 2, 0, 0, 1, 0, 0, 2]]].map(([n, a], i) => ({n, a, k: i, x: P.x, z: P.z, act: null, s: 0}));
  if (!nick) nick = '自分'; let t = 0; const list = () => B.map(b => ({peer: 'bot' + b.k, by: null, kind: 'viewer', sameTab: false, presence: {v: 1, j: b.k, n: b.n, a: b.a, x: b.x, z: b.z, y: b.yaw || 0, b: 0, act: b.act}}));
  const spot = (r, an) => { for (let d = r; d > .8; d -= .5) { const x = P.x + Math.sin(an) * d, z = P.z - Math.cos(an) * d; if (C.canWalk(x, z)) return [x, z]; } return [P.x, P.z]; };
  const tick = () => { t++; for (const b of B) { const an = (P.yaw + [-13, 2, 14][b.k]) * Math.PI / 180, [x, z] = spot(5.6 + b.k * .5, an); if (Math.hypot(x - b.x, z - b.z) > 1.5 || t === 1) { b.x = x; b.z = z; } b.yaw = Math.atan2(P.x - b.x, -(P.z - b.z)) * 180 / Math.PI; if (t % 9 === 2 + b.k * 3) b.act = [b.k, [0, Math.floor(Math.random() * 6), Math.floor(Math.random() * 8)][b.k], ++b.s]; } show(list()); };
  let iv = null; enter({presence() {}, leave() { clearInterval(iv); }, me: () => 'me', refresh: () => show(list())}, 'ひとりで試す部屋'); iv = setInterval(tick, 1000); tick(); }

// ---- 集まると灯る：3m〜8mに2人以上集まると、人数分の提灯が浮かぶ
let party = null, glowAmt = 0;
function partyInit() { const g = new THREE.Group(), L = [], uni = {k: {value: 0}, night: W.C.uni.night}; const mat = new THREE.ShaderMaterial({transparent: true, uniforms: uni, vertexShader: 'varying vec3 q, n; void main(){ q = position; n = normalMatrix * normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'precision highp float; varying vec3 q, n; uniform float k, night; void main(){ float rib = .82 + .18 * sin(q.y * 95.); vec3 c = mix(vec3(.95,.30,.12), vec3(1.,.80,.42), pow(abs(normalize(n).z), 1.6)) * rib; if (abs(q.y) > .185) c = vec3(.05); gl_FragColor = vec4(mix(c * .92, c * 1.1, night), k); }'});
  for (let i = 0; i < 24; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(.2, 14, 10), mat); m.frustumCulled = false; m.scale.set(.85, 1.05, .85); g.add(m); L.push(m); }
  const d = new THREE.Mesh(new THREE.CircleGeometry(6.5, 40).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: uni, side: THREE.DoubleSide, vertexShader: 'varying vec2 q; void main(){ q = position.xz / 6.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'precision highp float; varying vec2 q; uniform float k, night; void main(){ float a = pow(max(1. - length(q), 0.), 1.6); gl_FragColor = vec4(vec3(1.,.55,.22) * a * k * mix(.12, .30, night), 1.); }'})); d.position.y = .04; d.frustumCulled = false; g.add(d); g.visible = false; W.C.scene.add(g); return {g, L, d, uni, x: 0, z: 0, n: 0, was: 0}; }
W.frame = (dt, now, cam) => {
  const t = now / 1000, P = W.P, near = [];
  for (const o of others.values()) { const ox = o.x, oz = o.z, far = Math.hypot(o.tx - o.x, o.tz - o.z) > 25, k = far ? 1 : 1 - Math.exp(-dt * 6); o.x += (o.tx - o.x) * k; o.z += (o.tz - o.z) * k; o.v += ((far || !dt ? 0 : Math.hypot(o.x - ox, o.z - oz) / dt) - o.v) * .2; o.yaw += (((o.tyaw - o.yaw) % 360 + 540) % 360 - 180) * (1 - Math.exp(-dt * 8)); o.g.position.set(o.x, 0, o.z); o.g.rotation.y = -o.yaw * Math.PI / 180; o.wave = Math.max(0, o.wave - dt); pose(o.g, t, o.v, o.wave > 0); if (o.bub && (o.bubT -= dt) <= 0) { drop(o.bub); o.bub = null; }
    const dd = Math.hypot(o.x - P.x, o.z - P.z), sc = Math.max(1, Math.min(5, dd / 9)); if (!o.tag.userData.s) o.tag.userData.s = o.tag.scale.clone(); o.tag.scale.copy(o.tag.userData.s).multiplyScalar(sc); const me = self.LINK.exposed && cell ? cell : P; if (o.blur || self.LINK.exposed ? Math.hypot(o.tx - me.x, o.tz - me.z) < CELL * .6 : dd < 8) near.push(o); } // 遠くの友達も名札で見つけられる
  if (!party && W.C) party = partyInit(); const n = near.length ? near.length + 1 : 0;
  if (n) { let x = P.x, z = P.z; for (const o of near) { x += o.blur ? P.x : o.x; z += o.blur ? P.z : o.z; } party.x += (x / n - party.x) * (party.uni.k.value < .02 ? 1 : dt * 1.5); party.z += (z / n - party.z) * (party.uni.k.value < .02 ? 1 : dt * 1.5); if (n > party.was) note(`${n}人集まって、提灯が灯りました`); party.n = Math.min(24, n * 4); } party.was = n;
  const u = party.uni.k; u.value += ((n ? 1 : 0) - u.value) * Math.min(1, dt * 1.6); party.g.visible = u.value > .01; if (party.g.visible) { party.g.position.set(party.x, 0, party.z); party.L.forEach((m, i) => { m.visible = i < party.n; const a = i / party.n * 6.283 + t * .05, r = 2.6 + (i % 3) * .75; m.position.set(Math.cos(a) * r, (2.9 + (i % 4) * .42 + Math.sin(t * .8 + i) * .1) * (.4 + .6 * u.value), Math.sin(a) * r); }); }
};
const ov = W.overlay; W.overlay = (g, v, k) => { ov?.(g, v, k); for (const o of others.values()) { const x = (o.x - v.x) * k, z = (o.z - v.z) * k; if (o.blur) { g.fillStyle = 'rgba(233,178,58,.25)'; g.beginPath(); g.arc(x, z, CELL / 2 * k, 0, 7); g.fill(); } g.fillStyle = '#e9b23a'; g.strokeStyle = '#0d0f1a'; g.lineWidth = 4; g.beginPath(); g.arc(x, z, 13, 0, 7); g.fill(); g.stroke(); } };

// ---- 自分の姿を選ぶ
let pv = null; function preview() { if (!pv) { const r = new THREE.WebGLRenderer({canvas: $('avc'), antialias: true, alpha: true}); r.setSize(400, 400, false); r.setClearColor(0, 0); const px = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); px.needsUpdate = true; pv = {r, s: new THREE.Scene(), c: new THREE.PerspectiveCamera(32, 1, .1, 20), uni: {night: {value: 0}, eye: {value: new THREE.Vector3(0, 1.2, -4.3)}, glow: {value: px}, gr: {value: new THREE.Vector4(0, 0, 1, 0)}}, g: null}; pv.c.position.set(0, 1.15, -4.3); pv.c.lookAt(0, 1.06, 0); }
  if (pv.g) { pv.s.remove(pv.g); pv.g.userData.dispose(); } pv.g = avatar(av, pv.uni); pv.s.add(pv.g); }
function spin(t) { if (!$('d-av').open) return; pv.g.rotation.y = Math.sin(t / 1400) * .7; pose(pv.g, t / 1000, 0, t % 6000 < 1800); pv.r.render(pv.s, pv.c); requestAnimationFrame(spin); }
function avUI() { $('av-opt').replaceChildren(...OPT.map((o, i) => { const d = document.createElement('div'), b = document.createElement('b'); d.className = 'opt'; b.textContent = o.n; d.append(b, ...(o.c || o.t).map((v, k) => { const e = document.createElement('button'); if (o.c) { e.style.background = v; e.setAttribute('aria-label', `${o.n} ${k + 1}`); } else e.textContent = v; e.setAttribute('aria-pressed', av[i] === k); e.onclick = () => { av[i] = k; mem.set('city-av', av); for (const c of d.querySelectorAll('button')) c.setAttribute('aria-pressed', c === e); preview(); }; return e; })); return d; })); }
$('open-av').onclick = () => { $('d-set').close(); avUI(); preview(); $('d-av').showModal(); requestAnimationFrame(spin); };

// ---- ボタン
for (const b of document.querySelectorAll('[data-close]')) b.onclick = () => b.closest('dialog').close();
$('open-set').onclick = () => $('d-set').showModal(); $('open-friends').onclick = () => { $('nick').value = nick; $('d-friends').showModal(); renderList(); };
$('mk').onclick = () => { const A = ['ねおん', 'ちょうちん', 'あまやどり', 'よあるき', 'みずたまり', 'つきあかり'], r = crypto.getRandomValues(new Uint32Array(2)); $('word').value = A[r[0] % 6] + String(r[1] % 1e6).padStart(6, '0'); };
$('join').onclick = () => SV.on ? serverJoin() : join(); $('bots').onclick = () => { nick = $('nick').value.trim() || nick; bots(); }; $('leave').onclick = () => leave('部屋を出ました。位置の共有は終わりました。'); $('wave').onclick = () => mine(0, 0);
const pick = (kind, items) => { const p = $('pick'); if (!p.hidden && p.dataset.k === String(kind)) return p.hidden = true; p.dataset.k = kind; p.replaceChildren(...items.map((t, i) => { const b = document.createElement('button'); if (kind === 1) { const c = document.createElement('canvas'); c.width = c.height = 136; drawStamp(c.getContext('2d'), i, 136); b.append(c); b.setAttribute('aria-label', t[0]); } else b.textContent = t; b.onclick = () => mine(kind, i); return b; })); p.hidden = false; };
$('open-stamp').onclick = () => pick(1, STAMP); $('open-say').onclick = () => pick(2, PHRASE);

// ---- 環境音（その場で合成。昼は風と遠い車、夜は雨だれと街のざわめき）
let au = null; function sound() { const A = new (self.AudioContext || self.webkitAudioContext)(), out = A.createGain(); out.gain.value = 0; out.connect(A.destination); const buf = A.createBuffer(1, A.sampleRate * 4, A.sampleRate), d = buf.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { b = (b + (Math.random() * 2 - 1) * .02) / 1.02; d[i] = b * 3.5; } for (let i = 0; i < 4000; i++) d[i] = d[i] * i / 4000 + d[d.length - 4000 + i] * (1 - i / 4000); 
  const layer = (type, f, q, rate) => { const s = A.createBufferSource(), F = A.createBiquadFilter(), g = A.createGain(); s.buffer = buf; s.loop = true; s.loopEnd = 4 - 4000 / A.sampleRate; s.playbackRate.value = rate; F.type = type; F.frequency.value = f; F.Q.value = q; g.gain.value = 0; s.connect(F).connect(g).connect(out); s.start(); return g; };
  const wind = layer('lowpass', 420, .3, .8), car = layer('lowpass', 130, .5, .5), crowd = layer('bandpass', 520, 1.1, 1.3), rain = layer('highpass', 2600, .3, 1.6);
  const tick = () => { if (!au?.on) return; const n = W.night, t = A.currentTime, m = W.C ? Math.max(0, Math.min(1, (W.P.x + 120) / 180)) : .5; wind.gain.setTargetAtTime(n ? .05 : .5, t, 1.5); car.gain.setTargetAtTime(n ? .3 : .7, t, 1.5); crowd.gain.setTargetAtTime(n ? .25 + m * .45 : .12, t, 1.5); rain.gain.setTargetAtTime(n ? .9 : 0, t, 1.5);
    if (n) for (let i = 0; i < 2; i++) { const o = A.createOscillator(), g = A.createGain(), w = t + Math.random(); o.frequency.setValueAtTime(900 + Math.random() * 1500, w); o.frequency.exponentialRampToValueAtTime(400, w + .07); g.gain.setValueAtTime(0, w); g.gain.linearRampToValueAtTime(.05 * Math.random(), w + .005); g.gain.exponentialRampToValueAtTime(.0001, w + .11); o.connect(g).connect(out); o.start(w); o.stop(w + .13); } };
  setInterval(tick, 1000); return {A, out, on: false, tick}; }
$('sound').onclick = () => { au ??= sound(); au.on = !au.on; au.A.resume(); au.out.gain.setTargetAtTime(au.on ? .16 : 0, au.A.currentTime, .4); au.tick(); $('sound').setAttribute('aria-pressed', au.on); };
document.addEventListener('visibilitychange', () => { if (au) document.hidden ? au.A.suspend() : au.on && au.A.resume(); });
serverStart();
self.FRIENDS = {SV, act, safePos, others, get net() { return net; }, get party() { return party; }, roomName};
}
