// 友達と歩く：アバター・合言葉の部屋・スタンプと定型文・ブロックと通報
// 安全の決まり：ここで送るのは番号だけ。文章は match.js が、お互いに許可した相手とだけ、暗号化してやり取りする。実際の現在地は約50mのマス目に丸め、向きも送らない。何も保存しない。
{
const $ = id => document.getElementById(id), W = self.WALK, MAX = 6, PUB = 20, CELL = 50, HOLD = 45000;
const mem = {get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }};
const PHRASE = ['こんばんは', 'こっち来んさい', 'ここに集まろうや', 'ちいと待って', 'この景色ええね', 'おつかれさん', 'ほいじゃ、帰るね', 'また歩こうや', '仕事の話、してもええ？', 'どんな仕事ができるん？', '今度くわしく聞かせて', 'ありがとう、助かるわ']; // 8番からは仕事の声かけ。数を変えたら worker.js の ACT も直す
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
const AV_F = GLSL + 'varying vec3 P, N; uniform vec3 col; void main(){ vec3 V = normalize(P - eye), c; float rim = pow(1. - abs(dot(V, N)), 3.); if (night < .5) c = col * (vec3(.46,.5,.58) * (.8 + .2 * N.y) + vec3(1.15,1.05,.9) * sunl(N) * gsh(P, N)); else c = col * (vec3(.10,.10,.13) + spill(P.xz) * .9) + rim * vec3(.16,.15,.22); gl_FragColor = vec4(fin(c, P), 1.); }';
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
// みんなの街では同じマス目の人が1点に重なるので、見る側でばらして立たせる
function apart(id, x, z) { let h = 7; for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 9973; for (let t = 0; t < 14; t++) { const a = h + t * 2.4, r = 2.5 + (h + t * 3) % 6, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; if (W.C.canWalk(X, Z)) return [X, Z]; } return [x, z]; }
function show(list) { // 受け取った内容は信用せず、番号と範囲を確かめてから使う
  const cap = net?.pub ? PUB : MAX, me = net?.me?.(), keep = new Set(), w = W.D.walk; let n = 0;
  const seats = list.filter(p => p.kind !== 'agent' && p.presence?.v === 1).sort((a, b) => (num(a.presence.j, 0, 1e15) ?? 1e15) - (num(b.presence.j, 0, 1e15) ?? 1e15) || (a.peer < b.peer ? -1 : 1));
  if (seats.findIndex(p => p.sameTab) >= cap) { leave(net.pub ? 'みんなの街は満員（20人）です。時間をおいて入ってください。' : 'この部屋は満員（6人）です。別の合言葉で入ってください。'); return; }
  for (const p of seats.slice(0, cap)) { if (p.sameTab) continue; const d = p.presence; let x = num(d.x, w[0], w[2]), z = num(d.z, w[1], w[3]); if (x === null || z === null || isBlocked(p) || Array.isArray(d.h) && me && d.h.includes(me)) continue; n++; keep.add(p.peer); if (net?.pub) [x, z] = apart(p.peer, x, z);
    const a = fixAv(d.a), name = fixName(d.n), blur = d.b === 1, key = a.join() + name + blur; let o = others.get(p.peer);
    if (!o) { o = {x, z, yaw: 0, v: 0, wave: 0, bub: null, bubT: 0, seq: Array.isArray(d.act) ? d.act[2] : null}; others.set(p.peer, o); note(`${name}さんが来たよ`); }
    if (o.key !== key) { if (o.g) { o.g.parent?.remove(o.g); o.g.userData.dispose(); drop(o.tag); if (o.ring) o.ring = null; } o.key = key; o.g = avatar(a, W.C.uni); o.tag = plate(blur ? name + '（このあたり）' : name); o.top = a[8] === 3 ? 2.3 : 2.02; o.tag.position.y = o.top; o.g.add(o.tag); W.C.scene.add(o.g); }
    Object.assign(o, {live: self.LIVE?.fix(d.l) || null, tx: x, tz: z, tyaw: num(d.y, -1e4, 1e4) ?? 0, name, blur, by: p.by, peer: p.peer, av: a, raw: d});
    if (Array.isArray(d.act) && d.act[2] !== o.seq) { o.seq = d.act[2]; act(o, d.act[0], d.act[1]); } }
  for (const [k, o] of others) if (!keep.has(k)) { o.g.parent?.remove(o.g); if (o.bub) drop(o.bub); drop(o.tag); o.g.userData.dispose(); others.delete(k); note(`${o.name}さんが帰ったよ`); }
  $('open-friends').textContent = net ? `友達${n + 1}` : '友達'; if ($('d-friends').open) renderList(); self.MATCH?.see(others);
}
function act(o, kind, i) { if (o.bub) { drop(o.bub); o.bub = null; } let s = null; if (kind === 0) { o.wave = 3; note(`${o.name}さんが手を振っとるよ`); return; }
  if (kind === 1 && STAMP[i]) s = board(256, 256, g => drawStamp(g, i, 256), .95); if (kind === 2 && PHRASE[i]) s = plate(PHRASE[i], '#16182a', 'rgba(251,246,234,.96)', 1.25); if (!s) return;
  o.bub = s; o.bubT = 6; s.position.y = o.top + (kind === 1 ? .78 : .5); o.g.add(s); }

