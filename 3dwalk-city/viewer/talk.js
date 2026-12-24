// 通行人との会話。せりふは talk.json から選ぶだけで、通信も費用もかからない。自由文は打てない
// 声は「音」を出している時だけ。端末に入っている日本語の読み上げを使い、外のサービスには送らない
{
const $ = id => document.getElementById(id), W = self.WALK, sheet = $('sheet'), pick = l => l[Math.floor(Math.random() * l.length)], v3 = new THREE.Vector3();
let T = null, who = null, onEnd = null, lastShop = '', used = new Map(); fetch('talk.json').then(r => r.ok ? r.json() : null).then(j => { T = j; }).catch(() => {});
const fits = t => /雨、上がった|雨上がり/.test(t) ? W.sky?.after : /ええ天気|いい天気/.test(t) ? W.sky?.sunny : true; // 天気に合わないせりふは言わない
const fresh = (k, L) => { const F = L.filter(fits); if (F.length) L = F; const s = used.get(k) || new Set(), c = L.filter(x => !s.has(x)); if (!c.length) s.clear(); const x = pick(c.length ? c : L); s.add(x); used.set(k, s); return x; }; // 同じせりふを続けない
// ---- 読み上げ
const TTS = self.speechSynthesis; function speak(t, pitch = 1) { if (!TTS || !self.SOUND?.on || document.hidden) return false; const v = TTS.getVoices().filter(v => /^ja/i.test(v.lang) && v.localService); if (!v.length) return false; TTS.cancel(); const u = new SpeechSynthesisUtterance(t); u.voice = v[Math.floor(pitch * 97) % v.length]; u.lang = 'ja-JP'; u.pitch = pitch; u.rate = 1.05; u.volume = Math.min(1, self.SOUND.vol.a / 80); TTS.speak(u); return true; }
TTS?.getVoices(); const hush = () => TTS?.cancel(); document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); }); for (const id of ['snd', 'sound']) $(id).addEventListener('click', () => { if (!self.SOUND?.on) hush(); });
// ---- 画面の下に出る札（会話と、地図で選んだ時に使う）
function show(title, text, opts, end) { if (end !== undefined) onEnd = end; $('sh-who').textContent = title; $('sh-say').textContent = text; $('sh-opt').replaceChildren(...opts.map(([t, fn, hot]) => { const b = document.createElement('button'); b.textContent = t; if (hot) b.className = 'hot'; b.onclick = fn; return b; })); sheet.hidden = false; }
function hide() { if (sheet.hidden) return; sheet.hidden = true; const f = onEnd; onEnd = null; f?.(); }
// ---- 会話
const cards = () => [...(W.shops?.cards || []), ...(self.BUB?.B || []).flatMap(b => b.L)], at = c => c.to || c.door, dist = p => Math.hypot(p[0] - W.P.x, p[1] - W.P.z), nm = c => c.permission === true && c.realName || c.name;
const title = () => `${who.tk.title}（コンピューター）`, line = (t, o) => { show(title(), t, o); speak(t, who.pitch); };
const menu = () => [['おすすめの店は？', shop], ['道を教えてや', road], ['この通りは？', street], ['最近どうなん？', chat], ['ほいじゃあね', bye]];
function shop() { const L = cards().filter(c => !/ビル$/.test(c.genre)).map(c => [dist(at(c)), c]).filter(([d, c]) => d < 170 && nm(c) !== lastShop).sort((a, b) => a[0] - b[0]).slice(0, 14); if (!L.length) return line(pick(T.noshop), menu()); const c = pick(L)[1]; lastShop = nm(c);
  line(pick(T.shop).replace('{name}', nm(c)).replace('{genre}', c.genre).replace('{note}', c.note), [['そこまで案内してや', () => { hide(); self.NAV?.card(c); }, true], ['くわしく見る', () => { hide(); self.SHOPS.open(c); }], ['ほかの店は？', shop], ['べつの話', () => line('なに？ 何でも聞きんさい。', menu())]]); }
