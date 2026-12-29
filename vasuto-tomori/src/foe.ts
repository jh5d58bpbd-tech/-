import { MA } from './semi'
import { AdditiveBlending, BufferGeometry, Float32BufferAttribute, Mesh, PlaneGeometry, ShaderMaterial, SphereGeometry, Vector3 } from 'three'
import { LOOK } from './being'
import { Spirit, loadSpirit } from '@hito/actors/spirit'
import { flat, shadow, turn } from './being'
import { Build, V } from './build'
import { HEAD, L, WORLD, paint } from './look'

/** 影。灯りをなくした者。小さな、消えた灯籠をかかえている */
const shadeGeo = (small: boolean) => { const n = 22, m = 16, P: number[] = [], N: number[] = [], K: number[] = [], prof = (t: number) => [Math.sin(Math.pow(t, 0.72) * Math.PI) * (0.62 - t * 0.16) + 0.04 * (1 - t), t * 1.55], f = (i: number, j: number) => { const [r, y] = prof(i / m), a = (j / n) * 6.2832; return V(Math.sin(a) * r, y, Math.cos(a) * r) }, put = (a: Vector3, k: number, c: Vector3) => { P.push(a.x, a.y, a.z); const d = a.clone().sub(c).normalize(); N.push(d.x, d.y, d.z); K.push(k) }
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) for (const [a, b] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) { const q = f(i + a, j + b); put(q, 0, V(0, 0.7, 0)) }
  const ball = (x: number, y: number, z: number, r: number, k: number, sy = 1) => { const c = V(x, y, z); for (let i = 0; i < 6; i++) for (let j = 0; j < 8; j++) for (const [a, b] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) { const u = ((i + a) / 6) * 3.1416, w = ((j + b) / 8) * 6.2832; put(V(x + Math.sin(u) * Math.sin(w) * r, y - Math.cos(u) * r * sy, z + Math.sin(u) * Math.cos(w) * r), k, c) } }
  if (!small) { ball(-0.17, 0.98, 0.5, 0.075, 1, 1.5); ball(0.17, 0.98, 0.5, 0.075, 1, 1.5) } else for (const e of [-1, 1]) { ball(e * 0.17, 0.97, 0.49, 0.112, 1, 1.35); ball(e * 0.165, 0.955, 0.565, 0.062, 3, 1.4); ball(e * 0.165 - 0.028, 1.0, 0.615, 0.024, 1); ball(e * 0.32, 0.83, 0.475, 0.06, 4, 0.6); ball(e * 0.36, 0.66, 0.42, 0.085, 0, 1) } if (small) ball(0, 0.84, 0.575, 0.024, 3, 0.8); ball(0, 0.46, 0.66, 0.15, 2, 1.25); const g = new BufferGeometry(); const set = (k: string, a: number[], c: number) => g.setAttribute(k, new Float32BufferAttribute(a, c)); set('position', P, 3); set('normal', N, 3); set('aK', K, 1); return g }