// ---- 送る内容。実際の現在地から来た位置は、必ずマス目に丸める
let cell = null, cellT = 0;
function safePos() {
  const P = W.P; if (!self.LINK.exposed && !net?.pub) { cell = null; /* 友達の部屋で、GPSを使っていない時だけ、街の中の位置をそのまま送る */ return {x: Math.round(P.x * 10) / 10, z: Math.round(P.z * 10) / 10, y: Math.round(P.yaw), b: 0}; }
  const now = performance.now(), i = Math.floor(P.x / CELL), k = Math.floor(P.z / CELL); // マスが変わっても45秒は知らせない（境目を越えた瞬間を悟らせない）
  if (!cell || (cell.i !== i || cell.k !== k) && (now - cellT > HOLD || Math.abs(cell.i - i) + Math.abs(cell.k - k) > 2)) { const c = self.LINK.snap((i + .5) * CELL, (k + .5) * CELL, 25), w = W.D.walk; cell = {i, k, x: Math.round(Math.max(w[0], Math.min(w[2], c ? c[0] : (i + .5) * CELL))), z: Math.round(Math.max(w[1], Math.min(w[3], c ? c[1] : (k + .5) * CELL)))}; cellT = now; }
  return {x: cell.x, z: cell.z, y: 0, b: 1};
}
let lastSent = '', joinedAt = 0;
function send() { if (!net || !W.C) return; const d = {v: 1, j: joinedAt, n: fixName(nick), a: av, ...safePos(), act: myAct, ...(self.MATCH?.out() || {}), l: net.pub ? null : self.LIVE?.mine || null, ...(!net.pub && self.FRIENDS.duo ? {u: self.FRIENDS.duo} : {}), h: [...session].slice(0, 20)}, s = JSON.stringify(d); if (s === lastSent) return; lastSent = s; net.presence(d); }
setInterval(send, 200);
function mine(kind, i) { myAct = [kind, i, ++seq]; send(); $('pick').hidden = true; note(kind === 0 ? '手を振ったよ' : kind === 1 ? `スタンプ「${STAMP[i][0]}」を送ったよ` : `「${PHRASE[i]}」を送ったよ`); }

