/** 音はすべてその場で合成する。太鼓・弦・鈴・低い電子音 */
export class Sound {
  on = true; heat = 0; bright = 0; music = 0.7; se = 0.8; private bed!: GainNode; private fxo!: GainNode; private c: AudioContext | null = null; private out!: GainNode; private verb!: ConvolverNode; private mus!: GainNode; private nz!: AudioBuffer; private step = 0; private pno!: GainNode; private soft = false; private beat = 0; private at = 0; private next = 0
  start() {
    if (this.c) { void this.c.resume(); return } let c: AudioContext; try { c = new AudioContext() } catch { return } this.c = c
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -14; lim.connect(c.destination); this.out = c.createGain(); this.out.gain.value = this.on ? 0.8 : 0; this.out.connect(lim); this.bed = c.createGain(); this.bed.connect(this.out); this.fxo = c.createGain(); this.fxo.connect(this.out); this.mus = c.createGain(); this.mus.gain.value = 0; this.mus.connect(this.bed); this.pno = c.createGain(); this.pno.gain.value = 0; this.pno.connect(this.bed)
    const n = c.createBuffer(1, c.sampleRate, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.nz = n
    const ir = c.createBuffer(2, c.sampleRate * 2.6, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const q = ir.getChannelData(ch); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 3.2) } this.verb = c.createConvolver(); this.verb.buffer = ir; const vg = c.createGain(); vg.gain.value = 0.34; this.verb.connect(vg).connect(this.fxo); const v2 = c.createConvolver(); v2.buffer = ir; const g2 = c.createGain(); g2.gain.value = 0.34; v2.connect(g2).connect(this.bed); this.bedVerb = v2; const ps = c.createGain(); ps.gain.value = 0.8; this.pno.connect(ps).connect(v2); this.level(); this.next = c.currentTime + 0.1
  }
  private bedVerb!: ConvolverNode
  /** 音楽と効果音の大きさ。0から1 */
  level(music = this.music, se = this.se) { this.music = music; this.se = se; const c = this.c; if (c) { this.bed.gain.setTargetAtTime((music / 0.7) ** 1.6, c.currentTime, 0.05); this.fxo.gain.setTargetAtTime((se / 0.8) ** 1.6, c.currentTime, 0.05) } }
  mute(m: boolean) { this.on = !m; if (this.c) this.out.gain.setTargetAtTime(m ? 0 : 0.8, this.c.currentTime, 0.05) }
  pause(p: boolean) { if (this.c) void (p ? this.c.suspend() : this.c.resume()) }
  private tone(f: number, t: number, len: number, g: number, o: { type?: OscillatorType; to?: number; wet?: number; bus?: AudioNode; cut?: number; at?: number } = {}) { const c = this.c; if (!c) return; const s = c.createOscillator(), a = c.createGain(), l = c.createBiquadFilter(); s.type = o.type ?? 'sine'; s.frequency.setValueAtTime(f, t); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + len); l.type = 'lowpass'; l.frequency.value = o.cut ?? 9000; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + (o.at ?? 0.004)); a.gain.exponentialRampToValueAtTime(0.0004, t + len); s.connect(l).connect(a); a.connect(o.bus ?? this.fxo); if (o.wet) { const w = c.createGain(); w.gain.value = o.wet; a.connect(w).connect(o.bus ? this.bedVerb : this.verb) } s.start(t); s.stop(t + len + 0.05) }
  private noise(t: number, len: number, g: number, f: number, to: number, q = 1, bus?: AudioNode, wet = 0) { const c = this.c; if (!c) return; const s = c.createBufferSource(), a = c.createGain(), b = c.createBiquadFilter(); s.buffer = this.nz; s.loop = true; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + len); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + len * 0.12); a.gain.exponentialRampToValueAtTime(0.0004, t + len); s.connect(b).connect(a); a.connect(bus ?? this.fxo); if (wet) { const w = c.createGain(); w.gain.value = wet; a.connect(w).connect(bus ? this.bedVerb : this.verb) } s.start(t, Math.random() * 0.5); s.stop(t + len + 0.05) }
  /** 効果音 */
  play(n: 'swing' | 'hit' | 'heavy' | 'guard' | 'just' | 'dodge' | 'warn' | 'hurt' | 'die' | 'charge' | 'special' | 'clear' | 'over' | 'ui' | 'seal' | 'memory' | 'howl' | 'pulse' | 'gather' | 'beam' | 'swirl' | 'listen', p = 1) {
    if (!this.c || !this.on) return; const t = this.c.currentTime + 0.003
    if (n === 'swing') { this.noise(t, 0.2, 0.34, 900 * p, 4200 * p, 1.6); this.tone(1900 * p, t + 0.02, 0.22, 0.03, { type: 'triangle', to: 2600 * p, wet: 0.5 }) }
    if (n === 'hit' || n === 'heavy') { const h = n === 'heavy' ? 1.5 : 1; this.tone(190 / h, t, 0.2 * h, 0.75, { to: 45 }); this.noise(t, 0.13 * h, 0.7, 3200, 500, 0.8); for (const f of [1244, 1865, 2793]) this.tone(f * p, t, 0.32, 0.055, { type: 'triangle', wet: 0.7 }) }
    if (n === 'guard' || n === 'just') { for (const f of [820, 1370, 2210, 3170]) this.tone(f * (n === 'just' ? 1.5 : 1), t, n === 'just' ? 1.1 : 0.3, 0.09, { type: 'square', cut: 5200, wet: 0.6 }); this.noise(t, 0.08, 0.5, 4200, 1800) }
    if (n === 'dodge') this.noise(t, 0.3, 0.3, 500, 1900, 0.9, undefined, 0.3)
    if (n === 'warn') { this.tone(1480, t, 0.42, 0.11, { type: 'triangle', wet: 0.7 }); this.tone(1568, t, 0.42, 0.09, { type: 'triangle', wet: 0.7 }) }
    if (n === 'hurt') { this.tone(120, t, 0.35, 0.85, { type: 'sawtooth', to: 38, cut: 700 }); this.noise(t, 0.2, 0.5, 900, 200) }
    if (n === 'die') { [880, 740, 587, 440, 294].forEach((f, i) => this.tone(f, t + i * 0.07, 0.9, 0.1, { type: 'triangle', wet: 0.9 })); this.noise(t, 0.9, 0.28, 5000, 300, 0.7, undefined, 0.6) }
    if (n === 'charge') { this.tone(110, t, 0.75, 0.28, { type: 'sawtooth', to: 880, cut: 2400, at: 0.5, wet: 0.6 }); this.noise(t, 0.72, 0.24, 300, 6000, 1.2) }
    if (n === 'special') { this.tone(72, t, 1.2, 1, { to: 30 }); this.noise(t, 0.5, 0.7, 6000, 300, 0.6, undefined, 0.8); [440, 587, 659, 880, 1175, 1319].forEach((f, i) => this.tone(f, t + i * 0.035, 1.7, 0.08, { type: 'triangle', wet: 0.9 })) }
    if (n === 'seal') [587, 880, 1175].forEach((f, i) => this.tone(f, t + i * 0.09, 1.4, 0.12, { wet: 1 }))
    if (n === 'clear') [294, 440, 587, 659, 880, 1175, 1760].forEach((f, i) => this.tone(f, t + i * 0.16, 2.6, 0.12, { type: 'triangle', wet: 1 }))
    if (n === 'over') [294, 277, 220, 147].forEach((f, i) => this.tone(f, t + i * 0.32, 1.8, 0.16, { type: 'triangle', wet: 0.9 }))
    // 見送りの調べ。夕方に遠くで鳴る、小さな鐘のように
    if (n === 'memory') [[0, 587], [0.34, 698], [0.68, 784], [1.2, 880], [1.72, 784], [2.06, 587], [2.6, 440]].forEach(([d, f]) => { this.tone(f, t + 0.25 + d, 2.2, 0.12, { wet: 1, at: 0.008 }); this.tone(f * 2.76, t + 0.25 + d, 0.7, 0.02, { wet: 0.8 }) })
    // 犬の精霊の遠吠え。高く伸びて、やわらかく落ちる
    if (n === 'howl') for (const [f, g] of [[330, 0.2], [662, 0.09], [993, 0.03]]) { this.tone(f, t, 0.36, g, { type: 'triangle', to: f * 1.62, wet: 0.7, at: 0.05 }); this.tone(f * 1.62, t + 0.3, 1, g, { type: 'triangle', to: f * 1.22, wet: 1, at: 0.05 }) }
    // 波動。息を吸うように集まり、低く太く放たれる
    if (n === 'pulse') { this.tone(520 * p, t, 0.26, 0.24, { type: 'triangle', to: 150 * p, wet: 0.5 }); this.noise(t, 0.2, 0.26, 2600 * p, 700, 1.1, undefined, 0.3); this.tone(1560 * p, t, 0.16, 0.05, { to: 2300 * p, wet: 0.7 }) }
    if (n === 'gather') { this.tone(147, t, 1.1, 0.16, { type: 'triangle', to: 587, at: 0.8, wet: 0.7 }); this.tone(220, t, 1.1, 0.07, { type: 'sawtooth', to: 880, cut: 1800, at: 0.8, wet: 0.7 }); this.noise(t, 1, 0.1, 400, 5200, 2, undefined, 0.4) }
    if (n === 'beam') { this.tone(82, t, 1.05 * p, 0.7, { type: 'sawtooth', to: 48, cut: 520, wet: 0.3 }); this.noise(t, 0.95 * p, 0.42, 3800, 420, 0.6, undefined, 0.6); [587, 880, 1175].forEach((f, i) => this.tone(f, t + i * 0.03, 1.1 * p, 0.06, { type: 'triangle', to: f * 1.5, wet: 0.9 })) }
    // 渦。貝がらの奥のような、丸く回る音
    if (n === 'swirl') { [392, 523, 659].forEach((f, i) => this.tone(f * p, t + i * 0.035, 0.6, 0.09, { type: 'triangle', to: f * p * 1.34, wet: 0.9, at: 0.03 })); this.noise(t, 0.36, 0.16, 700 * p, 2600 * p, 1.6, undefined, 0.5) }
    if (n === 'listen') [294, 440, 587, 740].forEach((f, i) => this.tone(f * p, t + i * 0.1, 1.5, 0.075, { wet: 1, at: 0.12 }))
    if (n === 'ui') { this.tone(1175, t, 0.12, 0.1, { type: 'triangle' }); this.tone(1760, t + 0.05, 0.3, 0.07, { type: 'triangle', wet: 0.6 }) }
  }
  /** 帰り道の曲。ピアノと弦だけで小さく始まり、街を歩くあいだ続く */
  home() { this.start(); const c = this.c; if (!c) return; const t = c.currentTime; this.soft = true; this.deep = false; this.beat = 0; this.at = t + 0.12; this.pno.gain.cancelScheduledValues(t); this.pno.gain.setValueAtTime(0.0001, t); this.pno.gain.linearRampToValueAtTime(0.62, t + 5); this.mus.gain.cancelScheduledValues(t); this.mus.gain.setValueAtTime(0, t) }
  /** 曲が止まっていれば始める */
  keep() { if (this.soft && this.c) this.start(); else this.home() }
  /** 曲を止める。題字へ戻ったとき */
  hush() { this.soft = false; const c = this.c; if (c) for (const g of [this.pno, this.mus]) { g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(0, c.currentTime, 0.4) } }
  private key(f: number, t: number, g: number, len: number) { for (const [k, a, l] of [[1, 1, 1], [2.001, 0.38, 0.62], [3.004, 0.15, 0.42], [4.01, 0.06, 0.28]]) this.tone(f * k, t, len * l, g * a, { bus: this.pno, wet: 0, cut: 3200, at: 0.006 }); this.tone(f, t, len, g * 0.5, { bus: this.pno, type: 'triangle', cut: 900, at: 0.03 }) }
  /** 琴。はじいた瞬間だけ少し高く、早く消える */
  private koto(f: number, t: number, g: number, bus: AudioNode = this.pno) { this.tone(f * 1.012, t, 1.5, g, { type: 'triangle', to: f, bus, cut: 4200, at: 0.002, wet: 0.5 }); this.tone(f * 2.003, t, 0.7, g * 0.5, { type: 'triangle', bus, at: 0.002 }); this.tone(f * 5.02, t, 0.12, g * 0.35, { bus, at: 0.001 }) }
  /** 音の森の輪。五つの音の並びで、どう踏んでも調べになる */
  chime(i: number) { const c = this.c; if (!c || !this.on) return; const f = 293.66 * Math.pow(2, [0, 3, 5, 7, 10, 12, 15][i] / 12), t = c.currentTime + 0.003; this.koto(f, t, 0.2, this.fxo); this.tone(f * 1.5, t + 0.12, 1.8, 0.05, { wet: 1, at: 0.02 }); this.tone(f / 2, t, 1.6, 0.09, { type: 'triangle', cut: 900, wet: 0.6 }) }
  private walk(c: AudioContext) {
    // 八小節でひとめぐり。数は半音（0＝レ）、旋律は拍の半分きざみ。null は休み
    const sun = this.bright, N = (n: number) => { const q = ((n % 12) + 12) % 12; return 146.83 * Math.pow(2, (n + (sun && (q === 3 || q === 8 || q === 10) ? 1 : 0)) / 12) }, H = [[-12, 3, 7, 14], [-16, 0, 3, 7], [-9, 7, 10, 14], [-14, 2, 5, 10], [-7, 0, 5, 8], [-9, 3, 7, 10], [-16, 3, 7, 12], [-5, 2, 7, 11]]
    const M: (number | null)[] = [19, null, null, 17, 15, null, null, null, 14, null, 15, null, 19, null, null, null, 22, null, null, 19, 17, null, 15, null, 17, null, null, null, null, null, 14, null, 12, null, null, 14, 15, null, 20, null, 19, null, null, null, 15, null, null, null, 14, null, 12, null, 15, null, 14, null, 11, null, null, null, null, null, null, null]
    while (this.at < c.currentTime + 0.2) {
      const i = this.beat++, b = i % 8, bar = Math.floor(i / 8) % 8, turn = Math.floor(i / 64), t = this.at, h = H[bar], m = M[i % 64]
      if (b === 0) { this.key(N(h[0]), t, 0.13, 4.2); if (bar % 2 === 0 || turn) for (const n of [h[1], h[2], h[1] + 12]) for (const d of [0.997, 1.003]) this.tone(N(n) * d, t, 5.4, turn ? 0.02 : 0.013, { type: 'sawtooth', cut: 780, at: 1.9, bus: this.pno }) }
      if (b === 2 || b === 4 || b === 6) this.key(N(h[b / 2]), t + Math.random() * 0.012, 0.06, 2.6)
      // 四小節ごとに、琴をひとふし。鎮めたあとは少し多めに
      if ((bar % 4 === 3 || (sun && bar % 2 === 1)) && b >= 4 && (turn || sun)) this.koto(N([24, 19, 15, 12][b - 4]), t + 0.02, 0.05)
      if (m !== null && (turn || bar > 0 || b === 0)) this.key(N(m), t + Math.random() * 0.014, 0.12 - (b % 4 ? 0.02 : 0), 3.2)
      this.at += (60 / 58 / 2) * (bar === 7 && b > 4 ? 1.12 : 1)
    }
  }
  private deep = false
  /** 曲を進める。街ではピアノと弦、怨霊と向き合うあいだは音を減らし、鼓動の間だけを残す */
  tick() {
    const c = this.c; if (!c || !this.on || c.state !== 'running' || !this.soft) return; const t0 = c.currentTime; if (this.at < t0 - 0.5) this.at = t0 + 0.05
    const deep = this.deep ? this.heat > 0.25 : this.heat > 0.55; if (deep !== this.deep) { this.deep = deep; this.next = t0 + 0.4; this.step = 0; this.pno.gain.cancelScheduledValues(t0); this.pno.gain.setTargetAtTime(deep ? 0 : 0.62, t0, deep ? 0.7 : 1.8); this.mus.gain.cancelScheduledValues(t0); this.mus.gain.setTargetAtTime(deep ? 0.36 : 0, t0, deep ? 0.5 : 1.2) }
    if (!deep) { this.walk(c); return } this.at = t0 + 0.6
    while (this.next < t0 + 0.2) { // ひとつの鼓動。どくん、と二つ打って、長く黙る
      const t = this.next, s = this.step++, m = this.mus; this.tone(64, t, 0.34, 0.85, { to: 38, bus: m }); this.tone(58, t + 0.27, 0.42, 0.55, { to: 34, bus: m })
      if (s % 4 === 0) for (const f of [73.4, 73.7, 110]) this.tone(f, t, 6.4, 0.05, { type: 'sawtooth', cut: 260, at: 2.2, bus: m })
      const n = [587, null, null, 523, null, null, 466, null, null, null, 440, null][s % 12]; if (n) { this.tone(n, t + 0.6, 3.6, 0.075, { bus: m, wet: 1, at: 0.008 }); this.tone(n * 2.001, t + 0.6, 1.6, 0.02, { bus: m, wet: 1, at: 0.008 }) }
      if (s % 16 === 10) for (const [r, g, l] of [[1, 0.05, 6], [2.74, 0.022, 4], [5.1, 0.01, 2.4]]) this.tone(392 * r, t + 0.5, l, g, { bus: m, wet: 1, at: 0.004 })
      this.next += 1.3
    }
  }
}
/** 題字を押した瞬間に鳴らせるよう、ひとつを使い回す */
export const sound = new Sound()