/** 殻。金はまぶしさに疲れた心、藍は閉じこもった心 */
export type Shell = 'gold' | 'ink'
export const HUE: Record<Shell, [number, number, number]> = { gold: [1, 0.68, 0.22], ink: [0.42, 0.38, 1] }
const ball = new SphereGeometry(1, 24, 16), aura = () => new ShaderMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { uT: L.uT, uC: { value: new Vector3() }, uA: { value: 1 }, uPop: { value: 0 }, uHp: { value: 1 } }, vertexShader: 'varying vec3 vN,vP; varying vec3 vV; uniform float uPop; void main(){ vec4 q=modelViewMatrix*vec4(position*(1.+uPop*.7),1.); vN=normalMatrix*normal; vV=-q.xyz; vP=position; gl_Position=projectionMatrix*q; }', fragmentShader: 'varying vec3 vN,vP,vV; uniform vec3 uC; uniform float uT,uA,uPop,uHp; void main(){ float f=1.-abs(dot(normalize(vN),normalize(vV))); float s=.5+.5*sin(vP.y*14.-uT*2.4+sin(atan(vP.x,vP.z)*3.)*1.6); gl_FragColor=vec4(uC*(pow(f,4.2)*1.5+pow(f,2.)*.16*s+.012)*uA*(1.-uPop)*(.45+.55*uHp),1.); if(uHp<.99){ vec3 q=normalize(vP)*3.4; vec3 g=abs(fract(q+sin(q.yzx*2.1)*.35)-.5); float cr=smoothstep(.055*(1.2-uHp),.0,min(g.x,min(g.y,g.z))); gl_FragColor.rgb+=(uC+.35)*cr*(1.-uHp)*.6*uA*(1.-uPop); } }' })
/** 旗を背負った番人。古い機械の体に、灯籠の頭 */
const keeper = (c: [number, number, number], e: [number, number, number]) => { const b = new Build(), I = { c: [0.17, 0.18, 0.21] as [number, number, number], k: 6 }; b.lathe([[0.16, 0.25], [0.36, 0.42], [0.42, 0.8], [0.3, 1.12], [0.12, 1.2]], 12, I, 2.2, true); for (const x of [-1, 1]) { b.tube([[x * 0.2, 0.45, 0], [x * 0.24, 0.22, 0.05], [x * 0.22, 0, 0.02]], 0.1, I, 7, 0.12); b.tube([[x * 0.36, 1, 0], [x * 0.56, 0.78, 0.1], [x * 0.46, 0.55, 0.36]], 0.085, I, 6); b.at(x * 0.42, 1, 0, 0, () => b.lathe([[0.2, -0.05], [0.22, 0.05], [0.12, 0.17], [0.01, 0.2]], 8, { c }), 0, -x * 0.5) } b.at(0, 1.22, 0, 0, () => { b.box(0.3, 0.05, 0.3, { c: [0.08, 0.05, 0.05] }); b.at(0, 0.05, 0, 0, () => b.box(0.24, 0.27, 0.24, { c: [0.3, 0.2, 0.1], e })); b.at(0, 0.32, 0, 0, () => b.box(0.46, 0.15, 0.46, { c: [0.08, 0.09, 0.13] }, 0.3)) }); b.box(0.52, 0.32, 0.4, { c, k: 7 }, 1.25); b.tube([[-0.1, 0.7, -0.4], [-0.1, 2.6, -0.5]], 0.035, { c: [0.08, 0.05, 0.05] }, 5); b.quad(V(-0.08, 1.7, -0.47), V(0.72, 1.62, -0.55), V(0.68, 2.55, -0.55), V(-0.08, 2.55, -0.5), { c, k: 7 }); return b.geo }
const SV = 'attribute float aK; varying vec3 vW,vN; varying float vK,vY; uniform float uT,uS,uW,uGo,uCalm; void main(){ vec3 p=position; float y=p.y; if(aK<.5){ float a=atan(p.x,p.z); float w=(sin(a*3.+uT*2.2+uS+y*4.)*.07+sin(a*5.-uT*1.6+y*7.)*.035)*(1.-uCalm*.8); p.xz*=1.+w*(1.2-y*.5)+uW*.25; p.y*=1.-uW*.28; p.x+=sin(uT*1.7+uS+y*2.4)*.09*y*(1.-uCalm); } p.y*=1.-uCalm*.22; p*=1.-uGo*.55; p.y+=uGo*1.6; vec4 q=modelMatrix*vec4(p,1.); vW=q.xyz; vN=normalize(mat3(modelMatrix)*normal); vK=aK; vY=y; gl_Position=projectionMatrix*viewMatrix*q; }'
const SF = `varying vec3 vW,vN; varying float vK,vY; uniform float uHit,uGo,uS,uW,uCalm; ${HEAD} void main(){ vec3 v=normalize(uEye-vW),n=normalize(vN); float f=pow(1.-abs(dot(n,v)),2.2); vec3 c; float a=1.;
      if(vK<.5){ c=mix(vec3(.022,.018,.055),vec3(.07,.05,.16),cl(vW.xz*.5+vec2(vY*.6,-uT*.12))); c=mix(c,vec3(.13,.13,.27),uCalm*.7); c+=mix(vec3(.42,.20,.75),vec3(.15,.62,.85),smoothstep(0.,1.5,vY))*f*.85; c+=lamps(vW,n)*(.10+.12*uCalm); a=mix(.55,.96,smoothstep(.0,.45,vY)); a*=.88+.12*sin(uT*3.+vY*9.); }
      else if(vK>3.5) c=vec3(1.,.42,.5)*.8; else if(vK>2.5) c=vec3(.03,.025,.09); else if(vK<1.5) c=mix(vec3(.72,.82,1.),vec3(1.,.55,.4),uW)*1.25*(1.-uCalm*.55); else c=mix(vec3(.10,.09,.11),vec3(1.6,.85,.3),clamp(uGo*2.+uCalm*.75,0.,1.))+f*.2;
      c=mix(c,vec3(1.3,1.05,.8),uHit*.7); c=mix(c,vec3(1.5,.95,.45),uGo); gl_FragColor=vec4(c,a*(1.-uGo)); }`
