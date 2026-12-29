import { Ambient } from './ambient'
/** 音はすべてその場で合成する。太鼓・弦・鈴・低い電子音 */
export class Sound {
  on = true; heat = 0; bright = 0; music = 0.7; se = 0.8; private bed!: GainNode; private fxo!: GainNode; private c: AudioContext | null = null; private out!: GainNode; private verb!: ConvolverNode; private nz!: AudioBuffer; private held = false
  start() {
    this.held = false; if (this.c) { void this.c.resume(); return } let c: AudioContext; try { c = new AudioContext() } catch { return } this.c = c
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -14; lim.connect(c.destination); this.out = c.createGain(); this.out.gain.value = this.on ? 0.8 : 0; this.out.connect(lim); this.bed = c.createGain(); this.bed.connect(this.out); this.fxo = c.createGain(); this.fxo.connect(this.out)
    const n = c.createBuffer(1, c.sampleRate, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.nz = n
    const ir = c.createBuffer(2, c.sampleRate * 2.6, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const q = ir.getChannelData(ch); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 3.2) } this.verb = c.createConvolver(); this.verb.buffer = ir; const vg = c.createGain(); vg.gain.value = 0.34; this.verb.connect(vg).connect(this.fxo); this.level()
    // 画面を離れたら止め、戻ったら続きから。電話などで止められた時も、次に触れた所で戻る
    const back = () => { if (!this.held && !document.hidden && c.state !== 'running') void c.resume().catch(() => {}) }; document.addEventListener('visibilitychange', () => { if (document.hidden) void c.suspend(); else back() }); addEventListener('pointerdown', back, { passive: true }); addEventListener('keydown', back)
  }
  /** 音楽と効果音の大きさ。0から1 */
  level(music = this.music, se = this.se) { this.music = music; this.se = se; const c = this.c; if (c) { this.bed.gain.setTargetAtTime((music / 0.7) ** 1.6, c.currentTime, 0.05); this.fxo.gain.setTargetAtTime((se / 0.8) ** 1.6, c.currentTime, 0.05) } }
  mute(m: boolean) { this.on = !m; if (this.c) this.out.gain.setTargetAtTime(m ? 0 : 0.8, this.c.currentTime, 0.05) }
  pause(p: boolean) { this.held = p; if (this.c) void (p ? this.c.suspend() : this.c.resume()) }
  private tone(f: number, t: number, len: number, g: number, o: { type?: OscillatorType; to?: number; wet?: number; bus?: AudioNode; cut?: number; at?: number } = {}) { const c = this.c; if (!c) return; const s = c.createOscillator(), a = c.createGain(), l = c.createBiquadFilter(); s.type = o.type ?? 'sine'; s.frequency.setValueAtTime(f, t); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + len); l.type = 'lowpass'; l.frequency.value = o.cut ?? 9000; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + (o.at ?? 0.004)); a.gain.exponentialRampToValueAtTime(0.0004, t + len); s.connect(l).connect(a); a.connect(o.bus ?? this.fxo); if (o.wet) { const w = c.createGain(); w.gain.value = o.wet; a.connect(w).connect(this.verb) } s.start(t); s.stop(t + len + 0.05) }
  private noise(t: number, len: number, g: number, f: number, to: number, q = 1, bus?: AudioNode, wet = 0) { const c = this.c; if (!c) return; const s = c.createBufferSource(), a = c.createGain(), b = c.createBiquadFilter(); s.buffer = this.nz; s.loop = true; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + len); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + len * 0.12); a.gain.exponentialRampToValueAtTime(0.0004, t + len); s.connect(b).connect(a); a.connect(bus ?? this.fxo); if (wet) { const w = c.createGain(); w.gain.value = wet; a.connect(w).connect(this.verb) } s.start(t, Math.random() * 0.5); s.stop(t + len + 0.05) }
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
  /** 当たりの、からだ。光は鈴と小太鼓、闇は低い太鼓。強い時は、曲がひと呼吸ゆずる */
  body(dark: boolean, k = 0.5) { const c = this.c; if (!c || !this.on) return; const t = c.currentTime + 0.003; if (dark) { this.tone(118, t, 0.34, 0.55 * k, { to: 41 }); this.noise(t, 0.09, 0.3 * k, 420, 120, 0.8); this.tone(466, t, 0.3, 0.05 * k, { type: 'triangle', to: 440, wet: 0.8 }) } else { this.tone(236, t, 0.17, 0.42 * k, { to: 92 }); this.noise(t, 0.05, 0.34 * k, 5200, 2600, 1.2); this.tone(2349, t + 0.01, 0.42, 0.045 * k, { wet: 0.9 }); this.tone(3136, t + 0.02, 0.3, 0.025 * k, { wet: 0.9 }) } if (k > 0.9 && t > this.dip) { this.dip = t + 0.3; const v = (this.music / 0.7) ** 1.6, g = this.bed.gain; g.setTargetAtTime(v * 0.45, t, 0.012); g.setTargetAtTime(v, t + 0.1, 0.16) } }
  /** 足音。国ごとに、踏むものがちがう。0 雨の石 1 枯れ葉 2 草 3 砂 4 星の硝子 5 音のない床 6 鉄 7 灰 8 石 */
  foot(k: number) { const c = this.c; if (!c || !this.on) return; const t = c.currentTime + 0.003, r = 0.9 + Math.random() * 0.2; if (k === 5) { this.tone(74 * r, t, 0.1, 0.05, { to: 50 }); return }
    const [f, to, len, g, q] = [[2300, 700, 0.11, 0.05, 0.8], [3400, 1500, 0.09, 0.045, 0.7], [1900, 900, 0.1, 0.036, 0.6], [1100, 420, 0.15, 0.06, 0.6], [2600, 1700, 0.05, 0.02, 1.4], [0, 0, 0, 0, 0], [900, 500, 0.06, 0.05, 2], [800, 300, 0.14, 0.05, 0.6], [1300, 500, 0.06, 0.045, 1]][k] ?? [1300, 500, 0.06, 0.045, 1]; this.noise(t, len, g, f * r, to, q)
    if (k === 0) this.tone(1050 * r, t + 0.03, 0.07, 0.012, { to: 1700, wet: 0.5 }); if (k === 4) this.tone(2093 * r, t, 0.5, 0.016, { type: 'triangle', wet: 1 }); if (k === 6) { this.tone(410 * r, t, 0.16, 0.028, { type: 'triangle', wet: 0.6 }); this.tone(1130 * r, t, 0.1, 0.01, { wet: 0.6 }) } if (k === 8 || k === 6) this.tone(150 * r, t, 0.06, 0.06, { to: 70 }) }
  /** 軒のしずくが、水たまりに落ちる */
  shizuku() { const c = this.c; if (!c || !this.on) return; const t = c.currentTime + 0.003, f = 900 + Math.random() * 700; this.tone(f, t, 0.09, 0.045, { to: f * 1.7, wet: 1, at: 0.004 }); this.tone(f * 0.5, t, 0.05, 0.02, { wet: 0.6 }) }
  /** なでた時の、うれしい声 */
  kuun() { const c = this.c; if (!c || !this.on) return; const t = c.currentTime + 0.01; for (const [d, f, u] of [[0, 520, 1.35], [0.34, 600, 1.22]]) { this.tone(f, t + d, 0.26, 0.09, { type: 'triangle', to: f * u, wet: 0.5, at: 0.05 }); this.tone(f * 2, t + d, 0.22, 0.02, { to: f * 2 * u, wet: 0.5, at: 0.05 }) } }
  private dip = 0
  /** 曲を、すうっと遠くする。もどす時は 1 */
  far(k: number, s = 0.6) { const c = this.c; if (c) { this.dip = k < 1 ? Infinity : c.currentTime + s; this.bed.gain.setTargetAtTime((this.music / 0.7) ** 1.6 * k, c.currentTime, s) } }
  /** 胸の音 */
  heart(g = 0.6) { const c = this.c; if (!c || !this.on) return; const t = c.currentTime + 0.01; this.tone(64, t, 0.22, g, { to: 38 }); this.tone(56, t + 0.24, 0.26, g * 0.7, { to: 34 }) }
  /** 曲。題字を押したときに始まり、題字へ戻ると静かに止めて捨てる */
  private song: Ambient | null = null; private place = -1
  home() { this.start(); const c = this.c; if (!c) return; this.song?.dispose(); this.song = new Ambient(c, this.bed); this.song.set(this.place, 0); this.song.fade(0.9, 5) }
  /** 曲が止まっていれば始める */
  keep() { if (this.song && this.c) this.start(); else this.home() }
  hush() { this.song?.dispose(); this.song = null; this.place = -1 }
  /** 章の空気へ移る。-1 は街 */
  air(i: number) { if (i === this.place) return; this.place = i; this.song?.set(i) }
  /** 灯りが一つ戻るたび。n は戻った数 */
  lamp(n: number) { if (this.on) this.song?.lamp(n) }
  /** 琴。はじいた瞬間だけ少し高く、早く消える */
  private koto(f: number, t: number, g: number, bus: AudioNode = this.fxo) { this.tone(f * 1.012, t, 1.5, g, { type: 'triangle', to: f, bus, cut: 4200, at: 0.002, wet: 0.5 }); this.tone(f * 2.003, t, 0.7, g * 0.5, { type: 'triangle', bus, at: 0.002 }); this.tone(f * 5.02, t, 0.12, g * 0.35, { bus, at: 0.001 }) }
  /** 音の森の輪。五つの音の並びで、どう踏んでも調べになる */
  chime(i: number) { const c = this.c; if (!c || !this.on) return; const f = 293.66 * Math.pow(2, [0, 3, 5, 7, 10, 12, 15][i] / 12), t = c.currentTime + 0.003; this.koto(f, t, 0.2, this.fxo); this.tone(f * 1.5, t + 0.12, 1.8, 0.05, { wet: 1, at: 0.02 }); this.tone(f / 2, t, 1.6, 0.09, { type: 'triangle', cut: 900, wet: 0.6 }) }
  tick() { if (!this.c || !this.on || this.c.state !== 'running' || !this.song) return; this.song.mood(this.heat, this.bright); this.song.tick() }
}
/** 題字を押した瞬間に鳴らせるよう、ひとつを使い回す */
export const sound = new Sound()
