/* audio.js — 音はすべてその場で合成する。最初は消音 */
{
  let ctx, bus, mus, fx, echo, timer, amb = {}, mode = 'dusk', spirit = 0, step = 0, next = 0, noise;
  const hz = (m) => 440 * 2 ** ((m - 69) / 12);
  const CH = [[53, 60, 64, 67], [55, 59, 62, 69], [52, 59, 62, 67], [57, 60, 64, 71], [50, 57, 60, 65], [55, 60, 62, 65]], SC = [72, 74, 76, 79, 81, 84, 86];
  const DARK = [[45, 52, 58, 64], [46, 53, 57, 65], [44, 51, 59, 63]];
  const env = (g, t, a, pk, d) => { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(pk, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
  const tone = (f, t, a, d, v, type = 'sine', out = mus, det = 0) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f; o.detune.value = det; env(g, t, a, v, d); o.connect(g); g.connect(out); o.start(t); o.stop(t + a + d + .1); return o; };
  const bell = (m, t, v = .1, out = mus) => { tone(hz(m), t, .004, 2.2, v, 'sine', out); tone(hz(m) * 2.01, t, .003, .9, v * .35, 'sine', out); tone(hz(m) * 5.4, t, .002, .16, v * .16, 'sine', out); };
  const hiss = (t, d, f, q, v, out = fx) => { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; s.loop = true; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; env(g, t, .008, v, d); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + d + .1); };
  const start = () => {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false; ctx = new AC(); bus = ctx.createDynamicsCompressor(); bus.connect(ctx.destination); mus = ctx.createGain(); fx = ctx.createGain(); mus.connect(bus); fx.connect(bus);
    echo = ctx.createDelay(2); echo.delayTime.value = .46; const fb = ctx.createGain(), wet = ctx.createGain(), lp = ctx.createBiquadFilter(); fb.gain.value = .42; wet.gain.value = .3; lp.frequency.value = 2200; mus.connect(echo); fx.connect(echo); echo.connect(lp); lp.connect(fb); fb.connect(echo); lp.connect(wet); wet.connect(bus);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; s.loop = true; f.type = 'lowpass'; f.frequency.value = 260; g.gain.value = .05; s.connect(f); f.connect(g); g.connect(fx); s.start(); amb = { f, g };
    next = ctx.currentTime + .2; timer = setInterval(sched, 220); return true;
  };
  const sched = () => {
    while (next < ctx.currentTime + .7) { const t = next, bar = Math.floor(step / 16), i = step % 16, ch = spirit ? DARK[bar % 3] : CH[bar % CH.length], len = .42;
      if (i === 0) for (const n of ch) for (const d of [-7, 6]) tone(hz(n), t, 2.2, 6, spirit ? .024 : .02, spirit ? 'sawtooth' : 'triangle', mus, spirit ? d * 3 : d);
      if (spirit) { if (i % 8 === 0) tone(hz(33), t, .02, 1.6, .16); if (Math.random() < .2) tone(hz(SC[step * 5 % 7] - 1), t, .5, 1.3, .02, 'sine', mus, 40); }
      else { const M = [0, 3, 6, 10, 12]; if (M.includes(i) && Math.random() < .7) bell(i === 0 ? ch[3] + 12 : SC[(bar * 3 + i * 5 + (Math.random() < .3 ? 1 : 0)) % 7], t + Math.random() * .02, .055); }
      if (!spirit && mode === 'dusk' && i === 8 && bar % 2 === 0) for (let k = 0; k < 9; k++) tone(3100 - k * 45, t + k * .13, .03, .07, .007 * Math.sin((k + 1) / 10 * 3.1), 'triangle', fx); // ひぐらし
      if (!spirit && mode === 'rain' && Math.random() < .5) tone(900 + Math.random() * 1500, t + Math.random() * .4, .002, .1, .02, 'sine', fx);
      next += len; step++; }
  };
  const A = V.audio = {
    on: false, vm: .7, vs: .8,
    set(on) { this.on = on; if (on && !ctx && !start()) { this.on = false; return; } if (!ctx) return; if (on) { ctx.resume(); next = Math.max(next, ctx.currentTime + .1); } else ctx.suspend(); this.vol(); },
    vol() { if (ctx) { mus.gain.value = this.vm; fx.gain.value = this.vs; } },
    time(m) { mode = m; }, spirit(v) { spirit = v; if (ctx) amb.f.frequency.setTargetAtTime(v ? 110 : 260, ctx.currentTime, .8); },
    play(k) { if (!this.on || !ctx) return; const t = ctx.currentTime + .01, r = Math.random;
      ({ bell: () => { for (const d of [0, .16, .3]) { tone(3520, t + d, .003, .5, .05, 'sine', fx); tone(4710, t + d, .003, .3, .025, 'sine', fx); } }, step: () => hiss(t, .05, 700 + r() * 500, 1.4, .05), wet: () => hiss(t, .09, 1500 + r() * 700, 1.2, .05), tap: () => tone(620, t, .004, .07, .05, 'sine', fx), get: () => [76, 79, 84, 88].forEach((m, i) => bell(m, t + i * .09, .1, fx)), card: () => [72, 76, 79, 83, 86].forEach((m, i) => bell(m, t + i * .13, .1, fx)), bark: () => { for (const q of [0, .17]) { const o = tone(520, t + q, .008, .09, .13, 'triangle', fx); o.frequency.exponentialRampToValueAtTime(260, t + q + .09); } }, growl: () => { for (let i = 0; i < 9; i++) tone(88 + r() * 12, t + i * .07, .01, .06, .1, 'sawtooth', fx); }, dive: () => { const o = tone(420, t, .1, 2, .12, 'sine', fx); o.frequency.exponentialRampToValueAtTime(60, t + 1.9); hiss(t, 1.8, 300, .6, .1); }, rise: () => { [60, 64, 67, 72, 76, 79].forEach((m, i) => bell(m, t + i * .16, .1, fx)); }, untie: () => { hiss(t, .22, 2600, 1, .08); bell(83, t, .08, fx); }, good: () => { bell(79, t, .11, fx); bell(86, t + .1, .11, fx); }, wave: () => { tone(70, t, .3, 1.1, .2, 'sine', fx); hiss(t, 1.1, 420, .8, .12); }, hurt: () => tone(110, t, .01, .5, .2, 'triangle', fx), ring: () => { for (let k = 0; k < 2; k++) for (let i = 0; i < 10; i++) tone(i % 2 ? 1320 : 1060, t + k * .7 + i * .04, .004, .05, .05, 'sine', fx); }, tape: () => hiss(t, 2.4, 3200, .5, .025), boom: () => { tone(62, t, .01, .7, .16, 'sine', fx); hiss(t + .05, .8, 1200, .4, .04); } }[k] || (() => {}))(); },
  };
  document.addEventListener('visibilitychange', () => { if (ctx && A.on) document.hidden ? ctx.suspend() : ctx.resume(); });
}
