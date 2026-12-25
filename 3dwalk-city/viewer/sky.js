// 時間と天気。時間は広島の今の時刻（日の出・日の入りは日付から計算）、天気は3時間ごとのくじ引き。
// くじは日付と時刻から決まるので、同じ時に見ている人には同じ天気になる。実際の広島の天気ではない。
{
const $ = id => document.getElementById(id), W = self.WALK, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), DAY = 864e5, SLOT = 3 * 36e5, JST = 9 * 36e5;
const TIME = [['now', 'いまの時刻'], ['dusk', '夕方'], ['day', '昼'], ['night', '夜']], SKY = [['auto', 'おまかせ'], ['sun', '晴れ'], ['cloud', 'くもり'], ['rain', '雨'], ['after', '雨上がり']], NAME = Object.fromEntries(SKY), LOOK = {sun: [.08, 0, 0], cloud: [.85, 0, 0], rain: [1, 1, 1], after: [.55, 1, 0]}; // 雲、路面の濡れ、雨
// 太陽の高さ（度）
function height(ms) { const d = (ms - Date.UTC(2000, 0, 1, 12)) / DAY, R = Math.PI / 180, g = (357.529 + .98560028 * d) * R, l = (280.459 + .98564736 * d + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * R, e = 23.439 * R, ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)), dec = Math.asin(Math.sin(e) * Math.sin(l)), h = ((18.697374558 + 24.06570982441908 * d) * 15 + 132.463) * R - ra, a = 34.39 * R; return Math.asin(Math.sin(a) * Math.sin(dec) + Math.cos(a) * Math.cos(dec) * Math.cos(h)) / R; }
const lot = n => { n = Math.imul(n ^ n >>> 15, 0x2c1b3c6d); n = Math.imul(n ^ n >>> 12, 0x297a2d39); return ((n ^ n >>> 15) >>> 0) / 4294967296; }, draw = k => { const v = lot(k * 7 + 20261); return v < .46 ? 'sun' : v < .7 ? 'cloud' : 'rain'; };
function at(ms) { const t = ms + JST, k = Math.floor(t / SLOT), w = draw(k); return {h: height(ms), sky: w !== 'rain' && draw(k - 1) === 'rain' && t - k * SLOT < 80 * 6e4 ? 'after' : w, clock: new Date(t).toISOString().slice(11, 16)}; } // 雨のあと80分は雨上がり
let time = 'now', sky = 'auto', S = null, live = null, cover = 0, coverT = 0, mesh = null, u = null;
function update() { const a = at(Date.now()), h = time === 'now' ? a.h : {day: 50, dusk: 1, night: -40}[time], s = W.ura ? 'after' : sky === 'auto' ? a.sky : sky, n = !!W.ura || h < -4; S = {night: n, h, sky: s, warm: n ? 0 : clamp((15 - h) / 13), dim: n ? 0 : clamp((5 - h) / 9), clock: a.clock}; W.setNight(n);
  const part = n ? '夜' : h < 9 ? new Date(Date.now() + JST).getUTCHours() < 12 && time === 'now' ? '朝' : '夕方' : '昼'; $('open-sky').textContent = `${time === 'now' ? a.clock : part} ${NAME[s]}`; if (W.ura) $('open-sky').textContent = '裏側の夜'; $('sky-now').textContent = W.ura ? '妖の裏側は、いつも月の夜。おもてへ戻ると、いまの時刻と天気に戻ります。' : `いまの街：${part}・${NAME[s]}（広島は ${a.clock}）`;
  const one = (id, L, v, f) => $(id).replaceChildren(...L.map(([k, t]) => { const b = document.createElement('button'); b.textContent = t; b.setAttribute('aria-pressed', k === v); b.onclick = () => { f(k); update(); }; return b; })); one('sky-t', TIME, time, k => { time = k; }); one('sky-w', SKY, sky, k => { sky = k; }); $('m-day').setAttribute('aria-pressed', !n); $('m-night').setAttribute('aria-pressed', n); }
