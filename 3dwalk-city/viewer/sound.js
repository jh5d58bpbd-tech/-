// 音：BGMと街の音。録音や外の素材は使わず、すべてこの場で合成する（人の声の録音も、聞き取れる言葉も無い）
// 最初は必ず消音。音量だけを端末に覚える
{
const $ = id => document.getElementById(id), W = self.WALK, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), pickR = l => l[Math.floor(Math.random() * l.length)];
// ---- 店ごとのにぎわい。[昼, 夜, 音の種類]
const KIND = [[/駐車場|倉庫|事務所|住居|貸ビル/, 0, 0, ''], [/ライブ|クラブ|カラオケ/, .1, 1, 'beat'], [/バー$|ラウンジ|スナック/, .02, .5, 'soft'], [/お好み|鉄板|焼|餃子/, .45, .95, 'grill'], [/喫茶|カフェ|弁当|たこ/, .5, .15, 'cup'], [/居酒屋|酒場|立呑|ビア|ワイン|もつ|海鮮|沖縄|飲食ビル/, .1, 1, 'cup'], [/コンビニ|雑貨|金券|案内|ホテル/, .25, .15, ''], [/./, .4, .75, 'cup']];
let shops = null; const getShops = () => shops ??= (W.shops?.shops || []).filter(s => !s.z).map(s => { const k = KIND.find(q => q[0].test(s.g)); return {id: s.id, x: (s.p[0] + s.p[2]) / 2 + s.m[0], z: (s.p[1] + s.p[3]) / 2 + s.m[1], day: k[1], night: k[2], kind: k[3]}; }).filter(s => s.day + s.night);
// 近くのライブ：その場所の音を主役にして、BGMを下げる
function stage(near, x, z) { const l = self.LIVE?.near?.(x, z), v = l ? Math.exp(-l.d * l.d / 420) : 0, o = near.find(o => o.s.kind === 'beat' && !(self.CLUB?.near && o.s.id === 'FR257')); return {duck: 1 - .8 * v, live2: v > .03 ? {s: l, d: l.d, v, kind: l.kind} : null, beat: v > .03 && l.kind !== 0 && l.kind < 4 ? {s: l, d: l.d, v} : o || null}; }
// 場所から、それぞれの音の大きさ（0〜1）を決める
function mix(x, z, night) {
  const C = W.C, near = getShops().map(s => { const d = Math.hypot(s.x - x, s.z - z); return {s, d, v: (night ? s.night : s.day) * Math.exp(-d * d / 160)}; }).filter(o => o.v > .02).sort((a, b) => b.v - a.v);
  const live = 1 - Math.exp(-near.reduce((a, o) => a + o.v, 0) * .55), park = !!C.inArea(x, z), rd = f => { const q = C.near(x, z, f, 70); return q ? q.d : 99; };
  const big = Math.exp(-Math.max(0, rd(r => r.c === 'secondary') - 8) / 22), mid = Math.exp(-Math.max(0, rd(r => r.c === 'tertiary') - 6) / 14), arc = rd(r => r.ped) < 7, bar = rd(r => /流川|薬研/.test(r.n || '')) < 9, soft = park ? .3 : 1;
  return {live, park, near: near.slice(0, 2), zone: park ? '公園・広場' : live > .45 ? '店の前' : arc ? 'アーケード' : big > .5 ? '大通り' : bar || mid > .5 ? '通り' : '路地',
    crowd: clamp((night ? .05 + .7 * live + (bar ? .14 : 0) + (arc ? .3 : 0) + .1 * mid : .06 + .4 * live + (arc ? .6 : 0) + .24 * mid + (bar ? .06 : 0)) * soft), car: clamp((.1 + .9 * big + .5 * mid) * (park ? .55 : 1) * (night ? .75 : 1)), wind: (night ? .2 : .32) + (park ? .4 : 0), rain: W.sky?.after ? park ? .6 : .4 : 0, pour: W.sky?.rain ? arc && W.sky.indoors ? .35 : 1 : 0, bird: !night && park && !W.sky?.rain ? 1 : 0,
    grill: clamp(near.filter(o => o.s.kind === 'grill').reduce((a, o) => a + o.v, 0)), cup: clamp(near.filter(o => o.s.kind === 'cup' || o.s.kind === 'grill').reduce((a, o) => a + o.v, 0)), ...stage(near, x, z)};
}
// ---- 言葉にならないざわめき：ピンクノイズを人の声の帯域に絞り、ゆっくりした波でゆらす。ときどき、声の高さと口の形だけのうねりを混ぜる
function murmur(sr, sec = 13) {
  const N = Math.floor(sr * sec), F = Math.floor(sr * .8), M = N + F, a = new Float32Array(M), TAU = Math.PI * 2, reso = (f, bw) => { const r = Math.exp(-Math.PI * bw / sr), p = 2 * r * Math.cos(TAU * f / sr), q = -r * r, g = 1 - r; let u = 0, v = 0; return x => { const y = p * u + q * v + g * x; v = u; u = y; return y; }; };
  for (const [f, bw, g] of [[330, 260, 1], [620, 380, 1.1], [1250, 700, 1.3], [2300, 1000, 1.1]]) { const R = reso(f, bw), w = [.23, .41, .9, 1.7, 3.1, 4.3].map(h => [h * (.8 + Math.random() * .4) * TAU / sr, Math.random() * 6.3]); let b0 = 0, b1 = 0, b2 = 0, e = 1;
    for (let i = 0; i < M; i++) { const n = Math.random() * 2 - 1; b0 = .99765 * b0 + n * .099; b1 = .963 * b1 + n * .2965; b2 = .57 * b2 + n * 1.0527; if (i % 64 === 0) { let m = 0; for (const [h, p] of w) m += Math.sin(i * h + p); e = Math.max(.12, .62 + m * .16); } a[i] += R(b0 + b1 + b2 + n * .18) * e * g; } }
  const VOW = [[700, 1150], [330, 1900], [380, 1250], [500, 1700], [480, 880]]; // 誰かが話している気配（音程のうねりだけ。順番はでたらめで、子音は無い）
  for (let n = 0; n < sec * 2.2; n++) { const t0 = Math.floor(Math.random() * M), len = Math.floor(sr * (.35 + Math.random() * .8)), base = Math.random() < .5 ? 100 + Math.random() * 45 : 175 + Math.random() * 60, A_ = VOW[Math.floor(Math.random() * 5)], B_ = VOW[Math.floor(Math.random() * 5)], amp = .5 + Math.random() * .9; let ph = 0, R1, R2;
    for (let i = 0; i < len && t0 + i < M; i++) { const t = i / len; if (i % 256 === 0) { const q = (A_[0] + (B_[0] - A_[0]) * t), r = (A_[1] + (B_[1] - A_[1]) * t); if (!i) { R1 = [q, 0, 0]; R2 = [r, 0, 0]; } R1[0] = q; R2[0] = r; for (const [o, bw] of [[R1, 130], [R2, 180]]) { const c = Math.exp(-Math.PI * bw / sr); o[3] = 2 * c * Math.cos(TAU * o[0] / sr); o[4] = -c * c; o[5] = 1 - c; } }
      ph += base * (1 + .12 * Math.sin(t * 5 + n) - .15 * t) / sr; const x = 1 - 2 * (ph % 1); let y = 0; for (const [o, g] of [[R1, 1], [R2, .8]]) { const v = o[3] * o[1] + o[4] * o[2] + o[5] * x; o[2] = o[1]; o[1] = v; y += v * g; } a[t0 + i] += y * amp * Math.sin(Math.PI * t) ** 1.5 * (.7 + .3 * Math.sin(t * len / sr * 26)); } }
  const o = a.slice(0, N); for (let i = 0; i < F; i++) { const t = i / F; o[i] = a[i] * Math.sqrt(t) + a[N + i] * Math.sqrt(1 - t); } let u = 0, w = 0; for (let i = 0; i < N; i++) { const v = o[i]; w = .955 * (w + v - u); u = v; o[i] = w; } let s = 0; for (const v of o) s += v * v; const k = .13 / Math.sqrt(s / N); for (let i = 0; i < N; i++) o[i] *= k; return o; // 切れ目なくつなぎ、大きさをそろえる
}
// ---- BGM（このページのための自作。既存の曲は使わない）
// 夜：ハ短調。暗い和音のパッドに、半音でにじり寄る艶っぽい旋律。旋律は8小節歌って、8小節休む。昼：明るい和音に、ぽつりと単音
const hz = m => 440 * 2 ** ((m - 69) / 12), SONG = {
  night: {bpm: 63, ch: [[36, 55, 59, 62, 63], [44, 55, 60, 62, 63], [38, 53, 56, 60, 65], [43, 53, 56, 59, 63], [36, 55, 58, 62, 63], [41, 56, 60, 63, 67], [37, 53, 56, 60, 65], [43, 53, 59, 61, 63]],
    mel: [[[.5, 67, 1], [1.5, 68, .5], [2, 67, .5], [2.5, 63, 1.5]], [[1, 62, .5], [1.5, 63, .5], [2, 72, 2]], [[.5, 71, .5], [1, 72, .5], [1.5, 68, 1.4], [3, 65, 1]], [[0, 67, .5], [.5, 68, .5], [1, 71, 2.6]], [[.5, 74, 1], [1.5, 75, .5], [2, 72, 2]], [[.5, 70, .5], [1, 68, 1.4], [2.5, 67, .5], [3, 65, 1]], [[.5, 68, .5], [1, 72, 1.8], [3, 73, .5], [3.5, 72, .5]], [[0, 71, 3]]]},
  day: {bpm: 60, ch: [[39, 55, 58, 62, 65], [36, 55, 58, 62, 63], [41, 56, 60, 63, 67], [46, 56, 60, 62, 67], [44, 55, 60, 63, 67], [43, 53, 58, 62, 65], [41, 56, 60, 63, 65], [46, 56, 60, 63, 65]], mel: null}};
