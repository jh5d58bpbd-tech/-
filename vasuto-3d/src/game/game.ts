import { Frustum, InstancedMesh, LinearFilter, LinearMipmapLinearFilter, Matrix4, PerspectiveCamera, Scene, Sphere, Vector2, Vector3, Vector4, WebGLRenderTarget, WebGLRenderer, HalfFloatType } from 'three'
import type { Object3D } from 'three'
import { Input } from '../core/input'
import { Governor, TIERS } from '../core/quality'
import { sound } from '../core/audio'
import { Cinematic, Effects } from '../fx/effects'
import { Post } from '../fx/post'
import { Hud } from '../ui/hud'
import { U } from '../world/material'
import { applyTone } from '../world/palette'
import { Moon, buildSky } from '../world/sky'
import { PLACE, Stage, WAY } from '../world/stage'
import { Follow } from './camera'
import { Enemy } from './enemy'
import type { Physics } from './physics'
import { MINDS } from './minds'
import { Pal } from './pal'
import { Player } from './player'
import { CAST, MATES, chosen, free, partner } from './cast'
import type { Lock } from './cast'
import type { Cast } from './cast'
import { keep, save } from './save'
import { loadPerson, person } from '../actors/people'

const DT = 1 / 60
/** はじまりの三十秒。本人の物語の言葉から */
const TALE: [number, string][] = [[0, 'ネオンの街、バスート。夜になると、だれもが少しだけ昔を思い出す。'], [7.5, 'ユキは、街の思い出を集める配達人。相棒のモクは、思いの気配を先に感じる。'], [15, '言えなかった思いは、固まって怨霊になる。倒すのではなく、波動でほどいて、見送る。'], [22.5, '八つの思いをほどくと、駅に灯りがともる。思い出を届けに、駅へ。'], [30, '']]
export type Mode = 'title' | 'intro' | 'play' | 'pause' | 'over' | 'clear'

