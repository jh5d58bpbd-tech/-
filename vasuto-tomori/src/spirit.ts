import { BufferAttribute, BufferGeometry, CustomBlending, DoubleSide, DynamicDrawUsage, Matrix4, Mesh, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry, ShaderMaterial, Vector3 } from 'three'
import type { Camera, IUniform, Scene } from 'three'
import { BONES } from '@hito/world/material'
import type { Walker } from './being'
import { L } from './look'

/** 光は金、闇は藍。モクはいつも、ユキがいま使っていないほうを受けもつ */
export type Side = 'light' | 'dark'
export const other = (s: Side): Side => (s === 'light' ? 'dark' : 'light')
const TRAIL = 26, TRAIL_LIFE = 0.5
const COLORS = 'const vec3 GOLD=vec3(1.,.64,.24),INDIGO=vec3(.40,.36,1.);'
/** 色は足し、墨の国では下の紙も暗くする。白い地面の上でも姿が消えない */
const glowing = (uniforms: Record<string, IUniform>, vertexShader: string, fragmentShader: string) => new ShaderMaterial({ transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, uniforms: { uT: L.uT, uInk: L.uInk, uNz: L.uNz, ...uniforms }, vertexShader, fragmentShader: `uniform float uT,uInk; uniform sampler2D uNz; ${COLORS} vec4 lay(vec3 c,float a){ return mix(vec4(c*a,a*.18),vec4(mix(c,vec3(dot(c,vec3(.33))),.35)*.6*a,a*.72),uInk); } ${fragmentShader}` })
const val = <T>(value: T) => ({ value })
const near = (a: number, b: number, rate: number, dt: number) => a + (b - a) * (1 - Math.exp(-rate * dt))

/**
 * モクの精霊の姿。体・顔・色は設定画のまま変えず、外側に光だけを重ねる。
 * 光の体、背中の月の輪（満ちぐあいが「きずな」）、走った跡の帯、ふたりの技の輪。
 */
export class Spirit {
  /** ユキとモクのきずな。1 で満ちる */
  bond = 0
  side: Side = 'dark'
  private presence = 0.03 // 最初の一こまで描き、絵の用意をすませておく
  private flare = 0
  private grow = 1.5
  private tone = 1
  private duoT = 9
  private soul = { uBones: val(Array.from({ length: BONES }, () => new Matrix4())), uSoulA: val(0), uSoulTone: val(1), uGiant: val(0) }
  private body = new Mesh(new BufferGeometry(), new ShaderMaterial())
  private mask = new Mesh(new BufferGeometry(), new ShaderMaterial())
  private lift = new Matrix4()
  private ring: Mesh<BufferGeometry, ShaderMaterial>
  private wave: Mesh<BufferGeometry, ShaderMaterial>
  private trail: Mesh<BufferGeometry, ShaderMaterial>
  private track: { p: Vector3; t: number }[] = []

