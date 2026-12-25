// 案内：最初の目標、近くの人と入口の名札、合流したあとの声かけと行き先、イベントの集合場所
// ここから新しく送る情報はない。参加者の表示は、すでに見えている人だけ。ぼかした人は「このあたり」と数えるだけにする
{
const $ = id => document.getElementById(id), W = self.WALK, F = self.FRIENDS, U = self.SHOPS, M = self.MATCH, v3 = new THREE.Vector3(), small = () => innerWidth < 700;
const el = (t, x, c) => { const e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e; }, btn = (t, f, c) => { const b = el('button', t, c); b.onclick = f; return b; };
const px = (x, y, z) => { v3.set(x, y, z).applyMatrix4(W.cam.matrixWorldInverse); if (v3.z > -.4) return null; v3.applyMatrix4(W.cam.projectionMatrix); return [(v3.x + 1) / 2 * innerWidth, (1 - v3.y) / 2 * innerHeight]; };
const nm = c => c.permission === true && c.realName || c.name, busy = () => !!document.querySelector('dialog[open]') || !$('sheet').hidden || $('map').classList.contains('big') || !$('stopwalk').hidden;

// ---- 目標は一度に1つだけ。終わると次が出る
const FIRST_BAR = '七番線', room1 = () => self.ROOMS?.LIST.find(r => r.name === FIRST_BAR), atDoor = () => { const r = self.ROOMS?.near; return r && r.nd < 14 && !W.room ? r : null; }; // 最初の一軒は、部屋のデータがいちばん軽く、踊り場で友達と会える店
const RIVER = () => W.C.PLACES.find(p => p.name === '流川通り（中ほど）');
const fresh = () => !!self.URA && !self.URA.seen; // 妖の裏側を、まだ知らない
const GOAL = [
  {t: '前へ、歩いてみんさい', s: '左下の丸を、上へすべらせる'},
  {t: () => atDoor() ? '光る入口から、中へ' : '飲み屋へ、行こうや', s: () => { const r = atDoor(); return !r ? `「${FIRST_BAR}」が開いとるよ` : r.st === 2 ? '下のボタンか、そのまま前へ' : r.bad > 1 ? '開かんのう。ほかの店へ行こうや' : 'いま開けよるけえ、ちいと待って'; }, b: () => { const r = atDoor(); return !r ? '店の前へ行く' : r.st !== 2 && r.bad > 1 ? 'ほかの店をえらぶ' : ''; }, f: () => atDoor() ? self.NAV.bars() : self.NAV.front(FIRST_BAR)},
  {t: '友達と、会おうや', s: '同じ場所に集まれるよ', b: '友達と合流する', f: () => $('open-friends').click()},
  {t: () => fresh() ? 'つぎは、妖の裏側へ' : 'つぎは、流川通りまで歩こうや', s: () => fresh() ? (self.URA.gate() ? '灯りにさわると、街が変わるよ' : '同じ街の、もうひとつの夜') : `あと約${Math.max(10, Math.round(Math.hypot(W.P.x - RIVER().x, W.P.z - RIVER().z) / 10) * 10)}m`, b: () => fresh() ? self.URA.gate() ? '裏側へ入る' : '入口まで案内' : '案内してもらう', f: () => { if (fresh()) return self.URA.gate() ? self.URA.enter() : self.URA.guide(); bonus = false; self.NAV.go(RIVER()); }}];
let step = Math.max(0, Math.min(3, F.mem.get('city-goal', 0) | 0)), gsig = '', greeter = null, bonus = false, went = 0, at0 = null;
const setGoal = n => { step = n; F.mem.set('city-goal', n); gsig = ''; if (greeter && n) { greeter.rest = 0; greeter = null; } };
let stepWas = -1, stepT = 0, peeked = false; // 歩く前に、もう店をのぞいた人
function done(i) { if (i === 1 && step === 0) peeked = true; if (step !== i) return; if (i === 0 && peeked) i = 1; setGoal(i + 1); if (step === 3) bonus = true; F.note(['ええね！ 次は、飲み屋へ行こうや', 'ええ店じゃろ。次は、友達と待ち合わせじゃ', '歩く、店、合流。これで、ひと通りじゃ'][i]); }
const begin = () => { peeked = bonus = false; went = 0; at0 = null; setGoal(0); };
$('go-x').onclick = () => { bonus = false; setGoal(3); F.note('目標を消したよ。設定から、また出せるけえ'); }; $('goal-again').onclick = () => { $('d-set').close(); begin(); hello(); };
// ---- はじめの一枚：ここで何ができるか。端末で1回だけ
const hello = () => { if (!document.querySelector('dialog[open]')) $('d-hello').showModal(); }; $('d-hello').addEventListener('close', () => F.mem.set('city-hello', 1)); $('he-go').onclick = () => $('d-hello').close(); $('he-snd').onclick = () => { $('d-hello').close(); if (!self.SOUND.on) $('snd').click(); };
(function wait() { $('load').hidden ? !F.mem.get('city-hello', 0) && setTimeout(hello, 700) : setTimeout(wait, 100); })();
function drawGoal() { const g = GOAL[step]; if (!g) return; const t = typeof g.t === 'string' ? g.t : g.t(), s = typeof g.s === 'string' ? g.s : g.s(), b = typeof g.b === 'function' ? g.b() : g.b, k = step + t + s + b; if (k === gsig) return; gsig = k; if (step < 3) { $('go-n').replaceChildren(...['歩く', '店', '合流'].map((x, i) => el('i', x, i < step ? 'on' : i === step ? 'now' : '')), el('i', '裏', self.URA?.seen ? 'on' : '')); $('go-n').setAttribute('aria-label', `3つのうち${step + 1}つ目。ほかに、妖の裏側`); } else $('go-n').textContent = 'おすすめ'; $('go-t').textContent = t; $('go-s').textContent = s; $('go-b').hidden = !b; $('go-b').textContent = b || ''; $('go-b').onclick = g.f || null; }
const op = U.open; U.open = c => { op(c); if ($('d-shop').open) { if (self.NAV.state.dest?.card === c) self.NAV.end(); } };

// ---- イベントの集合場所：床の輪と札。近づくと、時間と、いまいる人が出る
const INK = {shop: '#ffb03a', user: '#b9a2ff'}, shut = new Set(); let ev = null, mark = null, esig = '';
const spotOf = o => { const c = o.s.card; if (c) { const n = U.out(c); return [c.door[0] + n[0] * 2.4, c.door[1] + n[1] * 2.4]; } const p = o.s.place, a = p.yaw * Math.PI / 180; for (const d of [3.4, 2.4, 1.4, 0]) { const q = [p.x + Math.sin(a) * d, p.z - Math.cos(a) * d]; if (W.C.canWalk(...q)) return q; } return [p.x, p.z]; };
function setEvent() { let b = null; for (const o of self.EVENTS?.coming() || []) { const p = o.at ??= spotOf(o), d = Math.hypot(p[0] - W.P.x, p[1] - W.P.z); if (d < 70 && (!b || d < b.d)) b = {o, p, d}; }
  if (b && mark?.id !== b.o.e.id) { if (mark) { W.C.scene.remove(mark.g); mark.g.traverse(m => { m.geometry?.dispose(); m.material?.map?.dispose(); m.material?.dispose(); }); } const g = new THREE.Group(), c = INK[b.o.k], mk = (geo, o) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide})); m.frustumCulled = false; m.renderOrder = 2; g.add(m); return m; };
    mk(new THREE.RingGeometry(1.25, 1.4, 48).rotateX(-Math.PI / 2), .95).position.y = .05; mk(new THREE.CircleGeometry(1.25, 40).rotateX(-Math.PI / 2), .16).position.y = .045; const s = F.plate(`集合　${b.o.e.title}`, '#0d0f1a', c, 1.5); s.position.y = 2.2; g.add(s); g.position.set(b.p[0], 0, b.p[1]); W.C.scene.add(g); mark = {g, s, id: b.o.e.id, w: s.scale.clone()}; }
  if (mark) { mark.g.visible = !!b && !W.ura && !self.MATSURI?.show && (step > 2 || !b.o.e.sample); if (b) mark.s.scale.copy(mark.w).multiplyScalar(Math.max(.3, Math.min(2.6, b.d / 8))); } ev = b && b.d < 14 && !shut.has(b.o.e.id) && (step > 2 || !b.o.e.sample) ? b : null; /* 最初の目標の間は、見本のイベントの札で目標を隠さない */ }
