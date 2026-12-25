// 操作・画面・地図
{
const $ = id => document.getElementById(id), view = $('view'), store = {get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} }};
let C = null, D = null, SHOPS = null, night = true, run = false;
const P = {x: 0, z: 0, yaw: 0, pitch: 3, vx: 0, vz: 0}; let tYaw = 0, tPitch = 3, fov = 68, tFov = 68;
const tip = $('tip'); const hideTip = () => { tip.style.opacity = 0; }; setTimeout(hideTip, 9000);

// ---- ジョイスティック
const joy = $('joy'), knob = $('knob'); let jx = 0, jy = 0, jid = null;
const joyMove = e => { const r = joy.getBoundingClientRect(), R = r.width / 2; let dx = e.clientX - r.left - R, dy = e.clientY - r.top - R; const d = Math.hypot(dx, dy), m = R - 18; if (d > m) { dx *= m / d; dy *= m / d; } knob.style.transform = `translate(${dx}px,${dy}px)`; jx = dx / m; jy = dy / m; };
joy.addEventListener('pointerdown', e => { e.preventDefault(); jid = e.pointerId; joy.setPointerCapture(jid); joy.classList.add('on'); joyMove(e); hideTip(); });
joy.addEventListener('pointermove', e => { if (e.pointerId === jid) joyMove(e); });
for (const t of ['pointerup', 'pointercancel']) joy.addEventListener(t, e => { if (e.pointerId !== jid) return; jid = null; jx = jy = 0; knob.style.transform = ''; joy.classList.remove('on'); });
// ---- 見回す・ズーム
const pts = new Map(); let pinch = 0;
view.addEventListener('pointerdown', e => { view.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); view.classList.add('drag'); hideTip(); big(false); });
view.addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
  if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) tFov = Math.max(30, Math.min(85, tFov * pinch / d)); pinch = d; return; }
  const k = fov / 68 * (e.pointerType === 'mouse' ? .15 : .21) * [.6, 1, 1.5][look[0]]; tYaw -= (e.clientX - p[0]) * k; tPitch = Math.max(-75, Math.min(80, tPitch + (e.clientY - p[1]) * k * (look[1] ? .8 : -.8))); });
// 見回しの速さと、上下の向き（上へなぞると上を見る）。設定で変えられる
const look = [1, 0]; try { const v = JSON.parse(store.get('city-look')); if (Array.isArray(v)) { if ([0, 1, 2].includes(v[0])) look[0] = v[0]; look[1] = v[1] ? 1 : 0; } } catch (e) {}
const lookUI = () => [['look-s', 0, ['ゆっくり', 'ふつう', '速い']], ['look-v', 1, ['上へなぞると上を見る', '上へなぞると下を見る']]].forEach(([id, k, L]) => $(id).replaceChildren(...L.map((t, i) => { const b = document.createElement('button'); b.textContent = t; b.setAttribute('aria-pressed', look[k] === i); b.onclick = () => { look[k] = i; store.set('city-look', JSON.stringify(look)); lookUI(); }; return b; }))); lookUI();
for (const t of ['pointerup', 'pointercancel']) view.addEventListener(t, e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = 0; if (!pts.size) view.classList.remove('drag'); });
view.addEventListener('wheel', e => { e.preventDefault(); tFov = Math.max(30, Math.min(85, tFov + e.deltaY * .04)); }, {passive: false});
const keys = new Set(), USE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyQ', 'KeyE', 'ShiftLeft'];
addEventListener('keydown', e => { if (e.target.closest?.('dialog,input')) return; if (USE.includes(e.code) && !e.metaKey && !e.ctrlKey) { keys.add(e.code); if (e.code !== 'ShiftLeft') e.preventDefault(); hideTip(); } });
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
// ---- ボタン
const press = (a, b, on) => { $(a).setAttribute('aria-pressed', on); $(b).setAttribute('aria-pressed', !on); };
const setNight = n => { night = n; document.body.classList.toggle('night', n); press('m-night', 'm-day', n); if (C) { C.uni.night.value = n ? 1 : 0; C.halos.visible = n; } };
$('run').onclick = () => { run = !run; $('run').setAttribute('aria-pressed', run); };
const place = r => { P.x = r.x; P.z = r.z; P.vx = P.vz = 0; P.yaw = tYaw = r.yaw ?? P.yaw; P.pitch = tPitch = 4; };
const warp = async r => { $('fade').style.opacity = 1; await new Promise(k => setTimeout(k, 220)); place(r); $('fade').style.opacity = 0; };

