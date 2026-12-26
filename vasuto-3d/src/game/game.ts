import { Color, Frustum, InstancedMesh, LinearFilter, LinearMipmapLinearFilter, Matrix4, PerspectiveCamera, Scene, Sphere, Vector2, Vector3, Vector4, WebGLRenderTarget, WebGLRenderer, HalfFloatType } from 'three'
import type { Object3D } from 'three'
import { Input } from '../core/input'
import { Governor, TIERS } from '../core/quality'
import { sound } from '../core/audio'
import { Cinematic, Effects } from '../fx/effects'
import { Post } from '../fx/post'
import { Unravel } from '../fx/wave'
import { plainPeople } from '../world/material'
import { LOOK } from '../world/realm'
import { Hud } from '../ui/hud'
import { U } from '../world/material'
import { applyTone } from '../world/palette'
import { Moon, buildSky } from '../world/sky'
import { PLACE, Stage, WAY } from '../world/stage'
import { Follow } from './camera'
import { Enemy } from './enemy'
import type { Physics } from './physics'
import { Npc } from './npc'
import { REALM, Realm } from '../world/realm'
import { STORY } from './story'
import type { Chapter, Line } from './story'
import type { BoneName } from '../actors/rig'
import { Spirit, loadSpirit } from '../actors/spirit'
import { Pal } from './pal'
import { Player } from './player'
import { CAST, MATES, chosen, free, partner } from './cast'
import type { Cast } from './cast'
import { keep, save, unsay, word, words } from './save'
import { loadPerson, person } from '../actors/people'

const DT = 1 / 60
/** はじまりの三十秒。本人の物語の言葉から */
const TALE: [number, string][] = [[0, 'ネオンの街、バスート。夜が来るたび、灯りがひとつずつ消えていく。'], [7.5, 'ユキは、街の思い出を集める配達人。相棒のモクは、思いの気配を先に感じる。'], [15, '言えなかった思いは、固まって怨霊になる。倒すのではなく、ほどいて、見送る。'], [22.5, 'はじめは、夕方の駅。帰り道を忘れた人が、門のむこうで電車を待っている。'], [30, '']]
export type Mode = 'title' | 'intro' | 'play' | 'shift' | 'talk' | 'verse' | 'pause' | 'over' | 'clear'