const SG: Record<string, BufferGeometry> = {}; const KG: Record<string, BufferGeometry> = {}; let KM: ReturnType<typeof paint> | null = null
/** 頭の上の、しるし。効く技の順に、日と月がならぶ */
const signs = () => new ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { uN: { value: 0 }, uQ: { value: new Float32Array(8) }, uA: { value: 0 }, uB: { value: 0 }, uS: { value: 1 } },
  vertexShader: 'varying vec2 vP; uniform float uS,uN; void main(){ vP=position.xy*vec2(4.6,1.); vec4 q=viewMatrix*modelMatrix*vec4(0.,0.,0.,1.); q.xy+=vP*uS; gl_Position=projectionMatrix*q; }',
  fragmentShader: `varying vec2 vP; uniform float uN,uQ[8],uA,uB;
    vec4 mk(vec2 p,float q){ float d=length(p),a=atan(p.y,p.x); float back=smoothstep(.98,.90,d); vec3 c=vec3(.035,.03,.10); float al=back*.82;
      if(q<.5){ float s=smoothstep(.44,.38,d),r=smoothstep(.12,.0,abs(fract(a/6.2832*8.)-.5)*d*1.6-.02)*smoothstep(.50,.54,d)*smoothstep(.80,.74,d); c=mix(c,vec3(1.5,1.02,.42),max(s,r)); c=mix(c,vec3(1.3,.85,.35),smoothstep(.05,.0,abs(d-.92))); }
      else { float m=smoothstep(.62,.56,d)*smoothstep(.46,.52,length(p-vec2(.26,.14))); c=mix(c,vec3(1.02,.86,1.7),m); c=mix(c,vec3(.72,.55,1.45),smoothstep(.05,.0,abs(d-.92))); } return vec4(c,al+back*.18*step(.1,c.r)); }
    void main(){ vec4 o=vec4(0.); int n=int(uN+.5); float w=.62+float(max(n-1,0))*.46, x=-w*.5+.31; for(int i=0;i<8;i++){ if(i>=n) break; float r=i==0?.36+.07*uB:.22; vec2 p=(vP-vec2(x*1.25,0.))/r; if(length(p)<1.) o=mk(p,uQ[i]); x+=i==0?.52:.46; } if(o.a*uA<.01) discard; gl_FragColor=vec4(o.rgb,o.a*uA); }` })