// ---- 地図（ふだんは周辺、タップで全体。全体の地図をタップするとそこへ移動）
const map = $('map'), mc = $('mapc'), mg = mc.getContext('2d'); let base = null, isBig = false; const MS = 4;
const big = b => { isBig = b; map.classList.toggle('big', b); };
function drawBase() { const s = GROUND.s; base = document.createElement('canvas'); base.width = base.height = s * MS; const g = base.getContext('2d'); g.setTransform(MS, 0, 0, MS, -GROUND.x * MS, -GROUND.z * MS); g.fillStyle = '#161a2b'; g.fillRect(GROUND.x, GROUND.z, s, s); g.lineCap = 'round';
  for (const a of D.areas) { g.fillStyle = '#2f4a3c'; g.beginPath(); trace(g, a.p, true); g.fill(); }
  for (const r of C.roads) { const w = r.w || (r.ped ? 7 : 0); if (!w) continue; g.strokeStyle = r.ped ? '#6b4a4a' : '#3a4160'; g.lineWidth = w; g.beginPath(); trace(g, r.l); g.stroke(); }
  for (const b of D.b) { if (b.roof) continue; g.fillStyle = '#59607d'; g.beginPath(); trace(g, b.p, true); g.fill(); }
  g.strokeStyle = 'rgba(255,122,89,.7)'; g.lineWidth = 2; const w = D.walk; g.strokeRect(w[0], w[1], w[2] - w[0], w[3] - w[1]); }
const mapView = () => isBig ? {x: GROUND.x + 50, z: GROUND.z + 30, s: 570} : {x: P.x - 75, z: P.z - 75, s: 150};
function drawMap() { const v = mapView(), k = 640 / v.s; mg.fillStyle = '#161a2b'; mg.fillRect(0, 0, 640, 640); mg.drawImage(base, (v.x - GROUND.x) * MS, (v.z - GROUND.z) * MS, v.s * MS, v.s * MS, 0, 0, 640, 640);
  const px = (P.x - v.x) * k, pz = (P.z - v.z) * k, a = P.yaw * Math.PI / 180, L = isBig ? 60 : 130; mg.fillStyle = 'rgba(255,122,89,.4)'; mg.beginPath(); mg.moveTo(px, pz); mg.lineTo(px + Math.sin(a - .55) * L, pz - Math.cos(a - .55) * L); mg.lineTo(px + Math.sin(a + .55) * L, pz - Math.cos(a + .55) * L); mg.fill(); mg.fillStyle = '#ff7a59'; mg.beginPath(); mg.arc(px, pz, isBig ? 9 : 16, 0, 7); mg.fill();
  self.WALK.overlay?.(mg, v, k);
  if (isBig) { mg.font = '600 17px "Hiragino Sans","Noto Sans JP",sans-serif'; mg.textAlign = 'center'; mg.lineWidth = 5; mg.strokeStyle = '#0d0f1a'; mg.fillStyle = '#fff'; for (const q of C.PLACES) { const x = Math.max(70, Math.min(570, (q.x - v.x) * k)), z = (q.z - v.z) * k; mg.strokeText(q.name, x, z - 14); mg.fillText(q.name, x, z - 14); } } }
map.addEventListener('click', e => { if (!C) return; hideTip(); if (!isBig) return big(true); const r = mc.getBoundingClientRect(), v = mapView(), x = v.x + (e.clientX - r.left) / r.width * v.s, z = v.z + (e.clientY - r.top) / r.height * v.s; big(false);
  for (let d = 0; d < 16; d += .5) for (let t = 0; t < 12; t++) { const qx = x + Math.cos(t * .5236) * d, qz = z + Math.sin(t * .5236) * d; if (C.canWalk(qx, qz)) { if (self.NAV?.pick({x: qx, z: qz})) return; self.WALK.onJump?.(); return warp({x: qx, z: qz}); } } });

