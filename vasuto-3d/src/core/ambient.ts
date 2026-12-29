/** 儚い和音の曲。外の音源は使わず、すべてその場で鳴らす。太鼓は入れない。
 *  布をはさんだピアノと弦が主役で、街の遠い音を小さく重ねる。和音は長い立ち上がりと余韻で重ね、旋律はそのつど選ぶので、くり返しの切れ目がない */
export type Air = {
  /** 街の音（遠い電車、踏切、軒の鈴、しずく）の多さ */
  town?: number
  /** 半音。0＝レ */
  root: number; scale: number[]; chords: number[][]
  /** 音の明るさ(Hz)、響きの長さ 0..1、こだま、ピアノの密度、笛、鈴、雨、風、低音、うねり(cent) */
  cut: number; hall: number; echo: number; pluck: number; flute: number; bell: number; rain: number; wind: number; sub: number; drift: number
}
const MIYAKO = [0, 1, 5, 7, 8], MINOR = [0, 2, 3, 7, 8], MAJOR = [0, 2, 4, 7, 9]
/** どの和音も、解決する一歩手前で止める（sus2、add9、長七、短七） */
const SUS = [[0, 7, 14, 19], [-4, 3, 10, 14], [-2, 5, 12, 14], [-7, 0, 7, 15]], WARM = [[0, 7, 14, 16], [-7, 4, 12, 16], [-3, 7, 11, 14], [-5, 2, 9, 14]], SHADE = [[0, 7, 13, 17], [-4, 3, 7, 12], [1, 8, 12, 17], [-7, 0, 7, 13]], VOID = [[0, 7, 14, 21], [-5, 2, 9, 16], [-2, 5, 12, 16]]
const street: Air = { root: 0, scale: MINOR, chords: SUS, cut: 820, hall: 0.55, echo: 0.3, pluck: 0.3, flute: 0.3, bell: 0.22, rain: 0.3, wind: 0.25, sub: 0.7, drift: 7, town: 1 }
/** 章ごとの空気。並びは物語の章と同じ */
export const AIRS: Air[] = [
  { ...street, root: 2, scale: MAJOR, chords: WARM, cut: 1050, pluck: 0.28, flute: 0.42, rain: 0, wind: 0.35 }, // 夕方の駅
  { ...street, root: -3, cut: 560, hall: 0.7, echo: 0.5, pluck: 0.4, flute: 0.16, bell: 0.34, rain: 1, wind: 0.1, drift: 12 }, // 雨のネオン
  { ...street, root: 0, scale: MIYAKO, chords: SHADE, cut: 760, hall: 0.6, pluck: 0.26, flute: 0.6, bell: 0.12, rain: 0, wind: 0.5, town: 0.2 }, // 松の庭
  { ...street, root: -2, scale: MAJOR, chords: WARM, cut: 900, hall: 0.45, pluck: 0.34, flute: 0.24, bell: 0.28, rain: 0, wind: 0.45 }, // 頭の上の街
  { ...street, root: -5, chords: VOID, cut: 430, hall: 1, echo: 0.55, pluck: 0.11, flute: 0.2, bell: 0.5, rain: 0, wind: 0.12, sub: 1, drift: 16, town: 0 }, // 宇宙の駅
  { ...street, root: 0, scale: MAJOR, chords: WARM, cut: 1200, hall: 0.6, echo: 0.6, pluck: 0.62, flute: 0.22, bell: 0.6, rain: 0, wind: 0.15, sub: 0.5, town: 0 }, // 音の森
  { ...street, root: -4, scale: MIYAKO, chords: SHADE, cut: 540, hall: 0.8, echo: 0.45, pluck: 0.24, flute: 0.42, bell: 0.2, rain: 0, wind: 0.6, sub: 0.95, drift: 14, town: 0 }, // 渦の森
  { ...street, root: -2, scale: MAJOR, chords: VOID, cut: 400, hall: 0.95, echo: 0.35, pluck: 0.08, flute: 0.3, bell: 0.14, rain: 0, wind: 0.4, sub: 0.75, drift: 5, town: 0.25 }, // 屋上の月。静けさ
]
const BPM = 66, STEP = 60 / BPM / 2, BAR = 16, hz = (n: number) => 146.83 * Math.pow(2, n / 12), MAX = 72