  constructor(private dog: Walker) {
    this.ring = new Mesh(new PlaneGeometry(2, 2), glowing(
      { uK: val(0), uA: val(0), uTone: val(1) },
      'varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      `varying vec2 v; uniform float uK,uA,uTone; const float R=.78;
      float dotAt(vec2 p,float a){ float d=length(p-R*vec2(sin(a),cos(a))); return smoothstep(.085,.05,d)+.35*exp(-d*d*90.); }
      void main(){ float r=length(v),a=atan(abs(v.x),-v.y)/3.14159; float n=texture2D(uNz,vec2(atan(v.x,v.y)*.7,r*.6)).r; float full=smoothstep(.97,1.,uK),half_=smoothstep(-.03,.03,v.x); vec3 c=mix(GOLD,INDIGO,half_);
        float wide=.050+.018*(n-.5)+.02*full; float thin=smoothstep(.016,.006,abs(r-R)); float fill=smoothstep(wide,wide*.45,abs(r-R))*smoothstep(uK+.012,uK-.012,a)*step(.004,uK);
        float lead=mix(1.,.55,abs(half_-uTone)); vec4 o=lay(c,thin*.38+fill*lead*(1.05+.35*full*sin(uT*4.))); o+=lay(c,exp(-pow((r-R)*8.,2.))*.16*(uK+full)); o+=lay(mix(GOLD,INDIGO,.5+.5*v.x),smoothstep(R,.2,r)*.10*full);
        o+=lay(GOLD*1.3,dotAt(v,uT*.9))+lay(INDIGO*1.3,dotAt(v,uT*.9+3.14159)); gl_FragColor=vec4(o.rgb,min(o.a,1.))*uA; }`))
    this.wave = new Mesh(new PlaneGeometry(2, 2).rotateX(-Math.PI / 2), glowing(
      { uQ: val(0) },
      'varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position.z-=.004*gl_Position.w; }',
      `varying vec2 v; uniform float uQ; void main(){ float r=length(v),a=atan(v.y,v.x),front=.96*(1.-pow(1.-min(uQ*1.5,1.),2.4)); float n=texture2D(uNz,v*.9+uT*.01).r; float s=sin(a+r*4.2-uT*1.6); vec3 c=mix(GOLD,INDIGO,smoothstep(-.10,.10,s));
        float in_=smoothstep(front,front-.02,r),edge=exp(-pow((r-front)*(26.+10.*n),2.)); float line=exp(-abs(s)*9.)*.35; float gone=1.-smoothstep(.5,1.,uQ); gl_FragColor=lay(c,(edge*1.15+in_*(.13+.16*n*smoothstep(0.,front+.01,r)+line*smoothstep(.02,.2,r)))*gone); }`))
    const g = new BufferGeometry(), index: number[] = []
    for (const [name, size] of [['position', 3], ['aA', 1]] as const) { const a = new BufferAttribute(new Float32Array(TRAIL * 2 * size), size); a.setUsage(DynamicDrawUsage); g.setAttribute(name, a) }
    for (let i = 1; i < TRAIL; i++) index.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1)
    g.setIndex(index); g.setDrawRange(0, 0)
    this.trail = new Mesh(g, glowing({}, 'attribute float aA; varying float vA; void main(){ vA=aA; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', 'varying float vA; void main(){ float e=abs(vA),up=step(0.,vA); gl_FragColor=lay(mix(INDIGO,GOLD,up),e*.85); }'))
    this.trail.material.side = DoubleSide
    ;[this.wave, this.ring, this.trail, this.mask, this.body].forEach((m, i) => { m.frustumCulled = false; m.renderOrder = [2, 4.5, 5.1, 5.2, 5.3][i]; m.visible = false })
    void dog.ready.then(() => this.wear())
  }

  /** 光の体。モクと同じ形と絵を、ひとまわり大きく、光の色で写す。先に奥行きだけを描き、重なりの線を見せない */
  private wear() {
    const src = this.dog.rig.mesh.material, fragmentShader = src.fragmentShader.replace('void main(){', `uniform float uSoulA,uSoulTone,uGiant; ${COLORS} void main(){`).replace('gl_FragColor=vec4(fogged(c,vW),1.);', `
      float f_=pow(1.-abs(dot(normalize(vN),normalize(cameraPosition-vW))),2.); float lead_=mix(uSoulTone,smoothstep(-.07,.07,vP.x+sin(vP.y*7.+uTime)*.05),uGiant); vec3 hue_=mix(GOLD,INDIGO,lead_);
      float lum_=pow(clamp(dot(c,vec3(.35,.4,.25))*1.5,0.,1.),.75); vec3 soul_=mix(hue_,pow(hue_,vec3(1.25))*(.03+1.75*lum_)+vec3(.8,.75,.9)*lum_*lum_*.10,uGiant)+hue_*f_*mix(.3,.34,uGiant); float a_=mix(f_*1.15+.09,1.,uGiant)*uSoulA*smoothstep(-.02,mix(.2,.45,uGiant),vP.y); gl_FragColor=vec4(soul_*a_,a_*mix(.35,.8,uGiant));`)
    const make = (seen: boolean) => new ShaderMaterial({ vertexShader: src.vertexShader, fragmentShader, defines: { ...src.defines }, uniforms: { ...src.uniforms, ...this.soul, uAura: val(0.2), uHit: val(0) }, transparent: true, colorWrite: seen, depthWrite: !seen, ...(seen ? { blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor } : {}) })
    this.body.geometry = this.mask.geometry = this.dog.rig.mesh.geometry; this.body.material = make(true); this.mask.material = make(false); this.body.visible = this.mask.visible = true
  }

  addTo(scene: Scene) { scene.add(this.mask, this.body, this.ring, this.wave, this.trail) }
  get full() { return this.bond >= 1 }
  /** ふたりの技のあいだ */
  get together() { return this.duoT < 1.9 }
  gain(n: number) { this.bond = Math.min(1, this.bond + n) }
  strike() { this.flare = 1 }
  /** 街へもどる、国を移るときに、残った光を片づける */
  clear() { this.track.length = 0; this.duoT = 9; this.flare = 0; this.wave.visible = false }
  unite(at: Vector3, radius: number) { this.bond = 0; this.duoT = 0; this.wave.position.copy(at).y += 0.16; this.wave.scale.set(radius, 1, radius) }

  /** want は姿のあらわれ方。0 はふだんの犬、1 は戦う精霊 */
  step(dt: number, want: number, cam: Camera) {
    const d = this.dog, p = d.pos, duo = this.together
    this.duoT += dt; this.flare = Math.max(0, this.flare - dt * 1.8)
    this.presence = near(this.presence, duo ? 1 : want, 4, dt); this.tone = near(this.tone, this.side === 'dark' ? 1 : 0, 7, dt)
    this.grow = near(this.grow, duo ? 4.4 : 1.22 + 0.2 * this.presence + 0.45 * this.flare, duo ? 5 : 9, dt)
    d.rig.mesh.material.uniforms.uAura.value = 0.2 + 0.7 * this.presence
    const shown = this.presence > 0.02, u = this.soul, fade = duo ? Math.min(1, (1.9 - this.duoT) * 2.2) : 1
    this.body.visible = this.mask.visible = this.ring.visible = shown
    const k = this.grow; this.lift.makeScale(k, k, k).setPosition(p.x * (1 - k), p.y * (1 - k), p.z * (1 - k) - (duo ? 1.2 : 0))
    const from = d.rig.mesh.material.uniforms.uBones.value as Matrix4[]; u.uBones.value.forEach((b, i) => b.multiplyMatrices(this.lift, from[i]))
    u.uSoulTone.value = this.tone; u.uGiant.value = near(u.uGiant.value, duo ? 1 : 0, duo ? 9 : 14, dt); u.uSoulA.value = this.presence * (0.75 + 0.45 * this.flare) * fade
    const back = this.ring.position.copy(cam.position).sub(p).setY(0).normalize().multiplyScalar(duo ? -2.2 : -0.6), size = 0.95 + 0.25 * this.flare + (duo ? 1.5 : 0)
    back.add(p); back.y += 0.4 + size * 0.52 + Math.sin(L.uT.value * 1.6) * 0.04; this.ring.quaternion.copy(cam.quaternion); this.ring.scale.setScalar(size)
    const r = this.ring.material.uniforms; r.uK.value = duo ? 1 : near(r.uK.value, this.bond, 6, dt); r.uTone.value = this.tone; r.uA.value = this.presence * fade
    this.wave.visible = this.duoT > 0.55 && this.duoT < 1.9; this.wave.material.uniforms.uQ.value = (this.duoT - 0.55) / 1.35
    this.ribbon(dt, shown)
  }

  /** 走った跡に、金と藍の帯をより合わせて残す */
  private ribbon(dt: number, shown: boolean) {
    const T = this.track, d = this.dog; for (const q of T) q.t += dt
    while (T.length && T[0].t > TRAIL_LIFE) T.shift()
    if (shown && (d.v > 4.6 || this.flare > 0.35)) { T.push({ p: new Vector3(d.pos.x - Math.sin(d.yaw) * 0.3, d.pos.y + 0.42 + (d.act?.y ?? 0) * d.size, d.pos.z - Math.cos(d.yaw) * 0.3), t: 0 }); if (T.length > TRAIL) T.shift() }
    const g = this.trail.geometry, P = g.attributes.position as BufferAttribute, A = g.attributes.aA as BufferAttribute; this.trail.visible = T.length > 1
    T.forEach((q, i) => { const k = 1 - q.t / TRAIL_LIFE, a = L.uT.value * 9 - i * 0.55, w = 0.17 * k; P.setXYZ(i * 2, q.p.x + Math.cos(a) * w, q.p.y + Math.sin(a) * w + 0.03, q.p.z); P.setXYZ(i * 2 + 1, q.p.x - Math.cos(a) * w, q.p.y - Math.sin(a) * w - 0.03, q.p.z); A.setX(i * 2, k); A.setX(i * 2 + 1, -k) })
    P.needsUpdate = A.needsUpdate = true; g.setDrawRange(0, Math.max(0, T.length - 1) * 6)
  }
}