export class Game {
  scene = new Scene(); r: WebGLRenderer; cam = new Follow(); input: Input; snd = sound; hud = new Hud(); cine = new Cinematic(); fx: Effects; stage: Stage; player: Player; pal: Pal; enemies: Enemy[]; realm: Realm; npc: Npc; private town: Object3D[]; post: Post; moon: Moon; gov: Governor
  state: Mode = 'title'; stop = 0; slow = 0; glitch = 0; calm = matchMedia('(prefers-reduced-motion: reduce)').matches; time = 0; private acc = 0; private clock = 0; private last = 0; private ref = new WebGLRenderTarget(4, 4, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter }); private mcam = new PerspectiveCamera(); private low = 0; private kal = 0; private waveT = -1; private learned = new Set<string>(); endT = 0; private even = 16.7; private open = 0.15; frozen = false
  constructor(public ph: Physics, canvas: HTMLCanvasElement) {
    this.r = new WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false }); this.r.autoClear = true; this.r.debug.onShaderError = (gl, p, v, f) => { const why = gl.getShaderInfoLog(f) || gl.getShaderInfoLog(v) || gl.getProgramInfoLog(p); if (plainPeople()) console.warn('人物の細かな質感を外しました', why); else console.error('描画の用意に失敗', why) }; applyTone(); buildSky(this.r, this.scene)
    this.stage = new Stage(this.scene, ph); this.moon = new Moon(this.scene); this.town = [...this.scene.children]; this.realm = new Realm(this.scene, ph, (k) => this.stage.shops[k]); this.fx = new Effects(this.scene, ph, this.cam.cam); this.input = new Input(canvas, document.querySelector<HTMLElement>('#stick')!)
    this.player = new Player(this, PLACE.start); this.pal = new Pal(this, PLACE.start); this.enemies = [0, 1, 2, 3].map((i) => new Enemy(this, PLACE.start, { name: '', tint: '#ffffff', hp: 60 }, i === 3)); this.npc = new Npc(this.scene); this.loose = new Unravel(this.scene); this.post = new Post(this.r, this.scene, this.cam.cam)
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
  private loose!: Unravel
  private moonP = new Vector3()
  get playing() { return this.state === 'play' }
  private quality(t: number) {
    const q = TIERS[t], w = innerWidth, h = innerHeight, pr = Math.min(devicePixelRatio, q.pr); this.r.setPixelRatio(pr); this.r.setSize(w, h, false); this.post.composer.setSize(w, h, false); this.post.composer.multisampling = Math.min(q.msaa, this.r.capabilities.maxSamples); this.cam.cam.aspect = w / h; this.cam.cam.updateProjectionMatrix(); this.stage.mist.count = Math.round(26 * q.mist); this.stage.lod = q.lod; this.fx.motes(q.motes); U.uFine.value = t <= 2 ? 1 : 0
    const v = this.r.getDrawingBufferSize(new Vector2()); this.ref.setSize(Math.max(4, Math.round(v.x * q.mirror)), Math.max(4, Math.round(v.y * q.mirror))); const u = this.stage.floor.uniforms; u.uRef.value = this.ref.texture; u.uRefOn.value = q.mirror ? 1 : 0; u.uRes.value = [v.x, v.y]; this.fx.scale.value = v.y * 0.95
  }
  /** 人物を選ぶ場面。月を背に、こちらを向いて立つ */
  picking = false; motion = '待つ'; private motionT = 0; move(k: string) { this.motion = k; this.motionT = this.clock } onWear: (c: Cast) => void = () => {}
  pick() { this.home(false); this.picking = true; this.motion = '待つ'; this.hud.screen('cast'); this.show(chosen()) }
  show(c: Cast) { const P = this.player; this.wear(c); P.rig.mesh.material.uniforms.uSil.value = free(c) ? 0 : 1; P.look(0.16); this.pal.reset(new Vector3(1.85, 0.02, -15.6), -0.3); const at = P.pos; this.fx.sigil(c.style === 'spiral' ? 7 : 6, new Vector3(at.x, at.y + 0.08, at.z), 2.2, 1.6, { flat: true, v: 1 }); this.onWear(c) }
  /** 着替える。まだ体を読めていない人は、読めしだい現れる */
  private wear(c: Cast) { const P = this.player; P.wear(c); if (!person(c.id)) void loadPerson(c.id).then(() => { if (P.cast === c) P.wear(c) }) }
  /** はじまりの場面。いつでも飛ばせる */
  intro = 0; private part = -1; private run = 0
  begin(sound: boolean) { this.start(sound); if (save.done.length) return; this.input.enabled = false; this.input.clear(); this.state = 'intro'; this.intro = 1e-3; this.part = -1; this.hud.wipe(); this.hud.screen('intro') }
  private tell(dt: number) {
    if (this.state !== 'intro') return; this.intro += dt; const i = TALE.findIndex((_, k) => k === TALE.length - 1 || this.intro < TALE[k + 1][0]); if (this.intro >= 30) return this.enter(); if (i === this.part) return; this.part = i; this.hud.tale(TALE[i][1])
    const P = this.player; if (i === 1) { P.look(0.12); this.pal.reset(new Vector3(1.5, 0.02, 54.5), -0.2) } else if (i === 2) { P.look(Math.PI); this.pal.reset(PLACE.start); this.enemies[0].put(new Vector3(0.5, 0, 17), { name: STORY[0].mind, tint: STORY[0].tint, hp: 60 }) } else if (i === 3) this.enemies[0].away()
  }
  /** 場面を終えて、歩きはじめる */
  enter() { if (this.state !== 'intro') return; this.intro = 0; const g = this.player; this.enemies[0].away(); const near = new Vector3(0, 0.1, 33); g.reset(near); this.pal.reset(near); this.cam.snap(near); this.state = 'play'; this.hud.screen('play'); this.input.clear(); this.input.enabled = true; this.arrive(); this.last = performance.now() }
  private arrive() { const c = this.next; if (c) this.hud.area('灯りの商店街', `${c.no}　${c.place}の、光の門へ`) }
  /** fresh なら最初の章から。そうでなければ、見送った章のつづきから */
  start(sound: boolean, fresh = false) { if (fresh || save.done.length >= STORY.length) { keep({ done: [], time: 0, hurt: 0 }); unsay() } this.picking = false; this.player.rig.mesh.material.uniforms.uSil.value = 0; this.wear(chosen()); this.pal.wear(partner()); this.onWear(this.player.cast); this.snd.on = sound; this.snd.keep(); this.snd.play('ui'); this.intro = 0; this.reset(); this.state = 'play'; this.hud.screen('play'); this.input.enabled = true; this.arrive(); this.last = performance.now() }
  /** 力が尽きたら、その章の入り口からやり直す */
  again() { const i = this.at; if (i < 0) return this.start(this.snd.on); this.start(this.snd.on); this.dive(i) }
  reset() { this.run++; document.body.classList.remove('see'); this.loose.clear(); this.wait = []; this.said = null; this.hud.wipe(); this.surface(); this.enemies.forEach((e) => e.away()); this.player.reset(PLACE.start); this.pal.reset(PLACE.start); this.cam.snap(PLACE.start); this.time = 0; this.stop = this.slow = this.glitch = 0; this.cine.now = null; this.input.clear(); this.endT = 0; this.open = 0.15; this.kal = 0; this.snd.bright = 0; this.stage.beacon.visible = false; this.waveT = -1 }
  /** 題字の場面。駅前広場に立つ */
  home(show = true) { this.picking = false; this.player.rig.mesh.material.uniforms.uSil.value = 0; this.wear(chosen()); this.pal.wear(partner()); this.reset(); this.state = 'title'; this.player.reset(new Vector3(0.1, 0.02, -15.2)); this.player.yaw = Math.PI - 0.25; this.pal.reset(new Vector3(0.05, 0.02, -15.95), Math.PI - 0.35); this.ph.world.step(); if (show) this.hud.screen('title') }
  pause() { if (this.state === 'play') { this.state = 'pause'; this.hud.screen('pause'); this.input.clear(); this.input.enabled = false; if (document.pointerLockElement) document.exitPointerLock(); this.snd.pause(true) } else if (this.state === 'pause') { this.state = 'play'; this.hud.screen('play'); this.input.enabled = true; this.snd.pause(false) } }
  over() { if (this.state !== 'play') return; this.state = 'over'; keep({ hurt: save.hurt + this.player.hurtSum, time: save.time + this.time }); this.time = 0; this.hud.tip(''); this.hud.mark(null, 0); this.input.clear(); this.input.enabled = false; this.snd.play('over'); this.slow = 1; this.hud.arrow(null); if (document.pointerLockElement) document.exitPointerLock(); setTimeout(() => { if (this.state === 'over') this.hud.screen('over') }, 1700) }
  /** 同時に斬りかかる敵は二体まで。囲まれても見て返せる */
  token(e: Enemy) { return this.enemies.filter((o) => o !== e && o.state === 'attack').length < 2 }
  nearest(r: number) { let b: Enemy | null = null, q = r; for (const e of this.enemies) if (e.fighting) { const d = Math.hypot(e.pos.x - this.player.pos.x, e.pos.z - this.player.pos.z); if (d < q) { q = d; b = e } } return b }
  /** まだ見送っていない思いの数 */
  get left() { return STORY.length - save.done.length }
  /** 次の章。終章の門は、ほかの七つを見送ると開く */
  get next(): Chapter | null { return STORY.find((_, i) => !save.done.includes(i)) ?? null }
  fell(e: Enemy) {
    this.snd.play('die'); this.player.heal(e.boss ? 40 : 12); this.stop = 0.08; this.slow = 0.34; this.loose.play(new Vector3(e.pos.x, e.pos.y + 0.05, e.pos.z), e.boss ? 1.75 : 1.25, e.boss ? 3.4 : 2.4); this.cam.breathe(e.boss ? 3.4 : 1.8); const c = new Vector3(e.pos.x, e.pos.y + 1.5, e.pos.z); this.fx.sigil(6, new Vector3(c.x, e.pos.y + 0.08, c.z), 3, 1.8, { flat: true, v: 1 }); this.fx.burst(c.x, c.y, c.z, 40, 5, [[1.6, 0.9, 0.4], [1.5, 0.4, 0.7], [0.4, 1.1, 1.5]], { life: 1.2, g: -1.5, size: 0.11 }); this.fx.burst(c.x, c.y, c.z, 30, 3, [[1.4, 0.5, 0.72], [1.4, 0.78, 0.62]], { ring: 0.9, kind: 1, life: 2.6, g: -0.5, size: 0.25 }); this.fx.burst(c.x, c.y, c.z, 1, 0.1, [[1.7, 0.85, 0.35]], { kind: 3, life: 6, g: -1.5, size: e.body ? 0.7 : 1.5 })
    if (e.boss) { this.fx.burst(c.x, c.y + (e.body ? 0.8 : 0), c.z, e.body ? 5 : 9, e.body ? 2.6 : 1.4, [[1.6, 0.75, 0.35]], { kind: 3, life: 6, g: -1.8, size: 0.6 }); this.snd.play('memory'); this.snd.bright = 1; this.realm.settle(); this.hud.goal('ほどけた', STORY[this.at].mind); this.hud.arrow(null); this.later(2.7, () => this.honour(e.pos)); this.later(6, () => this.part2()) } else if (!this.nearest(20)) this.player.see()
  }
  /** 見送る人の顔を、正面から。立ち止まって、のぼる光を見あげる */
  private honour(at: Vector3) { const P = this.player; if (this.state !== 'play') return; P.look(Math.atan2(at.x - P.pos.x, at.z - P.pos.z)); P.see(); const y = P.yaw + (this.cam.side > 0 ? 0.42 : -0.42); document.body.classList.add('see'); this.cine.play({ len: 3.2, steps: [], end: () => document.body.classList.remove('see'), cam: (t) => ({ yaw: y - t * 0.05, pitch: -0.02, dist: 1.75, k: t < 0.05 ? 400 : 3 }) }) }
  wave(p: Vector3) { this.waveT = 0; this.stage.floor.uniforms.uWave.value = [p.x, p.z, 0.75, 0] }
  /** 決めた時間のあとに起こすこと。やり直すと、まとめて消える */
  private wait: [number, () => void][] = []
  private later(t: number, f: () => void) { this.wait.push([t, f]) }
  private due(dt: number) { if (!this.wait.length) return; const go = this.wait.filter((w) => (w[0] -= dt) <= 0); if (go.length) { this.wait = this.wait.filter((w) => w[0] > 0); go.forEach((w) => w[1]()) } }
  /** いまいる精神世界の章。街にいるときは -1 */
  at = -1; private room = 0; private crew: Enemy[] = []
  private hold(m: Mode, screen: string) { this.state = m; this.hud.hush(); this.hud.screen(screen); this.hud.tip(''); this.hud.arrow(null); this.hud.mark(null, 0); this.input.clear(); this.input.enabled = false }
  private free() { this.state = 'play'; this.hud.screen('play'); this.input.clear(); this.input.enabled = true }
  /** 終章では、戦う道具をしまう */
  private still(on: boolean) { this.input.still = on; document.body.classList.toggle('still', on); this.faced = false }
  /** 終章で、二人が向き合ったか */
  faced = false
  /** 街の景色へ戻す */
  private surface() { this.realm.leave(); this.at = -1; this.snd.air(-1); this.npc.hide(); this.still(false); this.town.forEach((o) => { o.visible = true }); U.uFogK.value = 0.0078; U.uSumi.value = 1 }
  /** 光の門をくぐる。和紙が閉じるあいだに、世界を入れ替える */
  dive(i: number) {
    const c = STORY[i]; this.hold('shift', 'shift'); this.hud.paper(c.no, c.name, c.sub, this.calm); this.snd.play('special'); this.snd.bright = 0
    this.call(i); this.later(1, () => {
      this.at = i; this.snd.air(i); this.town.forEach((o) => { o.visible = false }); this.realm.enter(i); U.uFogK.value = 0.0052; U.uSumi.value = 0.6; this.player.stand(REALM.start); this.pal.reset(REALM.start); this.cam.snap(REALM.start); this.room = 0; this.stage.lamps(save.done); if (i === 7) { this.room = 2; this.crew = []; this.enemies.forEach((e) => e.away()); this.still(true); this.realm.lock(0, false); this.realm.lock(1, false) } else this.fill()
      const me = this.player.cast.id, who = i === 7 ? me : c.who, twin = who === me; this.npc.show(who, REALM.who, twin || !!c.shade); if (i === 7) this.npc.place(REALM.who, Math.PI); else this.npc.face(REALM.hero); if (c.cat) void loadPerson('cat')
    })
    this.later(3.4, () => { this.free(); this.hud.goal(c.name, i === 7 ? '影のとなりへ' : '奥へ進む') })
  }
  /** 奥で待つ怨霊を、門をくぐる間に呼んでおく。終章は戦わないので呼ばない */
  private soul: Spirit | null = null
  private call(i: number) { this.soul?.dispose(); this.soul = null; if (i === 7) return; const run = this.run; loadSpirit(i).then((d) => { if (run !== this.run) return; const s = (this.soul = new Spirit(d, i)), old = this.r.getRenderTarget(); this.r.setRenderTarget(this.ref); this.r.initTexture(d.tex); this.r.compile(s.mesh, this.cam.cam, this.scene); this.r.setRenderTarget(old) }).catch((e: unknown) => console.warn('糸の姿で続けます', e)) }
  /** 間に、思いのかけらを置く */
  private fill() { const c = STORY[this.at], n = c.rooms[this.room]; this.crew = this.enemies.slice(0, n); REALM.spots[this.room].slice(0, n).forEach(([x, z], k) => this.enemies[k].put(new Vector3(x, 0.02, REALM.z + z), { name: `${c.mind}のかけら`, tint: c.tint, hp: 34 + this.at * 4 + this.room * 6 })) }
  /** 奥で向き合う。先に話を聞く */
  private meet() {
    const c = STORY[this.at]; this.player.stand(REALM.hero); this.player.look(this.toward(REALM.hero, REALM.who)); this.pal.reset(new Vector3(REALM.hero.x + 0.2, 0.05, REALM.hero.z + 0.7), this.player.yaw); this.talk(c.open, c.choice, () => {
      this.free(); this.npc.place(REALM.aside, 0); this.npc.face(REALM.boss); this.fx.burst(REALM.who.x, 1.2, REALM.who.z, 24, 2, [[1.2, 0.9, 0.6]], { life: 1, g: -1 }); const b = this.enemies[3]; b.put(REALM.boss, { name: c.mind, tint: c.tint, hp: c.hp }); b.don(this.soul?.id === this.at ? this.soul : null); this.soul = null; this.crew = [b]; b.wake(); this.player.stand(new Vector3(0, 0.05, REALM.boss.z + 7.5)); this.cam.snap(this.player.pos); this.cam.shake(0.5); this.hud.goal(c.mind, 'ほどいて、見送る'); this.snd.play('howl', 0.5); this.fx.sigil(7, new Vector3(REALM.boss.x, 0.1, REALM.boss.z), 5, 2.4, { flat: true })
    })
  }
  /** 終章。影のとなりに立ち、ならんで街を見る。選んできた返事が、影の口から返ってくる */
  private beside() {
    const c = STORY[7], ids = STORY.map((_, i) => i).filter((i) => i < 7 && words[i] !== undefined); for (let i = 0; i < 7; i++) this.realm.kindle(i)
    this.player.stand(REALM.beside); this.player.look(Math.PI); this.pal.reset(new Vector3(REALM.beside.x + 0.75, 0.05, REALM.beside.z + 0.35), Math.PI); this.npc.place(REALM.who, Math.PI)
    this.talk([c.open[0], ...ids.map((i): Line => [c.as, `「${STORY[i].choice[words[i]][0]}」`]), ...c.open.slice(1)], c.choice, () => {
      this.faced = true; this.npc.unveil(); this.npc.face(REALM.beside); this.player.look(this.toward(REALM.beside, REALM.who)); this.realm.settle(); this.snd.bright = 1; this.snd.play('memory'); this.talk(c.after, [], () => { this.sent(7); this.finish() })
    }, ids)
  }
  /** 見送ったことを記録し、新しく歩けるようになった人の名を返す */
  private sent(i: number) { const had = [...CAST, ...MATES].filter((o) => !free(o)); keep({ done: [...save.done, i], met: [...new Set([...save.met, i])], total: save.total + 1, best: Math.max(save.best, save.done.length + 1), time: save.time + this.time, hurt: save.hurt + this.player.hurtSum }); this.time = 0; this.player.hurtSum = 0; return had.filter((o) => free(o)).map((o) => o.name) }
  /** ほどけたあと。言えなかったひと言を聞き、章の一文で閉じる */
  private part2() {
    if (this.state !== 'play' || this.at < 0) return; const i = this.at, c = STORY[i]; this.npc.rig.mesh.material.uniforms.uSil.value = 0; this.npc.place(REALM.who, 0); this.npc.face(REALM.hero); this.player.stand(REALM.hero); this.player.look(this.toward(REALM.hero, REALM.who)); this.pal.reset(new Vector3(REALM.hero.x + 0.2, 0.05, REALM.hero.z + 0.7), this.player.yaw)
    this.talk(c.after, [], () => {
      const news = this.sent(i); this.hold('verse', 'verse'); this.hud.verse(c.last); this.snd.play('seal'); this.later(5.2, () => this.rise(news))
    })
  }
  /** 章の一文のあと、街の門の前へ帰る */
  private rise(news: string[]) {
    if (this.state !== 'verse') return; this.wait = []; const i = this.at, G = this.stage.gates[i], n = this.next; this.hold('shift', 'shift'); this.hud.paper('', '街へ帰る', '', this.calm)
    this.later(1, () => { this.surface(); this.stage.lamps(save.done); this.player.stand(G.back); this.pal.reset(G.back); this.cam.snap(G.back); const w = G.back.x - G.at.x; this.cam.yaw = Math.abs(w) > 1 ? (w > 0 ? -Math.PI / 2 : Math.PI / 2) : 0; this.player.look(this.cam.yaw); this.wave(G.at); this.snd.lamp(save.done.length); this.fx.burst(G.at.x, G.at.y + 2.5, G.at.z, 7, 1.2, [[1.6, 0.8, 0.35]], { kind: 3, life: 7, g: -1.2, size: 0.7 }) })
    this.later(2.9, () => { this.free(); if (n) this.hud.area('灯りが戻った', `${STORY[i].shard}を受けとった　${save.done.length}／${STORY.length}`) }); if (news.length) this.later(6.6, () => { if (this.state === 'play') { this.hud.note(`${news.join('、')}と歩けるようになった`, 3600); this.snd.play('seal') } }); this.later(16, () => { this.snd.bright = 0 })
  }
  private toward(a: Vector3, b: Vector3) { return Math.atan2(b.x - a.x, b.z - a.z) }
  /** 会話。指かキーで一つずつ送る */
  said: { lines: Line[]; n: number; choice: [string, string][]; then: () => void; t: number; me: boolean; echo: number[] } | null = null
  private talk(lines: Line[], choice: [string, string][], then: () => void, echo: number[] = []) { this.hold('talk', 'talk'); this.said = { lines: [...lines], n: -1, choice, then, t: 1, me: false, echo }; this.speak() }
  private speak() { const q = this.said!; q.n++; q.t = 0; const [w, l] = q.lines[q.n]; q.me = w === 'ユキ'; this.hud.say(q.me ? this.player.cast.name : w, l); const e = q.echo[q.n - 1]; if (e === undefined) this.snd.play('ui', 0.6); else { this.realm.flare(e); this.snd.chime(e) } this.hud.ask(q.n === q.lines.length - 1 ? q.choice.map((c) => c[0]) : []) }
  /** 次の言葉へ。選ぶ場面では、選ぶまで待つ */
  tap() { if (this.state === 'verse' && this.wait.length && this.wait[0][0] < 3.6) { this.wait[0][0] = 0; return } const q = this.said; if (this.state !== 'talk' || !q || q.t < 0.35) return; if (q.n < q.lines.length - 1) this.speak(); else if (!q.choice.length) { this.said = null; q.then() } }
  choose(k: number) { const q = this.said; if (this.state !== 'talk' || !q?.choice[k]) return; word(this.at, k); const [a, b] = q.choice[k], as = STORY[this.at].as; q.choice = []; q.lines.push(['ユキ', a], [as, b]); this.speak() }
  /** 物語の進み。街では門をさがし、精神世界では間を抜けて奥へ */
  private rules(dt: number) {
    const P = this.player.pos; if (this.said) { this.said.t += dt; if (this.said.echo[this.said.n - 1] !== undefined && this.said.t > 2.4) this.tap() } if (this.state !== 'play') return; this.time += dt; if (this.at === 5) { const i = this.realm.tread(P); if (i >= 0) { this.snd.chime(i); this.fx.burst(P.x, 0.3, P.z, 14, 2.2, [[0.3, 1.4, 1.5], [1.5, 0.4, 0.9], [1.5, 1, 0.3]], { ring: 0.9, life: 1.6, g: -1.2, size: 0.12 }) } }
    if (this.at < 0) {
      const c = this.next; if (c) this.hud.goal(c.no, `${c.place}の、光の門へ`); STORY.forEach((_, i) => { if (this.state !== 'play' || save.done.includes(i) || (i === 7 && this.left > 1)) return; const g = this.stage.gates[i].at; if (Math.hypot(P.x - g.x, P.z - g.z) < 1.35 && Math.abs(P.y - g.y) < 1.4) this.dive(i) }); if (this.state !== 'play') return
    } else if (this.at === 7) { for (let i = 0; i < 7; i++) if (P.z < REALM.z - 5 - i * 6 && this.realm.kindle(i)) { this.realm.flare(i); this.snd.lamp(i + 1) } if (Math.hypot(P.x - REALM.who.x, P.z - REALM.who.z) < 1.5) return this.beside()
    } else {
      const alive = this.crew.filter((e) => e.alive).length; if (this.room < 2) { this.hud.goal(STORY[this.at].name, alive ? `思いのかけら　のこり${alive}` : '奥へ進む'); if (!alive) { this.realm.lock(this.room, false); this.snd.play('seal'); this.room++; if (this.room < 2) this.fill(); else this.crew = [] } } else if (!this.crew.length && P.z < REALM.z + REALM.talk) return this.meet()
    }
    // 操作の手ほどき。やってみたら次へ進む
    const p = this.player, t = this.input.touch, L = this.learned; if (p.speed > 3) L.add('move'); if (p.state === 'attack') L.add('attack'); if (p.state === 'dodge') L.add('dodge'); if (p.state === 'guard') L.add('guard'); if (p.state === 'special') L.add('special'); if (p.state === 'beam') L.add('beam'); if (p.state === 'listen') L.add('listen'); if (this.pal.call < 1) L.add('pal'); const near = !!this.nearest(9)
    this.guide(dt); if (this.at === 7) { this.hud.tip(''); return } this.hud.tip(!L.has('move') && !near ? (t ? '左側をなぞって歩く　右側で見まわす' : 'WASDで歩く　マウスで見まわす') : !near && !L.has('attack') ? '床の灯りをたどると、思いの居場所へ着く' : near && !L.has('attack') ? (p.style === 'spiral' ? (t ? '「渦」で相手の足もとに渦を開く' : '左クリックで相手の足もとに渦を開く') : p.style === 'wave' ? (t ? '「波」で波動を放つ　続けて三連' : '左クリックで波動を放つ　続けて三連') : t ? '「斬」で思いをほどく　続けて三連' : '左クリックで思いをほどく　続けて三連') : near && !L.has('guard') ? (t ? '床が光ったら「守」で受けとめる' : '床が光ったら 右クリックで受けとめる') : near && p.style === 'wave' && !L.has('beam') ? (t ? '「波」を長押しでため、離すと大波' : '左クリック長押しでため、離すと大波') : near && p.style === 'spiral' && !L.has('listen') ? (t ? '「渦」を長押しで声を聞き、離すと癒える' : '左クリック長押しで声を聞き、離すと癒える') : near && !L.has('dodge') ? (t ? '「躱」で身をかわす' : 'Space で身をかわす') : near && !L.has('pal') ? (t ? '足あとのボタンで、モクの遠吠えが思いを足止めする' : 'R でモクの遠吠え　思いを足止めする') : p.ki >= 100 && !L.has('special') ? (t ? '花が満ちた　「満灯」' : '花が満ちた　Eで満灯') : '')
  }
  private way: [number, number, number] | null = null; private wayT = 0; private glowK = 0; private hop: Record<string, Record<string, string>> | null = null
  /** 目的地まで、床の灯りで導く。道の点は WAY にまとめてある */
  private guide(dt: number) {
    const P = this.player.pos; this.wayT -= dt
    if (this.wayT <= 0) {
      this.wayT = 0.3; let to = PLACE.altar, q = 1e9
      if (this.at === 7) this.way = [REALM.who.x, REALM.who.z, 0]; else if (this.at >= 0) { to = new Vector3(0, 0, REALM.z + [REALM.gates[0], REALM.gates[1], REALM.talk - 2][this.room]); let w = 1e9; for (const e of this.crew) if (e.alive) { const d = e.pos.distanceTo(P); if (d < w) { w = d; to = P.z > REALM.z + REALM.gates[0] - 1 && this.room === 1 ? new Vector3(0, 0, REALM.z + REALM.gates[0] - 2) : e.pos } } this.way = this.realm.calmed ? null : [to.x, to.z, 0] } else {
      const c = this.next; if (c) to = this.stage.gates[STORY.indexOf(c)].at; q = to.distanceTo(P)
      if (!this.hop) { this.hop = {}; for (const a of Object.keys(WAY)) { const from: Record<string, string> = { [a]: a }, o = [a]; for (let i = 0; i < o.length; i++) for (const n of WAY[o[i]][3]) if (!from[n]) { from[n] = o[i]; o.push(n) } this.hop[a] = from } }
      const near = (v: Vector3) => { let b = 'a', w = 1e9; for (const [k, n] of Object.entries(WAY)) { const d = Math.hypot(n[0] - v.x, n[1] - v.z) + Math.abs(n[2] - v.y) * 5; if (d < w) { w = d; b = k } } return b }
      const flat = Math.abs(to.y - P.y) < 1.2, a = near(P), b = near(to); if ((q < 12 && flat && this.clear(P, to)) || (a === b && flat)) this.way = [to.x, to.z, to.y]
      else { let n = a; if (a !== b) { const next = this.hop[b][a], A = WAY[a], N = WAY[next], ab = Math.hypot(N[0] - A[0], N[1] - A[1]), pn = Math.hypot(N[0] - P.x, N[1] - P.z); if (pn < ab + 0.6 || Math.hypot(A[0] - P.x, A[1] - P.z) < 2.6) n = next } const e = WAY[n]; this.way = [e[0], e[1], e[2]] }
    } }
    const on = this.way && !this.nearest(9) && this.player.state !== 'special' ? 1 : 0; this.glowK += (on - this.glowK) * Math.min(1, dt * 3); if (this.way) (this.stage.floor.uniforms.uGuide.value as Vector4).set(this.way[0], this.way[1], this.glowK, 0)
    if (this.way) this.hud.arrow(on ? Math.atan2(this.way[0] - P.x, this.way[1] - P.z) - this.cam.yaw : null)
  }
  private clear(a: Vector3, b: Vector3) { const o = new Vector3(a.x, a.y + 1, a.z), d = new Vector3(b.x - a.x, 0, b.z - a.z), l = d.length(); return this.ph.sweep(o, d.normalize(), l, 0.3) > l - 0.6 }
  /** 終章。屋上の月へ歩き、最後にふり返る */
  private finish() {
    this.hold('clear', 'verse'); this.endT = 0; this.npc.hide(); this.fx.burst(REALM.who.x, 1.2, REALM.who.z, 40, 1.8, [[1.6, 1, 0.5]], { kind: 3, life: 7, g: -1.3, size: 0.4 }); this.player.stand(new Vector3(0, 0.05, REALM.z - 64)); this.player.look(Math.PI); this.pal.reset(new Vector3(0, 0.05, REALM.z - 64), Math.PI); const c = STORY[7]; this.hud.verse(''); this.snd.play('clear')
    this.later(1.6, () => this.hud.verse(c.last)); this.later(6.4, () => { this.player.glance = true; for (let i = 0; i < 12; i++) this.fx.burst(Math.sin(i * 2.4) * (3 + i * 0.6), 0.4, REALM.z - 69.5 + Math.cos(i * 2.4) * 2, 1, 0.3, [[1.7, 0.85, 0.35]], { kind: 3, life: 9, g: -0.9, size: 0.7 }) })
    this.later(11.5, () => { this.hud.result(save.time, save.hurt); this.hud.met(save.clears ? '' : 'ここまでに会えた人と、もう一度歩ける'); keep({ clear: true, clears: save.clears + 1 }); this.hud.screen('clear') })
  }
  /** 一コマ分だけ世界を進める */
  step(dt: number) {
    this.cine.update(dt); const s = this.cine.now?.slow?.(this.cine.t) ?? 1; this.tell(dt); if (this.state === 'title') { const k = this.picking && this.motion !== '待つ'; this.player.rig.pose(k ? this.player.show(this.motion, this.clock - this.motionT) : this.idlePose(), k ? 14 : 6, dt, k ? 70 : 6) } else this.player.step(dt); this.pal.step(dt); this.npc.step(dt); for (const e of this.enemies) e.step(dt * s); this.rules(dt); this.ph.world.timestep = dt; this.ph.world.step(); this.player.settle(); this.pal.settle(); for (const e of this.enemies) e.settle()
  }
  private idlePose() { const b = Math.sin(this.clock * 1.6); if (this.picking || this.player.style === 'spiral') return this.player.rest(this.clock); if (this.player.style === 'wave') return { spine: [2 + b, -10, 0], head: [-10, 6, 0], armR: [-20 + b, 0, -34], foreR: [-62, -30, 0], handR: [66, 0, 0], armL: [4, 0, 12], foreL: [-18, 0, 0], legL: [0, 0, 5], legR: [0, 0, -6], skirt: [16 + b * 5, 6, 0], hair: [20 + b * 7, 14 + b * 5, 0] } as const as unknown as Parameters<Player['rig']['pose']>[0]; return { spine: [2 + b, -10, 0], head: [-10, 6, 0], armR: [10, 0, -16], foreR: [-14, 0, 0], handR: [74, 0, 0], armL: [4, 0, 14], foreL: [-20, 0, 0], legL: [0, 0, 5], legR: [0, 0, -6], skirt: [16 + b * 5, 6, 0], hair: [20 + b * 7, 14 + b * 5, 0], saya: [20, 12, 0] } as const as unknown as Parameters<Player['rig']['pose']>[0] }
  frame(now: number) { const ms = now - this.last; this.last = now; if (ms <= 0) return; if (!document.hidden) this.gov.tick(ms); this.even += (ms - this.even) * 0.15; const d = Math.abs(ms - this.even) < 5 ? this.even : ms; this.advance(Math.min(0.1, d / 1000)); this.render() }
  advance(real: number) {
    if (this.state === 'pause' || this.frozen) return; let dt = real; if (this.stop > 0) { this.stop -= real; dt = real * 0.04 } else if (this.slow > 0) { this.slow -= real; dt = real * 0.3 } this.clock += dt; this.acc += dt; let n = 0; while (this.acc >= DT && n++ < 7) { this.step(DT); this.acc -= DT } if (n >= 7) this.acc = 0
    const k = Math.min(1, this.acc / DT), c = this.cam.cam; this.player.sync(Math.max(dt, 1e-4), k); this.pal.sync(k); this.npc.sync(k); this.cam.update(this, real); c.updateMatrixWorld(); this.fr.setFromProjectionMatrix(this.pv.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); for (const e of this.enemies) e.sync(Math.max(dt, 1e-4), k); this.fx.update(dt); this.loose.update(dt); this.shade(real); this.grow(real); if (this.at < 0) this.stage.arrange(c, TIERS[this.gov.tier].mirror > 0); this.due(this.state === 'play' ? dt : real); this.realm.update(real); this.realm.arrange(c.position, this.fr, this.stage.lod)
    if (this.picking) { const p = this.player.view; (U.uBeamA.value as Vector4).set(p.x - 0.9, p.y + 2, p.z + 2, 0.75); (U.uBeamB.value as Vector4).set(p.x - 0.9, p.y + 2, p.z + 2, -1) }
    const near = this.nearest(16); this.snd.heat += ((near ? 1 : this.at >= 0 && this.at !== 7 && !this.realm.calmed ? 0.7 : 0.05) - this.snd.heat) * Math.min(1, real * 1.5); this.snd.tick()
    this.glitch = Math.max(0, this.glitch - real * 2.6); const P = this.player; this.low += ((this.state === 'over' ? 1 : P.hp < 30 && this.state === 'play' ? 0.45 : 0) - this.low) * Math.min(1, real * 2.5); this.kal += ((this.cine.now && P.state === 'special' && this.cine.t > 0.5 ? 0.2 : 0) * (this.calm ? 0.3 : 1) - this.kal) * Math.min(1, real * 5)
    const po = this.post; po.set('hit', this.glitch); po.set('rush', P.state === 'dodge' ? 0.4 : P.state === 'beam' ? 0.12 + P.power * 0.12 : P.state === 'special' && this.cine.t > 0.5 ? 0.3 : 0); po.set('low', this.low); po.set('kal', this.kal); po.set('calm', this.calm ? 1 : 0); po.set('tm', this.clock % 100); { const m = this.moonP.copy(this.moon.at).project(c), on = m.z < 1 && this.at < 0 ? Math.max(0, 1 - Math.max(0, Math.hypot(m.x, m.y) - 0.7) * 1.2) : 0; po.set('rays', on * TIERS[this.gov.tier].rays); (po.finish.uniforms.get('moon')!.value as Vector2).set(m.x * 0.5 + 0.5, m.y * 0.5 + 0.5) }
    U.uTime.value = this.clock; U.uBeat.value = Math.pow(1 - ((this.clock * 112) / 60 % 1), 2.4) * this.snd.heat * (this.calm ? 0.3 : 1); (U.uHero.value as Vector3).set(P.view.x, P.view.y + 1, P.view.z)
    const f = this.stage.floor.uniforms; f.uArena.value += (0.12 + (save.done.length / STORY.length) * 0.5 - f.uArena.value) * Math.min(1, real * 1.4); if (this.waveT >= 0) { this.waveT += dt * 0.9; (this.at < 0 ? f : this.realm.floor).uWave.value[3] = this.waveT > 1 ? (this.waveT = -1) : this.waveT }
    const lift = (o: { visible: boolean; material: unknown }, k: number) => { const u = (o.material as { uniforms: Record<string, { value: number }> }).uniforms.uK; u.value += (k - u.value) * Math.min(1, real * 2); o.visible = u.value > 0.02 }; lift(this.stage.beacon as never, this.at < 0 && this.left === 1 ? 1 : 0)
    if (this.state === 'clear') this.endT += real; const got = save.done.length / STORY.length; this.open += ((0.15 + got * 0.5 + (P.state === 'special' ? 0.3 : 0)) - this.open) * Math.min(1, real * 0.9); this.moon.open = this.open; this.moon.size = 290 + got * 30; this.moon.update(); if (this.at < 0) U.uLit.value += ((this.state === 'title' ? 1 : 0.72 + got * 0.46) - U.uLit.value) * Math.min(1, real * 0.7); if (this.at < 0) this.stage.update(this.clock, real, save.done, this.left)
    const caps = U.uCap.value as Vector4[]; caps.forEach((o) => o.set(0, -99, 0, 0)); caps[0].set(P.view.x, P.view.y, P.view.z, 1); const D = this.pal.view; caps[1].set(D.x, D.y, D.z, 0.75); let q = 2; if (this.npc.on) caps[q++].set(this.npc.view.x, this.npc.view.y, this.npc.view.z, 1); for (const e of this.enemies) if (e.alive && e.rig.mesh.visible && q < 9 && Math.hypot(e.view.x - P.view.x, e.view.z - P.view.z) < 30) caps[q++].set(e.view.x, e.view.y, e.view.z, 1.25)
    { const n = (this.state === 'play' || this.intro > 21) && this.at < 0 ? this.next : null, m = this.stage.omen, a = n ? this.stage.gates[STORY.indexOf(n)].at : null, q = a ? a.distanceTo(P.view) : 0; if (a) m.position.copy(a); lift(m as never, a && q > 4 ? 1 : 0); this.hud.mark(a && q > 4 && this.state === 'play' ? a : null, q, c, n?.no) }
    this.hud.stats((P.hp / P.max) * 100, P.ki); this.hud.pal(this.pal.call); this.hud.bars(this.state === 'play' ? this.enemies : [], this.cam.cam, innerWidth, innerHeight)
  }
  private hue = new Color(); private hueB = new Color(); private foot = new Vector3()
  /** まわりの灯りの色を、人物のふちへ。足の裏の場所を、床の影へ */
  private shade(dt: number) {
    const k = Math.min(1, dt * 1.6), p = this.player.view, L = U.uRimL.value as Color, R = U.uRimR.value as Color, T = U.uRimT.value as Color
    if (this.at >= 0) { const o = LOOK[this.at]; L.lerp(this.hue.set(o.b), k); R.lerp(this.hue.set(this.at === 7 ? o.g : o.c), k); T.lerp(this.hue.set(o.key), k) }
    else { const w = Math.min(1, Math.max(0, (-p.x - 20) / 12)), e = Math.min(1, Math.max(0, (-p.z - 14) / 16)); L.lerp(this.hue.setRGB(1, 0.42, 0.42).lerp(this.hueB.setRGB(1, 0.62, 0.32), e), k); R.lerp(this.hue.setRGB(0.22, 0.75, 0.95).lerp(this.hueB.setRGB(0.42, 0.52, 1.1), w), k); T.lerp(this.hue.setRGB(0.62, 0.5, 0.78).lerp(this.hueB.setRGB(0.95, 0.6, 0.5), e), k) }
    const F = U.uFeet.value as Vector4[], v = this.foot; let n = 0; const put = (r: Player['rig'], on: boolean, b: BoneName, s: number) => { if (on && r.mesh.visible) { r.point(b, 0, -0.085, 0.05, v); F[n++].set(v.x, v.y, v.z, s) } else F[n++].set(0, -99, 0, 0) }
    for (const b of ['footL', 'footR'] as const) { put(this.player.rig, true, b, 1); put(this.npc.rig, this.npc.on, b, 1) } for (const b of ['handL', 'handR', 'footL', 'footR'] as const) put(this.pal.rig, true, b, 0.5)
  }
  /** 題字の絵が全面をおおう間は、うしろの3Dを描かない */
  veil = false
  render() { if (this.veil) return; const c = this.cam.cam; if (TIERS[this.gov.tier].mirror && this.at < 0) this.reflect(c); this.post.composer.render() }
  /** ぬれた石のために、地面で折り返したカメラでもう一度描く */
  private reflect(c: PerspectiveCamera) {
    const m = this.mcam, f = this.flip; m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; m.projectionMatrix.copy(c.projectionMatrix); m.matrixWorld.multiplyMatrices(f, c.matrixWorld); m.matrix.copy(m.matrixWorld); m.matrixWorldInverse.copy(m.matrixWorld).invert(); m.projectionMatrixInverse.copy(c.projectionMatrixInverse)
    const f0 = this.stage.floor.uniforms, old = this.r.getRenderTarget(); m.layers.set(1); U.uMir.value = 1; f0.uRef.value = null; this.r.setRenderTarget(this.ref); this.r.clear(); this.r.render(this.scene, m); this.r.setRenderTarget(old); f0.uRef.value = this.ref.texture; U.uMir.value = 0
  }
}