export class Game {
  scene = new Scene(); r: WebGLRenderer; cam = new Follow(); input: Input; snd = sound; hud = new Hud(); cine = new Cinematic(); fx: Effects; stage: Stage; player: Player; pal: Pal; enemies: Enemy[]; post: Post; moon: Moon; gov: Governor
  state: Mode = 'title'; stop = 0; slow = 0; glitch = 0; calm = matchMedia('(prefers-reduced-motion: reduce)').matches; time = 0; private acc = 0; private clock = 0; private last = 0; private ref = new WebGLRenderTarget(4, 4, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter }); private mcam = new PerspectiveCamera(); private arena = 0; private closed: { c: { setEnabled(b: boolean): void } }[] = []; private low = 0; private kal = 0; private waveT = -1; private learned = new Set<string>(); private endT = 0; private even = 16.7; private open = 0.15; frozen = false
  constructor(public ph: Physics, canvas: HTMLCanvasElement) {
    this.r = new WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false }); this.r.autoClear = true; applyTone(); buildSky(this.r, this.scene)
    this.stage = new Stage(this.scene, ph); this.moon = new Moon(this.scene); this.fx = new Effects(this.scene, ph, this.cam.cam); this.input = new Input(canvas, document.querySelector<HTMLElement>('#stick')!)
    this.player = new Player(this, PLACE.start); this.pal = new Pal(this, PLACE.start); this.enemies = PLACE.foes.map((p, i) => new Enemy(this, new Vector3(...p), i >= PLACE.arenaFrom, MINDS[i])); this.post = new Post(this.r, this.scene, this.cam.cam)
    for (let i = 0; i < 14; i++) { const a = -0.42 + (i / 13) * 0.84, w = ph.box(Math.sin(a) * 23.6, 5, -34 + Math.cos(a) * 23.6, 1.9, 5, 0.3, a); w.setEnabled(false); this.closed.push({ c: w }) }
    this.gov = new Governor((t) => this.quality(t)); this.quality(this.gov.tier); addEventListener('resize', () => this.quality(this.gov.tier)); this.input.onPause = () => this.pause(); document.addEventListener('visibilitychange', () => { if (document.hidden && this.state === 'play') this.pause() })
  }
  /** 最初に歩ける所まで作る。題字を出す前に一度すべてを描き、遊んでいる途中の引っかかりを防ぐ */
  async open1(all: boolean) {
    const rest = () => new Promise((r) => setTimeout(r)); await this.stage.first; while (this.stage.build() || (all && this.stage.waiting)) await rest()
    this.stage.bakeShadow(this.r, this.scene); this.home(false); const hid: Object3D[] = []; this.scene.traverse((o) => { if (!o.visible && !(o instanceof InstancedMesh)) { o.visible = true; hid.push(o) } }); const w = this.r.getSize(new Vector2()); this.post.composer.setSize(32, 32, false); this.advance(1 / 60); const old = this.r.getRenderTarget(); this.r.setRenderTarget(this.ref); if (this.r.extensions.has('KHR_parallel_shader_compile')) try { await this.r.compileAsync(this.scene, this.cam.cam) } catch { /* 描くときに作られる */ } this.r.setRenderTarget(old); hid.forEach((o) => { o.visible = true }); this.render(); hid.forEach((o) => { o.visible = false }); this.post.composer.setSize(w.x, w.y, false); this.quality(this.gov.tier)
  }
  private flip = new Matrix4().makeScale(1, -1, 1); private more = 0
  /** 裏で読みおわった店を、一種類ずつ街へ足す */
  private grow(dt: number) { this.more -= dt; if (this.more > 0 || !this.stage.waiting) return; this.more = 0.12; this.stage.build() }
  private fr = new Frustum(); private ball = new Sphere(); private pv = new Matrix4()
  sees(p: Vector3) { this.ball.center.set(p.x, p.y + 1.2, p.z); this.ball.radius = 3.4; if (this.fr.intersectsSphere(this.ball)) return true; this.ball.center.y *= -1; return this.fr.intersectsSphere(this.ball) }
  private moonP = new Vector3()
  get playing() { return this.state === 'play' }
  private quality(t: number) {
    const q = TIERS[t], w = innerWidth, h = innerHeight, pr = Math.min(devicePixelRatio, q.pr); this.r.setPixelRatio(pr); this.r.setSize(w, h, false); this.post.composer.setSize(w, h, false); this.post.composer.multisampling = Math.min(q.msaa, this.r.capabilities.maxSamples); this.cam.cam.aspect = w / h; this.cam.cam.updateProjectionMatrix(); this.stage.mist.count = Math.round(26 * q.mist); this.stage.lod = q.lod; this.fx.motes(q.motes)
    const v = this.r.getDrawingBufferSize(new Vector2()); this.ref.setSize(Math.max(4, Math.round(v.x * q.mirror)), Math.max(4, Math.round(v.y * q.mirror))); const u = this.stage.floor.uniforms; u.uRef.value = this.ref.texture; u.uRefOn.value = q.mirror ? 1 : 0; u.uRes.value = [v.x, v.y]; this.fx.scale.value = v.y * 0.95
  }
  /** 人物を選ぶ場面。月を背に、こちらを向いて立つ */
  picking = false; onWear: (c: Cast) => void = () => {}
  pick() { this.home(false); this.picking = true; this.hud.screen('cast'); this.show(chosen()) }
  show(c: Cast) { const P = this.player; this.wear(c); P.rig.mesh.material.uniforms.uSil.value = free(c) ? 0 : 1; P.look(0.16); this.pal.reset(new Vector3(1.85, 0.02, -15.6), -0.3); const at = P.pos; this.fx.sigil(c.style === 'spiral' ? 7 : 6, new Vector3(at.x, at.y + 0.08, at.z), 2.2, 1.6, { flat: true, v: 1 }); this.onWear(c) }
  /** 着替える。まだ体を読めていない人は、読めしだい現れる */
  private wear(c: Cast) { const P = this.player; P.wear(c); if (!person(c.id)) void loadPerson(c.id).then(() => { if (P.cast === c) P.wear(c) }) }
  /** はじまりの場面。いつでも飛ばせる */
  intro = 0; private part = -1; private run = 0
  begin(sound: boolean) { this.start(sound); this.input.enabled = false; this.input.clear(); this.state = 'intro'; this.intro = 1e-3; this.part = -1; this.hud.wipe(); this.hud.screen('intro') }
  private tell(dt: number) {
    if (this.state !== 'intro') return; this.intro += dt; const i = TALE.findIndex((_, k) => k === TALE.length - 1 || this.intro < TALE[k + 1][0]); if (this.intro >= 30) return this.enter(); if (i === this.part) return; this.part = i; this.hud.tale(TALE[i][1])
    const P = this.player; if (i === 1) { P.look(0.12); this.pal.reset(new Vector3(1.5, 0.02, 54.5), -0.2) } else if (i === 2) { P.look(Math.PI); this.pal.reset(PLACE.start) }
  }
  /** 場面を終えて、歩きはじめる */
  enter() { if (this.state !== 'intro') return; this.intro = 0; const g = this.player; g.reset(PLACE.start); this.pal.reset(PLACE.start); this.cam.snap(PLACE.start); this.state = 'play'; this.hud.screen('play'); this.input.clear(); this.input.enabled = true; this.hud.area('灯りの商店街', '夕方の街をぬけて、駅へ'); this.last = performance.now() }
  start(sound: boolean) { this.picking = false; this.player.rig.mesh.material.uniforms.uSil.value = 0; this.wear(chosen()); this.pal.wear(partner()); this.onWear(this.player.cast); this.snd.on = sound; this.snd.keep(); this.snd.play('ui'); this.intro = 0; this.reset(); this.state = 'play'; this.hud.screen('play'); this.input.enabled = true; this.hud.area('灯りの商店街', '夕方の街をぬけて、駅へ'); this.last = performance.now() }
  /** はじめる前に、まだ会えていなかった人と相棒 */
  private away: { id: string; name: string; lock?: Lock }[] = []
  /** いま会えるようになった名前 */
  private get found() { return this.away.filter((c) => free(c)) }
  reset() { this.run++; this.hud.wipe(); this.away = [...CAST, ...MATES].filter((c) => !free(c)); this.meeting = 0; this.player.reset(PLACE.start); this.pal.reset(PLACE.start); this.enemies.forEach((e) => e.reset()); this.cam.snap(PLACE.start); this.time = 0; this.arena = 0; this.close(false); this.stop = this.slow = this.glitch = 0; this.cine.now = null; this.input.clear(); this.endT = 0; this.open = 0.15; this.kal = 0; this.stage.beacon.visible = false; this.waveT = -1 }
  /** 題字の場面。駅前広場に立つ */
  home(show = true) { this.picking = false; this.player.rig.mesh.material.uniforms.uSil.value = 0; this.wear(chosen()); this.pal.wear(partner()); this.reset(); this.state = 'title'; this.player.reset(new Vector3(0.1, 0.02, -15.2)); this.player.yaw = Math.PI - 0.25; this.pal.reset(new Vector3(0.05, 0.02, -15.95), Math.PI - 0.35); this.ph.world.step(); if (show) this.hud.screen('title') }
  pause() { if (this.state === 'play') { this.state = 'pause'; this.hud.screen('pause'); this.input.clear(); this.input.enabled = false; if (document.pointerLockElement) document.exitPointerLock(); this.snd.pause(true) } else if (this.state === 'pause') { this.state = 'play'; this.hud.screen('play'); this.input.enabled = true; this.snd.pause(false) } }
  over() { if (this.state !== 'play') return; this.state = 'over'; this.hud.tip(''); this.hud.mark(null, 0); this.input.clear(); this.input.enabled = false; this.snd.play('over'); this.slow = 1; this.hud.arrow(null); if (document.pointerLockElement) document.exitPointerLock(); setTimeout(() => { if (this.state === 'over') this.hud.screen('over') }, 1700) }
  private told = new Set<string>()
  private close(b: boolean) { this.closed.forEach((e) => e.c.setEnabled(b)) }
  /** 同時に斬りかかる敵は二体まで。囲まれても見て返せる */
  token(e: Enemy) { return this.enemies.filter((o) => o !== e && o.state === 'attack').length < 2 }
  nearest(r: number) { let b: Enemy | null = null, q = r; for (const e of this.enemies) if (e.fighting) { const d = Math.hypot(e.pos.x - this.player.pos.x, e.pos.z - this.player.pos.z); if (d < q) { q = d; b = e } } return b }
  get left() { return this.enemies.filter((e) => e.alive).length }
  fell(e: Enemy) { this.snd.play('die'); const had = this.found.length; keep({ total: save.total + 1, best: Math.max(save.best, this.enemies.length - this.left) }); const got = this.found; if (got.length > had) { const n = got.filter((c) => !this.told.has(c.id)); n.forEach((c) => this.told.add(c.id)); const run = this.run; setTimeout(() => { if (this.run === run && this.state === 'play' && n.length) { this.hud.note(`${n.map((c) => c.name).join('、')}に会えるようになった`, 3200); this.snd.play('seal') } }, 1500) } this.player.heal(16); this.stop = 0.12; this.slow = 0.28; const c = new Vector3(e.pos.x, e.pos.y + 1.5, e.pos.z); this.fx.sigil(6, new Vector3(c.x, e.pos.y + 0.08, c.z), 3, 1.8, { flat: true, v: 1 }); this.fx.sigil(4, c, 2.4, 1.2); this.fx.burst(c.x, c.y, c.z, 40, 5, [[1.6, 0.9, 0.4], [1.5, 0.4, 0.7], [0.4, 1.1, 1.5]], { life: 1.2, g: -1.5, size: 0.11 }); this.fx.burst(c.x, c.y, c.z, 30, 3, [[1.4, 0.5, 0.72], [1.4, 0.78, 0.62]], { ring: 0.9, kind: 1, life: 2.6, g: -0.5, size: 0.25 }); this.fx.burst(c.x, c.y, c.z, 1, 0.1, [[1.7, 0.85, 0.35]], { kind: 3, life: 6, g: -1.5, size: 1.5 }); this.fx.burst(c.x, c.y, c.z, 5, 1, [[1.6, 0.75, 0.35]], { kind: 3, life: 4.5, g: -1.8, size: 0.55 }); this.hud.memory(e.mind.name, e.mind.line, this.player.state === 'special' ? 1.3 : 0); this.snd.play('memory'); if (!this.left) setTimeout(() => this.snd.play('seal'), 700) }
  wave(p: Vector3) { this.waveT = 0; this.stage.floor.uniforms.uWave.value = [p.x, p.z, 0.75, 0] }
  /** 物語の進み。残りの思い、広場の幕、見送る場所 */
  private rules(dt: number) {
    const P = this.player.pos; if (this.state !== 'play') return; this.time += dt; const inA = Math.hypot(P.x, P.z + 34) < 19, arenaLeft = this.enemies.filter((e) => e.arena && e.alive).length
    if (inA && arenaLeft && !this.arena) { this.arena = 1; this.close(true); this.enemies.forEach((e) => { if (e.arena) e.wake() }); this.hud.area('駅前広場', '三つの思いが待っている'); this.cam.shake(0.4) } if (this.arena === 1 && !arenaLeft) { this.arena = 2; this.close(false) }
    const n = this.left; if (n) { let b = '', q = 1e9; for (const e of this.enemies) if (e.alive) { const d = Math.hypot(e.pos.x - P.x, e.pos.z - P.z); if (d < q) { q = d; b = e.arena ? '駅前広場' : e.pos.x < -12 ? '川べりの公園' : e.pos.x > 12 ? (e.pos.y > 2 ? '屋上庭園' : '裏通り') : '商店街' } } this.hud.goal(`思いをほどく　残り${n}`, `いちばん近い気配：${b}`) }
    else { this.stage.beacon.visible = true; this.hud.goal('灯りを届ける', '石段の上の、駅へ'); if (P.distanceTo(PLACE.altar) < 2.4) this.finish() }
    // 操作の手ほどき。やってみたら次へ進む
    const p = this.player, t = this.input.touch, L = this.learned; if (p.speed > 3) L.add('move'); if (p.state === 'attack') L.add('attack'); if (p.state === 'dodge') L.add('dodge'); if (p.state === 'guard') L.add('guard'); if (p.state === 'special') L.add('special'); if (p.state === 'beam') L.add('beam'); if (p.state === 'listen') L.add('listen'); if (this.pal.call < 1) L.add('pal'); const near = !!this.nearest(9)
    this.guide(dt); this.hud.tip(!L.has('move') && !near ? (t ? '左側をなぞって歩く　右側で見まわす' : 'WASDで歩く　マウスで見まわす') : !near && !L.has('attack') ? '床の灯りをたどると、思いの居場所へ着く' : near && !L.has('attack') ? (p.style === 'spiral' ? (t ? '「渦」で相手の足もとに渦を開く' : '左クリックで相手の足もとに渦を開く') : p.style === 'wave' ? (t ? '「波」で波動を放つ　続けて三連' : '左クリックで波動を放つ　続けて三連') : t ? '「斬」で思いをほどく　続けて三連' : '左クリックで思いをほどく　続けて三連') : near && !L.has('guard') ? (t ? '床が光ったら「守」で受けとめる' : '床が光ったら 右クリックで受けとめる') : near && p.style === 'wave' && !L.has('beam') ? (t ? '「波」を長押しでため、離すと大波' : '左クリック長押しでため、離すと大波') : near && p.style === 'spiral' && !L.has('listen') ? (t ? '「渦」を長押しで声を聞き、離すと癒える' : '左クリック長押しで声を聞き、離すと癒える') : near && !L.has('dodge') ? (t ? '「躱」で身をかわす' : 'Space で身をかわす') : near && !L.has('pal') ? (t ? '足あとのボタンで、モクの遠吠えが思いを足止めする' : 'R でモクの遠吠え　思いを足止めする') : p.ki >= 100 && !L.has('special') ? (t ? '花が満ちた　「満灯」' : '花が満ちた　Eで満灯') : '')
  }
  private way: [number, number, number] | null = null; private wayT = 0; private glowK = 0; private hop: Record<string, Record<string, string>> | null = null
  /** 目的地まで、床の灯りで導く。道の点は WAY にまとめてある */
  private guide(dt: number) {
    const P = this.player.pos; this.wayT -= dt
    if (this.wayT <= 0) {
      this.wayT = 0.3; let to = PLACE.altar, q = 1e9; for (const e of this.enemies) if (e.alive) { const d = e.pos.distanceTo(P); if (d < q) { q = d; to = e.pos } }
      if (!this.hop) { this.hop = {}; for (const a of Object.keys(WAY)) { const from: Record<string, string> = { [a]: a }, o = [a]; for (let i = 0; i < o.length; i++) for (const n of WAY[o[i]][3]) if (!from[n]) { from[n] = o[i]; o.push(n) } this.hop[a] = from } }
      const near = (v: Vector3) => { let b = 'a', w = 1e9; for (const [k, n] of Object.entries(WAY)) { const d = Math.hypot(n[0] - v.x, n[1] - v.z) + Math.abs(n[2] - v.y) * 5; if (d < w) { w = d; b = k } } return b }
      const flat = Math.abs(to.y - P.y) < 1.2, a = near(P), b = near(to); if ((q < 12 && flat && this.clear(P, to)) || (a === b && flat)) this.way = [to.x, to.z, to.y]
      else { let n = a; if (a !== b) { const next = this.hop[b][a], A = WAY[a], N = WAY[next], ab = Math.hypot(N[0] - A[0], N[1] - A[1]), pn = Math.hypot(N[0] - P.x, N[1] - P.z); if (pn < ab + 0.6 || Math.hypot(A[0] - P.x, A[1] - P.z) < 2.6) n = next } const e = WAY[n]; this.way = [e[0], e[1], e[2]] }
    }
    const on = this.way && !this.nearest(9) && this.player.state !== 'special' ? 1 : 0; this.glowK += (on - this.glowK) * Math.min(1, dt * 3); if (this.way) (this.stage.floor.uniforms.uGuide.value as Vector4).set(this.way[0], this.way[1], this.glowK, 0)
    if (this.way) this.hud.arrow(on ? Math.atan2(this.way[0] - P.x, this.way[1] - P.z) - this.cam.yaw : null)
  }
  private clear(a: Vector3, b: Vector3) { const o = new Vector3(a.x, a.y + 1, a.z), d = new Vector3(b.x - a.x, 0, b.z - a.z), l = d.length(); return this.ph.sweep(o, d.normalize(), l, 0.3) > l - 0.6 }
  private finish() { this.state = 'clear'; this.input.clear(); this.input.enabled = false; if (document.pointerLockElement) document.exitPointerLock(); this.snd.play('clear'); this.wave(PLACE.altar); this.hud.tip(''); this.hud.arrow(null); for (let i = 0; i < 14; i++) this.fx.burst(PLACE.altar.x + Math.sin(i * 2.4) * (2 + i * 0.5), PLACE.altar.y + 0.6, PLACE.altar.z + Math.cos(i * 2.4) * (2 + i * 0.4), 1, 0.3, [[1.7, 0.85, 0.35]], { kind: 3, life: 9, g: -0.9, size: 0.9 }); this.fx.burst(PLACE.altar.x, PLACE.altar.y + 1, PLACE.altar.z, 200, 9, [[1.7, 1.1, 0.4], [0.3, 1.4, 1.7], [1.6, 0.3, 1.1]], { life: 2.4, g: -2, size: 0.13 }); this.player.yaw = Math.PI; this.cine.play({ len: 9, steps: [[0.1, () => this.fx.sigil(4, new Vector3(PLACE.altar.x, PLACE.altar.y + 0.1, PLACE.altar.z), 6, 5, { flat: true })]], cam: (t) => ({ yaw: Math.sin(t * 0.2) * 0.25, pitch: -0.12, dist: 6.5 + t * 0.35, k: 2 }) }); this.hud.result(this.time, this.player.hurtSum); keep({ clear: true, clears: save.clears + 1, best: this.enemies.length }); const news = this.found, met = CAST.find((c) => c.id === 'cosmos' && news.includes(c)) ?? CAST.filter((c) => news.includes(c)).pop(); this.hud.met(news.length ? `${news.map((c) => c.name).join('、')}を選べるようになった` : ''); const end = () => { if (this.state === 'clear') this.hud.screen('clear') }; if (met) setTimeout(() => { if (this.state === 'clear') { this.meet(met); setTimeout(end, 5200) } }, 3600); else setTimeout(end, 4600) }
  /** 新しい人物が目をさます、短い場面。大きな月の前で、渦と編み込みがほどける */
  meeting = 0
  private meet(c: Cast) { const P = this.player, at0 = new Vector3(0.1, 0.02, -15.2); this.meeting = 1e-3; this.hud.greet(c.name, c.id === 'cosmos' ? '星と土の声をきく人が、目をさました' : c.line); this.kal = 0; this.waveT = -1; this.stage.beacon.visible = false; this.cine.now = null; this.wear(c); P.reset(at0); P.look(0.08); this.pal.reset(new Vector3(1.85, 0.02, -15.6), -0.3); const p = P.pos, at = new Vector3(p.x, p.y + 0.09, p.z); this.snd.play('listen'); this.snd.play('special'); this.hud.screen('meet'); this.fx.sigil(7, at, 4, 5, { flat: true }); this.fx.sigil(7, new Vector3(p.x, p.y + 3.4, p.z - 9), 4.6, 5, { q: this.cam.cam.quaternion.clone().identity() })
    this.cine.play({ len: 9, steps: [0.05, 0.6, 1.3, 2.1, 3, 4].map((t) => [t, () => { P.stir(20); this.fx.burst(p.x, p.y + 0.4, p.z, 22, 2.4, [[0.3, 1.4, 1.5], [0.8, 0.4, 1.7], [1.6, 0.6, 0.35]], { ring: 1.3, life: 2.2, g: -1.4, size: 0.1 }) }] as [number, () => void]) }) }
  /** 一コマ分だけ世界を進める */
  step(dt: number) {
    this.cine.update(dt); const s = this.cine.now?.slow?.(this.cine.t) ?? 1; if (this.meeting) this.meeting += dt; this.tell(dt); if (this.state === 'title') { this.player.rig.pose(this.idlePose(), 6, dt) } else this.player.step(dt); this.pal.step(dt); for (const e of this.enemies) e.step(dt * s); this.rules(dt); this.ph.world.timestep = dt; this.ph.world.step(); this.player.settle(); this.pal.settle(); for (const e of this.enemies) e.settle()
  }
  private idlePose() { const b = Math.sin(this.clock * 1.6); if (this.picking || this.player.style === 'spiral') return this.player.rest(this.clock); if (this.player.style === 'wave') return { spine: [2 + b, -10, 0], head: [-10, 6, 0], armR: [-20 + b, 0, -34], foreR: [-62, -30, 0], handR: [66, 0, 0], armL: [4, 0, 12], foreL: [-18, 0, 0], legL: [0, 0, 5], legR: [0, 0, -6], skirt: [16 + b * 5, 6, 0], hair: [20 + b * 7, 14 + b * 5, 0] } as const as unknown as Parameters<Player['rig']['pose']>[0]; return { spine: [2 + b, -10, 0], head: [-10, 6, 0], armR: [10, 0, -16], foreR: [-14, 0, 0], handR: [74, 0, 0], armL: [4, 0, 14], foreL: [-20, 0, 0], legL: [0, 0, 5], legR: [0, 0, -6], skirt: [16 + b * 5, 6, 0], hair: [20 + b * 7, 14 + b * 5, 0], saya: [20, 12, 0] } as const as unknown as Parameters<Player['rig']['pose']>[0] }
  frame(now: number) { const ms = now - this.last; this.last = now; if (ms <= 0) return; if (!document.hidden) this.gov.tick(ms); this.even += (ms - this.even) * 0.15; const d = Math.abs(ms - this.even) < 5 ? this.even : ms; this.advance(Math.min(0.1, d / 1000)); this.render() }
  advance(real: number) {
    if (this.state === 'pause' || this.frozen) return; let dt = real; if (this.stop > 0) { this.stop -= real; dt = real * 0.04 } else if (this.slow > 0) { this.slow -= real; dt = real * 0.3 } this.clock += dt; this.acc += dt; let n = 0; while (this.acc >= DT && n++ < 7) { this.step(DT); this.acc -= DT } if (n >= 7) this.acc = 0
    const k = Math.min(1, this.acc / DT), c = this.cam.cam; this.player.sync(Math.max(dt, 1e-4), k); this.pal.sync(k); this.cam.update(this, real); c.updateMatrixWorld(); this.fr.setFromProjectionMatrix(this.pv.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); for (const e of this.enemies) e.sync(Math.max(dt, 1e-4), k); this.fx.update(dt); this.grow(real); this.stage.arrange(c, TIERS[this.gov.tier].mirror > 0)
    if (this.picking || this.meeting) { const p = this.player.view; (U.uBeamA.value as Vector4).set(p.x - 0.9, p.y + 2, p.z + 2, 0.75); (U.uBeamB.value as Vector4).set(p.x - 0.9, p.y + 2, p.z + 2, -1) }
    const near = this.nearest(16); this.snd.heat += ((this.state === 'play' ? (near ? 1 : this.arena === 1 ? 0.9 : 0.15) : 0.05) - this.snd.heat) * Math.min(1, real * 1.5); this.snd.tick()
    this.glitch = Math.max(0, this.glitch - real * 2.6); const P = this.player; this.low += ((this.state === 'over' ? 1 : P.hp < 30 && this.state === 'play' ? 0.45 : 0) - this.low) * Math.min(1, real * 2.5); this.kal += ((this.cine.now && P.state === 'special' && this.cine.t > 0.5 ? 0.2 : this.state === 'clear' && !this.meeting ? 0.35 : 0) * (this.calm ? 0.3 : 1) - this.kal) * Math.min(1, real * 5)
    const po = this.post; po.set('hit', this.glitch); po.set('rush', P.state === 'dodge' ? 0.4 : P.state === 'beam' ? 0.12 + P.power * 0.12 : P.state === 'special' && this.cine.t > 0.5 ? 0.3 : 0); po.set('low', this.low); po.set('kal', this.kal); po.set('calm', this.calm ? 1 : 0); po.set('tm', this.clock % 100); { const m = this.moonP.copy(this.moon.at).project(c), on = m.z < 1 ? Math.max(0, 1 - Math.max(0, Math.hypot(m.x, m.y) - 0.7) * 1.2) : 0; po.set('rays', on * TIERS[this.gov.tier].rays); (po.finish.uniforms.get('moon')!.value as Vector2).set(m.x * 0.5 + 0.5, m.y * 0.5 + 0.5) }
    U.uTime.value = this.clock; U.uBeat.value = Math.pow(1 - ((this.clock * 112) / 60 % 1), 2.4) * this.snd.heat * (this.calm ? 0.3 : 1); (U.uHero.value as Vector3).set(P.view.x, P.view.y + 1, P.view.z)
    const f = this.stage.floor.uniforms; f.uArena.value += ((this.arena === 1 ? 1 : this.arena === 2 ? 0.6 : 0.12) - f.uArena.value) * Math.min(1, real * 1.4); if (this.waveT >= 0) { this.waveT += dt * 0.9; f.uWave.value[3] = this.waveT > 1 ? (this.waveT = -1) : this.waveT }
    const lift = (o: { visible: boolean; material: unknown }, k: number) => { const u = (o.material as { uniforms: Record<string, { value: number }> }).uniforms.uK; u.value += (k - u.value) * Math.min(1, real * 2); o.visible = u.value > 0.02 }; lift(this.stage.barrier as never, this.arena === 1 ? 1 : 0); lift(this.stage.beacon as never, (this.state === 'play' && !this.left) || this.intro > 23 ? 1 : this.state === 'clear' ? 1.6 : 0)
    if (this.state === 'clear') this.endT += real; this.open += ((this.state === 'clear' ? 1 : 0.15 + (1 - this.left / this.enemies.length) * 0.35 + (P.state === 'special' ? 0.3 : 0)) - this.open) * Math.min(1, real * 0.9); this.moon.open = this.open; this.moon.size = 290 + (this.state === 'clear' ? Math.min(1, this.endT / 4) * 40 : 0); this.moon.update(); U.uLit.value += ((this.state === 'title' ? 1 : 0.82 + (1 - this.left / this.enemies.length) * 0.33) - U.uLit.value) * Math.min(1, real * 0.7); this.stage.update(this.clock)
    const caps = U.uCap.value as Vector4[]; caps.forEach((o) => o.set(0, -99, 0, 0)); caps[0].set(P.view.x, P.view.y, P.view.z, 1); const D = this.pal.view; caps[1].set(D.x, D.y, D.z, 0.75); let q = 2; for (const e of this.enemies) if (e.alive && e.rig.mesh.visible && q < 9 && Math.hypot(e.view.x - P.view.x, e.view.z - P.view.z) < 30) caps[q++].set(e.view.x, e.view.y, e.view.z, 1.25)
    { let e: Enemy | null = null, q = 1e9; if (this.state === 'play' && !this.nearest(12)) for (const o of this.enemies) if (o.alive && !o.fighting) { const d = o.pos.distanceTo(P.view); if (d < q) { q = d; e = o } } const m = this.stage.omen; if (e) m.position.copy(e.pos); lift(m as never, e && q > 5 ? 1 : 0); this.hud.mark(e && q > 5 ? e.pos : null, q, c) }
    this.hud.stats((P.hp / P.max) * 100, P.ki); this.hud.pal(this.pal.call); this.hud.bars(this.state === 'play' ? this.enemies : [], this.cam.cam, innerWidth, innerHeight)
  }
  /** 題字の絵が全面をおおう間は、うしろの3Dを描かない */
  veil = false
  render() { if (this.veil) return; const c = this.cam.cam; if (TIERS[this.gov.tier].mirror) this.reflect(c); this.post.composer.render() }
  /** ぬれた石のために、地面で折り返したカメラでもう一度描く */
  private reflect(c: PerspectiveCamera) {
    const m = this.mcam, f = this.flip; m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; m.projectionMatrix.copy(c.projectionMatrix); m.matrixWorld.multiplyMatrices(f, c.matrixWorld); m.matrix.copy(m.matrixWorld); m.matrixWorldInverse.copy(m.matrixWorld).invert(); m.projectionMatrixInverse.copy(c.projectionMatrixInverse)
    const f0 = this.stage.floor.uniforms, old = this.r.getRenderTarget(); m.layers.set(1); U.uMir.value = 1; f0.uRef.value = null; this.r.setRenderTarget(this.ref); this.r.clear(); this.r.render(this.scene, m); this.r.setRenderTarget(old); f0.uRef.value = this.ref.texture; U.uMir.value = 0
  }
}
