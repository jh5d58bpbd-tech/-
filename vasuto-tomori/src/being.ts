import { BufferGeometry, Float32BufferAttribute, Mesh, PlaneGeometry, ShaderMaterial, Vector3, Vector4 } from 'three'
import { Rig } from '@hito/actors/rig'
import type { Pose } from '@hito/actors/rig'
import { loadPerson } from '@hito/actors/people'
import { STYLE, cadence, cadence4, gait, gait4, ground, mix, seat } from '@hito/actors/gait'
import { moves, sample } from '@hito/actors/moves'
import { CAT, DOG } from '@hito/actors/poses'
import { HEAD, L } from './look'
import { V } from './build'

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
let SG: BufferGeometry | null = null
export class Shade {
  m: Mesh<BufferGeometry, ShaderMaterial>; pos = new Vector3(); home = new Vector3(); yaw = 0; hp = 3; st: 'rest' | 'come' | 'wind' | 'leap' | 'back' | 'gone' = 'rest'; t = 0; push = new Vector3(); hit = 0; stun = 0; sh = new Mesh(flat, shadow); private s = Math.random() * 9
  constructor(x: number, y: number, z: number, public big = false) { this.pos.set(x, y, z); this.home.copy(this.pos); this.hp = big ? 6 : 3
    this.m = new Mesh((SG ??= shadeGeo()), new ShaderMaterial({ transparent: true, uniforms: { ...L, uS: { value: this.s }, uHit: { value: 0 }, uGo: { value: 0 }, uW: { value: 0 } }, vertexShader: 'attribute float aK; varying vec3 vW,vN; varying float vK,vY; uniform float uT,uS,uW,uGo; void main(){ vec3 p=position; float y=p.y; if(aK<.5){ float a=atan(p.x,p.z); float w=sin(a*3.+uT*2.2+uS+y*4.)*.07+sin(a*5.-uT*1.6+y*7.)*.035; p.xz*=1.+w*(1.2-y*.5)+uW*.25; p.y*=1.-uW*.28; p.x+=sin(uT*1.7+uS+y*2.4)*.09*y; } p*=1.-uGo*.55; p.y+=uGo*1.3; vec4 q=modelMatrix*vec4(p,1.); vW=q.xyz; vN=normalize(mat3(modelMatrix)*normal); vK=aK; vY=y; gl_Position=projectionMatrix*viewMatrix*q; }', fragmentShader: `varying vec3 vW,vN; varying float vK,vY; uniform float uHit,uGo,uS,uW; ${HEAD} void main(){ vec3 v=normalize(uEye-vW),n=normalize(vN); float f=pow(1.-abs(dot(n,v)),2.2); vec3 c; float a=1.;
      if(vK<.5){ c=mix(vec3(.022,.018,.055),vec3(.07,.05,.16),cl(vW.xz*.5+vec2(vY*.6,-uT*.12))); c+=mix(vec3(.42,.20,.75),vec3(.15,.62,.85),smoothstep(0.,1.5,vY))*f*.85; c+=lamps(vW,n)*.10; a=mix(.55,.96,smoothstep(.0,.45,vY)); a*=.88+.12*sin(uT*3.+vY*9.); }
      else if(vK<1.5) c=mix(vec3(.72,.82,1.),vec3(1.,.55,.4),uW)*1.25; else c=mix(vec3(.10,.09,.11),vec3(1.6,.85,.3),clamp(uGo*2.+uHit*.4,0.,1.))+f*.2;
      c=mix(c,vec3(1.3,1.05,.8),uHit*.7); c=mix(c,vec3(1.5,.95,.45),uGo); gl_FragColor=vec4(c,a*(1.-uGo)); }` })); if (big) this.m.scale.setScalar(1.5); this.sh.scale.setScalar(big ? 2.1 : 1.4); this.sh.renderOrder = 1 }
  get live() { return this.st !== 'gone' }
  /** 近づいて、ためて、とびかかる。ためている間に下がれば、よけられる */
  step(dt: number, p: Vector3, place: (v: Vector3, r: number) => void): boolean {
    this.t += dt; const u = this.m.material.uniforms; this.hit = Math.max(0, this.hit - dt * 4); u.uHit.value = this.hit; this.stun -= dt; if (this.st === 'gone') { u.uGo.value = Math.min(1, this.t / 1.1); this.m.visible = this.sh.visible = this.t < 1.1; return false }
    const dx = p.x - this.pos.x, dz = p.z - this.pos.z, d = Math.hypot(dx, dz); let v = 0, bite = false; const go = (s: typeof this.st) => { this.st = s; this.t = 0 }
    if (this.stun <= 0) { if (this.st === 'rest') { if (d < 8.5) go('come') } else if (this.st === 'come') { v = this.big ? 2.2 : 2.7; if (d < 2.3) go('wind'); if (d > 15) go('rest') } else if (this.st === 'wind') { if (this.t > 0.62) go('leap') } else if (this.st === 'leap') { v = 7.5; if (d < (this.big ? 1.5 : 1.05) && this.t < 0.34) { bite = true; go('back') } if (this.t > 0.34) go('back') } else if (this.st === 'back') { if (this.t > 1.1) go('come') } }
    u.uW.value += ((this.st === 'wind' ? 1 : 0) - u.uW.value) * (1 - Math.exp(-10 * dt)); if (this.st !== 'leap' && this.st !== 'back') this.yaw = turn(this.yaw, Math.atan2(dx, dz), 1 - Math.exp(-5 * dt)); this.pos.x += (Math.sin(this.yaw) * v + this.push.x) * dt; this.pos.z += (Math.cos(this.yaw) * v + this.push.z) * dt; this.push.multiplyScalar(Math.exp(-6 * dt)); if (this.st === 'rest') this.pos.x = this.home.x + Math.sin(this.t * 0.6 + this.s) * 0.5; place(this.pos, 0.5)
    this.m.position.set(this.pos.x, this.pos.y + 0.12 + Math.sin(this.t * 2.2 + this.s) * 0.07, this.pos.z); this.m.rotation.y = this.yaw; this.sh.position.set(this.pos.x, this.pos.y + 0.04, this.pos.z); return bite
  }
  touch(n: number, x: number, z: number) { this.hp -= n; this.hit = 1; this.push.set(x * 5, 0, z * 5); if (this.st === 'wind' || this.st === 'leap') { this.st = 'back'; this.t = 0.4 } else if (this.st === 'rest') this.st = 'come'; if (this.hp <= 0) { this.st = 'gone'; this.t = 0; return true } return false }
  drop() { this.m.removeFromParent(); this.sh.removeFromParent(); this.m.material.dispose() }
}
export const V4 = Vector4
