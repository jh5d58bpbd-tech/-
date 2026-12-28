import { AdditiveBlending, BufferGeometry, Float32BufferAttribute, Mesh, PlaneGeometry, ShaderMaterial, SphereGeometry, Vector3 } from 'three'
import { Rig } from '@hito/actors/rig'
import type { Pose } from '@hito/actors/rig'
import { loadPerson } from '@hito/actors/people'
import { STYLE, cadence, cadence4, gait, gait4, ground, mix, seat } from '@hito/actors/gait'
import { moves, sample } from '@hito/actors/moves'
import { CAT, DOG } from '@hito/actors/poses'
import { HEAD, L, WORLD, paint } from './look'
import { Build, V } from './build'

export const turn = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k
const shadow = new ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'varying vec2 v; void main(){ v=uv-.5; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; void main(){ float d=length(v*vec2(1.,1.15))*2.; gl_FragColor=vec4(.008,.01,.03,.62*smoothstep(1.,.12,d)); }' })
const flat = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
/** 歩く者。体・歩き・足もとの影をまとめる。姿は設定画のデータをそのまま使う */
export class Walker {
  rig: Rig; pos = new Vector3(); yaw = Math.PI; v = 0; t = Math.random() * 9; ph = 0; act: Pose | null = null; rate = 14; sh = new Mesh(flat, shadow); ready: Promise<void>; private k = 0
  constructor(public id: string, public four = false, public size = four ? 0.62 : 1, private style: 'wave' | 'sword' | 'spiral' = 'wave') { this.rig = new Rig(new BufferGeometry(), { scale: size }); this.rig.four = four; this.rig.wear(null); this.rig.mesh.material.uniforms.uFur.value = four ? 1 : 0; this.ready = loadPerson(id).then((h) => { this.rig.wear(h); this.rig.mesh.material.uniforms.uFur.value = four ? 1 : 0 }); this.sh.scale.set(four ? 0.95 : 1.15, 1, four ? 0.95 : 1.05); this.sh.renderOrder = 1 }
  see(on: boolean) { this.rig.mesh.visible = this.sh.visible = on }
  get moves() { return moves(this.id, this.style) }
  step(dt: number, sit = false) {
    this.t += dt; const B = this.rig.binds, r = this.rig, s = this.v / this.size; this.k += ((s > 0.25 ? 1 : 0) - this.k) * (1 - Math.exp(-12 * dt)); let p: Pose
    if (this.four) { const S = this.id === 'cat' ? CAT : DOG, soft = this.id === 'cat' ? 1 : 0; this.ph += cadence4(s, soft) * 6.2832 * dt; p = this.act ?? (sit && this.k < 0.1 ? seat(B, S.sit(this.t)) : mix(S.stand(this.t), gait4(B, this.ph, s, soft), this.k)) }
    else { const G = STYLE[this.id] ?? STYLE.yuki; this.ph += cadence(s, G) * 6.2832 * dt; p = this.act ? ground(B, this.act, G.robe) : mix(ground(B, this.moves.idle(this.t), G.robe), gait(B, this.ph, s, G), this.k) }
    r.pose(p, this.act ? 26 : this.rate, dt, 14 + 400 * this.k); r.root.position.copy(this.pos); r.root.rotation.y = this.yaw; r.sync(1); this.sh.position.set(this.pos.x, this.pos.y + 0.035, this.pos.z)
  }
}
export { sample }

/** 影。灯りをなくした者。小さな、消えた灯籠をかかえている */
const shadeGeo = () => { const n = 22, m = 16, P: number[] = [], N: number[] = [], K: number[] = [], prof = (t: number) => [Math.sin(Math.pow(t, 0.72) * Math.PI) * (0.62 - t * 0.16) + 0.04 * (1 - t), t * 1.55], f = (i: number, j: number) => { const [r, y] = prof(i / m), a = (j / n) * 6.2832; return V(Math.sin(a) * r, y, Math.cos(a) * r) }, put = (a: Vector3, k: number, c: Vector3) => { P.push(a.x, a.y, a.z); const d = a.clone().sub(c).normalize(); N.push(d.x, d.y, d.z); K.push(k) }
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) for (const [a, b] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) { const q = f(i + a, j + b); put(q, 0, V(0, 0.7, 0)) }
  const ball = (x: number, y: number, z: number, r: number, k: number, sy = 1) => { const c = V(x, y, z); for (let i = 0; i < 6; i++) for (let j = 0; j < 8; j++) for (const [a, b] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) { const u = ((i + a) / 6) * 3.1416, w = ((j + b) / 8) * 6.2832; put(V(x + Math.sin(u) * Math.sin(w) * r, y - Math.cos(u) * r * sy, z + Math.sin(u) * Math.cos(w) * r), k, c) } }
  ball(-0.17, 0.98, 0.5, 0.075, 1, 1.5); ball(0.17, 0.98, 0.5, 0.075, 1, 1.5); ball(0, 0.46, 0.66, 0.15, 2, 1.25); const g = new BufferGeometry(); const set = (k: string, a: number[], c: number) => g.setAttribute(k, new Float32BufferAttribute(a, c)); set('position', P, 3); set('normal', N, 3); set('aK', K, 1); return g }
