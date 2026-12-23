// 音：BGMと街の音。録音や外の素材は使わず、すべてこの場で合成する（人の声の録音も、聞き取れる言葉も無い）
// 最初は必ず消音。音量だけを端末に覚える
{
const $ = id => document.getElementById(id), W = self.WALK, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), pickR = l => l[Math.floor(Math.random() * l.length)];
// ---- 店ごとのにぎわい。[昼, 夜, 音の種類]
const KIND = [[/駐車場|倉庫|事務所|住居|貸ビル/, 0, 0, ''], [/ライブ|クラブ|カラオケ/, .1, 1, 'beat'], [/バー$|ラウンジ|スナック/, .02, .5, 'soft'], [/お好み|鉄板|焼|餃子/, .45, .95, 'grill'], [/喫茶|カフェ|弁当|たこ/, .5, .15, 'cup'], [/居酒屋|酒場|立呑|ビア|ワイン|もつ|海鮮|沖縄|飲食ビル/, .1, 1, 'cup'], [/コンビニ|雑貨|金券|案内|ホテル/, .25, .15, ''], [/./, .4, .75, 'cup']];
let shops = null; const getShops = () => shops ??= (W.shops?.shops || []).filter(s => !s.z).map(s => { const k = KIND.find(q => q[0].test(s.g)); return {x: (s.p[0] + s.p[2]) / 2 + s.m[0], z: (s.p[1] + s.p[3]) / 2 + s.m[1], day: k[1], night: k[2], kind: k[3]}; }).filter(s => s.day + s.night);
// 場所から、それぞれの音の大きさ（0〜1）を決める
function mix(x, z, night) {
  const C = W.C, near = getShops().map(s => { const d = Math.hypot(s.x - x, s.z - z); return {s, d, v: (night ? s.night : s.day) * Math.exp(-d * d / 160)}; }).filter(o => o.v > .02).sort((a, b) => b.v - a.v);
  const live = 1 - Math.exp(-near.reduce((a, o) => a + o.v, 0) * .55), park = !!C.inArea(x, z), rd = f => { const q = C.near(x, z, f, 70); return q ? q.d : 99; };
  const big = Math.exp(-Math.max(0, rd(r => r.c === 'secondary') - 8) / 22), mid = Math.exp(-Math.max(0, rd(r => r.c === 'tertiary') - 6) / 14), arc = rd(r => r.ped) < 7, bar = rd(r => /流川|薬研/.test(r.n || '')) < 9, soft = park ? .3 : 1;
  return {live, park, near: near.slice(0, 3), zone: park ? '公園・広場' : live > .45 ? '店の前' : arc ? 'アーケード' : big > .5 ? '大通り' : bar || mid > .5 ? '通り' : '路地',
    crowd: clamp((night ? .05 + .7 * live + (bar ? .14 : 0) + (arc ? .3 : 0) + .1 * mid : .06 + .4 * live + (arc ? .6 : 0) + .24 * mid + (bar ? .06 : 0)) * soft), car: clamp((.1 + .9 * big + .5 * mid) * (park ? .55 : 1) * (night ? .75 : 1)), wind: (night ? .2 : .32) + (park ? .4 : 0), rain: night ? park ? .6 : .4 : 0, bird: !night && park ? 1 : 0,
    grill: clamp(near.filter(o => o.s.kind === 'grill').reduce((a, o) => a + o.v, 0)), cup: clamp(near.filter(o => o.s.kind === 'cup' || o.s.kind === 'grill').reduce((a, o) => a + o.v, 0)), beat: near.find(o => o.s.kind === 'beat') || null};
}
// ---- 言葉にならないざわめき：10人分の「声の高さ」と「口の形」を、でたらめな順で重ねる
function murmur(sr, sec = 13) {
  const N = Math.floor(sr * sec), F = Math.floor(sr * .6), a = new Float32Array(N + F), VOW = [[780, 1250, 2600], [310, 2150, 2900], [360, 1350, 2400], [500, 1850, 2600], [480, 860, 2500]];
  for (let v = 0; v < 10; v++) { const base = v % 2 ? 105 + v * 6 : 178 + v * 9, sc = v % 2 ? 1 : 1.16, amp = .5 + Math.random() * .5; let i = -Math.floor(Math.random() * sr * 2), ph = 0, lp = 0, f = VOW[0].slice(), e = 0; const y = [[0, 0], [0, 0], [0, 0]];
    while (i < N + F) { const syl = 5 + Math.floor(Math.random() * 14), rise = 1 + Math.random() * .25; // ひと息ぶん
      for (let s = 0; s < syl && i < N + F; s++) { const len = Math.floor(sr * (.09 + Math.random() * .11)), V = pickR(VOW), hiss = Math.random() < .35 ? .5 : .08, p0 = base * rise * (1 - s / syl * .22) * (.94 + Math.random() * .13), loud = .6 + Math.random() * .4; let c = [];
        for (let n = 0; n < len && i < N + F; n++, i++) { if (n % 64 === 0) { c = f.map((q, k) => { f[k] += (V[k] * sc - f[k]) * .12; const bw = [90, 120, 190][k], r = Math.exp(-Math.PI * bw / sr); return [2 * r * Math.cos(2 * Math.PI * f[k] / sr), -r * r, (1 - r) * 2.2]; }); }
          const t = n / len, env = t < .22 ? .12 + t * 4 : 1 - (t - .22) * .35; e += (env * loud - e) * .004; ph += p0 / sr; if (ph >= 1) ph -= 1; const g = (ph < .6 ? Math.sin(ph / .6 * Math.PI) ** 2 : 0) - .3, nz = (Math.random() * 2 - 1) * (t < .2 ? hiss : .05); lp += (g - lp) * .5; const src = (g - lp * .6 + nz * .5) * e; let o = 0;
          for (let k = 0; k < 3; k++) { const q = y[k], w = c[k][0] * q[0] + c[k][1] * q[1] + c[k][2] * src; q[1] = q[0]; q[0] = w; o += w * [1, 1.5, 1.1][k]; } if (i >= 0) a[i] += o * amp; } }
      const gap = Math.floor(sr * (.3 + Math.random() * 1.6)); i += gap; e = 0; } }
  const o = a.slice(0, N); for (let i = 0; i < F; i++) { const t = i / F; o[i] = a[i] * Math.sqrt(t) + a[N + i] * Math.sqrt(1 - t); } let q = o[N - 1]; for (let i = 0; i < N; i++) { const v = o[i]; o[i] = v - .88 * q; q = v; } let s = 0; for (const v of o) s += v * v; const k = .16 / Math.sqrt(s / N); for (let i = 0; i < N; i++) o[i] *= k; return o; // 切れ目なくつなぎ、大きさをそろえる
}
// ---- BGM（このページのための自作）。夜：68拍のゆっくりしたジャズ、昼：88拍の軽い曲。8小節を、少しずつ変えながらくり返す
const hz = m => 440 * 2 ** ((m - 69) / 12), SONG = {
  night: {bpm: 68, swing: .62, ch: [[41, 56, 60, 63, 67], [46, 56, 60, 62, 67], [39, 55, 58, 62, 65], [36, 55, 58, 62, 63], [44, 55, 60, 63, 70], [43, 53, 59, 63, 69], [36, 55, 58, 62, 67], [36, 52, 58, 61, 67]],
    mel: [[[1, 79], [1.5, 80], [2, 79], [3, 75]], [[.5, 74], [2, 72]], [[1, 70], [1.5, 74], [2.5, 77]], [[0, 75], [2, 74]], [[1, 72], [1.5, 75], [2, 79], [3, 82]], [[.5, 80], [2, 77]], [[1, 75], [2.5, 74]], [[0, 70], [2, 67]]]},
  day: {bpm: 88, swing: .5, ch: [[41, 57, 60, 64, 67], [40, 55, 59, 62, 67], [38, 53, 57, 60, 64], [36, 52, 55, 59, 62], [41, 57, 60, 64, 67], [43, 53, 57, 59, 64], [36, 52, 55, 59, 62], [45, 55, 60, 64, 67]],
    mel: [[[0, 76], [1.5, 79], [2, 81]], [[.5, 79], [1.5, 74], [3, 76]], [[0, 72], [1.5, 76], [2.5, 77]], [[.5, 76], [2, 74]], [[0, 76], [1, 79], [2, 84]], [[.5, 83], [1.5, 79], [3, 77]], [[0, 76], [1.5, 74], [2.5, 71]], [[0, 72], [2, 67]]]}};