/** ピアノのふし。0 は休み、数は音の段。二小節を行き来して、最後は落ちきらずに止まる */
const LINE = [[9, 0, 0, 8, 0, 0, 7, 0, 0, 0, 5, 0, 6, 0, 0, 0], [7, 0, 0, 0, 8, 0, 6, 0, 0, 0, 0, 0, 5, 0, 0, 4], [10, 0, 0, 9, 0, 0, 0, 0, 7, 0, 0, 6, 0, 0, 0, 0], [5, 0, 6, 0, 8, 0, 0, 0, 7, 0, 0, 0, 0, 0, 5, 0], [0, 0, 0, 0, 9, 0, 8, 0, 0, 0, 6, 0, 0, 0, 0, 0]]

export class Ambient {
  private turn = 0
  private air = street; private next = 0; private n = 0; private chord = 0; private live = 0; private last = 5; private hush = 0; private busy = new Set<AudioScheduledSourceNode>(); private all: AudioNode[] = []; private hold: AudioScheduledSourceNode[] = []
  private g: Record<'out' | 'pad' | 'tone' | 'near' | 'far' | 'echo' | 'fb' | 'rain' | 'wind' | 'sub', GainNode>; private lp: BiquadFilterNode; private subs: OscillatorNode[] = []; private delay: DelayNode; private dead = false; private lift = 0; private warm = 0
  constructor(private c: AudioContext, to: AudioNode) {
    const G = (v: number, dest?: AudioNode) => { const n = this.keep(c.createGain()); n.gain.value = v; if (dest) n.connect(dest); return n }, out = G(0, to), hall = (len: number, damp: number) => { const v = this.keep(c.createConvolver()); v.buffer = this.room(len, damp); v.connect(out); return v }
    const near = G(0.5, hall(2.2, 0.5)), far = G(0.3, hall(5.2, 0.24)), wet = (n: AudioNode) => { n.connect(near); n.connect(far) }
    this.lp = this.keep(c.createBiquadFilter()); this.lp.type = 'lowpass'; this.lp.frequency.value = 600; this.lp.Q.value = 0.4; this.lp.connect(out); wet(this.lp); const pad = G(1, this.lp), tone = G(1, out); wet(tone)
    this.delay = this.keep(c.createDelay(2)); this.delay.delayTime.value = STEP * 3; const fb = G(0.4), soft = this.keep(c.createBiquadFilter()); soft.type = 'lowpass'; soft.frequency.value = 1900; const echo = G(0.3, this.delay); tone.connect(echo); this.delay.connect(soft); soft.connect(fb); fb.connect(this.delay); soft.connect(out); soft.connect(far)
    const rain = G(0, out), wind = G(0, out), sub = G(0, out); this.g = { out, pad, tone, near, far, echo, fb, rain, wind, sub }
    // 雨と風。耳に刺さる高さは切ってある
    const nz = this.noise(5), bed = (type: BiquadFilterType, f: number, q: number, to_: AudioNode, rate: number) => { const s = this.keep(c.createBufferSource()), b = this.keep(c.createBiquadFilter()), t = this.keep(c.createBiquadFilter()); s.buffer = nz; s.loop = true; s.playbackRate.value = rate; b.type = type; b.frequency.value = f; b.Q.value = q; t.type = 'lowpass'; t.frequency.value = 3600; s.connect(b); b.connect(t); t.connect(to_); s.start(0, Math.random() * 4); this.hold.push(s); return b }
    bed('bandpass', 2300, 0.5, rain, 1); const w = bed('bandpass', 420, 0.9, wind, 0.6); this.slow(0.07, 180, w.frequency); this.slow(0.043, 130, this.lp.frequency)
    for (const [k, v] of [[0.5, 1], [0.5015, 0.5]]) { const o = this.keep(c.createOscillator()); o.frequency.value = hz(0) * k; const a = G(v, sub); o.connect(a); o.start(); this.subs.push(o); this.hold.push(o) }
    this.next = c.currentTime + 0.15; this.set(-1, 0)
  }
  private keep<T extends AudioNode>(n: T) { this.all.push(n); return n }
  private slow(f: number, depth: number, to: AudioParam) { const o = this.keep(this.c.createOscillator()), a = this.keep(this.c.createGain()); o.frequency.value = f; a.gain.value = depth; o.connect(a); a.connect(to); o.start(); this.hold.push(o) }
  /** 白い雑音。どこでつないでも継ぎ目は聞こえない */
  private noise(s: number) { const c = this.c, b = c.createBuffer(1, c.sampleRate * s, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b }
  /** 響き。高い音ほど早く消える部屋を、乱数から作る */
  private room(len: number, damp: number) { const c = this.c, n = Math.floor(c.sampleRate * len), b = c.createBuffer(2, n, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let y = 0; for (let i = 0; i < n; i++) { const k = i / n, a = damp * (1 - k * 0.85) + 0.02; y += ((Math.random() * 2 - 1) - y) * a; d[i] = (y / Math.sqrt(a)) * Math.pow(1 - k, 2.6) * Math.min(1, i / (c.sampleRate * 0.012)) } } return b }
  /** 章を替える。-1 は街。和音の途中でも、数秒かけて移る */
  set(i: number, s = 3) {
    const a = (this.air = AIRS[i] ?? street), t = this.c.currentTime, to = (p: AudioParam, v: number) => p.setTargetAtTime(v, t, Math.max(0.05, s / 3)), g = this.g
    to(g.near.gain, 0.62 * (1 - a.hall * 0.7)); to(g.far.gain, 0.62 * a.hall); to(g.echo.gain, a.echo); to(g.fb.gain, 0.28 + a.echo * 0.4); to(g.rain.gain, a.rain * 0.034); to(g.wind.gain, a.wind * 0.045); to(g.sub.gain, a.sub * 0.034); this.subs.forEach((o, k) => to(o.frequency, hz(a.root) * (k ? 0.5015 : 0.5))); this.color(s)
    if (i !== -1 || s > 0) { this.n = 0; this.chord = 0; this.next = Math.max(this.next, t + 0.1) }
  }
  private color(s = 2) { this.lp.frequency.setTargetAtTime(Math.min(2400, this.air.cut * (1 + this.warm * 0.55 + this.lift * 0.3)), this.c.currentTime, Math.max(0.05, s / 3)) }
  /** heat は思いの近さ、warm は見送ったあとの明るさ。どちらも 0..1 */
  mood(heat: number, warm: number) { if (Math.abs(heat - this.lift) + Math.abs(warm - this.warm) < 0.08) return; this.lift = heat; this.warm = warm; this.color(); this.g.sub.gain.setTargetAtTime(this.air.sub * 0.034 * (1 + heat * 0.5), this.c.currentTime, 1.2) }
  fade(v: number, s = 2) { const t = this.c.currentTime; this.g.out.gain.cancelScheduledValues(t); this.g.out.gain.setTargetAtTime(v, t, s / 3) }
  private voice(type: OscillatorType | PeriodicWave, f: number, t: number, at: number, len: number, v: number, bus: AudioNode, o: { cents?: number; bend?: number; pan?: number; vib?: number; hold?: number } = {}) {
    if (this.live >= MAX || this.dead) return; const c = this.c, s = c.createOscillator(), a = c.createGain(), p = o.pan ? c.createStereoPanner() : null; if (type instanceof PeriodicWave) s.setPeriodicWave(type); else s.type = type; s.frequency.setValueAtTime(f, t); s.detune.setValueAtTime((o.cents ?? 0) + (o.bend ?? 0), t); if (o.bend) s.detune.linearRampToValueAtTime(o.cents ?? 0, t + Math.min(0.5, len * 0.2)); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v, t + at); if (o.hold) a.gain.setValueAtTime(v, t + at + o.hold); a.gain.setTargetAtTime(0, t + at + (o.hold ?? 0), (len - at - (o.hold ?? 0)) / 4.6)
    const extra: AudioNode[] = []; if (o.vib) { const l = c.createOscillator(), d = c.createGain(); l.frequency.value = 4.6; d.gain.setValueAtTime(0, t); d.gain.linearRampToValueAtTime(o.vib, t + len * 0.5); l.connect(d); d.connect(s.detune); l.start(t); l.stop(t + len + 0.05); extra.push(l, d) }
    s.connect(a); if (p) { p.pan.value = o.pan!; a.connect(p); p.connect(bus) } else a.connect(bus); s.start(t); s.stop(t + len + 0.05); this.live++; this.busy.add(s); s.onended = () => { this.live--; this.busy.delete(s); s.disconnect(); a.disconnect(); p?.disconnect(); extra.forEach((n) => n.disconnect()) }
  }
  /** 遠くの琴、大正琴。はじく瞬間だけ高い */
  private koto(f: number, t: number, v: number, pan: number) { const T = this.g.tone; this.voice('triangle', f, t, 0.003, 2.2, v, T, { bend: 22, pan }); this.voice('sine', f * 2.004, t, 0.002, 0.9, v * 0.42, T, { pan }); this.voice('sine', f * 5.03, t, 0.001, 0.12, v * 0.2, T) }
  /** 布をはさんだような、やわらかいピアノ。低い胴の鳴りは長く、高い響きは先に消える */
  private wood: PeriodicWave | null = null; private felt: PeriodicWave | null = null
  private wave(a: number[]) { const r = new Float32Array(a.length + 1), i = new Float32Array(a.length + 1); a.forEach((v, k) => (i[k + 1] = v)); return this.c.createPeriodicWave(r, i, { disableNormalization: true }) }
  private piano(f: number, t: number, v: number, pan = 0, len = 4.2) { const T = this.g.tone, l = len * Math.min(1.25, Math.max(0.5, Math.pow(260 / f, 0.35))); this.wood ??= this.wave([1, 0.34, 0.12, 0.05]); this.felt ??= this.wave([0, 0.1, 0.2, 0.15, 0.1, 0.07, 0.03]); this.voice(this.wood, f, t, 0.006, l, v, T, { pan, cents: -1.4 }); this.voice(this.wood, f, t, 0.009, l * 0.8, v * 0.4, T, { pan: -pan || 0.1, cents: 2 }); this.voice(this.felt, f, t, 0.004, l * 0.26, v * 0.75, T, { pan }) }
  /** 弓で弾く弦。下からそっと入り、のびてから震える */
  private bow(f: number, t: number, len: number, v: number, pan: number) { for (const d of [-5, 4]) this.voice('sawtooth', f, t, len * 0.34, len, v, this.g.pad, { cents: d, vib: 11, hold: len * 0.3, pan }) ; this.voice('triangle', f, t, len * 0.3, len, v * 0.9, this.g.pad, { vib: 9, hold: len * 0.3 }) }
  /** 街の遠い音。電車、踏切、軒の鈴、しずく。どれも耳をすまして、やっと分かるほど */
  private town(t: number) {
    const k = Math.floor(Math.random() * 4), p = (Math.random() - 0.5) * 1.4, T = this.g.tone, c = this.c
    if (k === 0) { if (this.live >= MAX) return; const s = c.createBufferSource(), b = c.createBiquadFilter(), a = c.createGain(); s.buffer = this.breath ??= this.noise(2); s.loop = true; b.type = 'lowpass'; b.frequency.value = 260; a.gain.setValueAtTime(0, t); for (let i = 0; i < 11; i++) { const e = Math.sin((Math.PI * (i + 0.5)) / 11) * 0.05; for (const d of [0, 0.17]) { a.gain.setTargetAtTime(e, t + i * 0.72 + d, 0.02); a.gain.setTargetAtTime(e * 0.32, t + i * 0.72 + d + 0.06, 0.07) } } a.gain.setTargetAtTime(0, t + 8, 0.3); s.connect(b); b.connect(a); a.connect(T); s.start(t); s.stop(t + 9.5); this.live++; this.busy.add(s); s.onended = () => { this.live--; this.busy.delete(s); s.disconnect(); b.disconnect(); a.disconnect() } }
    else if (k === 1) for (let i = 0; i < 8; i++) this.voice('triangle', i % 2 ? 698 : 740, t + i * 0.46, 0.004, 0.5, 0.009 * Math.sin((Math.PI * (i + 1)) / 9), T, { pan: 0.7 })
    else if (k === 2) { this.bell(2350 + Math.random() * 300, t, 0.014, p); this.bell(2790, t + 0.3, 0.008, p) }
    else for (let i = 0; i < 3; i++) this.voice('sine', 900 + Math.random() * 700, t + i * (0.5 + Math.random() * 0.4), 0.002, 0.16, 0.016, T, { bend: -180, pan: p })
  }
  /** 篠笛。息の音を細くまぜ、下からしゃくり上げる */
  private flute(f: number, t: number, len: number, v: number) {
    const T = this.g.tone, c = this.c; this.voice('sine', f, t, len * 0.28, len, v, T, { bend: -70, vib: 13, hold: len * 0.25 }); this.voice('triangle', f, t, len * 0.35, len * 0.95, v * 0.16, T, { bend: -70, vib: 13 }); if (this.live >= MAX) return
    const s = c.createBufferSource(), b = c.createBiquadFilter(), a = c.createGain(); s.buffer = this.breath ??= this.noise(2); s.loop = true; b.type = 'bandpass'; b.Q.value = 9; b.frequency.setValueAtTime(f * 0.8, t); b.frequency.linearRampToValueAtTime(f * 2.1, t + len * 0.45); b.frequency.linearRampToValueAtTime(f, t + len); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v * 0.5, t + len * 0.2); a.gain.linearRampToValueAtTime(0, t + len); s.connect(b); b.connect(a); a.connect(T); s.start(t); s.stop(t + len + 0.05); this.live++; this.busy.add(s); s.onended = () => { this.live--; this.busy.delete(s); s.disconnect(); b.disconnect(); a.disconnect() }
  }
  private breath: AudioBuffer | null = null
  /** 風鈴。ずれた倍音を、ごく小さく */
  private bell(f: number, t: number, v: number, pan: number) { for (const [k, g, l] of [[1, 1, 3], [2.76, 0.36, 1.7], [5.4, 0.12, 0.8]]) if (f * k < 7600) this.voice('sine', f * k, t, 0.003, l, v * g, this.g.tone, { pan }) }
  /** 灯りが一つ戻る合図。戻った数だけ、倍音が上に重なる */
  lamp(n: number) { if (this.dead) return; const f = hz(this.air.root) , t = this.c.currentTime + 0.02; for (let k = 0; k <= Math.min(8, n); k++) this.voice('sine', f * [2, 3, 4, 5, 6, 8, 9, 10, 12][k], t + k * 0.09, 0.006, 3.4 - k * 0.2, 0.075 / (1 + k * 0.28), this.g.tone, { pan: (k % 2 ? 1 : -1) * 0.07 * k }) }
  /** 毎コマ呼ぶ。少し先の音だけを用意する */
  tick() {
    if (this.dead) return; const now = this.c.currentTime; if (this.next < now - 0.4) this.next = now + 0.05
    while (this.next < now + 0.3) {
      const a = this.air, R = Math.random, t = this.next + R() * 0.035, s = this.n % BAR, S = a.scale, note = (d: number) => a.root + 12 * Math.floor(d / 5) + S[((d % 5) + 5) % 5]
      if (s === 0) { const q = a.chords[this.chord++ % a.chords.length], len = BAR * STEP * 2.1; q.forEach((n, i) => { const f = hz(a.root + n + (i ? 12 : 0) + (this.warm > 0.5 && n === 15 ? 1 : 0)), v = 0.062 / (1 + i * 0.22); for (const d of [-1, 1]) this.voice(i % 2 ? 'triangle' : 'sawtooth', f, this.next + i * 0.35, len * 0.36, len, v, this.g.pad, { cents: d * a.drift, pan: d * 0.35, vib: 6 }) }); this.piano(hz(a.root + q[0]), this.next, 0.07, -0.25, 6); this.piano(hz(a.root + q[1]), this.next + STEP * 2, 0.045, 0.1, 5); this.turn = Math.floor(R() * LINE.length) }
      // ピアノ。ためらって落ちる短いふしを、すきまを残して置く。ときどき一小節だまる
      if (s === 0) this.hush = R() < 0.22 ? 1 : 0; const m = LINE[this.turn][s]; if (!this.hush && m && R() < 0.5 + a.pluck) { const d = m + (this.warm > 0.5 ? 1 : 0); this.piano(hz(note(d)), t, 0.1 + R() * 0.035 + (s % 8 === 0 ? 0.02 : 0), (R() - 0.5) * 0.4); if (s === 12 && R() < 0.4) this.piano(hz(note(d - 3)), t + 0.02, 0.06, -0.2) }
      if (s === 4 && R() < 0.34 + a.flute * 0.3) { const d = 2 + Math.floor(R() * 4), l = 4 + R() * 2; this.bow(hz(note(d)), t, l, 0.03, -0.3); this.bow(hz(note(d - 1)), t + l * 0.7, l, 0.026, -0.3) }
      if (s === 9 && R() < (a.town ?? 0) * 0.3) this.town(t)
      // 琴は、遠くに一粒だけ
      if (!this.hush && s % 4 === 2 && R() < a.pluck * 0.22) { this.last = Math.max(1, Math.min(12, this.last + Math.round((R() - 0.5) * 5))); this.koto(hz(note(this.last)), t, 0.05 + R() * 0.03, (R() - 0.5) * 0.9); }
      if (s === 6 && R() < a.flute * 0.3) { const d = 5 + Math.floor(R() * 5), l = 3.4 + R() * 1.6; this.flute(hz(note(d)), t, l, 0.072); if (R() < 0.5) this.flute(hz(note(d - 1)), t + l * 0.72, l * 0.9, 0.058) }
      if (s % 3 === 1 && R() < a.bell * 0.3) this.bell(hz(note(14 + Math.floor(R() * 6))), t, 0.028 + R() * 0.02, (R() - 0.5) * 1.6)
      // 戦い。太鼓は使わず、低い弦のはじきと、速い琴で、胸を急がせる。連がのびるほど、音が細かくなる
      const h = this.lift; if (h > 0.4) {
        if (s % 4 === 0 || (h > 0.7 && s % 8 === 6)) { const f = hz(a.root - (s === 12 ? 5 : 12)); this.voice('triangle', f, this.next, 0.004, 0.62, 0.24 * h, this.g.tone, { bend: 18 }); this.voice('sine', f / 2, this.next, 0.006, 0.5, 0.26 * h, this.g.tone) }
        const W = [0, 2, 4, 2, 5, 4, 2, 1], k = (this.n >> 3) % 4 === 3 ? 1 : 0; this.koto(hz(note(5 + W[s % 8] + k)), this.next, 0.05 + 0.05 * h, s % 2 ? 0.35 : -0.35); if (h > 0.58) this.koto(hz(note(7 + W[(s + 3) % 8] + k)), this.next + STEP / 2, 0.034 + 0.04 * h, s % 2 ? -0.5 : 0.5)
        if (h > 0.85 && s % 8 === 0) this.flute(hz(note(9 + W[(this.n >> 3) % 8])), t, 2.6, 0.05)
      }
      this.n++; this.next += STEP
    }
  }
  /** 静かに止めて、すべての部品を捨てる */
  dispose(s = 1.2) { if (this.dead) return; this.dead = true; this.fade(0, s); setTimeout(() => { for (const o of [...this.hold, ...this.busy]) try { o.stop() } catch { /* 止まっている */ } this.all.forEach((n) => n.disconnect()); this.all = []; this.hold = [] }, s * 1000 + 300) }
  get voices() { return this.live }
}