function here() { const L = [], p = ev.p; let blur = 0; for (const o of F.others.values()) { if (o.blur ? Math.hypot(o.tx - p[0], o.tz - p[1]) < 36 : Math.hypot(o.x - p[0], o.z - p[1]) < 10) o.blur ? blur++ : L.push(o); } return [L, blur]; }
function drawEvent() { const {o} = ev, [L, blur] = here(), wait = o.a - Date.now(), st = o.live ? '開催中' : wait < 36e5 ? `あと${Math.max(1, Math.ceil(wait / 6e4))}分で始まるよ` : self.EVENTS.when(o), S = self.SOCIAL, J = S.joined(o), me = S.on(o), k = JSON.stringify([o.e.id, st, L.length, J.map(q => q.name), me, blur, !!F.net]); if (k === esig) return; esig = k;
  $('evh').style.setProperty('--c', INK[o.k]); $('eh-t').textContent = o.e.title + (o.e.sample ? '（見本）' : ''); $('eh-w').textContent = st; const dot = (n, c) => { const i = el('i', [...n][0]); i.style.background = c; i.title = n; return i; };
  $('eh-p').replaceChildren(...(me ? [dot('自分', F.colors[F.av[4]] || F.colors[0])] : []), ...J.slice(0, 5).map(q => dot(q.name.replace(/^見本/, ''), F.colors[q.av?.[4]] || F.colors[0]))); $('eh-n').textContent = `行く人 ${J.length + me}人・ここに ${L.length + 1}人` + (blur ? `・このあたり ${blur}人` : '');
  $('eh-b').replaceChildren(btn(me ? 'やめる' : '行くよ！', () => { S.join(o, !me); esig = ''; }), ...(F.net ? [btn('集まろうや', () => F.mine(2, 2))] : []), btn('くわしく', () => self.EVENTS.open(o.e.id))); }