const board = new PlaneGeometry(2, 1)
/** 小さな影、怨霊、ぬし、赤と藍の番人 */
export type Sort = 'chibi' | 'mid' | 'big' | 'red' | 'blue'
export type El = 'light' | 'dark'
type Stat = { size: number; hp: number; n: number; v: number; wind: number; leap: number; far: number; r: number; tall: number }
export const STAT: Record<Sort, Stat> = {
  chibi: { size: 0.66, hp: 2, n: 1, v: 4.2, wind: 0.42, leap: 8.5, far: 0.3, r: 0.55, tall: 1.1 }, mid: { size: 1.05, hp: 8, n: 2, v: 3.3, wind: 0.6, leap: 9, far: 0.36, r: 0.8, tall: 1.9 }, big: { size: 1.75, hp: 62, n: 4, v: 2.8, wind: 0.8, leap: 11, far: 0.6, r: 1.35, tall: 3.3 },
  red: { size: 1, hp: 8, n: 2, v: 3.2, wind: 0.7, leap: 12.5, far: 0.55, r: 0.75, tall: 2 }, blue: { size: 1, hp: 7, n: 2, v: 2.8, wind: 0.8, leap: 0, far: 0.1, r: 0.75, tall: 2 },
}
export type Way = 'leap' | 'shots' | 'slam' | 'call' | 'blink' | 'dash' | 'koe' | 'echo' | 'awa' | 'wake' | 'mirror' | 'kiri'
/** 怨霊と番人。殻に傷が入り、割れるたびに色が替わる。全部ほどけると静かになり、空へ帰る */
export class Foe {
  m: Mesh; pos = new Vector3(); yaw = 0; st: 'rest' | 'come' | 'wind' | 'leap' | 'back' | 'calm' | 'gone' = 'come'; t = 0; push = new Vector3(); hit = 0; stun = 0; rush = 1; pace = 1; air = 0; vy = 0; way: Way = 'leap'; ev: Way | 'shoot' | 'wall' | 'gap' | null = null; goal = new Vector3(); max: number; hp: number; k: Stat; body: Spirit | null = null; sh = new Mesh(flat, shadow); sp = new Mesh(ball, aura()); sg = new Mesh(board, signs()); born = 0.5; still = false; /** 隙の残り。攻めの向き。盾を持つか。まわりを守る芽か。しるしが霧にかくれているか */ gap = 0; aim = 0; wall = false; bud = false; fog = false; /** 同じ技を、つづけて受けた数 */ num = 0; numEl = ''; wide = 0; ways: Way[] = ['leap']; wi = 0; seen = false; veil = 0; private s = Math.random() * 9; private pop = 0; private lean = 0; private dead = false; private n0: number
  constructor(x: number, y: number, z: number, public sort: Sort, public shells: Shell[], public words: string, spirit = -1, tough = 1) {
    this.pos.set(x, y, z); this.n0 = shells.length; const k = (this.k = STAT[sort]), keep = sort === 'red' || sort === 'blue'; this.max = this.hp = k.hp * tough
    const g = !keep ? (SG[sort] ??= shadeGeo(sort === 'chibi')) : (KG[sort] ??= keeper(sort === 'red' ? [0.46, 0.08, 0.06] : [0.07, 0.15, 0.44], sort === 'red' ? [1.6, 0.8, 0.25] : [0.35, 0.7, 1.5]))
    this.m = new Mesh(g, keep ? (KM ??= paint(WORLD, { veil: false })) : new ShaderMaterial({ transparent: true, uniforms: { ...L, uS: { value: this.s }, uHit: { value: 0 }, uGo: { value: 0 }, uW: { value: 0 }, uCalm: { value: 0 } }, vertexShader: SV, fragmentShader: SF })); this.m.castShadow = false; this.m.scale.setScalar(k.size); this.sh.scale.setScalar(1.4 * k.size); this.sh.renderOrder = 1; this.sp.renderOrder = 4; this.sg.renderOrder = 9; this.sg.frustumCulled = false; this.sg.material.uniforms.uS.value = sort === 'big' ? 0.95 : sort === 'chibi' ? 0.62 : 0.76; this.sp.scale.set(0.95, 1.15, 0.95).multiplyScalar(k.size); this.tint()
    if (spirit >= 0) void loadSpirit(spirit).then((d) => { if (this.dead) return; const b = (this.body = new Spirit(d, spirit)); b.mesh.material.fragmentShader = b.mesh.material.fragmentShader.replace('L>19.', 'L>90.').replace('if(uMir>.5&&vW.y<0.) discard;', ''); b.u.uGain.value = 3.1; b.mesh.scale.setScalar(sort === 'big' ? 1.55 : 0.92); this.m.parent?.add(b.mesh); this.m.visible = false }).catch(() => { /* 影の姿のまま */ })
  }
  get live() { return this.st !== 'gone' && this.st !== 'calm' }
  get big() { return this.sort === 'big' }
  /** 割れた殻の数 */
  get lost() { return this.n0 - this.shells.length }
  /** くずれて、大きな隙ができる */
  crack(s: number) { if (!this.live) return; this.st = 'back'; this.t = 0; this.gap = s; this.stun = Math.max(this.stun, s * 0.7); this.seen = false }
  get left() { return (this.shells.length - 1 + this.hp / this.max) / this.n0 }
  private mark(dt: number, w: number) { const u = this.sg.material.uniforms, on = this.live && !this.born && !this.fog && LOOK.cute > 0.5; u.uN.value = Math.min(8, this.shells.length); for (let i = 0; i < 8; i++) u.uQ.value[i] = this.shells[i] === 'gold' ? 1 : 0; u.uA.value += ((on ? 1 : 0) - u.uA.value) * Math.min(1, dt * 8); u.uB.value = Math.max(this.pop, this.hit * 0.6, w * (0.5 + 0.5 * Math.sin(this.t * 22))); this.sg.visible = u.uA.value > 0.02 && this.shells.length > 0; this.sg.position.set(this.pos.x, this.m.position.y + (this.body && this.big ? 3.7 : this.k.tall * (this.sort === 'chibi' ? 1.05 : 1) + 0.62), this.pos.z) }
  private tint() { const c = this.shells[0]; if (c) this.sp.material.uniforms.uC.value.set(...HUE[c]) }
  private to(s: typeof this.st) { this.st = s; this.t = 0 }
  /** ための長さ */
  get wait() { const m = MA[this.way]; return (m && m[0] && !(this.sort === 'red' || this.sort === 'blue') ? m[0] : this.k.wind) * (this.still ? 1.15 : 1) / Math.sqrt(this.rush) }
  /** 攻めのあとの、隙 */
  private rest() { this.to('back'); this.gap = (MA[this.way]?.[1] ?? 0.9) * (this.sort === 'chibi' ? 0.8 : 1) / Math.sqrt(this.rush); this.wide = 0 }
  /** 近づき、ためて、仕かける。may は、いま仕かけてよい番か */
  step(dt: number, p: Vector3, place: (v: Vector3, r: number) => void, may: boolean): boolean {
    this.t += dt; this.born = Math.max(0, this.born - dt); this.ev = null; const k = this.k, soft = this.sort === 'chibi' || this.sort === 'mid' || this.big, u = (this.m.material as ShaderMaterial).uniforms, calm = !this.live; this.hit = Math.max(0, this.hit - dt * 5); this.stun -= dt; this.gap = Math.max(0, this.gap - dt)
    if (this.pop > 0) { this.pop = Math.max(0, this.pop - dt * 3.6); if (!this.pop) this.tint() } const A = this.sp.material.uniforms; A.uPop.value = this.pop > 0 ? 1 - this.pop : 0; A.uHp.value = this.pop > 0 ? 0.2 : this.hp / this.max; A.uA.value = (this.pop > 0 ? 1.8 : this.shells.length ? (this.gap > 0 && this.sort !== 'chibi' ? 0.45 : 0.95) + this.hit : 0) * (1 - this.born)
    if (soft) { u.uHit.value = this.hit; u.uCalm.value += ((calm ? 1 : 0) - u.uCalm.value) * Math.min(1, dt * 4) }
    if (this.air > 0 || this.vy > 0) { this.vy -= 24 * dt; this.air = Math.max(0, this.air + this.vy * dt); if (!this.air) this.vy = 0 }
    if (this.sort === 'chibi' && this.st === 'calm') { this.yaw += dt * 22; this.pos.x += this.push.x * dt * 0.5; this.pos.z += this.push.z * dt * 0.5 }
    if (this.st === 'gone') { const g = Math.min(1, this.t / 1.5); if (!this.big) this.yaw += dt * 14 * (1 - g); if (soft) u.uGo.value = g; else this.m.scale.setScalar(k.size * (1 - g * 0.96)); this.air = g * 2.6; if (this.body) this.body.u.uDis.value = g; this.show(dt, 0, 0); if (this.t >= 1.5) this.m.visible = this.sh.visible = false; return false }
    const dx = p.x - this.pos.x, dz = p.z - this.pos.z, d = Math.hypot(dx, dz); let v = 0, side = 0, bite = false; const shooter = this.sort === 'blue'
    if (this.stun <= 0 && !this.air && !this.born) {
      if (this.st === 'come') { const want = this.big ? 5 : shooter ? 7 : k.r + 1.9; v = this.still ? (d > want + 0.7 ? k.v : 0) : d > want ? k.v * this.rush : shooter && d < 4.5 ? -k.v * 0.9 : 0; side = this.still ? 0 : Math.sin(this.s) > 0 ? 0.9 : -0.9; if (d > want + 3) side = 0; if (this.bud) { v = side = 0 } else if (may && d < (shooter ? 10 : want + 1) && this.t > 0.35) { this.way = this.ways[this.wi++ % this.ways.length]; this.goal.copy(p); this.to('wind') } }
      else if (this.st === 'wind') { if (this.way === 'slam') this.goal.lerp(p, Math.min(1, dt * 3)); if (this.t > this.wait) { this.to('leap'); if (shooter) { this.ev = 'shoot'; this.to('back') } else if (this.way !== 'leap') { this.ev = this.way; if (this.way !== 'slam' && this.way !== 'dash') { if (this.way === 'blink') this.to('leap'); else this.rest() } } } }
      else if (this.st === 'leap') { if (this.way === 'slam') { const f = Math.min(1, dt * 9); this.pos.x += (this.goal.x - this.pos.x) * f; this.pos.z += (this.goal.z - this.pos.z) * f; if (this.t > 0.34) this.rest() } else if (this.way === 'dash') { v = 19; if (d < k.r + 0.5) bite = !this.wide; if (this.t > 0.5) this.rest() } else { v = k.leap * (this.still ? 1.6 : 1); if (d < k.r + 0.45) { bite = true; this.rest() } if (this.t > k.far * (this.still ? 0.8 : 1)) this.rest() } }
      else if (this.st === 'back' && this.gap <= 0 && this.t > 0.5) this.to('come')
    }
    const w = this.st === 'wind' ? 1 : 0; if (soft) u.uW.value += (w - u.uW.value) * (1 - Math.exp(-12 * dt)); const px = this.pos.x, pz = this.pos.z; if (this.st !== 'leap' && this.st !== 'back' && !calm) this.yaw = turn(this.yaw, Math.atan2(dx, dz), 1 - Math.exp(-(w && this.t > (this.way === 'dash' ? this.wait * 0.6 : 0.3) ? (this.way === 'dash' ? 0 : 2) : this.wall ? 2.4 : 8) * dt))
    this.pos.x += (Math.sin(this.yaw) * v + Math.cos(this.yaw) * side + this.push.x) * dt; this.pos.z += (Math.cos(this.yaw) * v - Math.sin(this.yaw) * side + this.push.z) * dt; this.push.multiplyScalar(Math.exp(-5.5 * dt)); place(this.pos, 0.45 * k.size); if (this.st === 'leap' && this.way === 'dash' && this.t > 0.08 && Math.hypot(this.pos.x - px, this.pos.z - pz) < v * dt * 0.45) { this.rest(); this.gap = 2.4; this.ev = 'wall' } this.show(dt, v, w); return bite
  }
  private show(dt: number, v: number, w: number) {
    const k = this.k, soft = !!(this.m.material as ShaderMaterial).uniforms?.uGo, slam = this.st === 'leap' && this.way === 'slam' ? Math.sin(Math.min(1, this.t / 0.34) * 3.14) * 3 : 0, y = this.air + slam + (soft ? 0.12 + Math.sin(this.t * 2.2 + this.s) * 0.07 : v ? Math.abs(Math.sin(this.t * 9)) * 0.09 : 0), sq = 1 + this.hit * 0.22, b0 = 1 - this.born * 1.6
    if (this.st !== 'gone') this.m.scale.set(k.size * sq * b0, (k.size * b0) / sq, k.size * sq * b0); { const j = this.hit > 0.55 ? (this.hit - 0.55) * (this.big ? 0.16 : 0.3) * (++this.tk % 2 ? 1 : -1) : 0; this.m.position.set(this.pos.x + j, this.pos.y + y, this.pos.z) } this.m.rotation.order = 'YXZ'; this.lean += ((!this.live ? 0.42 : this.air ? -0.7 : w ? -0.35 : this.st === 'leap' ? 0.45 : 0.05 - this.hit * 0.5) - this.lean) * Math.min(1, dt * 12); this.m.rotation.set(soft ? this.lean * 0.5 : this.lean, this.yaw + (this.air ? this.air * 2 : 0), v && !soft ? Math.sin(this.t * 9) * 0.09 : 0)
    this.sh.position.set(this.pos.x, this.pos.y + 0.04, this.pos.z); this.sp.position.set(this.pos.x, this.pos.y + y + 0.85 * k.size, this.pos.z)
    this.mark(dt, w); const b = this.body; if (b) { b.mesh.position.copy(this.m.position); b.mesh.position.y -= 0.1; b.mesh.rotation.set(this.lean * 0.45, this.yaw, 0); b.u.uHit.value = this.hit * 0.75; b.u.uPre.value += (w - b.u.uPre.value) * Math.min(1, dt * 10); b.play(!this.live ? 'unravel' : w || this.st === 'leap' ? 'attack' : v > 0.3 ? 'move' : 'idle', 0.18); b.update(dt); if (this.st === 'gone' && this.t >= 1.5) b.mesh.visible = false }
  }
  /** 合う技は殻をけずる。合わない技でも傷は入るが、割れるのは合う技だけ */
  /** はじめの国では、合わない技でも、時間をかければ割れる */
  kind = false
  touch(by: El, dmg: number, x: number, z: number, up: number, both = false): 'no' | 'weak' | 'hit' | 'pop' | 'calm' {
    if (!this.live || this.born || (this.big && this.pop > 0)) return 'no'; const ok = both || by === (this.shells[0] === 'gold' ? 'dark' : 'light'), brace = this.sort !== 'chibi' && !this.bud && (this.st === 'wind' || this.st === 'leap') && dmg < 3, soft = ok && !brace, heavy = this.big ? 0.12 : soft ? 1 : 0.2; if (!soft) up = 0; this.hit = 1; this.push.x += x * heavy; this.push.z += z * heavy; if (up && !this.big) { this.vy = Math.max(this.vy, up); this.air = Math.max(this.air, 0.02) }
    if (!this.big && soft) { this.stun = Math.max(this.stun, 0.3); if (this.st === 'wind' || this.st === 'leap') this.to('come') }
    this.hp -= dmg * (ok ? 1 : this.kind ? 0.5 : 0.3); if (!ok && !(this.kind && this.hp <= 0)) { this.hp = Math.max(this.hp, 0.05 * this.max); return 'weak' } if (this.hp > 0) return 'hit'
    this.pop = 1; this.shells.shift(); this.hp = this.max; if (!this.shells.length) { this.to('calm'); this.hp = 0; this.stun = 0; if (!this.big) { this.vy = this.sort === 'chibi' ? 10.5 : 7; this.air = Math.max(this.air, 0.02); this.push.x += x * 7; this.push.z += z * 7 } return 'calm' } this.stun = this.big ? 1.5 : 0.7; this.to('back'); return 'pop'
  }
  /** 仕かけの途中を、やめる */
  ease() { if (this.live && this.st !== 'come') this.to('come'); if (this.live) this.t = Math.min(this.t, -0.8) }
  /** その場で、息だけしている */
  hold(dt: number, p: Vector3, place: (v: Vector3, r: number) => void) { const { x, z } = this.pos, s = this.st, t = this.t; this.push.set(0, 0, 0); this.step(dt, p, place, false); this.pos.x = x; this.pos.z = z; this.st = s; this.t = t; this.ev = null }
  private tk = 0
  send() { this.to('gone') }
  add(to: { add: (...o: Mesh[]) => unknown }) { to.add(this.m, this.sh, this.sp, this.sg) }
  drop() { this.dead = true; this.body?.dispose(); for (const o of [this.m, this.sh, this.sp, this.sg]) o.removeFromParent(); this.sp.material.dispose(); this.sg.material.dispose(); if ((this.m.material as ShaderMaterial).uniforms?.uGo) (this.m.material as ShaderMaterial).dispose() }
}