$('m-day').onclick = () => { time = 'day'; update(); }; $('m-night').onclick = () => { time = 'night'; update(); };
$('open-sky').onclick = () => { update(); $('d-sky').showModal(); }; for (const b of $('d-sky').querySelectorAll('[data-close]')) b.onclick = () => $('d-sky').close();

// ---- 雨の粒：目の前の24m四方だけに降らせ、歩くと一緒についてくる
function drops() { const n = innerWidth < 700 ? 800 : 1300, p = [], q = []; for (let i = 0; i < n; i++) { const b = [Math.random() * 24, Math.random() * 13, Math.random() * 24], s = .8 + Math.random() * .4; for (const c of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) { p.push(...b); q.push(...c, s); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('q', new THREE.Float32BufferAttribute(q, 3));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: {...u, open: {value: 0}}, vertexShader: 'attribute vec3 q; uniform vec3 eye; uniform float tm; varying vec3 P; varying float a; void main(){ vec3 p = position; p.xz = eye.xz + mod(p.xz - eye.xz + vec2(tm * .9, 0.), 24.) - 12.; p.y = mod(p.y - tm * 9. * q.z, 13.); vec3 v = p - eye; float d = length(v.xz); vec2 s = vec2(-v.z, v.x) / max(d, .01); p.xz += s * q.x * (.0022 + .0007 * d); p.y += q.y * .5; p.x -= q.y * .05; P = p; a = smoothstep(.7, 2., d) * (1. - smoothstep(8., 12., d)) * (1. - q.y * .7); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }', fragmentShader: GLSL + 'varying vec3 P; varying float a; uniform float open; void main(){ vec3 c = night < .5 ? vec3(.80,.85,.90) : vec3(.20,.22,.30) + spill(P.xz) * exp(-max(P.y - 3., 0.) / 5.) * 1.1; gl_FragColor = vec4(pow(c, vec3(.6)), a * open * (night < .5 ? .42 : .34)); }'}));
  m.frustumCulled = false; m.renderOrder = 4; W.C.scene.add(m); return m; }
const fr = W.frame; let first = true; W.frame = (dt, now, cam) => {
  fr?.(dt, now, cam); if (!S) return; u ??= W.C.uni; const L = LOOK[S.sky], k = first ? 1 : 1 - Math.exp(-dt * 1.2), go = (n, v) => { u[n].value += (v - u[n].value) * k; }; first = false;
  go('cloud', W.ura ? 0 : L[0]); go('wet', W.ura ? .85 : L[1]); go('rain', L[2]); go('warm', S.warm); go('dim', S.dim); u.tm.value = now / 1000 % 3600;
  if ((coverT -= dt) < 0) { coverT = .4; cover = roof(W.P.x, W.P.z) ? 1 : 0; }
  if (S.sky === 'rain' && !mesh) W.C.drops = mesh = drops(); if (mesh) { const o = mesh.material.uniforms.open; o.value += (u.rain.value * (1 - cover) - o.value) * Math.min(1, dt * 4); mesh.visible = o.value > .02; const c = mesh.geometry.attributes.position.count; mesh.geometry.setDrawRange(0, Math.floor(c / 6 * self.LITE.now.rain) * 6); }
};
const roof = (x, z) => { const q = W.C.near(x, z, r => r.cov, 9); return !!q && q.d < 6; }; // アーケードの下
W.sky = {at, roof, set(t, s) { time = t ?? time; sky = s ?? sky; update(); }, snap() { first = true; }, get now() { return S; }, get pick() { return [time, sky]; }, get rain() { return S?.sky === 'rain'; }, get after() { return S?.sky === 'after'; }, get sunny() { return S?.sky === 'sun' && !S.night; }, get indoors() { return !!cover; }};
update(); setInterval(update, 20000); addEventListener('visibilitychange', () => { if (!document.hidden) update(); });
}
