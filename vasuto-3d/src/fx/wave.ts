import { BufferGeometry, DoubleSide, Float32BufferAttribute, IcosahedronGeometry, Mesh, Quaternion, Vector3, Vector4 } from 'three'
import type { Scene } from 'three'
import { COMMON, U, light } from '../world/material'
import { SIGIL } from './effects'
import type { Enemy } from '../game/enemy'
import type { Game } from '../game/game'

type RGB3 = [number, number, number]
export const AURA: RGB3[] = [[0.35, 1.35, 1.7], [1.6, 0.45, 0.9], [1.7, 1, 0.4], [0.7, 0.5, 1.8]]
const Z = new Vector3(0, 0, 1)
/** 手の先に灯る、花の形をした光の玉 */
const orbMat = () => light({ uniforms: { uPow: { value: 1 }, uSeed: { value: Math.random() * 9 } }, vertexShader: `varying vec3 vN,vP,vW; uniform float uTime,uSeed; void main(){ vec3 n=normalize(position); float a=atan(n.y,n.x); vP=n; vec3 p=position*(1.+.09*sin(a*8.+uTime*5.+uSeed)*(1.-abs(n.z))+.05*sin(uTime*23.+n.y*7.)); vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*n); gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `varying vec3 vN,vP,vW; uniform float uPow,uSeed; ${COMMON} void main(){ vec3 v=normalize(cameraPosition-vW); float f=max(dot(normalize(vN),v),0.); float a=atan(vP.y,vP.x),r=length(vP.xy); float s=.5+.5*sin(a*8.+r*9.-uTime*9.+uSeed); float w=tn(vec2(a*1.6,r*6.-uTime*2.)+uSeed); vec3 c=iris(r*.6+w*.35-uTime*.3+uSeed)*(pow(f,1.4)*.32+pow(f,2.)*s*.6+pow(max(1.-f,1e-4),2.)*.5)+vec3(1.,.9,.96)*pow(f,9.)*1.1; gl_FragColor=vec4(c*uPow*.72,1.); }` })
const tube = () => { const S = 28, L = 26, p: number[] = [], id: number[] = []; for (let j = 0; j <= L; j++) for (let i = 0; i <= S; i++) { const a = (i / S) * Math.PI * 2; p.push(Math.cos(a), Math.sin(a), Math.pow(j / L, 1.4)) } for (let j = 0; j < L; j++) for (let i = 0; i < S; i++) { const a = j * (S + 1) + i; id.push(a, a + 1, a + S + 2, a, a + S + 2, a + S + 1) } const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(p, 3)); g.setIndex(id); return g }
/** 太い波の筋。内は白く、外は花弁の筋がねじれて流れる */
const beamMat = (core: number) => light({ side: DoubleSide, uniforms: { uDim: { value: new Vector3(1, 1, 0) }, uAx: { value: new Vector3(0, 0, 1) } }, defines: core ? { CORE: 1 } : {},
  vertexShader: `varying vec3 vN,vW; varying vec2 vU; uniform vec3 uDim; uniform float uTime; void main(){ float a=atan(position.y,position.x),z=position.z*uDim.x; float open=smoothstep(-.05,1.1,z)*.75+.25; float tail=1.-.35*smoothstep(.75,1.,position.z);
    float r=uDim.y*open*tail*(1.+.1*sin(a*3.+z*1.7-uTime*20.)+.06*sin(a*5.-z*2.9-uTime*31.)); vU=vec2(a/6.28318,z); vec4 w=modelMatrix*vec4(position.xy*r,z,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*vec3(position.xy,0.)); gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `varying vec3 vN,vW; varying vec2 vU; uniform vec3 uDim,uAx; ${COMMON} void main(){ vec3 v=normalize(cameraPosition-vW); float f=abs(dot(normalize(vN),v)); float z=vU.y; float end=smoothstep(uDim.x,uDim.x-1.6,z); vec3 ax=normalize(uAx); float side=sqrt(max(0.,1.-pow(dot(v,ax),2.))); end*=mix(.3,1.,side*side);
    #ifdef CORE
    vec3 c=mix(vec3(1.,.72,.9),vec3(1.,.98,1.),f)*pow(f,1.6)*.62*(.8+.35*sin(z*5.-uTime*46.));
    #else
    float tw=vU.x*8.+z*.5-uTime*3.2; float pe=pow(.5+.5*cos(6.28318*tw),5.); float st=tn(vec2(vU.x*18.,z*.55-uTime*11.)); float ring=pow(.5+.5*cos(z*2.6-uTime*24.),12.);
    vec3 c=iris(z*.055+vU.x-uTime*.5)*(pe*.8+st*st*.42)*(.35+.65*f)+mix(uC,uB,.5+.5*sin(z*.6-uTime*4.))*(pow(max(1.-f,1e-4),3.)*.5+ring*.5);
    #endif
    gl_FragColor=vec4(c*end*uDim.z,1.); }` })

type Pulse = { m: Mesh; at: Vector3; was: Vector3; dir: Vector3; left: number; dmg: number; heavy: boolean; to: Enemy | null; hit: Set<Enemy> }
/** 体から放つ波動。飛ぶ波（三連）、ためて放つ大波、手の中の玉をまとめて扱う */
export class Wave {
  private orb: Mesh; private core: Mesh; private outer: Mesh; private pool: Pulse[] = []; private live = 0; private charge = 0; private power = 0; private len = 12; private rad = 0.5; private from = new Vector3(); private dir = new Vector3(0, 0, 1); private q = new Quaternion()
  constructor(scene: Scene) {
    const ball = new IcosahedronGeometry(1, 4), add = (m: Mesh, o: number) => { m.frustumCulled = false; m.renderOrder = o; m.visible = false; m.layers.enable(1); scene.add(m); return m }
    this.orb = add(new Mesh(ball, orbMat()), 29); const g = tube(); this.outer = add(new Mesh(g, beamMat(0)), 28); this.core = add(new Mesh(g, beamMat(1)), 29)
    for (let i = 0; i < 6; i++) this.pool.push({ m: add(new Mesh(ball, orbMat()), 29), at: new Vector3(), was: new Vector3(), dir: new Vector3(), left: 0, dmg: 0, heavy: false, to: null, hit: new Set() })
  }
  clear() { this.pool.forEach((p) => { p.left = 0; p.m.visible = false }); this.charge = this.power = this.live = 0 }
  /** 玉の大きさ。0 で消える */
  hold(k: number) { this.charge = k }
  /** 飛ぶ波を一つ放つ */
  fire(at: Vector3, dir: Vector3, reach: number, dmg: number, heavy: boolean, to: Enemy | null) { const p = this.pool[this.live++ % this.pool.length]; p.at.copy(at); p.was.copy(at); p.dir.copy(dir); p.left = reach; p.dmg = dmg; p.heavy = heavy; p.to = to; p.hit.clear() }
  /** 飛んでいる波を進め、触れた思いをほどく */
  step(dt: number, g: Game) {
    for (const p of this.pool) {
      if (p.left <= 0) continue; const e = p.to; if (e?.alive && !p.hit.has(e)) { const w = new Vector3(e.pos.x - p.at.x, e.pos.y + 1.2 - p.at.y, e.pos.z - p.at.z); if (w.length() > 0.6) p.dir.lerp(w.normalize(), 1 - Math.exp(-7 * dt)).normalize() }
      const v = (p.heavy ? 17 : 21) * dt; p.was.copy(p.at); p.at.addScaledVector(p.dir, v); p.left -= v
      if (Math.random() < 0.7) g.fx.burst(p.at.x, p.at.y, p.at.z, 1, 0.8, [[1.5, 0.55, 0.8], [0.5, 1.2, 1.6]], { kind: Math.random() < 0.5 ? 1 : 0, size: 0.17, life: 0.8, g: 0.4 })
      for (const o of g.enemies) if (o.alive && !p.hit.has(o) && Math.hypot(o.pos.x - p.at.x, o.pos.z - p.at.z) < (p.heavy ? 1.25 : 0.95) && Math.abs(o.pos.y + 1.2 - p.at.y) < 1.7) { p.hit.add(o); g.player.land(o, p.dmg, p.heavy); if (p.heavy) g.pal.follow(o); else { p.left = 0; break } }
      if (p.left <= 0) { p.m.visible = false; if (!p.hit.size) g.fx.burst(p.at.x, p.at.y, p.at.z, 14, 3, AURA, { life: 0.5, g: 1 }) }
    }
  }
  /** 太い波を出す。k が 0 なら細くなって消える */
  beam(from: Vector3, dir: Vector3, len: number, rad: number, k: number) { if (k > 0) { this.from.copy(from); this.dir.copy(dir); this.len = len; this.rad = rad } this.power = k }
  private glow = 0
  /** 見た目を合わせる。玉と波は床や人も照らす */
  sync(dt: number, k: number, hand: Vector3) {
    for (const p of this.pool) { p.m.visible = p.left > 0; if (!p.m.visible) continue; p.m.position.lerpVectors(p.was, p.at, k); const s = p.heavy ? 0.42 : 0.25; p.m.scale.set(s, s, s * 1.7); p.m.quaternion.setFromUnitVectors(Z, p.dir) }
    const o = this.orb, u = (o.material as ReturnType<typeof light>).uniforms; o.visible = this.charge > 0.01; if (o.visible) { o.position.copy(hand); o.scale.setScalar(0.07 + this.charge * 0.27); u.uPow.value = 0.8 + this.charge * 0.5 }
    this.glow += (this.power - this.glow) * (1 - Math.exp(-(this.power > this.glow ? 30 : 9) * dt)); const on = this.glow > 0.02, A = U.uBeamA.value as Vector4, C = U.uBeamB.value as Vector4; this.core.visible = this.outer.visible = on
    if (on) {
      this.q.setFromUnitVectors(Z, this.dir); for (const [m, r] of [[this.core, 0.42], [this.outer, 1]] as [Mesh, number][]) { m.position.copy(this.from); m.quaternion.copy(this.q); ((m.material as ReturnType<typeof light>).uniforms.uAx.value as Vector3).copy(this.dir); ((m.material as ReturnType<typeof light>).uniforms.uDim.value as Vector3).set(this.len, this.rad * r * (0.25 + 0.75 * this.glow), this.glow) }
      A.set(this.from.x, this.from.y, this.from.z, this.glow * 1.5); C.set(this.from.x + this.dir.x * this.len, this.from.y + this.dir.y * this.len, this.from.z + this.dir.z * this.len, 1)
    } else { const p = this.pool.find((e) => e.left > 0); if (this.charge > 0.01) { A.set(hand.x, hand.y, hand.z, this.charge * 0.95); C.copy(A) } else if (p) { A.set(p.m.position.x, p.m.position.y, p.m.position.z, p.heavy ? 0.9 : 0.55); C.copy(A) } else A.w = 0 }
  }
  static burst(g: Game, at: Vector3, r: number) { g.fx.sigil(SIGIL.mandala, at, r, 0.7); g.fx.burst(at.x, at.y, at.z, 34, 8, AURA, { size: 0.12, life: 0.8 }) }
}
