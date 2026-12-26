/** 音はすべてその場で合成する。太鼓・弦・鈴・低い電子音 */
export class Sound {
  on = true; heat = 0; private c: AudioContext | null = null; private out!: GainNode; private verb!: ConvolverNode; private mus!: GainNode; private nz!: AudioBuffer; private step = 0; private next = 0
  start() {
    if (this.c) { void this.c.resume(); return } let c: AudioContext; try { c = new AudioContext() } catch { return } this.c = c
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -14; lim.connect(c.destination); this.out = c.createGain(); this.out.gain.value = this.on ? 0.8 : 0; this.out.connect(lim); this.mus = c.createGain(); this.mus.gain.value = 0.5; this.mus.connect(this.out)
    const n = c.createBuffer(1, c.sampleRate, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.nz = n
    const ir = c.createBuffer(2, c.sampleRate * 2.6, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const q = ir.getChannelData(ch); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 3.2) } this.verb = c.createConvolver(); this.verb.buffer = ir; const vg = c.createGain(); vg.gain.value = 0.34; this.verb.connect(vg).connect(this.out); this.next = c.currentTime + 0.1
  }
  mute(m: boolean) { this.on = !m; if (this.c) this.out.gain.setTargetAtTime(m ? 0 : 0.8, this.c.currentTime, 0.05) }
  pause(p: boolean) { if (this.c) void (p ? this.c.suspend() : this.c.resume()) }
  private tone(f: number, t: number, len: number, g: number, o: { type?: OscillatorType; to?: number; wet?: number; bus?: AudioNode; cut?: number; at?: number } = {}) { const c = this.c; if (!c) return; const s = c.createOscillator(), a = c.createGain(), l = c.createBiquadFilter(); s.type = o.type ?? 'sine'; s.frequency.setValueAtTime(f, t); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + len); l.type = 'lowpass'; l.frequency.value = o.cut ?? 9000; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + (o.at ?? 0.004)); a.gain.exponentialRampToValueAtTime(0.0004, t + len); s.connect(l).connect(a); a.connect(o.bus ?? this.out); if (o.wet) { const w = c.createGain(); w.gain.value = o.wet; a.connect(w).connect(this.verb) } s.start(t); s.stop(t + len + 0.05) }
  private noise(t: number, len: number, g: number, f: number, to: number, q = 1, bus?: AudioNode, wet = 0) { const c = this.c; if (!c) return; const s = c.createBufferSource(), a = c.createGain(), b = c.createBiquadFilter(); s.buffer = this.nz; s.loop = true; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + len); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + len * 0.12); a.gain.exponentialRampToValueAtTime(0.0004, t + len); s.connect(b).connect(a); a.connect(bus ?? this.out); if (wet) { const w = c.createGain(); w.gain.value = wet; a.connect(w).connect(this.verb) } s.start(t, Math.random() * 0.5); s.stop(t + len + 0.05) }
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
  /** 曲。戦いが近いほど太鼓が増える（都節音階） */
  tick() {
    const c = this.c; if (!c || !this.on || c.state !== 'running') return; if (this.next < c.currentTime - 0.5) this.next = c.currentTime + 0.05
    while (this.next < c.currentTime + 0.14) {
      const t = this.next, s = this.step++, b = s % 16, bar = Math.floor(s / 16) % 8, h = this.heat, root = [146.8, 146.8, 116.5, 130.8, 146.8, 174.6, 155.6, 146.8][bar], m = this.mus, S = [1, 1.0667, 1.3333, 1.5, 1.6, 2, 2.1333, 2.6667]
      if (b === 0) { for (const f of [0.5, 1, 1.5, 2.005]) this.tone(root * f, t, 2.4, 0.055, { type: 'sawtooth', cut: 420 + h * 900, at: 0.7, bus: m, wet: 0.5 }) }
      if (b % 4 === 0 && (h > 0.3 || b === 0)) this.tone(root / 2, t, 0.3, 0.3, { type: 'triangle', to: root / 2.02, bus: m }); if (h > 0.4 && b % 2 === 1) this.tone(root / 2 * (b % 8 === 7 ? 1.5 : 1), t, 0.12, 0.16, { type: 'square', cut: 500, bus: m })
      if (b === 0 || (h > 0.35 && (b === 6 || b === 10)) || (h > 0.7 && b === 14)) { this.tone(105, t, 0.42, 0.75, { to: 42, bus: m, wet: 0.25 }); this.noise(t, 0.05, 0.22, 1500, 500, 1, m) } if (h > 0.35 && (b === 4 || b === 12)) this.noise(t, 0.16, 0.26, 2600, 1300, 0.8, m, 0.3); if (h > 0.5) this.noise(t, 0.035, b % 2 ? 0.05 : 0.09, 9000, 8000, 2, m)
      if ([0, 3, 6, 8, 11, 14][(s * 7 + bar) % 6] === b || (b === 0 && bar % 2 === 0)) { const f = root * 2 * S[(s * 5 + bar * 3) % S.length]; this.tone(f, t, 0.7, 0.11, { type: 'triangle', bus: m, wet: 0.7, cut: 3600 }); this.tone(f * 2.01, t, 0.18, 0.035, { type: 'square', bus: m, cut: 4200 }) }
      this.next += 60 / 112 / 4
    }
  }
}