function road() { const L = W.C.PLACES.map(p => [Math.hypot(p.x - W.P.x, p.z - W.P.z), p]).filter(q => q[0] > 30).sort((a, b) => a[0] - b[0]).slice(0, 3); line(pick(T.road), [...L.map(([d, p]) => [`${p.name}　約${Math.round(d / 10) * 10}m`, () => { hide(); self.NAV?.go({name: p.name, x: p.x, z: p.z}); }]), ['ほかの行き先', () => { hide(); self.NAV?.open(); }, true], ['べつの話', () => line('なに？ 何でも聞きんさい。', menu())]]); }
function street() { const n = W.C.nameAt(W.P.x, W.P.z), k = Object.keys(T.street).find(k => k && n.startsWith(k)) || ''; line(fresh('s' + k, T.street[k]), menu()); }
function chat() { const L = self.LIVE?.all.filter(o => o.p) || []; if (L.length && Math.random() < .5) { const o = pick(L); return line(T.live[0].replace('{place}', o.p.name).replace('{kind}', self.LIVE.KIND[o.l[1]]), menu()); } line(fresh(who.tk.title, who.tk.chat), menu()); }
function bye() { const w = who, t = pick(W.night ? T.bye : T.byeday); hide(); speak(t, w.pitch); w.wave = 2.5; mutter(w, t); }
const kind = o => { if (!T) return null; const L = T.types.filter(t => (o.k > 2 ? t.body === o.k : !t.body) && (t.when === 'any' || t.when === (W.night ? 'night' : 'day'))); if (!o.tk || !L.includes(o.tk)) o.tk = pick(L); return o.tk; };
function open(o) { if (!T || o.gone || !$('stopwalk').hidden || document.querySelector('dialog[open]')) return false; hide(); who = o; kind(o); o.pitch ??= .75 + Math.random() * .6; o.talk = true; $('pick').hidden = true; if (innerWidth < 700) W.tilt(-17); /* 札に隠れないよう、相手を画面の上へ */ onEnd = () => { o.talk = false; if (innerWidth < 700) W.tilt(4); hush(); who = null; };
  W.turn(Math.atan2(o.x - W.P.x, -(o.z - W.P.z)) * 180 / Math.PI); line(self.REP?.hello() || fresh('h' + o.tk.title, o.tk.hello), menu()); return true; }
// ---- すれちがう人のひとりごと（同時に2つまで。ビルの吹き出しが開いている時と、店や会話の画面では出さない）
const box = $('chat'), B = [0, 1].map(() => { const e = document.createElement('div'); box.append(e); return {e, o: null, t: 0}; }); let next = 4;
function mutter(o, t) { const b = B.find(b => !b.o) || B[0]; b.o = o; b.t = 3.4; b.e.textContent = t; b.w = b.e.offsetWidth; }
const fr = W.frame; W.frame = (dt, now, cam) => { fr?.(dt, now, cam); if (who && (who.gone || Math.hypot(who.x - W.P.x, who.z - W.P.z) > 16)) hide(); if (!sheet.hidden && !$('stopwalk').hidden) hide(); const busy = !sheet.hidden || document.querySelector('dialog[open]') || self.BUB?.cur;
  if ((next -= dt) < 0 && T) { next = 3 + Math.random() * 5; if (!busy && self.NPC) { const L = self.NPC.all.filter(o => { const dx = o.x - W.P.x, dz = o.z - W.P.z, d = Math.hypot(dx, dz), a = Math.abs(((Math.atan2(dx, -dz) * 180 / Math.PI - W.P.yaw) % 360 + 540) % 360 - 180); return d > 3 && d < 13 && a < 26 && !B.some(b => b.o === o); }); if (L.length) { const o = pick(L), own = o.k > 2 && Math.random() < .7 && T.types.find(t => t.body === o.k)?.mutter; mutter(o, own ? fresh('b' + o.k, own) : fresh('m' + W.night + !!W.sky?.rain, [...T.mutter[W.night ? 'night' : 'day'], ...(W.sky?.rain ? T.mutter.rain : [])])); } } }
  for (const b of B) { if (!b.o) continue; b.t -= dt; let ok = b.t > 0 && !b.o.gone && !busy; if (ok) { v3.set(b.o.x, 1.95 * b.o.h, b.o.z).project(cam); const x = (v3.x + 1) / 2 * innerWidth, y = (1 - v3.y) / 2 * innerHeight - 74; ok = v3.z < 1 && x > 8 && x + b.w < innerWidth - 8 && y > Math.max(200, self.NAV?.bottom || 0, self.GUIDE?.bottom || 0) && y < innerHeight - 270; b.e.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`; } b.e.style.opacity = ok ? Math.min(1, b.t * 3) : 0; if (b.t <= 0 || b.o.gone) b.o = null; } };
self.SHEET = {show, hide}; $('sh-x').onclick = () => hide(); self.TALK = {open, kind, speak, mutter, get who() { return who; }, get data() { return T; }};
}
