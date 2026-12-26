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

/** 糸と輪。形はすべて頂点の側で動かす。kind 0 は飛ぶ波、1 は見送りのほどけ */
const strands = (n: number, rings: number) => { const p: number[] = [], id: number[] = []; let o = 0; const add = (k: number, i: number, S: number) => { for (let j = 0; j <= S; j++) for (let v = 0; v < 4; v++) p.push(j / S, v / 4, k ? -1 - i : i); for (let j = 0; j < S; j++) for (let v = 0; v < 4; v++) { const a = o + j * 4 + v, b = o + j * 4 + ((v + 1) % 4); id.push(a, b, b + 4, a, b + 4, a + 4) } o += (S + 1) * 4 }; for (let i = 0; i < n; i++) add(0, i, 26); for (let i = 0; i < rings; i++) add(1, i, 48); const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(p, 3)); g.setIndex(id); return g }
const strandMat = (rise: number) => light({ side: DoubleSide, defines: rise ? { RISE: 1 } : {}, uniforms: { uAge: { value: 0 }, uOut: { value: 0 }, uSeed: { value: Math.random() * 9 } },
  vertexShader: `varying float vU,vI; uniform float uTime,uAge,uOut,uSeed; float hh(float x){ return fract(sin(x*91.7+uSeed)*4375.5); }
    vec3 at(float u,float i){ float T=uTime;
      #ifdef RISE
      if(i<0.){ float k=-i; float a=u*6.28318; float r=(.35+uAge*(1.1+k*.55))*(1.+.06*sin(a*6.+T*2.+k)); return vec3(cos(a)*r,.05+k*.28+uAge*.55*k,sin(a)*r); }
      float h=hh(i),a=i*2.39996+u*(2.6+h*2.)+T*.35+uAge*1.5,r=(.16+.34*h)*(1.-u*.35)+uAge*(.28+.6*h)*u; return vec3(cos(a)*r,(.1+u*(.9+h*.9))*min(1.,uAge*2.5+.25)+uAge*(.45+h*.9),sin(a)*r);
      #else
      if(i<0.){ float k=-i-1.; float a=u*6.28318; float r=(.42+uAge*1.5+k*.34+uOut*1.2)*(1.+.1*sin(a*5.+T*4.+k*2.)); return vec3(cos(a)*r,sin(a)*r,-k*.55+.15*sin(a*3.+T*5.)); }
      float h=hh(i),a=i*.8976+u*(3.2+h)-T*5.; float r=(.1+.75*u)*(.5+uAge*1.1)+uOut*u*1.6; return vec3(cos(a)*r,sin(a)*r,.45-u*(1.5+h*1.4)*(1.-uOut*.5));
      #endif
    }
    void main(){ float u=position.x,i=position.z; vI=i; vU=u; vec3 c=at(u,i),d=normalize(at(u+.012,i)-c+1e-5); vec3 s=normalize(cross(d,vec3(.31,.9,.28))),b=cross(d,s); float w=i<0.?1.:sin(min(1.,min(u,1.-u)*7.)*1.5708); float q=position.y*6.28318;
      #ifdef RISE
      float th=.011;
      #else
      float th=.03;
      #endif
      gl_Position=projectionMatrix*viewMatrix*(modelMatrix*vec4(c+(s*cos(q)+b*sin(q))*th*w*(1.-uOut*.6),1.)); }`,
  fragmentShader: `varying float vU,vI; uniform float uAge,uOut,uSeed; ${COMMON} void main(){ float k=vI<0.?.55:1.; float run=.55+.45*sin(vU*9.-uTime*5.+vI*2.); vec3 c=iris(vU*.45+vI*.17+uSeed-uTime*.12)*k*run*1.25+vec3(1.,.9,.86)*pow(run,6.)*.35*k;
    #ifdef RISE
    c*=vI<0.?.4:.75;
    #endif
    float f=1.-smoothstep(0.,1.,uOut); gl_FragColor=vec4(c*f,1.); }` })
