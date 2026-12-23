// 現在地との連動。位置はこの端末の中だけで使い、保存も送信もしない。
{
const $ = id => document.getElementById(id), W = self.WALK, NORTH = -8; // 広島の磁北は真北より約8度西（概算）
let on = false, demo = null, watch = null, lock = null, est = null, target = null, road = null, stuck = 0, last = 0, jump = 0, exposed = false, walkT = 0, compass = null, dragging = false, first = true;
const say = (t, offer = false) => { $('link').hidden = !t; $('ltxt').textContent = t; $('demo').hidden = !offer; };
const toXZ = (lon, lat) => { const g = W.D.geo; return [(lon - g[0]) * g[2], -(lat - g[1]) * g[3]]; };
const DIR = ['北', '北東', '東', '南東', '南', '南西', '西', '北西'];

// GPSのずれを直す：広場ならそのまま、それ以外は近い道の上へ寄せる。隣の道へ飛び移りにくくする
function snap(x, z, acc) {
  const C = W.C, ok = r => r.w > 0 && r.c !== 'tram' || r.ped, lim = Math.max(14, Math.min(acc, 40));
  if (!C.inArea(x, z)) {
    let q = C.near(x, z, ok, lim); const same = road && C.near(x, z, r => r === road || r.n && r.n === road.n, lim);
    if (q && same && same.d < q.d + 5) q = same;
    if (q) { road = q.r; const half = q.r.ped ? 4 : q.r.w / 2 + 1; if (q.d > half) { x = q.px + (x - q.px) / q.d * half; z = q.pz + (z - q.pz) / q.d * half; } }
  } else road = null;
  for (let d = 0; d < 25; d += .5) for (let t = 0; t < 12; t++) { const a = x + Math.cos(t * .5236) * d, b = z + Math.sin(t * .5236) * d; if (C.canWalk(a, b)) return [a, b]; }
  return null;
}
function fix(x, z, acc, now) {
  if (!on || !W.C) return;
  const w = W.D.walk, out = Math.max(w[0] - x, x - w[2], w[1] - z, z - w[3]);
  if (out > Math.max(15, Math.min(acc, 40))) { target = est = null; const p = W.C.PLACES[0], dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz);
    return say(`アリスガーデンは${DIR[Math.round(Math.atan2(dx, -dz) / Math.PI * 4 + 8) % 8]}へ約${d < 950 ? Math.round(d / 10) * 10 + 'm' : (d / 1000).toFixed(d < 9500 ? 1 : 0) + 'km'}。街の範囲に入ると連動します。`, true); }
  if (acc > 80) return say(`GPSの精度が低いため待っています（誤差 約${Math.round(acc)}m）。空の見える場所で安定します。`, !est);
  // ならし：誤差の大きい測位ほど弱く反映する（簡易カルマンフィルタ）
  // 大きく離れた測位が2回続くか、10秒以上あいたら、追いかけずに置き直す
  const far = est && Math.hypot(x - est.x, z - est.z) > 2.5 * acc + 15; jump = far ? jump + 1 : 0;
  if (est && (now - last > 10000 || jump > 1)) { est = road = null; jump = 0; } else if (far) { last = now; return; }
  if (!est) est = {x, z, v: acc * acc}; else { est.v += Math.max(.1, (now - last) / 1000) * 9; const k = est.v / (est.v + acc * acc); est.x += (x - est.x) * k; est.z += (z - est.z) * k; est.v *= 1 - k; }
  last = now; est.acc = acc; const s = snap(est.x, est.z, acc); if (!s) return; target = {x: s[0], z: s[1]};
  if (!demo) { exposed = true; const v = hist && now > hist.t ? Math.hypot(est.x - hist.x, est.z - hist.z) / ((now - hist.t) / 1000) : 0; // 歩いている間は画面をおおう
    if (!hist || now - hist.t > 4000) { hist = {x: est.x, z: est.z, t: now}; if (v > .6 && v < 4) warnWalk(); } }
  if (first) { first = false; W.warp({...target}); }
  say(`${demo ? 'おためし中' : '現在地と連動中'}（誤差 約${Math.round(acc)}m）${!demo && self.FRIENDS?.net ? '。友達には「このあたり」とだけ見えます' : ''}${demo ? '' : '。周りに気をつけて、画面は立ち止まって見てください。'}`);
}
let hist = null; const warnWalk = () => { $('stopwalk').hidden = false; clearTimeout(walkT); walkT = setTimeout(() => { $('stopwalk').hidden = true; }, 6000); };
// 毎フレーム walk.js から呼ばれる。戻り値の速さで歩く
W.hook = (P, dt, manual) => {
  if (!on) return null;
  if (manual) { stop('手動に切り替えました。「現在地と連動」でもう一度つながります。'); return null; }
  if (!target) return null;
  const dx = target.x - P.x, dz = target.z - P.z, d = Math.hypot(dx, dz); if (d < .4) { stuck = 0; return {vx: 0, vz: 0}; }
  stuck = Math.hypot(P.vx, P.vz) < .3 && d > 3 ? stuck + dt : 0;
  if (d > 45 || stuck > 1.5) { stuck = 0; W.warp({...target}); return {vx: 0, vz: 0}; } // 建物に引っかかったら飛ぶ
  if (compass === null && d > 1.5 && !dragging) W.turn(Math.atan2(dx, -dz) * 180 / Math.PI); // 方位が取れない端末では進む向きを見る
  const v = Math.min(8, d * .9); return {vx: dx / d * v, vz: dz / d * v};
};
W.onJump = () => { exposed = false; if (on) stop('手動に切り替えました。「現在地と連動」でもう一度つながります。'); };
W.overlay = (g, v, k) => { if (!on || !est) return; const x = (est.x - v.x) * k, z = (est.z - v.z) * k; g.fillStyle = 'rgba(90,170,255,.20)'; g.strokeStyle = 'rgba(140,200,255,.8)'; g.lineWidth = 2; g.beginPath(); g.arc(x, z, est.acc * k, 0, 7); g.fill(); g.stroke(); };