// ---- 描画
const renderer = new THREE.WebGLRenderer({antialias: true, powerPreference: 'high-performance'}); renderer.outputEncoding = THREE.LinearEncoding; renderer.info.autoReset = false; view.appendChild(renderer.domElement);
const cam = new THREE.PerspectiveCamera(68, 1, .1, 2000); cam.rotation.order = 'YXZ';
const rt = new THREE.WebGLRenderTarget(8, 8); let Q = {pr: 2, mir: 2.6, far: 1, map: 3}, pr = Math.min(devicePixelRatio, 2), level = null; // 軽さの段階は lite.js が決める
function setLevel(q, n) { Q = q; level = n; pr = Math.min(devicePixelRatio, q.pr); if (C) { C.uni.lite.value = n; self.PEOPLE?.level(n); size(); cx0 = 1e9; } }
let fineOn = false; const mirSize = () => { const m = (Q.mir || 99) * (fineOn && Q.mir ? .62 : 1); rt.setSize(Math.max(8, Math.round(innerWidth * pr / m)), Math.max(8, Math.round(innerHeight * pr / m))); };
function size() { renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); mirSize(); if (C) C.uni.res.value.set(innerWidth * pr, innerHeight * pr); }
addEventListener('resize', size);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches; let step = 0, cx0 = 1e9, cz0 = 1e9, prev = performance.now(), n = 0, last = '';
function frame(now) {
  const raw = now - prev, dt = Math.min(.05, raw / 1000); prev = now; n++;
  const still = self.WALK.still; if (!still && !fineOn) self.LITE?.tick(raw); // still：お店で遊んでいる間は、うしろの街を描き直さない
  let f = -jy, s = jx; if (keys.has('KeyW') || keys.has('ArrowUp')) f++; if (keys.has('KeyS') || keys.has('ArrowDown')) f--; if (keys.has('KeyD')) s++; if (keys.has('KeyA')) s--;
  if (keys.has('ArrowLeft') || keys.has('KeyQ')) tYaw -= 90 * dt; if (keys.has('ArrowRight') || keys.has('KeyE')) tYaw += 90 * dt;
  const m = Math.hypot(f, s); if (m > 1) { f /= m; s /= m; }
  const sp = run || keys.has('ShiftLeft') ? 6.5 : 2.2, y = P.yaw * Math.PI / 180, sx = Math.sin(y), cx = Math.cos(y), ac = 1 - Math.exp(-dt * 9);
  const link = self.WALK.hook?.(P, dt, m > .1); // 現在地と連動中は、その方向へ歩かせる（link.js）
  P.vx += ((link ? link.vx : (sx * f + cx * s) * sp) - P.vx) * ac; P.vz += ((link ? link.vz : (-cx * f + sx * s) * sp) - P.vz) * ac;
  const can = self.WALK.can || C.canWalk, nx = P.x + P.vx * dt, nz = P.z + P.vz * dt; if (can(nx, P.z)) P.x = nx; else P.vx = 0; if (can(P.x, nz)) P.z = nz; else P.vz = 0; // can：店内の床と家具も見る（rooms.js）
  const la = 1 - Math.exp(-dt * 14); P.yaw += (tYaw - P.yaw) * la; P.pitch += (tPitch - P.pitch) * la; fov += (tFov - fov) * la;
  const v = Math.hypot(P.vx, P.vz); step += v * dt * 4.5; const bob = calm ? 0 : Math.min(1, v / 1.8); cam.position.set(P.x + Math.cos(P.yaw * Math.PI / 180) * Math.sin(step) * .012 * bob, (self.WALK.eye?.() ?? 1.6) + Math.sin(step * 2) * .017 * bob, P.z + Math.sin(P.yaw * Math.PI / 180) * Math.sin(step) * .012 * bob); cam.rotation.set(P.pitch * Math.PI / 180, -P.yaw * Math.PI / 180, 0); cam.fov = fov; cam.updateProjectionMatrix(); self.WALK.lens?.(cam, dt, now, v);
  C.uni.eye.value.copy(cam.position); if (Math.hypot(P.x - cx0, P.z - cz0) > 6) C.cull(cx0 = P.x, cz0 = P.z, Q.far); self.WALK.frame?.(dt, now, cam); renderer.info.reset();
  if (still) return requestAnimationFrame(frame);
  self.WALK.before?.(cam); const indoor = self.WALK.inside?.(cam); // 店内にいる間は、街を描かない
  if (!indoor) {
  if (!Q.mir) C.uni.mirror.value = null; else if (C.uni.wet.value > .01) { C.ground.visible = false; const dr = C.drops?.visible; if (dr) C.drops.visible = false; C.uni.mirror.value = null; C.uni.mir.value = 1; C.scene.scale.y = -1; renderer.setRenderTarget(rt); renderer.clear(); renderer.render(C.scene, cam); renderer.setRenderTarget(null); C.scene.scale.y = 1; C.ground.visible = true; if (dr) C.drops.visible = true; C.uni.mirror.value = rt.texture; C.uni.mir.value = 0; } // 濡れた路面の映り込み
  renderer.render(C.scene, cam); }
  self.WALK.after?.(); if (!indoor && night) self.BLOOM?.(renderer, level, now);
  if (n % Q.map === 0 && !indoor) drawMap();
  if (n % 15 === 0) { const nm = self.WALK.where?.() || (Math.hypot(P.x + 121, P.z + 25) < 22 ? 'アリスガーデン' : C.nameAt(P.x, P.z)); if (nm !== last) $('room').textContent = last = nm; }
  requestAnimationFrame(frame);
}
async function start() {
  const r = await fetch('city.json'); if (!r.ok) throw new Error('city.json'); D = await r.json();
  const sh = fetch('shops.json').then(r => r.ok ? r.json() : undefined).catch(() => undefined); // 店の表（無くても動く）
  const mat = new Promise(k => { const i = new Image(); i.onload = () => k(i); i.onerror = () => k(null); i.src = 'mat.jpg'; }); // 質感（無くても動く）
  SHOPS = await sh; D.b.push(...(SHOPS?.add || []).map(a => ({p: a.p, h: a.h, r: a.r}))); const txt = TALL.concat(WIDE, LONG, STREET, (SHOPS?.shops || []).flatMap(q => [q.n, q.t?.[0] || '', q.bb?.[0] || '']), '東胡').join(''); // 看板の書体を待つ（最長4秒）
  await Promise.race([Promise.all(FACE.map(f => document.fonts.load(`40px ${f}`, txt))).catch(() => {}), new Promise(k => setTimeout(k, 4000))]);
  await new Promise(k => setTimeout(k, 30)); C = buildCity(D, renderer, await mat, SHOPS); size(); self.LITE?.start(); drawBase(); setNight(night);
  $('rooms').innerHTML = '<button id="open-bar">飲み屋</button><button id="open-nav">ナビ</button><button id="open-ev">イベント</button><button id="open-walk" aria-pressed="false">みんなの街</button><button id="open-play">あそび</button>' + C.PLACES.map((p, i) => `<button data-i="${i}">${p.name}</button>`).join('');
  $('rooms').onclick = e => { const b = e.target.closest('button'); if (b?.id === 'open-bar') return self.NAV?.bars(); if (b?.id === 'open-nav') return self.NAV?.open(); if (b?.id === 'open-ev') return self.EVENTS?.open(); if (b?.id === 'open-play') return self.PLAY?.menu(); if (b?.id === 'open-walk') return self.MATCH?.open(); if (b) { big(false); self.WALK.onJump?.(); warp(C.PLACES[+b.dataset.i]); } };
  if (document.readyState === 'loading') await new Promise(k => document.addEventListener('DOMContentLoaded', k, {once: true})); // あとの部品がそろう前に動き出すと、止まってしまう
  place(self.WALK.START); $('load').hidden = true; $('load').style.display = 'none'; requestAnimationFrame(frame); setTimeout(() => self.PEOPLE?.load(), 60);
}
start().catch(e => { $('load').textContent = '読み込めませんでした：' + e.message; console.error(e); });
self.WALK = {fine: v => { fineOn = v; mirSize(); }, START: {x: -4, z: 47, yaw: 35}, cam, setNight, setLevel, get level() { return level; }, get shops() { return SHOPS; }, get night() { return night; }, P, place, warp, big, turn: y => { tYaw = P.yaw + ((y - P.yaw) % 360 + 540) % 360 - 180; }, tilt: p => { tPitch = p; }, get tYaw() { return tYaw; }, get D() { return D; }, get C() { return C; }, renderer, setYaw: (y, p = 4) => { P.yaw = tYaw = y; P.pitch = tPitch = p; }};
}