/** 殻。金はまぶしさに疲れた心、藍は閉じこもった心 */
export type Shell = 'gold' | 'ink'
export const HUE: Record<Shell, [number, number, number]> = { gold: [1, 0.68, 0.22], ink: [0.42, 0.38, 1] }
const ball = new SphereGeometry(1, 28, 18), aura = () => new ShaderMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { uT: L.uT, uC: { value: new Vector3() }, uA: { value: 1 }, uPop: { value: 0 } }, vertexShader: 'varying vec3 vN,vP; varying vec3 vV; uniform float uPop; void main(){ vec4 q=modelViewMatrix*vec4(position*(1.+uPop*.7),1.); vN=normalMatrix*normal; vV=-q.xyz; vP=position; gl_Position=projectionMatrix*q; }', fragmentShader: 'varying vec3 vN,vP,vV; uniform vec3 uC; uniform float uT,uA,uPop; void main(){ float f=1.-abs(dot(normalize(vN),normalize(vV))); float s=.5+.5*sin(vP.y*14.-uT*2.4+sin(atan(vP.x,vP.z)*3.)*1.6); gl_FragColor=vec4(uC*(pow(f,2.4)*1.35+pow(f,1.2)*.22*s+.05)*uA*(1.-uPop),1.); }' })
/** 旗を背負った番人。古い機械の体に、灯籠の頭 */
const keeper = (c: [number, number, number], e: [number, number, number]) => { const b = new Build(), I = { c: [0.17, 0.18, 0.21] as [number, number, number], k: 6 }; b.lathe([[0.16, 0.25], [0.36, 0.42], [0.42, 0.8], [0.3, 1.12], [0.12, 1.2]], 12, I, 2.2, true); for (const x of [-1, 1]) { b.tube([[x * 0.2, 0.45, 0], [x * 0.24, 0.22, 0.05], [x * 0.22, 0, 0.02]], 0.1, I, 7, 0.12); b.tube([[x * 0.36, 1, 0], [x * 0.56, 0.78, 0.1], [x * 0.46, 0.55, 0.36]], 0.085, I, 6); b.at(x * 0.42, 1, 0, 0, () => b.lathe([[0.2, -0.05], [0.22, 0.05], [0.12, 0.17], [0.01, 0.2]], 8, { c }), 0, -x * 0.5) } b.at(0, 1.22, 0, 0, () => { b.box(0.3, 0.05, 0.3, { c: [0.08, 0.05, 0.05] }); b.at(0, 0.05, 0, 0, () => b.box(0.24, 0.27, 0.24, { c: [0.3, 0.2, 0.1], e })); b.at(0, 0.32, 0, 0, () => b.box(0.46, 0.15, 0.46, { c: [0.08, 0.09, 0.13] }, 0.3)) }); b.box(0.52, 0.32, 0.4, { c, k: 7 }, 1.25); b.tube([[-0.1, 0.7, -0.4], [-0.1, 2.6, -0.5]], 0.035, { c: [0.08, 0.05, 0.05] }, 5); b.quad(V(-0.08, 1.7, -0.47), V(0.72, 1.62, -0.55), V(0.68, 2.55, -0.55), V(-0.08, 2.55, -0.5), { c, k: 7 }); return b.geo }
let SG: BufferGeometry | null = null; const KG: Record<string, BufferGeometry> = {}; let KM: ReturnType<typeof paint> | null = null
export type Sort = 'grudge' | 'red' | 'blue'
/** 怨霊と番人。殻をほどくと座りこみ、言えなかった言葉を聞くと帰っていく */
export class Shade {
  m: Mesh; pos = new Vector3(); home = new Vector3(); yaw = 0; st: 'rest' | 'come' | 'wind' | 'leap' | 'back' | 'calm' | 'gone' = 'rest'; t = 0; push = new Vector3(); hit = 0; stun = 0; rush = 1; sh = new Mesh(flat, shadow); sp = new Mesh(ball, aura()); private s = Math.random() * 9; private pop = 0; private size: number
  constructor(x: number, y: number, z: number, public sort: Sort, public shells: Shell[], public words: string, public big = false) { this.pos.set(x, y, z); this.home.copy(this.pos); this.size = big ? 1.5 : 1
    const g = sort === 'grudge' ? (SG ??= shadeGeo()) : (KG[sort] ??= keeper(sort === 'red' ? [0.46, 0.08, 0.06] : [0.07, 0.15, 0.44], sort === 'red' ? [1.6, 0.8, 0.25] : [0.35, 0.7, 1.5]))
    this.m = new Mesh(g, sort !== 'grudge' ? (KM ??= paint(WORLD, { veil: false })) : new ShaderMaterial({ transparent: true, uniforms: { ...L, uS: { value: this.s }, uHit: { value: 0 }, uGo: { value: 0 }, uW: { value: 0 }, uCalm: { value: 0 } }, vertexShader: 'attribute float aK; varying vec3 vW,vN; varying float vK,vY; uniform float uT,uS,uW,uGo,uCalm; void main(){ vec3 p=position; float y=p.y; if(aK<.5){ float a=atan(p.x,p.z); float w=(sin(a*3.+uT*2.2+uS+y*4.)*.07+sin(a*5.-uT*1.6+y*7.)*.035)*(1.-uCalm*.8); p.xz*=1.+w*(1.2-y*.5)+uW*.25; p.y*=1.-uW*.28; p.x+=sin(uT*1.7+uS+y*2.4)*.09*y*(1.-uCalm); } p.y*=1.-uCalm*.22; p*=1.-uGo*.55; p.y+=uGo*1.6; vec4 q=modelMatrix*vec4(p,1.); vW=q.xyz; vN=normalize(mat3(modelMatrix)*normal); vK=aK; vY=y; gl_Position=projectionMatrix*viewMatrix*q; }', fragmentShader: `varying vec3 vW,vN; varying float vK,vY; uniform float uHit,uGo,uS,uW,uCalm; ${HEAD} void main(){ vec3 v=normalize(uEye-vW),n=normalize(vN); float f=pow(1.-abs(dot(n,v)),2.2); vec3 c; float a=1.;
      if(vK<.5){ c=mix(vec3(.022,.018,.055),vec3(.07,.05,.16),cl(vW.xz*.5+vec2(vY*.6,-uT*.12))); c=mix(c,vec3(.13,.13,.27),uCalm*.7); c+=mix(vec3(.42,.20,.75),vec3(.15,.62,.85),smoothstep(0.,1.5,vY))*f*.85; c+=lamps(vW,n)*(.10+.12*uCalm); a=mix(.55,.96,smoothstep(.0,.45,vY)); a*=.88+.12*sin(uT*3.+vY*9.); }
      else if(vK<1.5) c=mix(vec3(.72,.82,1.),vec3(1.,.55,.4),uW)*1.25*(1.-uCalm*.55); else c=mix(vec3(.10,.09,.11),vec3(1.6,.85,.3),clamp(uGo*2.+uCalm*.75,0.,1.))+f*.2;
      c=mix(c,vec3(1.3,1.05,.8),uHit*.7); c=mix(c,vec3(1.5,.95,.45),uGo); gl_FragColor=vec4(c,a*(1.-uGo)); }` })); this.m.castShadow = false; this.m.scale.setScalar(this.size); this.sh.scale.setScalar(big ? 2.1 : 1.4); this.sh.renderOrder = 1; this.sp.renderOrder = 4; this.sp.scale.set(0.95, 1.15, 0.95).multiplyScalar(this.size); this.tint() }
  /** まだ荒れている */
  get live() { return this.st !== 'gone' && this.st !== 'calm' }
  private tint() { const c = this.shells[0]; if (c) this.sp.material.uniforms.uC.value.set(...HUE[c]) }
  /** 近づいて、ためて、とびかかる。ためている間に下がれば、よけられる */
  step(dt: number, p: Vector3, place: (v: Vector3, r: number) => void): boolean {
    this.t += dt; const u = (this.m.material as ShaderMaterial).uniforms, me = this.sort === 'grudge'; this.hit = Math.max(0, this.hit - dt * 4); this.stun -= dt; const calm = this.st === 'calm' || this.st === 'gone'
    if (this.pop > 0) { this.pop = Math.max(0, this.pop - dt * 3.2); if (!this.pop) this.tint() } const A = this.sp.material.uniforms; A.uPop.value = this.pop > 0 ? 1 - this.pop : 0; A.uA.value = this.pop > 0 ? 1.6 : this.shells.length ? 0.85 + this.hit : 0
    if (me) { u.uHit.value = this.hit; u.uCalm.value += ((calm ? 1 : 0) - u.uCalm.value) * Math.min(1, dt * 4) } if (this.st === 'gone') { const g = Math.min(1, this.t / 1.6); if (me) u.uGo.value = g; else { this.m.scale.setScalar(this.size * (1 - g * 0.96)); this.m.position.y = this.pos.y + g * 1.4 } this.m.visible = this.sh.visible = this.t < 1.6; return false }
    const dx = p.x - this.pos.x, dz = p.z - this.pos.z, d = Math.hypot(dx, dz); let v = 0, bite = false; const go = (s: typeof this.st) => { this.st = s; this.t = 0 }
    if (this.stun <= 0) { if (this.st === 'rest') { if (d < 7.5) go('come') } else if (this.st === 'come') { v = (this.big ? 2.2 : 2.6) * this.rush; if (d < 2.3) go('wind'); if (d > 15) go('rest') } else if (this.st === 'wind') { if (this.t > 0.66) go('leap') } else if (this.st === 'leap') { v = 7.5; if (d < (this.big ? 1.5 : 1.05) && this.t < 0.34) { bite = true; go('back') } if (this.t > 0.34) go('back') } else if (this.st === 'back') { if (this.t > 1.2 / this.rush) go('come') } }
    const w = this.st === 'wind' ? 1 : 0; if (me) u.uW.value += (w - u.uW.value) * (1 - Math.exp(-10 * dt)); if (this.st !== 'leap' && this.st !== 'back') this.yaw = turn(this.yaw, Math.atan2(dx, dz), 1 - Math.exp(-5 * dt)); this.pos.x += (Math.sin(this.yaw) * v + this.push.x) * dt; this.pos.z += (Math.cos(this.yaw) * v + this.push.z) * dt; this.push.multiplyScalar(Math.exp(-6 * dt)); place(this.pos, 0.5)
    const y = me ? 0.12 + Math.sin(this.t * 2.2 + this.s) * 0.07 : v ? Math.abs(Math.sin(this.t * 9)) * 0.09 : 0; this.m.position.set(this.pos.x, this.pos.y + y, this.pos.z); this.m.rotation.set(0, this.yaw, 0); if (!me) { this.m.rotation.order = 'YXZ'; this.lean += ((calm ? 0.42 : w ? -0.3 : this.st === 'leap' ? 0.4 : 0.05) - this.lean) * Math.min(1, dt * 9); this.m.rotation.x = this.lean; this.m.rotation.z = v ? Math.sin(this.t * 9) * 0.09 : 0 } this.sh.position.set(this.pos.x, this.pos.y + 0.04, this.pos.z); this.sp.position.set(this.pos.x, this.pos.y + 0.85 * this.size, this.pos.z); return bite
  }
  private lean = 0
  /** 合う技なら殻が一枚ほどける。合わない技では、かたくなるだけ */
  touch(by: 'light' | 'dark', x: number, z: number): 'no' | 'peel' | 'calm' { if (!this.live) return 'no'; if (this.st === 'rest') this.st = 'come'; const need = this.shells[0] === 'gold' ? 'dark' : 'light'; if (by !== need) { this.push.set(x * 2, 0, z * 2); return 'no' } this.hit = 1; this.push.set(x * 5, 0, z * 5); this.stun = 0.55; this.pop = 1; this.shells.shift(); this.st = 'back'; this.t = 0.3; if (!this.shells.length) { this.st = 'calm'; this.t = 0; this.stun = 0; return 'calm' } return 'peel' }
  /** 見送る */
  send() { this.st = 'gone'; this.t = 0 }
  add(to: { add: (...o: Mesh[]) => unknown }) { to.add(this.m, this.sh, this.sp) }
  drop() { for (const o of [this.m, this.sh, this.sp]) o.removeFromParent(); this.sp.material.dispose(); if (this.sort === 'grudge') (this.m.material as ShaderMaterial).dispose() }
}