function engine(A, dest) {
  const G = (v, to) => { const g = A.createGain(); g.gain.value = v; g.connect(to); return g; }, lim = A.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 8; lim.attack.value = .004; lim.release.value = .2; const out = G(0, lim), post = G(.8, dest); lim.connect(post);
  const bgm = G(1, out), amb = G(1, out), song = G(1, bgm), sr = A.sampleRate, now = () => A.currentTime, set = (p, v, tc = 1.3) => p.setTargetAtTime(v, now(), tc);
  const buf = (n, f, ch = 1) => { const b = A.createBuffer(ch, n, sr); for (let c = 0; c < ch; c++) f(b.getChannelData(c)); return b; };
  const ir = buf(Math.floor(sr * 1.7), d => { let l = 0; for (let i = 0; i < d.length; i++) { const t = i / d.length; l += ((Math.random() * 2 - 1) - l) * (.55 - .4 * t); d[i] = l * (1 - t) ** 3.2; } }, 2), room = A.createConvolver(); room.buffer = ir; const wetB = G(.32, bgm), wetA = G(.22, amb), room2 = A.createConvolver(); room2.buffer = ir; room.connect(wetB); room2.connect(wetA);
  const pan = to => { if (!A.createStereoPanner) return {node: to, set() {}}; const p = A.createStereoPanner(); p.connect(to); return {node: p, set: v => set(p.pan, v, .15)}; };
  const noise = buf(sr * 5, d => { let b = 0; for (let i = 0; i < d.length; i++) { b = (b + (Math.random() * 2 - 1) * .03) / 1.03; d[i] = b * 3; } const F = 6000; for (let i = 0; i < F; i++) d[i] = d[i] * i / F + d[d.length - F + i] * (1 - i / F); }), white = buf(sr * 2, d => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }), msr = 24000, mu = murmur(msr), crowdB = A.createBuffer(1, mu.length, msr); crowdB.getChannelData(0).set(mu);
  const loop = (b, rate, to, off = 0, end = 0) => { const s = A.createBufferSource(); s.buffer = b; s.loop = true; if (end) s.loopEnd = end; s.playbackRate.value = rate; s.connect(to); s.start(0, off); return s; }, filt = (type, f, q, to) => { const F = A.createBiquadFilter(); F.type = type; F.frequency.value = f; F.Q.value = q; F.connect(to); return F; };
  const bed = (b, type, f, q, rate) => { const g = G(0, amb); loop(b, rate, filt(type, f, q, g), 0, b === noise ? 5 - 6000 / sr : 0); return g; };
  const wind = bed(noise, 'lowpass', 480, .3, .8), car = bed(noise, 'lowpass', 140, .5, .55), rain = bed(white, 'highpass', 5200, .2, .7), pour = bed(white, 'bandpass', 2300, .35, .9), grill = bed(white, 'bandpass', 6200, .5, 1);
  // 遠くの人ごみ（左右に広がる）
  const crowd = G(0, amb), cl = filt('lowpass', 3000, .3, crowd); crowd.connect(room2); for (const [p, r, o] of [[-.7, .94, 1], [.7, 1.06, 6]]) { const q = pan(cl); q.set(p); loop(crowdB, r, q.node, o); }
  // いちばん近い3軒。店の方角から、戸ごしのにぎわいが聞こえる
  const slot = [0, 1].map(i => { const p = pan(amb), g = G(0, p.node), F = filt('lowpass', 900, .4, g); loop(crowdB, [1, .97, 1.04][i], F, i * 4 + 2); return {p, g, F}; });
  const bp = pan(amb), beat = G(0, bp.node), bf = filt('lowpass', 170, .8, beat);
  const tone = (t, f, len, v, to, type = 'sine', att = .004) => { const o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + att); g.gain.exponentialRampToValueAtTime(.0002, t + len); o.connect(g).connect(to); o.start(t); o.stop(t + len + .02); return o; };
  const hit = (t, f, len, v, to) => { const s = A.createBufferSource(), g = A.createGain(); s.buffer = white; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0002, t + len); s.connect(filt('highpass', f, .3, g)); g.connect(to); s.start(t, Math.random()); s.stop(t + len + .02); };
  // 電気ピアノ風の単音
  const ep = (t, m, len, v, to) => { const o = A.createOscillator(), md = A.createOscillator(), mg = A.createGain(), g = A.createGain(), f = hz(m); o.frequency.value = f; md.frequency.value = f; mg.gain.setValueAtTime(f * .8, t); mg.gain.exponentialRampToValueAtTime(f * .05, t + .7); md.connect(mg).connect(o.frequency); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0002, t + len); o.connect(g).connect(to); for (const q of [o, md]) { q.start(t); q.stop(t + len + .05); } };
  // 夜の旋律：低めの管楽器風。半音下からすべり込み、伸ばす音は遅れてゆれる
  const lead = (t, m, len, v, to) => { const o = A.createOscillator(), F = filt('lowpass', 500, 1.1, to), g = A.createGain(), l = A.createOscillator(), lg = A.createGain(), f = hz(m); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * .944, t); o.frequency.exponentialRampToValueAtTime(f, t + .13); l.frequency.value = 4.9; lg.gain.setValueAtTime(0, t); lg.gain.setValueAtTime(0, t + .28); lg.gain.linearRampToValueAtTime(f * .009, t + .8); l.connect(lg).connect(o.frequency);
    F.frequency.setValueAtTime(420, t); F.frequency.linearRampToValueAtTime(1350, t + .16); F.frequency.exponentialRampToValueAtTime(620, t + len + .2); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .09); g.gain.setTargetAtTime(v * .7, t + .15, .4); g.gain.setTargetAtTime(0, t + len * .92, .09); o.connect(g).connect(F); for (const q of [o, l]) { q.start(t); q.stop(t + len + .6); } };
  const bus = {night: G(0, song), day: G(0, song)}, padF = {night: filt('lowpass', 620, .4, bus.night), day: filt('lowpass', 1000, .4, bus.day)}; bus.night.connect(room); bus.day.connect(room);
  const st = {bar: 0, next: 0, mode: null, amb: 0};
  function bar(t, mode, n) { const s = SONG[mode], q = 60 / s.bpm, i = n % 8, sing = Math.floor(n / 8) % 2 === 0, [b, ...ch] = s.ch[i], to = bus[mode], len = q * 4;
    ch.forEach((m, k) => { const o = A.createOscillator(), g = A.createGain(); o.type = 'triangle'; o.frequency.value = hz(m); o.detune.value = k % 2 ? 5 : -5; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05, t + len * .35); g.gain.linearRampToValueAtTime(.036, t + len); g.gain.linearRampToValueAtTime(0, t + len * 1.4); o.connect(g).connect(padF[mode]); o.start(t); o.stop(t + len * 1.4 + .05); }); // 和音のパッド
    if (mode === 'night') { tone(t, hz(b), q * 2.2, .15, to, 'triangle', .03); tone(t + q * 2.66, hz(b + 7), q * 1.2, .08, to, 'triangle', .03); for (const x of [1, 3]) hit(t + x * q, 5600, .2, .012, to); if (sing) for (const [x, m, l] of s.mel[i]) lead(t + x * q, m, l * q, .1, to); else if (i % 2) ep(t + q * 1.66, pickR(ch) + 12, q * 3, .05, to); }
    else { tone(t, hz(b), q * 3.4, .1, to, 'triangle', .06); for (let k = 0, c = Math.random() < .7 ? 2 : 1; k < c; k++) ep(t + q * (.5 + Math.floor(Math.random() * 6) * .5), pickR(ch) + 12, q * 3, .06, to); } return len; }
  const E = {out, bgm, amb, lim, st,
    // t から until までに鳴らす音を予約する。yaw は店の方角（左右）を決める向き
    run(until, m, night, x = 0, z = 0, yaw = 0, music = true) { const t0 = now(), mode = night ? 'night' : 'day', dirs = o => { const a = Math.atan2(o.s.x - x, -(o.s.z - z)) - yaw * Math.PI / 180; return clamp(Math.sin(a) * Math.min(1, o.d / 3), -.85, .85); };
      if (music) { if (st.mode !== mode) { st.mode = mode; st.bar = 0; st.next = t0 + .15; for (const k in bus) set(bus[k].gain, k === mode ? 1 : 0, 1.3); } set(song.gain, m.duck, 1.2); if (st.next < t0) st.next = t0 + .1; while (st.next < until) st.next += bar(st.next, mode, st.bar++); } else st.next = 0;
      set(wind.gain, m.wind * .24); set(car.gain, m.car * .6); set(rain.gain, m.rain * .022 + (m.pour || 0) * .034); set(pour.gain, (m.pour || 0) * .05); set(grill.gain, m.grill * .035); set(crowd.gain, m.crowd * .8);
      slot.forEach((s, i) => { const o = m.near[i]; set(s.g.gain, o ? o.v * 1 : 0, .9); if (o) { s.p.set(dirs(o)); set(s.F.frequency, 500 + 1900 * Math.exp(-o.d / 6), .9); } }); set(beat.gain, m.beat ? m.beat.v * .9 : 0, .9); if (m.beat || m.live2) bp.set(dirs(m.live2 || m.beat));
      if (st.amb < t0) st.amb = t0; const span = until - st.amb; if (span > 0) { const some = (rate, f) => { let n = rate * span; n = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); for (let i = 0; i < n; i++) f(st.amb + Math.random() * span); };
        some(m.cup * .45, t => { const f = 2300 + Math.random() * 2200, p = pan(amb); if (m.near[0]) p.set(dirs(m.near[0])); tone(t, f, .16, .034, p.node); tone(t, f * 1.52, .1, .018, p.node); }); // 食器
        some(m.rain * 1.5, t => { const o = tone(t, 900 + Math.random() * 1400, .1, .02 * Math.random() + .004, amb); o.frequency.exponentialRampToValueAtTime(420, t + .08); }); // しずく
        some(m.bird * .35, t => { const p = pan(amb), f = 3000 + Math.random() * 1400; p.set(Math.random() * 1.6 - .8); for (let i = 0, n = 2 + Math.floor(Math.random() * 4); i < n; i++) { const o = tone(t + i * .13, f, .09, .045, p.node, 'sine', .015); o.frequency.exponentialRampToValueAtTime(f * (1.15 + Math.random() * .2), t + i * .13 + .07); } }); // 鳥
        some(m.car * .10, t => { const p = pan(amb), g = G(0, p.node), s = A.createBufferSource(), d = Math.random() < .5 ? 1 : -1; s.buffer = noise; s.playbackRate.value = .9; s.connect(filt('bandpass', 330, .5, g)); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(m.car * .5, t + 1.7); g.gain.linearRampToValueAtTime(0, t + 4); if (p.node.pan) { p.node.pan.setValueAtTime(-d * .8, t); p.node.pan.linearRampToValueAtTime(d * .8, t + 4); } s.start(t); s.stop(t + 4); }); // 通りすぎる車
        if (m.live2 && m.live2.kind === 0) for (let k = Math.ceil(st.amb / .32); k * .32 < until; k++) { const c = [[45, 57, 60, 64], [41, 57, 60, 65], [43, 55, 59, 62], [40, 55, 59, 64]][Math.floor(k / 8) % 4]; tone(k * .32, hz(c[[0, 1, 2, 3, 1, 2, 3, 2][k % 8]]), .9, .13 * m.live2.v, bp.node, 'triangle', .004); } // 弾き語り：つま弾く音だけ
        if (m.beat) for (let k = Math.ceil(st.amb / .5); k * .5 < until; k++) { const t = k * .5; const o = tone(t, 105, .22, .5, bf); o.frequency.exponentialRampToValueAtTime(48, t + .1); if (k % 4 !== 0) tone(t + .25, hz([33, 33, 36, 31][Math.floor(k / 4) % 4]), .2, .22, bf, 'triangle'); } st.amb = until; } }};
  return E;
}
// ---- 画面
const vol = {b: 45, a: 70}; try { Object.assign(vol, JSON.parse(localStorage.getItem('city-vol')) || {}); } catch (e) {} for (const k in vol) vol[k] = clamp(+vol[k] || 0, 0, 100);
let A = null, E = null, on = false; const curve = v => (v / 100) ** 2;
const level = () => { if (E) { E.bgm.gain.setTargetAtTime(curve(vol.b) * 4, A.currentTime, .08); E.amb.gain.setTargetAtTime(curve(vol.a) * (W.indoor ? .3 : 1.6), A.currentTime, .08); } };
const tick = () => { if (!on || !W.C || A.state !== 'running') return; const n = W.night; E.run(A.currentTime + 1.3, mix(W.P.x, W.P.z, n), n, W.P.x, W.P.z, W.P.yaw, vol.b > 0 && !W.quiet && !W.dj && !self.CLUB?.near); };
function show() { $('snd').setAttribute('aria-label', on ? '音を消す' : '音を出す'); $('snd').setAttribute('aria-pressed', on); $('v-b').value = vol.b; $('v-a').value = vol.a; $('sound').textContent = on ? '音を消す' : '音を出す'; $('sound').setAttribute('aria-pressed', on); }
function toggle() { on = !on; if (on) { const AC = self.AudioContext || self.webkitAudioContext; if (!AC) { on = false; return; } if (!A) { A = new AC({latencyHint: 'playback'}); E = engine(A, A.destination); level(); } A.resume().then(tick); } if (E) E.out.gain.setTargetAtTime(on ? 1 : 0, A.currentTime, on ? .5 : .06); if (!on && A) setTimeout(() => { if (!on) A.suspend(); }, 500); show(); }
$('snd').onclick = $('sound').onclick = toggle;
for (const [id, k] of [['v-b', 'b'], ['v-a', 'a']]) $(id).oninput = () => { vol[k] = +$(id).value; try { localStorage.setItem('city-vol', JSON.stringify(vol)); } catch (e) {} level(); };
setInterval(tick, 300); document.addEventListener('visibilitychange', () => { if (A) document.hidden ? A.suspend() : on && A.resume(); });
show(); self.SOUND = {mix, engine, murmur, get on() { return on; }, get ctx() { return A; }, vol, level};
}