function engine(A, dest) {
  const G = (v, to) => { const g = A.createGain(); g.gain.value = v; g.connect(to); return g; }, lim = A.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 8; lim.attack.value = .004; lim.release.value = .2; const out = G(0, lim), post = G(.8, dest); lim.connect(post);
  const bgm = G(1, out), amb = G(1, out), song = G(1, bgm), sr = A.sampleRate, now = () => A.currentTime, set = (p, v, tc = .7) => p.setTargetAtTime(v, now(), tc);
  const buf = (n, f, ch = 1) => { const b = A.createBuffer(ch, n, sr); for (let c = 0; c < ch; c++) f(b.getChannelData(c)); return b; };
  const ir = buf(Math.floor(sr * 1.7), d => { let l = 0; for (let i = 0; i < d.length; i++) { const t = i / d.length; l += ((Math.random() * 2 - 1) - l) * (.55 - .4 * t); d[i] = l * (1 - t) ** 3.2; } }, 2), room = A.createConvolver(); room.buffer = ir; const wetB = G(.32, bgm), wetA = G(.22, amb), room2 = A.createConvolver(); room2.buffer = ir; room.connect(wetB); room2.connect(wetA);
  const pan = to => { if (!A.createStereoPanner) return {node: to, set() {}}; const p = A.createStereoPanner(); p.connect(to); return {node: p, set: v => set(p.pan, v, .15)}; };
  const noise = buf(sr * 5, d => { let b = 0; for (let i = 0; i < d.length; i++) { b = (b + (Math.random() * 2 - 1) * .03) / 1.03; d[i] = b * 3; } const F = 6000; for (let i = 0; i < F; i++) d[i] = d[i] * i / F + d[d.length - F + i] * (1 - i / F); }), white = buf(sr * 2, d => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }), msr = 24000, mu = murmur(msr), crowdB = A.createBuffer(1, mu.length, msr); crowdB.getChannelData(0).set(mu);
  const loop = (b, rate, to, off = 0, end = 0) => { const s = A.createBufferSource(); s.buffer = b; s.loop = true; if (end) s.loopEnd = end; s.playbackRate.value = rate; s.connect(to); s.start(0, off); return s; }, filt = (type, f, q, to) => { const F = A.createBiquadFilter(); F.type = type; F.frequency.value = f; F.Q.value = q; F.connect(to); return F; };
  const bed = (b, type, f, q, rate) => { const g = G(0, amb); loop(b, rate, filt(type, f, q, g), 0, b === noise ? 5 - 6000 / sr : 0); return g; };
  const wind = bed(noise, 'lowpass', 480, .3, .8), car = bed(noise, 'lowpass', 140, .5, .55), rain = bed(white, 'highpass', 5200, .2, .7), grill = bed(white, 'bandpass', 6200, .5, 1);
  // 遠くの人ごみ（左右に広がる）
  const crowd = G(0, amb), cl = filt('lowpass', 3000, .3, crowd); crowd.connect(room2); for (const [p, r, o] of [[-.7, .94, 1], [.7, 1.06, 6]]) { const q = pan(cl); q.set(p); loop(crowdB, r, q.node, o); }
  // いちばん近い3軒。店の方角から、戸ごしのにぎわいが聞こえる
  const slot = [0, 1, 2].map(i => { const p = pan(amb), g = G(0, p.node), F = filt('lowpass', 900, .4, g); loop(crowdB, [1, .97, 1.04][i], F, i * 4 + 2); return {p, g, F}; });
  const bp = pan(amb), beat = G(0, bp.node), bf = filt('lowpass', 170, .8, beat);
  const tone = (t, f, len, v, to, type = 'sine', att = .004) => { const o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + att); g.gain.exponentialRampToValueAtTime(.0002, t + len); o.connect(g).connect(to); o.start(t); o.stop(t + len + .02); return o; };
  const hit = (t, f, len, v, to) => { const s = A.createBufferSource(), g = A.createGain(); s.buffer = white; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0002, t + len); s.connect(filt('highpass', f, .3, g)); g.connect(to); s.start(t, Math.random()); s.stop(t + len + .02); };
  // 電気ピアノ風：ゆらぎの少ない正弦波に、短い金属音を足す
  const ep = (t, m, len, v, to) => { const o = A.createOscillator(), md = A.createOscillator(), mg = A.createGain(), g = A.createGain(), f = hz(m); o.frequency.value = f; md.frequency.value = f; mg.gain.setValueAtTime(f * 1.1 * Math.min(1, v * 14), t); mg.gain.exponentialRampToValueAtTime(f * .06, t + .7); md.connect(mg).connect(o.frequency); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(v * .3, t + len * .6); g.gain.exponentialRampToValueAtTime(.0002, t + len + .25); o.connect(g).connect(to); for (const q of [o, md]) { q.start(t); q.stop(t + len + .3); } tone(t, f * 4.01, .12, v * .12, to); };
  const st = {bar: 0, next: 0, mode: null, amb: 0};
  function bar(t, mode, n) { const s = SONG[mode], q = 60 / s.bpm, i = n % 8, rnd = Math.floor(n / 8), [b, ...ch] = s.ch[i], bus = G(1, song), at = x => t + (Math.floor(x) + (x % 1 ? s.swing : 0)) * q; bus.connect(room);
    if (mode === 'night') { ch.forEach((m, k) => ep(t + k * .018, m, q * 2.6, .062, bus)); if (n % 2) ch.slice(1).forEach(m => ep(at(2.5), m, q * 1.1, .036, bus)); tone(t, hz(b), q * 1.9, .2, bus, 'triangle', .02); tone(at(2), hz(b + (i % 2 ? 7 : 12) - (b > 43 ? 12 : 0)), q * 1.6, .14, bus, 'triangle', .02); for (const x of [1, 3]) hit(at(x), 5200, .16, .026, bus); for (const x of [0, 1.5, 2, 3.5]) hit(at(x), 8200, .05, .012, bus); }
    else { [0, 1, 2, 3, 2, 1, 3, 2].forEach((k, j) => ep(t + j * q / 2, ch[k] + (j > 3 ? 12 : 0), q * .8, j % 4 ? .034 : .052, bus)); ch.forEach(m => tone(t, hz(m), q * 4, .014, bus, 'triangle', .5)); tone(t, hz(b), q * 1.6, .17, bus, 'triangle', .015); tone(at(2.5), hz(b + 12 - (b > 42 ? 12 : 0)), q * 1.1, .1, bus, 'triangle', .015); for (let x = .5; x < 4; x++) hit(t + x * q, 8500, .05, .014, bus); }
    if (rnd % 3 !== 1 || i > 3) for (const [x, m] of s.mel[i]) if (rnd === 0 || Math.random() < .82) { const v = m + (rnd % 4 === 3 ? -12 : 0), tt = at(x); ep(tt, v, q * 1.5, mode === 'night' ? .07 : .058, bus); } return q * 4; }
  const E = {out, bgm, amb, lim, st,
    // t から until までに鳴らす音を予約する。yaw は店の方角（左右）を決める向き
    run(until, m, night, x = 0, z = 0, yaw = 0, music = true) { const t0 = now(), mode = night ? 'night' : 'day', dirs = o => { const a = Math.atan2(o.s.x - x, -(o.s.z - z)) - yaw * Math.PI / 180; return clamp(Math.sin(a) * Math.min(1, o.d / 3), -.85, .85); };
      if (music) { if (st.mode !== mode) { const first = st.mode === null; st.mode = mode; st.bar = 0; if (!first) { song.gain.cancelScheduledValues(t0); song.gain.setTargetAtTime(0, t0, .35); song.gain.setTargetAtTime(1, t0 + 1.9, .05); } st.next = t0 + (first ? .15 : 2); } if (st.next < t0) st.next = t0 + .1; while (st.next < until) st.next += bar(st.next, mode, st.bar++); } else st.next = 0;
      set(wind.gain, m.wind * .24); set(car.gain, m.car * .6); set(rain.gain, m.rain * .022); set(grill.gain, m.grill * .035); set(crowd.gain, m.crowd * .55);
      slot.forEach((s, i) => { const o = m.near[i]; set(s.g.gain, o ? o.v * .75 : 0, .4); if (o) { s.p.set(dirs(o)); set(s.F.frequency, 500 + 1900 * Math.exp(-o.d / 6), .4); } }); set(beat.gain, m.beat ? m.beat.v * .9 : 0, .4); if (m.beat) bp.set(dirs(m.beat));
      if (st.amb < t0) st.amb = t0; const span = until - st.amb; if (span > 0) { const some = (rate, f) => { let n = rate * span; n = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); for (let i = 0; i < n; i++) f(st.amb + Math.random() * span); };
        some(m.cup * 1.6, t => { const f = 2300 + Math.random() * 2200, p = pan(amb); if (m.near[0]) p.set(dirs(m.near[0])); tone(t, f, .16, .034, p.node); tone(t, f * 1.52, .1, .018, p.node); }); // 食器
        some(m.rain * 2.2, t => { const o = tone(t, 900 + Math.random() * 1400, .1, .02 * Math.random() + .004, amb); o.frequency.exponentialRampToValueAtTime(420, t + .08); }); // しずく
        some(m.bird * .55, t => { const p = pan(amb), f = 3000 + Math.random() * 1400; p.set(Math.random() * 1.6 - .8); for (let i = 0, n = 2 + Math.floor(Math.random() * 4); i < n; i++) { const o = tone(t + i * .13, f, .09, .045, p.node, 'sine', .015); o.frequency.exponentialRampToValueAtTime(f * (1.15 + Math.random() * .2), t + i * .13 + .07); } }); // 鳥
        some(m.car * .10, t => { const p = pan(amb), g = G(0, p.node), s = A.createBufferSource(), d = Math.random() < .5 ? 1 : -1; s.buffer = noise; s.playbackRate.value = .9; s.connect(filt('bandpass', 330, .5, g)); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(m.car * .5, t + 1.7); g.gain.linearRampToValueAtTime(0, t + 4); if (p.node.pan) { p.node.pan.setValueAtTime(-d * .8, t); p.node.pan.linearRampToValueAtTime(d * .8, t + 4); } s.start(t); s.stop(t + 4); }); // 通りすぎる車
        if (m.beat) for (let k = Math.ceil(st.amb / .5); k * .5 < until; k++) { const t = k * .5; const o = tone(t, 105, .22, .5, bf); o.frequency.exponentialRampToValueAtTime(48, t + .1); if (k % 4 !== 0) tone(t + .25, hz([33, 33, 36, 31][Math.floor(k / 4) % 4]), .2, .22, bf, 'triangle'); } st.amb = until; } }};
  return E;
}
// ---- 画面
const vol = {b: 45, a: 70}; try { Object.assign(vol, JSON.parse(localStorage.getItem('city-vol')) || {}); } catch (e) {} for (const k in vol) vol[k] = clamp(+vol[k] || 0, 0, 100);
let A = null, E = null, on = false; const curve = v => (v / 100) ** 2;
const level = () => { if (E) { E.bgm.gain.setTargetAtTime(curve(vol.b) * 7, A.currentTime, .08); E.amb.gain.setTargetAtTime(curve(vol.a) * 1.6, A.currentTime, .08); } };
const tick = () => { if (!on || !W.C || A.state !== 'running') return; const n = W.night; E.run(A.currentTime + 1.3, mix(W.P.x, W.P.z, n), n, W.P.x, W.P.z, W.P.yaw, vol.b > 0); };
function show() { $('snd').textContent = on ? '音を消す' : '音を出す'; $('snd').setAttribute('aria-pressed', on); $('v-b').value = vol.b; $('v-a').value = vol.a; $('sound').textContent = on ? '音を消す' : '音を出す'; $('sound').setAttribute('aria-pressed', on); }
function toggle() { on = !on; if (on) { const AC = self.AudioContext || self.webkitAudioContext; if (!AC) { on = false; return; } if (!A) { A = new AC({latencyHint: 'playback'}); E = engine(A, A.destination); level(); } A.resume().then(tick); } if (E) E.out.gain.setTargetAtTime(on ? 1 : 0, A.currentTime, on ? .5 : .06); if (!on && A) setTimeout(() => { if (!on) A.suspend(); }, 500); show(); }
$('snd').onclick = $('sound').onclick = toggle;
for (const [id, k] of [['v-b', 'b'], ['v-a', 'a']]) $(id).oninput = () => { vol[k] = +$(id).value; try { localStorage.setItem('city-vol', JSON.stringify(vol)); } catch (e) {} level(); };
setInterval(tick, 300); document.addEventListener('visibilitychange', () => { if (A) document.hidden ? A.suspend() : on && A.resume(); });
show(); self.SOUND = {mix, engine, murmur, get on() { return on; }, get ctx() { return A; }, vol};
}
