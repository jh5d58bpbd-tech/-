import { Matrix4, PerspectiveCamera, Scene, Vector2, Vector3, Vector4, WebGLRenderTarget, WebGLRenderer, HalfFloatType } from 'three'
import type { Object3D } from 'three'
import { Input } from '../core/input'
import { Governor, TIERS } from '../core/quality'
import { Sound } from '../core/audio'
import { Cinematic, Effects } from '../fx/effects'
import { Post } from '../fx/post'
import { Hud } from '../ui/hud'
import { U } from '../world/material'
import { applyTone } from '../world/palette'
import { Mandala, buildSky } from '../world/sky'
import { PLACE, Stage } from '../world/stage'
import { Follow } from './camera'
import { Enemy } from './enemy'
import type { Physics } from './physics'
import { Player } from './player'

const DT = 1 / 60, KEY = 'neon-kagura-1'
export type Mode = 'title' | 'play' | 'pause' | 'over' | 'clear'

export class Game {
  scene = new Scene(); r: WebGLRenderer; cam = new Follow(); input: Input; snd = new Sound(); hud = new Hud(); cine = new Cinematic(); fx: Effects; stage: Stage; player: Player; enemies: Enemy[]; post: Post; mandala: Mandala; gov: Governor
  state: Mode = 'title'; stop = 0; slow = 0; glitch = 0; calm = matchMedia('(prefers-reduced-motion: reduce)').matches; time = 0; private acc = 0; private clock = 0; private last = 0; private ref = new WebGLRenderTarget(4, 4, { type: HalfFloatType }); private mcam = new PerspectiveCamera(); private arena = 0; private closed: { c: { setEnabled(b: boolean): void } }[] = []; private low = 0; private kal = 0; private waveT = -1; private learned = new Set<string>(); private endT = 0; private open = 0.15; frozen = false
  constructor(public ph: Physics, canvas: HTMLCanvasElement) {
    this.r = new WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false }); this.r.autoClear = true; applyTone(); buildSky(this.r, this.scene)
    this.stage = new Stage(this.scene, ph); this.stage.bakeShadow(this.r, this.scene); this.mandala = new Mandala(this.scene, 384); this.fx = new Effects(this.scene, ph, this.cam.cam); this.input = new Input(canvas, document.querySelector<HTMLElement>('#stick')!)
    this.player = new Player(this, PLACE.start); this.enemies = PLACE.foes.map((p, i) => new Enemy(this, new Vector3(...p), i >= PLACE.arenaFrom)); this.post = new Post(this.r, this.scene, this.cam.cam)
    for (let i = 0; i < 14; i++) { const a = -0.42 + (i / 13) * 0.84, w = ph.box(Math.sin(a) * 23.6, 5, -34 + Math.cos(a) * 23.6, 1.9, 5, 0.3, a); w.setEnabled(false); this.closed.push({ c: w }) }
    this.gov = new Governor((t) => this.quality(t)); this.quality(this.gov.tier); addEventListener('resize', () => this.quality(this.gov.tier)); this.input.onPause = () => this.pause(); document.addEventListener('visibilitychange', () => { if (document.hidden && this.state === 'play') this.pause() })
    this.home()
  }
  get playing() { return this.state === 'play' }
  private quality(t: number) {
    const q = TIERS[t], w = innerWidth, h = innerHeight, pr = Math.min(devicePixelRatio, q.pr); this.r.setPixelRatio(pr); this.r.setSize(w, h, false); this.post.composer.setSize(w, h, false); this.post.composer.multisampling = Math.min(q.msaa, this.r.capabilities.maxSamples); this.cam.cam.aspect = w / h; this.cam.cam.updateProjectionMatrix(); this.mandala.setSize(q.moon); this.mandala.every = q.moonEvery; this.stage.mist.count = Math.round(74 * q.mist); this.stage.density(q.far)
    const v = this.r.getDrawingBufferSize(new Vector2()); this.ref.setSize(Math.max(4, Math.round(v.x * q.mirror)), Math.max(4, Math.round(v.y * q.mirror))); const u = this.stage.floor.uniforms; u.uRef.value = this.ref.texture; u.uRefOn.value = q.mirror ? 1 : 0; u.uRes.value = [v.x, v.y]; this.fx.scale.value = v.y * 0.95
  }
  start(sound: boolean) { this.snd.on = sound; this.snd.start(); this.snd.play('ui'); this.reset(); this.state = 'play'; this.hud.screen('play'); this.input.enabled = true; this.hud.area('神域零区', 'SHIN-IKI ZERO'); this.last = performance.now() }
  reset() { this.player.reset(PLACE.start); this.enemies.forEach((e) => e.reset()); this.cam.snap(PLACE.start); this.time = 0; this.arena = 0; this.close(false); this.stop = this.slow = this.glitch = 0; this.cine.now = null; this.input.clear(); this.endT = 0; this.open = 0.15; this.kal = 0; this.stage.beacon.visible = false; this.waveT = -1 }
  /** 題字の場面。曼荼羅の前に立つ */
  home() { this.reset(); this.state = 'title'; this.player.reset(new Vector3(0.1, 0.02, -15.2)); this.player.yaw = Math.PI - 0.25; this.ph.world.step(); this.hud.screen('title') }
  pause() { if (this.state === 'play') { this.state = 'pause'; this.hud.screen('pause'); this.input.clear(); this.input.enabled = false; if (document.pointerLockElement) document.exitPointerLock(); this.snd.pause(true) } else if (this.state === 'pause') { this.state = 'play'; this.hud.screen('play'); this.input.enabled = true; this.snd.pause(false) } }
  over() { if (this.state !== 'play') return; this.state = 'over'; this.input.clear(); this.input.enabled = false; this.snd.play('over'); this.slow = 1; if (document.pointerLockElement) document.exitPointerLock(); setTimeout(() => { if (this.state === 'over') this.hud.screen('over') }, 1700) }
  private close(b: boolean) { this.closed.forEach((e) => e.c.setEnabled(b)) }
  /** 同時に斬りかかる敵は二体まで。囲まれても見て返せる */
  token(e: Enemy) { return this.enemies.filter((o) => o !== e && o.state === 'attack').length < 2 }
  nearest(r: number) { let b: Enemy | null = null, q = r; for (const e of this.enemies) if (e.fighting) { const d = Math.hypot(e.pos.x - this.player.pos.x, e.pos.z - this.player.pos.z); if (d < q) { q = d; b = e } } return b }
  get left() { return this.enemies.filter((e) => e.alive).length }
  fell(e: Enemy) { this.snd.play('die'); this.player.heal(12); this.stop = 0.12; this.slow = 0.28; const c = new Vector3(e.pos.x, e.pos.y + 1.5, e.pos.z); this.fx.shatter(c, 9, 6); this.fx.sigil(4, c, 2.6, 1.1); this.fx.burst(c.x, c.y, c.z, 70, 7, [[1.7, 1, 0.3], [1.5, 0.2, 0.9], [0.8, 0.3, 1.8]], { life: 1.2, g: -1.5, size: 0.11 }); if (!this.left) setTimeout(() => this.snd.play('seal'), 700) }
  wave(p: Vector3) { this.waveT = 0; this.stage.floor.uniforms.uWave.value = [p.x, p.z, 1.6, 0] }
  /** 物語の進み。残りの祟り、広場の結界、鎮めの場所 */
  private rules(dt: number) {
    const P = this.player.pos; if (this.state !== 'play') return; this.time += dt; const inA = Math.hypot(P.x, P.z + 34) < 19, arenaLeft = this.enemies.filter((e) => e.arena && e.alive).length
    if (inA && arenaLeft && !this.arena) { this.arena = 1; this.close(true); this.enemies.forEach((e) => { if (e.arena) e.wake() }); this.hud.area('曼荼羅の庭', '三体の祟り'); this.cam.shake(0.4) } if (this.arena === 1 && !arenaLeft) { this.arena = 2; this.close(false) }
    const n = this.left; if (n) { let b = '', q = 1e9; for (const e of this.enemies) if (e.alive) { const d = Math.hypot(e.pos.x - P.x, e.pos.z - P.z); if (d < q) { q = d; b = e.arena ? '奥の広場' : e.pos.x < -12 ? '西の蓮庭' : e.pos.x > 12 ? (e.pos.y > 2 ? '東の高台' : '東の裏通り') : '参道' } } this.hud.goal(`祟りを鎮める　残り${n}`, `いちばん近い気配：${b}`) }
    else { this.stage.beacon.visible = true; this.hud.goal('神殿の光に触れる', '石段の上'); if (P.distanceTo(PLACE.altar) < 2.4) this.finish() }
    // 操作の手ほどき。やってみたら次へ進む
    const p = this.player, t = this.input.touch, L = this.learned; if (p.speed > 3) L.add('move'); if (p.state === 'attack') L.add('attack'); if (p.state === 'dodge') L.add('dodge'); if (p.state === 'guard') L.add('guard'); if (p.state === 'special') L.add('special'); const near = !!this.nearest(9)
    this.hud.tip(!L.has('move') && !near ? (t ? '左側をなぞって歩く　右側で見まわす' : 'WASDで歩く　マウスで見まわす') : near && !L.has('attack') ? (t ? '「斬」で斬る　続けて三連' : '左クリックで斬る　続けて三連') : near && !L.has('dodge') ? (t ? '床が光ったら「躱」' : '床が光ったら Space でかわす') : near && !L.has('guard') ? (t ? '「守」を直前に押すと弾ける' : '右クリックで防ぐ　直前なら弾ける') : p.ki >= 100 && !L.has('special') ? (t ? '花が満ちた　「神楽」' : '花が満ちた　Eで神楽') : '')
  }
  private finish() { this.state = 'clear'; this.input.clear(); this.input.enabled = false; if (document.pointerLockElement) document.exitPointerLock(); this.snd.play('clear'); this.wave(PLACE.altar); this.hud.tip(''); this.fx.burst(PLACE.altar.x, PLACE.altar.y + 1, PLACE.altar.z, 200, 9, [[1.7, 1.1, 0.4], [0.3, 1.4, 1.7], [1.6, 0.3, 1.1]], { life: 2.4, g: -2, size: 0.13 }); this.player.yaw = Math.PI; this.cine.play({ len: 9, steps: [[0.1, () => this.fx.sigil(4, new Vector3(PLACE.altar.x, PLACE.altar.y + 0.1, PLACE.altar.z), 6, 5, { flat: true })]], cam: (t) => ({ yaw: Math.sin(t * 0.2) * 0.25, pitch: -0.12, dist: 6.5 + t * 0.35, k: 2 }) }); this.hud.result(this.time, this.player.hurtSum); try { const b = Number(localStorage.getItem(KEY) ?? 0); if (!b || this.time < b) localStorage.setItem(KEY, String(this.time)) } catch { /* 記録できない環境でも遊べる */ } setTimeout(() => { if (this.state === 'clear') this.hud.screen('clear') }, 4600) }
  /** 一コマ分だけ世界を進める */
  step(dt: number) {
    this.cine.update(dt); const s = this.cine.now?.slow?.(this.cine.t) ?? 1; if (this.state === 'title') { this.player.rig.pose({ ...({}), ...this.idlePose() }, 6, dt) } else this.player.step(dt); for (const e of this.enemies) e.step(dt * s); this.rules(dt); this.ph.world.timestep = dt; this.ph.world.step()
  }
  private idlePose() { const b = Math.sin(this.clock * 1.6); return { spine: [2 + b, -10, 0], head: [-10, 6, 0], armR: [10, 0, -16], foreR: [-14, 0, 0], handR: [74, 0, 0], armL: [4, 0, 14], foreL: [-20, 0, 0], legL: [0, 0, 5], legR: [0, 0, -6], skirt: [16 + b * 5, 6, 0], hair: [20 + b * 7, 14 + b * 5, 0], saya: [20, 12, 0] } as const as unknown as Parameters<Player['rig']['pose']>[0] }
  frame(now: number) { const ms = now - this.last; this.last = now; if (ms <= 0) return; if (!document.hidden) this.gov.tick(ms); this.advance(Math.min(0.1, ms / 1000)); this.render() }
  advance(real: number) {
    if (this.state === 'pause' || this.frozen) return; let dt = real; if (this.stop > 0) { this.stop -= real; dt = real * 0.04 } else if (this.slow > 0) { this.slow -= real; dt = real * 0.3 } this.clock += dt; this.acc += dt; let n = 0; while (this.acc >= DT && n++ < 7) { this.step(DT); this.acc -= DT } if (n >= 7) this.acc = 0
    this.player.sync(Math.max(dt, 1e-4)); this.enemies.forEach((e) => e.sync(Math.max(dt, 1e-4))); this.fx.update(dt); this.cam.update(this, real)
    const near = this.nearest(16); this.snd.heat += ((this.state === 'play' ? (near ? 1 : this.arena === 1 ? 0.9 : 0.15) : 0.05) - this.snd.heat) * Math.min(1, real * 1.5); this.snd.tick()
    this.glitch = Math.max(0, this.glitch - real * 2.6); const P = this.player; this.low += ((this.state === 'over' ? 1 : P.hp < 30 && this.state === 'play' ? 0.45 : 0) - this.low) * Math.min(1, real * 2.5); this.kal += ((this.cine.now && P.state === 'special' && this.cine.t > 0.5 ? 0.2 : this.state === 'clear' ? 0.35 : 0) * (this.calm ? 0.3 : 1) - this.kal) * Math.min(1, real * 5)
    const po = this.post; po.set('hit', this.glitch); po.set('rush', P.state === 'dodge' ? 0.4 : P.state === 'special' && this.cine.t > 0.5 ? 0.3 : 0); po.set('low', this.low); po.set('kal', this.kal); po.set('calm', this.calm ? 1 : 0); po.set('tm', this.clock % 100)
    U.uTime.value = this.clock; U.uBeat.value = Math.pow(1 - ((this.clock * 112) / 60 % 1), 2.4) * this.snd.heat * (this.calm ? 0.3 : 1); (U.uHero.value as Vector3).set(P.pos.x, P.pos.y + 1, P.pos.z)
    const f = this.stage.floor.uniforms; f.uArena.value += ((this.arena === 1 ? 1 : this.arena === 2 ? 0.6 : 0.12) - f.uArena.value) * Math.min(1, real * 1.4); if (this.waveT >= 0) { this.waveT += dt * 0.9; f.uWave.value[3] = this.waveT > 1 ? (this.waveT = -1) : this.waveT }
    const lift = (o: { visible: boolean; material: unknown }, k: number) => { const u = (o.material as { uniforms: Record<string, { value: number }> }).uniforms.uK; u.value += (k - u.value) * Math.min(1, real * 2); o.visible = u.value > 0.02 }; lift(this.stage.barrier as never, this.arena === 1 ? 1 : 0); lift(this.stage.beacon as never, this.state === 'play' && !this.left ? 1 : this.state === 'clear' ? 1.6 : 0)
    if (this.state === 'clear') this.endT += real; this.open += ((this.state === 'clear' ? 1 : 0.15 + (1 - this.left / this.enemies.length) * 0.35 + (P.state === 'special' ? 0.3 : 0)) - this.open) * Math.min(1, real * 0.9); this.mandala.open = this.open; this.mandala.size = 74 + (this.state === 'clear' ? Math.min(1, this.endT / 4) * 22 : 0); this.stage.update(this.clock, this.open)
    const caps = U.uCap.value as Vector4[]; caps.forEach((c) => c.set(0, -99, 0, 0)); caps[0].set(P.pos.x, P.pos.y, P.pos.z, 1); this.enemies.map((e) => [e, Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z)] as const).filter(([e, d]) => e.alive && d < 40).forEach(([e], i) => { if (i < 9) caps[i + 1].set(e.pos.x, e.pos.y, e.pos.z, 1.25) })
    this.hud.stats(P.hp, P.ki); this.hud.bars(this.state === 'play' ? this.enemies : [], this.cam.cam, innerWidth, innerHeight)
  }
  render() { const c = this.cam.cam; c.updateMatrixWorld(); this.mandala.render(this.r); if (TIERS[this.gov.tier].mirror) this.reflect(c); this.post.composer.render() }
  /** ぬれた石のために、地面で折り返したカメラでもう一度描く */
  private reflect(c: PerspectiveCamera) {
    const m = this.mcam, f = new Matrix4().makeScale(1, -1, 1); m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; m.projectionMatrix.copy(c.projectionMatrix); m.matrixWorld.multiplyMatrices(f, c.matrixWorld); m.matrix.copy(m.matrixWorld); m.matrixWorldInverse.copy(m.matrixWorld).invert(); m.projectionMatrixInverse.copy(c.projectionMatrixInverse)
    const hide: Object3D[] = []; this.scene.traverse((o) => { if ((o.userData.noMir || o.userData.far) && o.visible) { o.visible = false; hide.push(o) } }); U.uMir.value = 1; this.stage.floor.uniforms.uRefOn.value = 0; this.stage.floor.uniforms.uRef.value = null; const old = this.r.getRenderTarget(); this.r.setRenderTarget(this.ref); this.r.clear(); this.r.render(this.scene, m); this.r.setRenderTarget(old); this.stage.floor.uniforms.uRefOn.value = 1; this.stage.floor.uniforms.uRef.value = this.ref.texture; U.uMir.value = 0; hide.forEach((o) => { o.visible = true })
  }
}