$('eh-x').onclick = () => { if (ev) shut.add(ev.o.e.id); ev = null; };

// ---- 合流したあと：すぐ押せるひとことと、次の行き先
const FIRST = ['貝がら', '蔦の窓', 'まるたま', '新天地公園', 'くろがね']; let mate = null, pickI = 0, msig = '', offer = '';
const find = n => self.NAV.all().map(o => o.d).find(d => d.card ? nm(d.card) === n : d.name === n), man = () => M.seen.find(o => o.st === mate.st);
const options = () => { const e = self.EVENTS?.coming()[0]?.s.name; return [FIRST[0], e, ...FIRST.slice(1)].filter((n, i, L) => n && L.indexOf(n) === i && find(n)); }; // 2人とも同じ順に出る
const ago = d => `約${Math.max(10, Math.round(Math.hypot(d.x - W.P.x, d.z - W.P.z) / 10) * 10)}m`;
function meet(name, st) { mate = {name, st, show: true}; pickI = 0; msig = offer = ''; done(2); }
async function lead(n) { const o = man(), d = find(n); if (!d) return; if (o) { const r = await M.sendText(o, `${n}へ行こうや`); if (r) return F.note(r); } F.note(o ? `「${n}へ行こうや」を送ったよ` : `${n}へ向かうよ`); mate.show = false; self.NAV.go(d); }
function drawMate() { const o = man(), said = mate.st.log.filter(m => !m[0]).at(-1)?.[1] || '', hit = said.match(/^(.{1,20})へ行こうや?$/)?.[1], ask = hit && find(hit) ? hit : ''; if (ask && mate.st.log.length !== mate.seen) { mate.seen = mate.st.log.length; if (ask !== offer) { offer = ask; mate.show = true; } }
  const L = options(), n = L[pickI % L.length], d = n && find(n), od = offer && find(offer), k = JSON.stringify([!!o, said, n, d && ago(d), offer]); if (k === msig) return; msig = k;
  $('mt-t').textContent = !o ? `${mate.name}さんを待ちよるよ` : said && !offer ? `${mate.name}「${said}」` : offer ? `${mate.name}さんが「${offer}へ行こうや」` : `${mate.name}さんと会えたね`;
  $('mt-c').replaceChildren(...[[0, 'こんばんは！'], [4, 'この景色ええね'], [3, 'ちいと待って']].map(([i, t]) => btn(t, () => { F.mine(2, i); const q = man(); if (q?.bot) setTimeout(() => F.others.has(q.peer) && F.act(q, 2, i === 3 ? 5 : i), 1300); })));
  $('mt-d').replaceChildren(...(od ? [btn(`${offer}へ一緒に行く`, () => { mate.show = false; const t = offer; offer = ''; self.NAV.go(find(t)); }, 'hot')] : d ? [btn(`${n}へ行こうや（${ago(d)}）`, () => lead(n), 'hot'), btn('ほかの場所', () => { pickI++; msig = ''; drawMate(); })] : [])); }