// ---- 向き（端末のコンパス）。ドラッグ中は手の動きを優先
const view = $('view'); view.addEventListener('pointerdown', () => { dragging = true; }); for (const t of ['pointerup', 'pointercancel']) view.addEventListener(t, () => setTimeout(() => { dragging = false; }, 2500));
function orient(e) {
  if (!on || demo) return; let h = null; const rot = screen.orientation?.angle || 0;
  if (typeof e.webkitCompassHeading === 'number' && e.webkitCompassHeading >= 0) h = e.webkitCompassHeading + rot;
  else if (e.absolute && e.alpha !== null) { const r = Math.PI / 180, a = e.alpha * r, b = e.beta * r, g = e.gamma * r;
    if (Math.abs(e.beta) < 35 && Math.abs(e.gamma) < 35) h = 360 - e.alpha + rot;                  // 寝かせて持つ
    else h = Math.atan2(-Math.cos(a) * Math.sin(g) - Math.sin(a) * Math.sin(b) * Math.cos(g), -Math.sin(a) * Math.sin(g) + Math.cos(a) * Math.sin(b) * Math.cos(g)) / r; } // 立てて持つ
  if (h === null) return; h += NORTH;
  compass = compass === null ? h : compass + (((h - compass) % 360 + 540) % 360 - 180) * .15; // 揺れをならす
  if (!dragging && target) W.turn(compass);
}
// ---- 開始・終了
const awake = async () => { try { if (on && document.visibilityState === 'visible') lock = await navigator.wakeLock?.request('screen'); } catch (e) {} };
document.addEventListener('visibilitychange', awake);
function begin() { on = true; first = true; est = target = road = compass = hist = null; $('gps').setAttribute('aria-pressed', true); $('tip').style.opacity = 0; W.big(false); }
function stop(msg = '') { on = false; $('stopwalk').hidden = true; if (watch !== null) navigator.geolocation.clearWatch(watch); watch = null; clearInterval(demo); demo = null; target = est = null; lock?.release().catch(() => {}); lock = null; $('gps').setAttribute('aria-pressed', false); say(msg); if (msg) setTimeout(() => { if (!on && $('ltxt').textContent === msg) say(''); }, 5000); }
$('gps').onclick = () => {
  $('d-set').close();
  if (on) return stop('連動を終わりました。'); if (!W.C) return;
  begin(); awake(); say('現在地を調べています…');
  try { const D = self.DeviceOrientationEvent; if (D?.requestPermission) D.requestPermission().catch(() => {}); } catch (e) {} // iPhone はタップ直後に許可が必要
  if (!navigator.geolocation) { stop(); return say('この端末では位置情報が使えません。', true); }
  watch = navigator.geolocation.watchPosition(p => { const [x, z] = toXZ(p.coords.longitude, p.coords.latitude); fix(x, z, p.coords.accuracy, p.timestamp); }, e => {
    if (e.code === 1) { stop(); say('位置情報が許可されていません。端末の設定か、ページの置き場所が原因です。', true); } else say('現在地をまだ取得できません。空の見える場所でお待ちください。', !est); }, {enableHighAccuracy: true, maximumAge: 1000, timeout: 20000});
};
addEventListener('deviceorientationabsolute', orient); addEventListener('deviceorientation', orient);

// ---- おためし：アリスガーデン→流川通りを、GPSらしい誤差つきで歩く
function route(a, b) { const C = W.C, k = (x, z) => x * 10000 + z, S = [Math.round(a.x), Math.round(a.z)], E = [Math.round(b.x), Math.round(b.z)], from = new Map([[k(...S), null]]), q = [S];
  for (let i = 0; i < q.length; i++) { const [x, z] = q[i]; if (x === E[0] && z === E[1]) { const r = []; for (let c = q[i]; c; c = from.get(k(...c))) r.push(c); return r.reverse(); }
    for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = [x + u, z + v]; if (!from.has(k(...n)) && C.canWalk(...n) && C.canWalk(x + u / 2, z + v / 2)) { from.set(k(...n), q[i]); q.push(n); } } } return []; }
$('demo').onclick = () => { stop(); begin(); const r = route(W.C.PLACES[0], W.C.PLACES[7]); let i = 0; const rnd = () => (Math.random() + Math.random() - 1) * 9;
  const tick = () => { const p = r[Math.min(r.length - 1, i)]; fix(p[0] + rnd(), p[1] + rnd(), 9, performance.now()); if (i >= r.length + 12) return stop('流川通りに着きました。'); i += 4; }; demo = setInterval(tick, 1000); tick(); };
// exposed: 今いる場所が実際の現在地から来ているか。手動で歩いても残り、別の場所へワープするまで消えない
self.LINK = {get exposed() { return exposed; }, fix, snap, toXZ, get state() { return {on, est, target, compass}; }};
}