/** 見送り。糸が上へほどけ、輪が足もとから広がって消える */
export class Unravel {
  private list: { m: Mesh; t: number; len: number }[] = []; private n = 0
  constructor(scene: Scene) { const g = strands(18, 3); for (let i = 0; i < 3; i++) { const m = new Mesh(g, strandMat(1)); m.frustumCulled = false; m.renderOrder = 29; m.visible = false; m.userData.noMir = true; scene.add(m); this.list.push({ m, t: 9, len: 1 }) } }
  play(at: Vector3, size: number, len: number) { const o = this.list[this.n++ % 3]; o.t = 0; o.len = len; o.m.position.copy(at); o.m.scale.setScalar(size); o.m.visible = true }
  clear() { for (const o of this.list) { o.t = 9; o.m.visible = false } }
  update(dt: number) { for (const o of this.list) if (o.m.visible) { o.t += dt; const k = o.t / o.len, u = (o.m.material as ReturnType<typeof light>).uniforms; u.uAge.value = 1.5 * (1 - Math.pow(1 - Math.min(1, k), 2)); u.uOut.value = Math.max(0, (k - 0.45) / 0.55); if (k >= 1) o.m.visible = false } }
}

type Pulse = { age: number; out: number; m: Mesh; at: Vector3; was: Vector3; dir: Vector3; left: number; dmg: number; heavy: boolean; to: Enemy | null; hit: Set<Enemy> }
/** 体から放つ波動。飛ぶ波（三連）、ためて放つ大波、手の中の玉をまとめて扱う */
export class Wave {
  private orb: Mesh; private core: Mesh; private outer: Mesh; private pool: Pulse[] = []; private live = 0; private charge = 0; private power = 0; private len = 12; private rad = 0.5; private from = new Vector3(); private dir = new Vector3(0, 0, 1); private q = new Quaternion()
  constructor(scene: Scene) {
    const ball = new IcosahedronGeometry(1, 4), add = (m: Mesh, o: number) => { m.frustumCulled = false; m.renderOrder = o; m.visible = false; m.layers.enable(1); scene.add(m); return m }
    this.orb = add(new Mesh(ball, orbMat()), 29); const g = tube(); this.outer = add(new Mesh(g, beamMat(0)), 28); this.core = add(new Mesh(g, beamMat(1)), 29)
    const web = strands(7, 2); for (let i = 0; i < 6; i++) this.pool.push({ age: 0, out: 1, m: add(new Mesh(web, strandMat(0)), 29), at: new Vector3(), was: new Vector3(), dir: new Vector3(), left: 0, dmg: 0, heavy: false, to: null, hit: new Set() })
  }
  clear() { this.pool.forEach((p) => { p.left = 0; p.out = 1; p.m.visible = false }); this.charge = this.power = this.live = 0 }
  /** 玉の大きさ。0 で消える */
  hold(k: number) { this.charge = k }
  /** 飛ぶ波を一つ放つ */
  fire(at: Vector3, dir: Vector3, reach: number, dmg: number, heavy: boolean, to: Enemy | null) { const p = this.pool[this.live++ % this.pool.length]; p.at.copy(at); p.was.copy(at); p.dir.copy(dir); p.left = reach; p.dmg = dmg; p.heavy = heavy; p.to = to; p.age = p.out = 0; p.hit.clear() }
  /** 飛んでいる波を進め、触れた思いをほどく */
  step(dt: number, g: Game) {
    for (const p of this.pool) {
      if (p.left <= 0) continue; const e = p.to; if (e?.alive && !p.hit.has(e)) { const w = new Vector3(e.pos.x - p.at.x, e.pos.y + 1.2 - p.at.y, e.pos.z - p.at.z); if (w.length() > 0.6) p.dir.lerp(w.normalize(), 1 - Math.exp(-7 * dt)).normalize() }
      const v = (p.heavy ? 17 : 21) * dt; p.was.copy(p.at); p.at.addScaledVector(p.dir, v); p.left -= v
      if (Math.random() < 0.7) g.fx.burst(p.at.x, p.at.y, p.at.z, 1, 0.8, [[1.5, 0.55, 0.8], [0.5, 1.2, 1.6]], { kind: Math.random() < 0.5 ? 1 : 0, size: 0.17, life: 0.8, g: 0.4 })
      for (const o of g.enemies) if (o.alive && !p.hit.has(o) && Math.hypot(o.pos.x - p.at.x, o.pos.z - p.at.z) < (p.heavy ? 1.25 : 0.95) && Math.abs(o.pos.y + 1.2 - p.at.y) < 1.7) { p.hit.add(o); g.player.land(o, p.dmg, p.heavy); if (p.heavy) g.pal.follow(o); else { p.left = 0; break } }
      if (p.left <= 0) { if (!p.hit.size) g.fx.burst(p.at.x, p.at.y, p.at.z, 14, 3, AURA, { life: 0.5, g: 1 }) }
    }
  }
  /** 太い波を出す。k が 0 なら細くなって消える */
  beam(from: Vector3, dir: Vector3, len: number, rad: number, k: number) { if (k > 0) { this.from.copy(from); this.dir.copy(dir); this.len = len; this.rad = rad } this.power = k }
  private glow = 0
  /** 見た目を合わせる。玉と波は床や人も照らす */
  sync(dt: number, k: number, hand: Vector3) {
    for (const p of this.pool) { if (p.left <= 0) p.out = Math.min(1, p.out + dt * 2.2); p.m.visible = p.out < 1; if (!p.m.visible) continue; p.age += dt; const w = (p.m.material as ReturnType<typeof light>).uniforms; w.uAge.value = Math.min(0.9, p.age * 1.5); w.uOut.value = p.out; if (p.left > 0) p.m.position.lerpVectors(p.was, p.at, k); const s = p.heavy ? 0.5 : 0.32; p.m.scale.set(s, s, s * 1.25); p.m.quaternion.setFromUnitVectors(Z, p.dir) }
    const o = this.orb, u = (o.material as ReturnType<typeof light>).uniforms; o.visible = this.charge > 0.01; if (o.visible) { o.position.copy(hand); o.scale.setScalar(0.07 + this.charge * 0.27); u.uPow.value = 0.8 + this.charge * 0.5 }
    this.glow += (this.power - this.glow) * (1 - Math.exp(-(this.power > this.glow ? 30 : 9) * dt)); const on = this.glow > 0.02, A = U.uBeamA.value as Vector4, C = U.uBeamB.value as Vector4; this.core.visible = this.outer.visible = on
    if (on) {
      this.q.setFromUnitVectors(Z, this.dir); for (const [m, r] of [[this.core, 0.42], [this.outer, 1]] as [Mesh, number][]) { m.position.copy(this.from); m.quaternion.copy(this.q); ((m.material as ReturnType<typeof light>).uniforms.uAx.value as Vector3).copy(this.dir); ((m.material as ReturnType<typeof light>).uniforms.uDim.value as Vector3).set(this.len, this.rad * r * (0.25 + 0.75 * this.glow), this.glow) }
      A.set(this.from.x, this.from.y, this.from.z, this.glow * 1.5); C.set(this.from.x + this.dir.x * this.len, this.from.y + this.dir.y * this.len, this.from.z + this.dir.z * this.len, 1)
    } else { const p = this.pool.find((e) => e.left > 0); if (this.charge > 0.01) { A.set(hand.x, hand.y, hand.z, this.charge * 0.95); C.copy(A) } else if (p) { A.set(p.m.position.x, p.m.position.y, p.m.position.z, p.heavy ? 0.9 : 0.55); C.copy(A) } else A.w = 0 }
  }
  static burst(g: Game, at: Vector3, r: number) { g.fx.sigil(SIGIL.mandala, at, r, 0.7); g.fx.burst(at.x, at.y, at.z, 34, 8, AURA, { size: 0.12, life: 0.8 }) }
}
