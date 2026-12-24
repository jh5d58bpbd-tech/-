// 店の入口：タップすると情報カードが開く。店の中身は shops.json の cards にあり、ここには書かない
// 実名とリンクを出すのは permission が true の店だけ。予約や支払いは受けず、公式の画面を開くだけ
{
const $ = id => document.getElementById(id), W = self.WALK, view = $('view'), dlg = $('d-shop'), FAR = 28, v3 = new THREE.Vector3();
const list = () => W.shops?.cards || [], out = c => { const a = c.dir * Math.PI / 180; return [Math.sin(a), -Math.cos(a)]; };
const link = u => { try { const x = new URL(u); return x.protocol === 'https:' ? x.href : null; } catch (e) { return null; } };
const clear = c => { const [nx, nz] = out(c), x = c.door[0] + nx * .7, z = c.door[1] + nz * .7, d = Math.hypot(W.P.x - x, W.P.z - z), n = Math.ceil(d / .4); for (let i = 0; i < n; i++) if (!W.C.canWalk(x + (W.P.x - x) * i / n, z + (W.P.z - z) * i / n)) return false; return true; }; // 建物ごしには反応しない
const facing = c => { const [nx, nz] = out(c); return (W.P.x - c.door[0]) * nx + (W.P.z - c.door[1]) * nz > .2; }, dist = c => Math.hypot(W.P.x - c.door[0], W.P.z - c.door[1]);
// 入口が画面のどこに見えているか。[左, 上, 右, 下]。指で押せるよう最低96px（マウスは76px）にする
const MIN = matchMedia('(pointer:coarse)').matches ? 96 : 76;
function box(c) { const [nx, nz] = out(c), r = [1e9, 1e9, -1e9, -1e9]; for (const o of [-.75, 1]) for (const y of [0, 2.3]) { v3.set(c.door[0] + nz * o, y, c.door[1] - nx * o).applyMatrix4(W.cam.matrixWorldInverse); if (v3.z > -.15) return null; v3.applyMatrix4(W.cam.projectionMatrix); const x = (v3.x + 1) / 2 * innerWidth, q = (1 - v3.y) / 2 * innerHeight; r[0] = Math.min(r[0], x); r[1] = Math.min(r[1], q); r[2] = Math.max(r[2], x); r[3] = Math.max(r[3], q); }
  r.raw = r.slice(); const px = Math.max(0, MIN - r[2] + r[0]) / 2, py = Math.max(0, MIN - r[3] + r[1]) / 2; return [r[0] - px, r[1] - py, r[2] + px, r[3] + py]; }
// 大きくした分は隣と重なるので、指に近い入口を選ぶ
const off = (b, x, y) => Math.hypot(Math.max(0, Math.abs(x - (b[0] + b[2]) / 2) - Math.max(0, b[2] - b[0] - MIN) / 2), Math.max(0, Math.abs(y - (b[1] + b[3]) / 2) - Math.max(0, b[3] - b[1] - MIN) / 2));
const at = (x, y, far = FAR) => list().filter(c => dist(c) < far && facing(c)).map(c => [c, box(c)]).filter(([c, b]) => b && x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3] && clear(c)).map(([c, b]) => [off(b, x, y) + dist(c) * .4, c]).sort((a, b) => a[0] - b[0])[0]?.[1];
// 店のある地点だけを外の地図で開く。店名も、見ている人の位置も渡さない
function mapLink(c) { const p = c.door || c.spot, g = W.D?.geo; if (!p || !g) return []; const a = document.createElement('a'), s = document.createElement('p'); a.className = 'row'; a.target = '_blank'; a.rel = 'noopener noreferrer'; const la = (g[1] - p[1] / g[3]).toFixed(6), lo = (g[0] + p[0] / g[2]).toFixed(6), b = a.cloneNode(); a.textContent = '近くのお店の一覧を見る'; a.href = `https://www.google.com/maps/search/${encodeURIComponent('飲食店')}/@${la},${lo},19z`; b.textContent = 'この場所だけを地図で見る'; b.href = `https://www.google.com/maps/search/?api=1&query=${la},${lo}`;
  s.className = 'small'; s.textContent = 'どちらもGoogleマップで開きます。' + (c.spot ? 'ビルの位置です。' : c.seen ? '' : '入口の位置は推測なので、少しずれることがあります。') + (c.permission === true ? '' : '地図に出るお店は、このカードの架空のお店とは別です。'); return [a, b, s]; }