$('mt-x').onclick = () => { mate.show = false; offer = ''; };

// ---- 近くの人と入口の名札。指で押せる大きさにする
const TOOLS = [...$('tools').children].map((e, i) => e.id ||= 'seg' + i), box = $('near'), pool = [0, 1, 2, 3].map(() => { const e = el('div'), a = el('span'), b = el('b'); e.append(a, b); e.hidden = true; box.append(e); return {e, a, b, o: null, k: ''}; }); let want = [];
const hits = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1], rect = e => { const r = e.getBoundingClientRect(); return [r.left - 4, r.top - 3, r.right + 4, r.bottom + 3]; };
function choose() { if (busy() || step === 0) { // 最初は「歩く」だけに集中してもらう
 want = []; return; } const P = W.P, ok = (x, z, a) => Math.abs(((Math.atan2(x - P.x, -(z - P.z)) * 180 / Math.PI - P.yaw) % 360 + 540) % 360 - 180) < a;
  const N = self.NPC.all.map(o => [Math.hypot(o.x - P.x, o.z - P.z), o]).filter(([d, o]) => d < 11 && !o.talk && ok(o.x, o.z, 40) && self.NPC.clear(o)).sort((a, b) => (b[1] === greeter) - (a[1] === greeter) || a[0] - b[0]).slice(0, self.CALM && !self.CALM.full ? 1 : self.LITE.now.tag[1]).map(([d, o]) => ({k: 'p', o, t: self.TALK.kind(o)?.title || '通りがかりの人', b: '話す'}));
  const S = U.list().map(c => [Math.hypot(c.door[0] - P.x, c.door[1] - P.z), c]).filter(([d, c]) => d < 18 && ok(c.door[0], c.door[1], 45) && U.reach(c)).sort((a, b) => a[0] - b[0]).slice(0, self.LITE.now.tag[0]).map(([d, c]) => ({k: 'd', o: c, t: nm(c), b: '見る'})); want = [...S, ...N]; }