// ---- 部屋。合言葉そのものは送らず、変換した番号の部屋に入る
async function roomName(word) { const s = 'nagarekawa-walk:' + word.normalize('NFKC').trim().toLowerCase(), h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return 'w' + [...new Uint8Array(h)].slice(0, 20).map(b => b.toString(16).padStart(2, '0')).join(''); }
let lobby; const getRoom = async () => lobby ??= await Promise.race([self.claude?.use ? self.claude.use('room') : null, new Promise(k => setTimeout(() => k(null), 12000))]);
async function join() {
  nick = $('nick').value.trim(); const word = $('word').value.trim(); if (!nick) return $('f-msg').textContent = '名前を入れてください。'; if ([...word].length < 6) return $('f-msg').textContent = '合言葉は6文字以上にしてください。';
  nick = fixName(nick); mem.set('city-nick', nick); $('join').disabled = true; $('f-msg').textContent = 'つなぎよるよ…';
  $('f-msg').textContent = await enterRoom(await roomName(word), `合言葉「${word}」の部屋`) ? '' : '友達の部屋につながりません。いまは、claude.ai にログインしていて、このページに名前で招待された人だけが使えます。'; $('join').disabled = false;
}
async function enterRoom(name, title, pub = false) {
  try { const r = await getRoom(); if (!r) { lobby = undefined; throw 0; } const nr = await r.join(name); let mePeer = null;
    enter({pub, presence: d => nr.presence(d).catch(() => {}), leave: () => nr.leave().catch(() => {}), me: () => mePeer}, title);
    const un = nr.onPeers(c => { mePeer = c.peers.find(p => p.sameTab)?.peer ?? mePeer; if (net?.id === nr) show(c.peers); }, () => { if (net?.id === nr) leave('接続が切れました。もう一度入ってください。'); }); net.id = nr; net.un = un; return true;
  } catch (e) { return false; }
}
function enter(n, title) { leave(); net = n; joinedAt = Date.now(); lastSent = ''; myAct = null; $('f-out').hidden = true; $('f-in').hidden = false; $('f-word').textContent = title; $('acts').hidden = false; send(); renderList(); $('d-friends').close(); note(title + 'に入ったよ'); }
function leave(msg) { const n = net; net = null; self.MATCH?.reset(); if (n) { n.un?.(); n.leave(); show([]); } session.clear(); $('f-out').hidden = false; $('f-in').hidden = true; $('acts').hidden = $('pick').hidden = true; $('open-friends').textContent = '友達'; if (msg) { note(msg); $('f-msg').textContent = msg; } }
addEventListener('pagehide', () => leave());
function renderList() { if (net?.sv) hostUI(); const u = $('f-list'); u.replaceChildren(); const row = (t, o) => { const li = document.createElement('li'), s = document.createElement('span'); s.textContent = t; li.append(s); if (o) for (const [l, f] of [['ブロック', () => block(o)], ['通報', () => report(o)]]) { const b = document.createElement('button'); b.textContent = l; b.onclick = f; li.append(b); } u.append(li); }; row(fixName(nick) + '（自分）'); for (const o of others.values()) row(o.name + (o.blur ? '（このあたり）' : ''), o); }
function block(o) { session.add(o.peer); if (o.by) { blocks.add(o.by); mem.set('city-block', [...blocks].slice(-200)); } net?.hide?.(); net?.refresh ? net.refresh() : net?.id && show(net.id.peers()); send(); renderList(); note(`${o.name}さんをブロックしました。心配なときは部屋を出て、合言葉を変えてください。`); }
const WHY = ['しつこい', '不快な名前', 'なりすまし', '現実でのつきまとい', 'その他'], WHY0 = ['動かない', '見た目がおかしい', '実在の店や人に似ている', '不快な内容', 'その他'];
// 報告文に入れるのは、名前・理由・日付だけ。届いた文章は、本人が選んだ時だけ添える。相手がいない時は、街についての困りごと
function report(o) { const d = new Date().toLocaleDateString('ja-JP'), said = o ? self.MATCH?.log(o) || [] : [], L = o ? WHY : WHY0; let why = L[0]; const write = () => { for (const c of $('r-why').children) c.setAttribute('aria-pressed', c.textContent === why); $('r-text').value = o ? `【流川3Dウォークの通報】\n相手の名前：${o.name}\n理由：${why}\n日付：${d}${said.length && $('r-with').checked ? '\n届いた文章（新しい5つまで）：\n' + said.map(m => '・' + m).join('\n') : ''}` : `【流川3Dウォークの困りごと】\n内容：${why}\n日付：${d}`; self.FRIENDS.onReport?.($('r-text').value); };
  $('r-who').textContent = o ? `相手：${o.name}` : '街について、気になることを選んでください。'; $('r-with').checked = false; $('r-wl').hidden = !said.length; $('r-bl').hidden = !o; $('r-with').onchange = write; $('r-why').replaceChildren(...L.map(w => { const b = document.createElement('button'); b.textContent = w; b.onclick = () => { why = w; write(); }; return b; })); write(); if (o) block(o); $('d-rep').showModal(); }