function open(c) {
  if (!$('stopwalk').hidden || document.querySelector('dialog[open]')) return; // 歩きながらは開かない
  const ok = c.permission === true; $('s-genre').textContent = (c.floor ? c.floor + '階　' : '') + c.genre; $('s-name').textContent = ok && c.realName || c.name; $('s-note').textContent = c.note; $('s-hours').textContent = c.hours || '不明';
  $('s-links').replaceChildren(...(ok ? [[c.url, '公式サイトを開く'], [c.reserve, '公式の予約画面を開く']] : []).flatMap(([u, t]) => { const h = link(u); if (!h) return []; const a = document.createElement('a'); a.className = 'row'; a.href = h; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = t; return [a]; }), ...mapLink(c));
  $('s-foot').textContent = ok ? 'お店の許可を得て掲載しています。予約や支払いは、この街の中では受け付けません。' : '架空のお店です。実在の店とは関係ありません。'; $('s-more').replaceChildren(...(self.NAV ? [self.NAV.button(c)] : [])); self.SHOPS.extra?.(c, $('s-more')); dlg.showModal(); dlg.scrollTop = 0;
}
let out_ = false; dlg.addEventListener('pointerdown', e => { out_ = e.target === dlg; }); dlg.addEventListener('click', e => { if (out_ && e.target === dlg) dlg.close(); out_ = false; }); // カードの外を押しても閉じる
// ---- タップ（ドラッグや2本指とは区別する）
let dn = null; view.addEventListener('pointerdown', e => { dn = dn || !e.isPrimary ? null : {x: e.clientX, y: e.clientY, t: performance.now()}; });
view.addEventListener('pointermove', e => { if (dn && Math.hypot(e.clientX - dn.x, e.clientY - dn.y) > (e.pointerType === 'mouse' ? 8 : 16)) dn = null; if (e.pointerType === 'mouse' && !e.buttons && W.C) view.style.cursor = self.SHOPS.pre?.(e.clientX, e.clientY, true) || at(e.clientX, e.clientY) || self.NPC?.hit(e.clientX, e.clientY)?.d < 12 ? 'pointer' : ''; });
view.addEventListener('pointercancel', () => { dn = null; });
// 押した結果は1回につき1つ、self.TAP に知らせる（押せた・遠い・空振り）。指の下に出る印と、テストの数え上げに使う
view.addEventListener('click', e => { const d = dn; /* pointerup で開くと、続く click が開いた画面の中まで届いてしまう */ dn = null; if (!d || !W.C || performance.now() - d.t > 800) return; const x = e.clientX, y = e.clientY, S = self.SHOPS, tap = (r, k) => self.TAP?.(r, k, x, y); S.kind = 'friend'; if (S.pre?.(x, y)) return tap('ok', S.kind); if (W.room) return tap('miss', '');
  if (!$('stopwalk').hidden || document.querySelector('dialog[open]')) return; const c = at(x, y), h = self.NPC?.hit(x, y);
  if (h && (!c || h.tight && h.d < dist(c))) { self.NPC.call(h.o); tap(h.d < 12 ? 'ok' : 'far', 'person'); } /* 入口の手前にいる人を直接押した時は、人が先 */ else if (c) { S.open(c); tap('ok', 'door'); } else if (at(x, y, 70)) { self.FRIENDS?.note('もうちいと近づいてみて'); tap('far', 'door'); } else tap('miss', ''); });
addEventListener('keydown', e => { if (e.code !== 'Enter' || !W.C || W.room || e.target.closest?.('button,a,input,textarea,summary,dialog')) return; const c = near(6); if (c) { e.preventDefault(); self.SHOPS.open(c); } }); // キーボードでも開ける
const near = r => list().filter(c => dist(c) < r && facing(c) && clear(c)).sort((a, b) => dist(a) - dist(b))[0];
// ---- 近くの入口の丸札のまわりに、細い輪がゆっくり灯る
let ring = null, glow = null, n = 0, cur = null; const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, fr = W.frame;
W.frame = (dt, now, cam) => { fr?.(dt, now, cam); if (dlg.open && !$('stopwalk').hidden) dlg.close(); if (!list().length) return;
  if (!ring) { ring = new THREE.Mesh(new THREE.RingGeometry(.24, .29, 36), new THREE.MeshBasicMaterial({color: '#ffc870', transparent: true, depthWrite: false, side: THREE.DoubleSide})); W.C.scene.add(ring); glow = new THREE.Mesh(new THREE.CircleGeometry(1.1, 36).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: {a: {value: 1}}, vertexShader: 'varying vec2 q; void main(){ q = position.xz / 1.1; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'precision highp float; varying vec2 q; uniform float a; void main(){ float r = length(q); gl_FragColor = vec4(vec3(1.,.70,.32) * a * (smoothstep(1., .2, r) * .5 + smoothstep(.12, 0., abs(r - .82)) * .55), 1.); }'})); glow.renderOrder = 2; W.C.scene.add(glow); }
  if (n++ % 12 === 0) { cur = near(18) || null; if (cur) { const [nx, nz] = out(cur), k = W.shops.shops.find(s => s.id === cur.id).k, t = [1, 1.6, 1.1, 1.05, 1.05, 1.9, 1][k] / 2 + .27; ring.position.set(cur.door[0] + nz * t + nx * .2, 1.5, cur.door[1] - nx * t + nz * .2); ring.rotation.y = Math.atan2(nx, nz); glow.position.set(cur.door[0] + nx * 1.1, .05, cur.door[1] + nz * 1.1); } }
  ring.visible = glow.visible = !!cur; glow.material.uniforms.a.value = calm ? .8 : .7 + .3 * Math.sin(now / 420); const p = calm ? .3 : now / 1800 % 1; ring.scale.setScalar(1 + p * .5); ring.material.opacity = calm ? .7 : .85 * (1 - p); };
self.SHOPS = {open, near, reach: c => facing(c) && clear(c), at, out, list, box, goto: c => { const [nx, nz] = out(c); for (const r of [4.4, 3.6, 3, 2.4, 1.8]) { const x = c.door[0] + nx * r, z = c.door[1] + nz * r; if (W.C.canWalk(x, z)) { W.onJump?.(); return W.warp({x, z, yaw: (c.dir + 180) % 360}); } } }};
}
