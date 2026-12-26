import type { Game } from './game'
import type { Painter, RGB } from './gl'
import type { Foe } from './story'
import type { Mood, Wisp } from './wisp'
import { who } from './cast'
import { keep, save } from './save'
import { sound } from './audio'
/** 五つの行動。倒すのではなく、相手のようすに合わせて鎮める */
export type Act = 'untie' | 'hear' | 'recall' | 'forgive' | 'send'
export const ACTS: { id: Act; name: string; fit: Mood; note: string; when: string }[] = [
  { id: 'untie', name: 'ほどく', fit: 'knot', note: 'いつでも少し効く', when: 'からまる' }, { id: 'hear', name: '聞く', fit: 'murmur', note: '次のため息が軽くなる', when: 'つぶやく' }, { id: 'recall', name: '思い出す', fit: 'blank', note: '次の気持ちが見える', when: 'ぼんやり' }, { id: 'forgive', name: '許す', fit: 'blame', note: '心の灯が戻る', when: '責める' }, { id: 'send', name: '見送る', fit: 'light', note: 'ほどけたら、さよなら', when: 'ひかる' },
]
export const FEEL: Record<Mood, string> = { knot: 'からまっている', murmur: 'つぶやいている', blank: 'ぼんやりしている', blame: '自分を責めている', light: 'ほどけて、ひかっている' }
const POSE = { untie: 'reach', hear: 'listen', recall: 'heart', forgive: 'bow', send: 'raise' } as const, ORDER: Mood[] = ['knot', 'murmur', 'blank', 'blame']
type Fx = { k: Act | 'sigh' | 'bark' | 'spark'; t: number }
export class Fight {
  heart: number; max: number; left: number; mood: Mood; next: Mood; phase: 'open' | 'pick' | 'act' | 'sigh' | 'end' = 'open'; private t = 0; private act: Act = 'untie'; private hit = 0; private guard = 1; private reveal = 0; mateUsed = false; private stop = false; private saved = false; private turn = 0; private fx: Fx[] = []; private c = who(save.who); private talked = -1; private skill: number
  constructor(private g: Game, public f: Foe, private w: Wisp) { this.heart = this.max = this.c.heart; this.left = f.knots; this.mood = 'knot'; this.next = this.roll('knot'); w.mood = this.mood; this.skill = save.tips.includes('fight') ? 0 : 1; g.hud.fight(this); g.hud.say(f.name, f.say[0]); sound.voice() }
  private roll(a: Mood) { const o = ORDER.filter((x) => x !== a); return o[Math.floor(Math.random() * o.length)] }
  /** 気持ちの名前が見えるか。二章からは、見た目と言葉だけのときがある */
  get known() { return this.mood === 'light' || this.g.dive === 0 || this.c.see || this.reveal > 0 || this.turn % 2 === 0 }
  get peek(): Mood | null { return this.left > 0 && (this.c.see || this.reveal > 0) ? this.next : null }
  get teach() { return this.skill > 0 && this.phase === 'pick' ? ACTS.find((a) => a.fit === this.mood)!.id : null }
  pick(a: Act) { if (this.phase !== 'pick') return; if (a === 'send' && this.mood !== 'light') { this.g.hud.say('', 'まだ、結び目が残っている。'); sound.play('tap'); return } this.act = a; this.phase = 'act'; this.t = 0; this.hit = 0; this.g.hero.pose = POSE[a]; this.fx.push({ k: a, t: 0 }); sound.play({ untie: 'untie', hear: 'hear', recall: 'recall', forgive: 'forgive', send: 'light' }[a]); this.g.hud.fight(this) }
  help() { if (this.phase !== 'pick' || this.mateUsed) return; this.mateUsed = true; if (save.mate === 'moku') { this.stop = true; this.g.mate.jump(); sound.play('bark'); this.fx.push({ k: 'bark', t: 0 }); this.g.hud.say('', 'モクがほえた。次のため息は、来ない。') } else { this.heal(28); this.g.mate.jump(); sound.play('recall'); this.g.hud.say('', '額の石がともった。心の灯が戻る。') } this.g.hud.fight(this) }
  get mateName() { return save.mate === 'moku' ? 'ほえる' : '石をともす' }
  private heal(n: number) { this.heart = Math.min(this.max, this.heart + n) }
  private get span() { return this.phase === 'act' ? 1.15 : 1.25 }
  /** 光の輪が重なる瞬間（1 で重なる） */
  private get ring() { return this.t / (this.phase === 'act' ? 0.8 : 0.9) }
  tap() { if ((this.phase !== 'act' && this.phase !== 'sigh') || this.hit) return; const d = Math.abs(this.ring - 1), ok = d < 0.17 * this.c.ring; if (this.ring < 0.35) return; this.hit = ok ? 1 : -1; if (ok) { sound.play('fit'); this.fx.push({ k: 'spark', t: 0 }); this.g.hud.pop(this.phase === 'act' ? 'ぴったり' : 'うけとめた') } }
  step(dt: number) {
    this.t += dt; for (const f of this.fx) f.t += dt; this.fx = this.fx.filter((f) => f.t < 2.2); this.w.mood = this.mood; sound.stress = 1 - this.heart / this.max
    if (this.phase === 'open' && this.t > 1) this.ready(); else if (this.phase === 'act' && this.t > this.span) this.solve(); else if (this.phase === 'sigh' && this.t > this.span + 0.1) this.hurt()
  }
  private ready() { this.phase = 'pick'; this.t = 0; this.hit = 0; this.g.hero.pose = 'none'; if (this.mood === 'light') this.g.hud.say(this.f.name, '……。'); this.g.hud.fight(this) }
  private solve() {
    const a = this.act, fit = ACTS.find((x) => x.id === a)!.fit === this.mood, plus = this.hit > 0 ? 1 : 0; if (a === 'send') { this.phase = 'end'; if (this.skill) { save.tips.push('fight'); keep() } void this.g.settled(true); return }
    let n = fit ? 2 + plus + this.c.untie : a === 'untie' ? 1 : 0; if (a === 'untie' && this.c.id === 'sora' && !fit) n = 0.5; if (a === 'hear') { this.guard = 0.5; this.heal(this.c.hear) } if (a === 'forgive') this.heal((fit ? 16 : 11) * this.c.heal + plus * 3); if (a === 'recall') this.reveal = 3; this.left = Math.max(0, this.left - n); if (n) { this.w.shake = 0.6; sound.play('untie') } this.g.hud.pop(n >= 2 ? `結び目が ${Math.floor(n)}つ ほどけた` : n ? '少し、ゆるんだ' : a === 'forgive' ? '灯が戻った' : a === 'hear' ? '次は、軽くうけとめられる' : '次の気持ちが見えた'); this.reveal = Math.max(0, this.reveal - 1); this.turn++; const say = Math.min(this.f.say.length - 1, Math.floor((1 - this.left / this.f.knots) * this.f.say.length)); if (say > this.talked) { this.talked = say; if (say) this.g.hud.say(this.f.name, this.f.say[say]); sound.voice() }
    if (this.left <= 0) { this.mood = 'light'; this.phase = 'open'; this.t = 0.2; sound.scene('calm'); this.g.hud.fight(this); return } if (this.stop) { this.stop = false; this.shift(); this.ready(); return } this.phase = 'sigh'; this.t = 0; this.hit = 0; this.fx.push({ k: 'sigh', t: 0 }); sound.play('sigh'); this.g.hero.pose = 'none'; this.g.hud.fight(this)
  }
  private shift() { this.mood = this.next; this.next = this.roll(this.mood); this.w.mood = this.mood }
  private hurt() { let d = this.f.hurt * this.guard * this.c.guard * (this.hit > 0 ? 0.35 : 1) * (this.mood === 'blame' ? 0.8 : 1); if (this.skill && this.heart < 45) d *= 0.5; this.guard = 1; this.heart = Math.max(0, this.heart - d); if (this.hit <= 0) sound.play('hurt'); if (this.heart <= 0 && this.c.id === 'hoshi' && !this.saved) { this.saved = true; this.heart = 35; this.g.hud.pop('星が、灯をつないだ') } if (this.heart <= 0) { this.phase = 'end'; this.g.hud.fight(this); void this.g.settled(false); return } this.shift(); this.ready() }
  draw(p: Painter, t: number) {
    const h = this.g.hero, w = this.w, [hx, hy] = h.hand, wx = w.x, wy = w.y; for (const f of this.fx) {
      const u = f.t; if (f.k === 'untie') { p.flat(); const C: RGB[] = [[0.6, 0.95, 1], [1, 0.75, 0.9], [1, 0.9, 0.7]]; for (let i = 0; i < 5; i++) { let x = hx, y = hy; const e = Math.min(1, u * 1.7 - i * 0.06), al = Math.max(0, 1 - Math.max(0, u - 1) * 1.3); for (let j = 1; j <= 18; j++) { const q = (j / 18) * Math.max(0, e), X = hx + (wx - hx) * q, Y = hy + (wy - hy) * q + Math.sin(q * 7 + u * 5 + i * 1.3) * 46 * Math.sin(q * 3.1); p.seg(x, y, X, Y, 2.6, 2.6, C[i % 3], al * 0.9); x = X; y = Y } } }
      if (f.k === 'hear') { p.flat(); for (let i = 0; i < 4; i++) { const q = (u * 0.8 + i * 0.25) % 1, r = 210 * (1 - q) + 30; this.circle(p, wx + (h.x - wx) * q, wy + (h.y + 330 - wy) * q, r, 2.2, [0.6, 0.85, 1], q * (1 - q) * 3.4 * Math.max(0, 1 - u / 1.9)) } }
      if (f.k === 'recall') { p.glows(); for (let i = 0; i < 26; i++) { const q = Math.min(1, Math.max(0, u * 0.9 - (i % 9) * 0.05)), a = i * 2.4; p.glow(h.x + 60 + (wx - h.x) * q * (0.75 + (i % 5) * 0.08) + Math.cos(a) * 60, h.y + 300 + Math.sin(q * 3.1) * 170 + Math.sin(a) * 60, 13, i % 2 ? [1, 0.85, 0.55] : [0.7, 0.9, 1], Math.sin(q * 3.1) * 0.9) } }
      if (f.k === 'forgive') { p.glows(); const q = Math.min(1, u / 1.4); p.glow(h.x + (wx - h.x) * q, h.y + 260 + (wy - h.y - 260) * q, 150 + 260 * q, [1, 0.66, 0.42], Math.sin(q * 3.1) * 0.75) }
      if (f.k === 'send') { p.glows(); for (let i = 0; i < 40; i++) { const q = Math.max(0, u * 0.7 - (i % 10) * 0.04), a = i * 2.4; p.glow(wx + Math.cos(a) * 130 * (1 + q), wy + Math.sin(a) * 110 + q * q * 620, 12, [1, 0.88, 0.66], Math.max(0, 1 - q) * 0.9) } }
      if (f.k === 'sigh') { const q = Math.min(1, u / 0.95); p.glows(); for (let i = 0; i < 9; i++) { const v = Math.max(0, q - i * 0.035); p.glow(wx + (h.x - wx) * v, wy + (h.y + 220 - wy) * v + Math.sin(i * 2 + u * 5) * 46, 90 - i * 5, [0.2, 0.16, 0.42], -0.5 * Math.sin(Math.min(1, u / 1.5) * 3.1), 60) } p.leaves(); for (let i = 0; i < 16; i++) { const v = Math.max(0, q - (i % 8) * 0.03); p.spin(wx + (h.x - wx) * v, wy + (h.y + 220 - wy) * v + Math.sin(i * 1.7 + u * 6) * 80, 13, 7, u * 6 + i, [0.42, 0.36, 0.72], 0.9 * Math.sin(Math.min(1, u / 1.4) * 3.1)) } }
      if (f.k === 'bark') { p.flat(); for (let i = 0; i < 3; i++) { const q = u * 1.6 - i * 0.16; if (q > 0 && q < 1) this.circle(p, this.g.mate.x + 60, this.g.mate.y + 110, 40 + q * 420, 4, [0.75, 0.65, 1], (1 - q) * 0.9) } } if (f.k === 'spark') { p.glows(); const q = u / 0.7; if (q < 1) for (let i = 0; i < 14; i++) { const a = i * 0.45, o = this.phase === 'sigh' ? [h.x, h.y + 230] : [wx, wy]; p.glow(o[0] + Math.cos(a) * 250 * q, o[1] + Math.sin(a) * 250 * q, 16 * (1 - q) + 4, [1, 0.95, 0.7], 1 - q) } }
    }
    if ((this.phase === 'act' && this.act !== 'send') || this.phase === 'sigh') { const x = this.phase === 'act' ? wx : h.x + 6, y = this.phase === 'act' ? wy : h.y + 230, R = 150, k = this.ring, r = R * Math.max(0.4, 1 + (1 - k) * 1.25), c: RGB = this.hit > 0 ? [1, 0.95, 0.65] : this.hit < 0 ? [0.55, 0.55, 0.75] : [1, 1, 1], al = Math.max(0, Math.min(1, (1.35 - k) * 4)); p.flat(); this.circle(p, x, y, R, 3, [1, 0.85, 0.5], 0.75 * al); if (!this.hit) this.circle(p, x, y, r, 5, c, 0.95 * al) } void t
  }
  private circle(p: Painter, x: number, y: number, r: number, w: number, c: RGB, a: number) { if (a <= 0.01) return; let q = x + r, s = y; for (let i = 1; i <= 72; i++) { const v = (i / 72) * Math.PI * 2, X = x + Math.cos(v) * r, Y = y + Math.sin(v) * r; p.seg(q, s, X, Y, w, w, c, a); q = X; s = Y } }
}