$('r-copy').onclick = async () => { try { await navigator.clipboard.writeText($('r-text').value); $('r-copy').textContent = 'コピーしました'; } catch (e) { $('r-text').select(); $('r-copy').textContent = '文を選択しました。コピーしてください'; } setTimeout(() => { $('r-copy').textContent = '報告文をコピー'; }, 2500); };

// ---- 専用サーバー（https の自分の公開先）に置いたとき：招待リンクの部屋。GPSと同時に使える
const SV = {on: false, token: mem.get('city-token', null), host: false, code: (location.hash.match(/^#i-([\w-]{20,60})$/) || [])[1] || null};
const ERR = {key: '部屋主の鍵が違います。', wait: '間違いが続いたため、10分ほど待ってください。', invite: 'この招待は使用済みか期限切れです。部屋主に新しい招待をもらってください。', full: '定員（自分と友達5人）です。先に誰かを外してください。', no_key: 'サーバーに部屋主の鍵が設定されていません。', member: 'この端末は部屋から外れています。新しい招待が必要です。'};
const api = async (p, b = {}) => { const r = await fetch('/api/' + p, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({token: SV.token, ...b})}), j = await r.json(); if (!r.ok) { if (j.e === 'member') { SV.token = null; mem.set('city-token', null); serverUI(); } throw Error(ERR[j.e] || 'うまくいきませんでした。時間をおいて試してください。'); } return j; };
function serverUI() { const known = !!SV.token; $('f-lead').textContent = SV.code ? '友達から招待が届いています。名前を決めて入ってください。' : known ? 'この端末は招待済みです。' : '入るには招待リンクが必要です。友達から受け取ったリンクを、この端末で開いてください。'; $('word-l').hidden = $('word-box').hidden = true; $('host-box').hidden = known || !!SV.code; $('join').hidden = !known && !SV.code; $('join').textContent = known && !SV.code ? '部屋に入る' : '招待を使って入る'; }
async function serverStart() { try { const r = await fetch('api/hello'); if (!r.ok || (await r.json()).app !== 'nagarekawa-walk') return; } catch (e) { return; } SV.on = true; self.MATCH?.server(); serverUI(); if (SV.code) { history.replaceState(null, '', location.pathname); $('nick').value = nick; $('d-friends').showModal(); } }
const needName = () => { nick = $('nick').value.trim(); if (!nick) { $('f-msg').textContent = '名前を入れてください。'; return false; } nick = fixName(nick); mem.set('city-nick', nick); return true; };
async function serverJoin() { if (!needName()) return; $('join').disabled = true; $('f-msg').textContent = 'つなぎよるよ…';
  try { if (SV.code && !SV.token) { SV.token = (await api('join', {code: SV.code})).token; mem.set('city-token', SV.token); } SV.code = null; SV.host = (await api('me')).host; connect(); $('f-msg').textContent = ''; } catch (e) { $('f-msg').textContent = e.message; if (!SV.token) { SV.code = null; } } serverUI(); $('join').disabled = false; }
function connect() { let ws, id = null, last = null, dead = false, tries = 0, got = []; const n = {sv: true, me: () => id, presence: d => { const {h, ...o} = d; last = o; if (id && ws.readyState === 1) ws.send(JSON.stringify({t: 'p', d: o})); }, hide: () => { if (id && ws.readyState === 1) ws.send(JSON.stringify({t: 'h', ids: [...blocks]})); }, refresh: () => show(got), leave: () => { dead = true; ws.close(); }};
  const open = () => { ws = new WebSocket(location.origin.replace(/^http/, 'ws') + '/api/ws'); ws.onopen = () => ws.send(JSON.stringify({t: 'in', token: SV.token}));
    ws.onmessage = e => { const m = JSON.parse(e.data); if (m.t === 'in') { id = m.id; tries = 0; n.hide(); if (last) n.presence(last); } if (m.t === 'all' && net === n) { got = m.list.map(p => ({peer: p.id, by: p.id, kind: 'viewer', sameTab: p.id === id, presence: p.d})); show(got); } };
    ws.onclose = e => { id = null; if (dead) return; if (e.code === 4001) { dead = true; SV.token = null; mem.set('city-token', null); serverUI(); return leave('部屋から外れました。入り直すには新しい招待が必要です。'); } if (e.code === 4002) { dead = true; return leave('別の画面で開いたため、こちらは部屋を出ました。'); } if (tries === 0) note('接続が切れたけえ、つなぎ直しよるよ…'); show([]); got = []; setTimeout(() => { if (!dead) open(); }, Math.min(15000, 800 * 2 ** tries++)); }; };
  open(); enter(n, '友達の部屋'); }
async function hostUI() { $('host-in').hidden = !SV.host; $('quit').hidden = SV.host; if (!SV.host || !$('d-friends').open || hostUI.busy) return; hostUI.busy = true; try { const l = await api('list'); $('m-info').textContent = `登録中の友達 ${l.members.length}人／未使用の招待 ${l.invites}件（合わせて5まで）`; $('m-list').replaceChildren(...l.members.map(m => { const li = document.createElement('li'), s = document.createElement('span'), b = document.createElement('button'); s.textContent = m.n || '（今は不在）'; b.textContent = '外す'; b.onclick = async () => { if (b.textContent === '外す') return b.textContent = '本当に外す'; try { await api('kick', {id: m.id}); } catch (e) { note(e.message); } hostUI(); }; li.append(s, b); return li; })); } catch (e) { $('m-info').textContent = e.message; } setTimeout(() => { hostUI.busy = false; }, 1500); }
$('host-go').onclick = async () => { if (!needName()) return; try { const r = await api('host', {key: $('host-key').value}); $('host-key').value = ''; SV.token = r.token; SV.host = true; mem.set('city-token', r.token); $('f-msg').textContent = ''; serverUI(); connect(); note('部屋を開きました。「友達」から招待リンクを作れます'); } catch (e) { $('f-msg').textContent = e.message; } };
$('inv').onclick = async () => { try { const {code} = await api('invite'); $('inv-url').hidden = $('inv-note').hidden = false; $('inv-url').value = `${location.origin}/#i-${code}`; try { await navigator.clipboard.writeText($('inv-url').value); $('inv').textContent = 'コピーしました（もう1人分を作る）'; } catch (e) { $('inv-url').select(); } hostUI.busy = false; hostUI(); } catch (e) { note(e.message); } };
$('uninv').onclick = async () => { try { await api('uninvite'); $('inv-url').hidden = $('inv-note').hidden = true; hostUI.busy = false; hostUI(); note('未使用の招待をすべて取り消しました'); } catch (e) { note(e.message); } };
$('quit').onclick = async () => { if ($('quit').dataset.ok !== '1') { $('quit').dataset.ok = '1'; $('quit').textContent = '本当に登録を消す（招待が必要になります）'; return; } try { await api('quit'); } catch (e) {} SV.token = null; mem.set('city-token', null); serverUI(); leave('この端末の登録を消しました。'); };

// ---- ひとりで試す：見本の友達（この端末の中だけ。通信しない）
function bots(only) { const P = W.P, C = W.C, B = [['見本ハル', [0, 0, 1, 1, 2, 0, 1, 1, 0]], ['見本ナギ', [1, 1, 0, 2, 5, 3, 0, 0, 3]], ['見本レン', [2, 2, 2, 0, 0, 1, 0, 0, 2]], ['見本ソラ', [1, 2, 1, 2, 6, 0, 0, 0, 0]]].filter(b => only ? b[0] === only : b[0] !== '見本ソラ').map(([n, a], i) => ({n, a, k: i, x: P.x, z: P.z, act: null, s: 0}));
  if (!nick) nick = '自分'; let t = 0; const list = () => B.map(b => ({peer: 'bot' + b.k, by: null, kind: 'viewer', sameTab: false, presence: {v: 1, j: b.k, n: b.n, a: b.a, x: b.x, z: b.z, y: b.yaw || 0, b: 0, act: b.act, w: [[0], [1, 1, 5, 7], [2, 2, 10, 14], [0]][b.k], e: [[0, 3], [3], [], []][b.k]}}));
  const spot = (r, an) => { for (let d = r; d > .8; d -= .5) { const x = P.x + Math.sin(an) * d, z = P.z - Math.cos(an) * d; if (C.canWalk(x, z)) return [x, z]; } return [P.x, P.z]; };
  const tick = () => { t++; for (const b of B) { const an = (P.yaw + [-13, 2, 14][b.k]) * Math.PI / 180, [x, z] = spot(5.6 + b.k * .5, an); if (Math.hypot(x - b.x, z - b.z) > 1.5 || t === 1) { b.x = x; b.z = z; } b.yaw = Math.atan2(P.x - b.x, -(P.z - b.z)) * 180 / Math.PI; if (t % 9 === 2 + b.k * 3) b.act = [b.k, [0, Math.floor(Math.random() * 6), Math.floor(Math.random() * 8)][b.k], ++b.s]; } show(list()); };
  let iv = null; enter({presence() {}, leave() { clearInterval(iv); }, me: () => 'me', refresh: () => show(list())}, 'ひとりで試す部屋'); iv = setInterval(tick, 1000); tick(); }

// ---- 集まると灯る：人数が増えるほど段が重なり、5人で大提灯、6人で火の粉が舞う
const TIER = [0, 0, 6, 14, 24, 36, 50], NEWS = ['', '', '2人で、提灯がひと回り灯ったよ', '3人になって、提灯が二段になったよ', '4人おるけえ、三段じゃ', '5人そろうて、大提灯が灯ったよ', '6人！ お祭りじゃ'], LAMP = 50;
let party = null, glowAmt = 0;
function partyInit() { const g = new THREE.Group(), uni = {k: {value: 0}, lv: {value: 0}, big: {value: 0}, t: {value: 0}, night: W.C.uni.night}, add = (geo, vs, fs, o = {}) => { const m = new (o.points ? THREE.Points : THREE.Mesh)(geo, new THREE.ShaderMaterial({transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: uni, vertexShader: vs, fragmentShader: 'precision highp float; uniform float k, lv, big, t, night; ' + fs, ...o.m})); m.frustumCulled = false; g.add(m); return m; };
  const SKIN = 'float rib = .80 + .20 * sin(q.y * 95.); vec3 c = mix(vec3(.95,.26,.10), vec3(1.,.82,.45), pow(abs(normalize(n).z), 1.6)) * rib; c = mix(c, vec3(1.,.80,.50) * (.55 + .5 * pow(abs(normalize(n).z), 1.4)) * rib, alt * .85); if (abs(q.y) > .185) c = vec3(.05);';
  const geo = new THREE.SphereGeometry(.2, 12, 9), id = new Float32Array(LAMP); for (let i = 0; i < LAMP; i++) id[i] = i; geo.setAttribute('id', new THREE.InstancedBufferAttribute(id, 1));
  const L = new THREE.InstancedMesh(geo, new THREE.ShaderMaterial({transparent: true, uniforms: uni, vertexShader: 'attribute float id; uniform float lv; varying vec3 q, n; varying float on, alt; void main(){ q = position; on = clamp(lv - id, 0., 1.); alt = mod(id, 5.) < 1. ? 1. : 0.; n = normalMatrix * mat3(instanceMatrix) * normal; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position * (.3 + .7 * on), 1.); }', fragmentShader: 'precision highp float; varying vec3 q, n; varying float on, alt; uniform float k, night; void main(){ ' + SKIN + ' if (on < .02) discard; gl_FragColor = vec4(mix(c * .9, c * 1.2, night), k * on); }'}), LAMP); L.frustumCulled = false; g.add(L); // 1つずつ順に灯る
  const B = new THREE.Mesh(new THREE.SphereGeometry(.2, 26, 18), new THREE.ShaderMaterial({transparent: true, uniforms: uni, vertexShader: 'varying vec3 q, n; void main(){ q = position; n = normalMatrix * normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'precision highp float; varying vec3 q, n; uniform float k, big, night; void main(){ float alt = 0.; ' + SKIN.replace('95.', '150.') + ' float a = atan(q.z, q.x), w = smoothstep(.034, .026, abs(length(vec2(fract(a / 1.5708) - .5, q.y * 2.6)) - .30)); c = mix(c, vec3(.10,.02,.02), w * step(abs(q.y), .17)); gl_FragColor = vec4(mix(c * .9, c * 1.25, night), k * big); }'})); B.frustumCulled = false; g.add(B); // 大提灯（丸の紋だけ。文字は入れない）
  const V = 'varying vec2 q; void main(){ q = position.xz / 9.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', d = add(new THREE.CircleGeometry(9, 48).rotateX(-Math.PI / 2), V, 'varying vec2 q; void main(){ float r = length(q) * 9., R = 4. + lv * .1, a = pow(max(1. - r / R, 0.), 1.5), s = .5 + .5 * sin(atan(q.y, q.x) * (6. + floor(lv / 8.) * 3.) + t * .25), w = smoothstep(.10, 0., abs(r - R * .55)) * (.35 + .65 * s); gl_FragColor = vec4(vec3(1.,.52,.20) * (a * (.8 + lv * .018) + w * .5 * smoothstep(8., 14., lv)) * k * mix(.12, .34, night), 1.); }'); d.position.y = .04; // 床の灯り。3人からは輪の模様
  const N = 90, p = []; for (let i = 0; i < N; i++) p.push(hash(i * 1.7) * 6.283, hash(i * 3.1 + 1), .6 + hash(i * 5.3) * 4); const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); const E = add(e, 'uniform float t; varying float a; void main(){ float h = fract(position.y + t * (.05 + position.z * .012)), w = position.x + t * .2 + h * 2.; vec4 m = modelViewMatrix * vec4(cos(w) * position.z, h * 7., sin(w) * position.z, 1.); a = smoothstep(0., .1, h) * (1. - h); gl_Position = projectionMatrix * m; gl_PointSize = clamp(90. / -m.z, 2., 22.); }', 'varying float a; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vec3(1.,.55,.18) * a * pow(max(1. - d, 0.), 1.5) * k * smoothstep(40., 50., lv) * 1.6, 1.); }', {points: true}); // 火の粉
  g.visible = false; W.C.scene.add(g); return {g, L, B, E, d, uni, x: 0, z: 0, n: 0, was: 0}; }
const pm = new THREE.Matrix4(), RING = [[0, 6, 2.5, 2.7], [6, 14, 3.4, 3.35], [14, 24, 4.2, 4.1], [24, 36, 3.3, 4.95], [36, 50, 5.2, 5.6]]; // [何個目から, 何個目まで, 半径, 高さ]
W.frame = (dt, now, cam) => {
  const t = now / 1000, P = W.P, near = [];
  for (const o of others.values()) { const ox = o.x, oz = o.z, far = Math.hypot(o.tx - o.x, o.tz - o.z) > 25, k = far ? 1 : 1 - Math.exp(-dt * 6); o.x += (o.tx - o.x) * k; o.z += (o.tz - o.z) * k; o.v += ((far || !dt ? 0 : Math.hypot(o.x - ox, o.z - oz) / dt) - o.v) * .2; o.yaw += (((o.tyaw - o.yaw) % 360 + 540) % 360 - 180) * (1 - Math.exp(-dt * 8)); o.g.position.set(o.x, 0, o.z); o.g.rotation.y = -o.yaw * Math.PI / 180; o.wave = Math.max(0, o.wave - dt); pose(o.g, t, o.v, o.wave > 0); if (o.bub && (o.bubT -= dt) <= 0) { drop(o.bub); o.bub = null; }
    const dd = Math.hypot(o.x - P.x, o.z - P.z), sc = Math.max(1, Math.min(5, dd / 9)); if (!o.tag.userData.s) o.tag.userData.s = o.tag.scale.clone(); o.tag.scale.copy(o.tag.userData.s).multiplyScalar(sc); const me = self.LINK.exposed && cell ? cell : P; if (o.blur || self.LINK.exposed ? Math.hypot(o.tx - me.x, o.tz - me.z) < CELL * .6 : dd < 8) near.push(o); } // 遠くの友達も名札で見つけられる
  if (!party && W.C) party = partyInit(); const n = near.length ? near.length + 1 : 0;
  if (n) { let x = P.x, z = P.z; for (const o of near) { x += o.blur ? P.x : o.x; z += o.blur ? P.z : o.z; } party.x += (x / n - party.x) * (party.uni.k.value < .02 ? 1 : dt * 1.5); party.z += (z / n - party.z) * (party.uni.k.value < .02 ? 1 : dt * 1.5); const lv = Math.min(6, n); if (n > party.was) note(NEWS[lv] || NEWS[6]); party.n = TIER[lv]; } if (!n) party.n = 0; party.was = n;
  const u = party.uni, go = (q, v, s) => { q.value += Math.max(-s, Math.min(s, v - q.value)); }; u.k.value += ((n ? 1 : 0) - u.k.value) * Math.min(1, dt * 1.6); go(u.lv, party.n, dt * 14); u.big.value += ((n > 4 ? 1 : 0) - u.big.value) * Math.min(1, dt * 1.4); u.t.value = t % 1000; party.g.visible = u.k.value > .01;
  if (party.g.visible) { party.g.position.set(party.x, 0, party.z); RING.forEach(([a, b, r, y], k) => { for (let i = a; i < b; i++) { const w = (i - a) / (b - a) * 6.283 + t * .05 * (k % 2 ? -1 : 1), sw = Math.sin(t * .9 + i * 1.3) * .07; pm.makeScale(.9, 1.1, .9).setPosition(Math.cos(w) * r, (y + sw) * (.5 + .5 * u.k.value), Math.sin(w) * r); party.L.setMatrixAt(i, pm); } }); party.L.count = Math.ceil(Math.max(u.lv.value, 0)); party.L.instanceMatrix.needsUpdate = true; party.B.visible = u.big.value > .02; party.B.position.y = 6.6 - u.big.value * .5; party.B.scale.setScalar(2.2 + 1.6 * u.big.value); party.B.rotation.y = t * .12; party.E.visible = u.lv.value > 40; }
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
$('join').onclick = () => SV.on ? serverJoin() : join(); $('bots').onclick = () => { nick = $('nick').value.trim() || nick; bots(); }; $('leave').onclick = () => leave('部屋を出たよ。位置の共有は終わりました。'); $('wave').onclick = () => mine(0, 0);
const pick = (kind, items) => { const p = $('pick'); if (!p.hidden && p.dataset.k === String(kind)) return p.hidden = true; p.dataset.k = kind; p.replaceChildren(...items.map((t, i) => { const b = document.createElement('button'); if (kind === 1) { const c = document.createElement('canvas'); c.width = c.height = 136; drawStamp(c.getContext('2d'), i, 136); b.append(c); b.setAttribute('aria-label', t[0]); } else b.textContent = t; b.onclick = () => mine(kind, i); return b; })); p.hidden = false; };
$('open-stamp').onclick = () => pick(1, STAMP); $('open-say').onclick = () => pick(2, PHRASE.slice(0, 8));

serverStart();
function portrait(c, a) { const keep = av; av = a; preview(); pv.g.rotation.y = .35; pose(pv.g, 0, 0, false); pv.r.render(pv.s, pv.c); c.getContext('2d').clearRect(0, 0, c.width, c.height); c.getContext('2d').drawImage(pv.r.domElement, 75, 20, 250, 250, 0, 0, c.width, c.height); av = keep; }
self.FRIENDS = {duo: null /* 二人遊びの番号。友達の部屋でだけ送る */, plate, avatar, pose, mine, SV, STAMP, PHRASE, mem, drawStamp, portrait, note, fixName, isBlocked, block, report, bots, send, getRoom, enterRoom, colors: OPT[4].c, get av() { return av; }, get nick() { return nick; }, set nick(v) { nick = fixName(v); mem.set('city-nick', nick); }, act, safePos, others, get net() { return net; }, get party() { return party; }, roomName};
}