function place() { const top = 90, low = innerHeight - 64, taken = [...[...$('bub').children].filter(e => !e.hidden).map(rect), ...['head', 'goal', 'evh', 'ckin', 'mate', 'nav', 'link', 'note', 'pick', 'map', 'run', 'joy', 'acts', 'req', ...TOOLS].map($).filter(e => e.offsetParent !== null || !e.hidden && e.offsetWidth).map(rect)];
  pool.forEach((p, i) => { const w = want[i]; let on = !!w && !busy() && !w.o.gone && !w.o.talk; if (on) { const k = w.k + w.t; if (p.k !== k) { p.k = k; p.e.className = w.k; p.a.textContent = w.t; p.b.textContent = w.b; p.e.hidden = false; p.w = p.e.offsetWidth; } const q = w.k === 'p' ? px(w.o.x, 1.92 * w.o.h, w.o.z) : px(w.o.door[0], 2.35, w.o.door[1]); on = !!q && q[0] > -20 && q[0] < innerWidth + 20; if (on) { on = false; for (const [h, s] of SPOTS) { const x = Math.max(8, Math.min(innerWidth - p.w - 8, q[0] - p.w / 2 + h)), y = Math.max(top, Math.min(low - 44, q[1] - 48 + s)), r = [x, y, x + p.w, y + 40]; if (taken.some(t => hits(t, r))) continue; taken.push([r[0] - 4, r[1] - 3, r[2] + 4, r[3] + 3]); p.r = r; p.e.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`; on = true; break; } } }
    p.o = on ? w : null; p.e.hidden = !on; }); }
const SPOTS = [0, -24, 24, -46, 46, -70, 70, -92, 92].flatMap(s => [0, 34, -34, 68, -68].map(h => [h, s])).sort((a, b) => Math.hypot(...a) - Math.hypot(...b)); // 空いている所を、近い順に探す
const chip = (x, y, g = 12) => pool.filter(p => p.o).map(p => [Math.max(p.r[0] - x, 0, x - p.r[2]), Math.max(p.r[1] - y, 0, y - p.r[3]), p]).filter(q => q[0] <= g && q[1] <= g).sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]))[0]?.[2];
const pre = U.pre; U.pre = (x, y, look) => { if (pre?.(x, y, look)) return true; const p = chip(x, y); if (!p) return false; if (!look) { U.kind = p.o.k === 'p' ? 'person' : 'door'; p.o.k === 'p' ? self.NPC.call(p.o.o) : U.open(p.o.o); } return true; };

// ---- 毎こまの更新
let n = 0, bottom = 0, born = false, sayT = 0; const fr = W.frame; W.frame = (dt, now, cam) => { if (step === 0 && Math.hypot(W.P.x - W.START.x, W.P.z - W.START.z) > 6 && !$('d-hello').open) done(0); self.BUB.hold = step === 0; if (step === 0) { const P = W.P; if (at0 && !$('d-hello').open) { const d = Math.hypot(P.x - at0[0], P.z - at0[1]); if (d < 1.5) went += d; } at0 = [P.x, P.z]; if (went > 4.5) done(0); }
  { const c = document.body.classList; if (step !== stepWas) { stepWas = step; stepT = now; } c.toggle('first', step === 0 || step === 1 && now - stepT < 4e4); /* 店をのぞかない人にも、40秒たてば全部のボタンを出す */ c.toggle('first0', step === 0); c.toggle('still', step === 0 && went < .6 && !$('d-hello').open); c.toggle('meet', step === 2); } if (W.room || $('d-game').open) done(1); if ($('d-friends').open || $('d-walk').open) done(2); if (step < 2 && n % 10 === 0) { const r = room1(); if (r?.st === 0 && !(r.bad > 1)) self.ROOMS.load(r); } /* 歩いとる間に、最初の一軒を開けておく */
  fr?.(dt, now, cam); if (n++ % 10 === 0) { choose(); setEvent(); if (!F.net) mate = null;
    if (step === 0 && !born && W.night !== undefined) { born = true; greeter = self.NPC.plant(W.P.x + Math.sin(W.P.yaw * Math.PI / 180) * 5.6 + .5, W.P.z - Math.cos(W.P.yaw * Math.PI / 180) * 5.6 + .9); } if (bonus && !fresh() && W.C.nameAt(W.P.x, W.P.z) === '流川通り') bonus = false;
    const nav = !$('nav').hidden, link = !$('link').hidden; let y = nav ? self.NAV.bottom : (link ? $('link') : $('head')).getBoundingClientRect().bottom + 6; const put = (e, on) => { e.hidden = !on; if (on) { e.style.top = y + 'px'; y += e.offsetHeight + 6; } };
    if (ev) drawEvent(); else esig = ''; const g = (step < 3 || bonus) && !$('d-hello').open && !ev && !nav && !mate?.show && $('sheet').hidden; if (g) drawGoal(); put($('ckin'), self.SOCIAL.bar && $('sheet').hidden && !document.body.classList.contains('shot')); put($('evh'), !!ev && $('sheet').hidden); put($('goal'), g); bottom = y; document.body.style.setProperty('--gb', y + 'px'); $('req').style.top = y + 'px';
    const m = !!mate?.show && $('sheet').hidden && $('pick').hidden; if (mate) drawMate(); $('mate').hidden = !m; document.body.classList.toggle('mated', m); }
  place(); if (greeter && !greeter.gone && !greeter.talk && (sayT -= dt) < 0) { sayT = 6; greeter.wave = 3; } };
const tk = self.TALK.open; self.TALK.open = o => { const r = tk(o); if (r && o === greeter) greeter = null; return r; }; // 話したら、手を振るのをやめる
self.GUIDE = {meet, done, begin, hello, chip, setGoal, get step() { return step; }, get bottom() { return bottom; }, get low() { return $('mate').hidden ? 0 : $('mate').offsetHeight + 6; }, get chips() { return pool.filter(p => p.o).map(p => ({k: p.o.k, t: p.o.t, r: p.r, o: p.o.o})); }, get event() { return ev; }, get mate() { return mate; }};
}
