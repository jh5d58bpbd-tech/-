import { BufferGeometry, DoubleSide, DynamicDrawUsage, Float32BufferAttribute, InstancedMesh, Matrix4, Mesh, PlaneGeometry, Points, Quaternion, Vector3 } from 'three'
import type { BufferAttribute, PerspectiveCamera, Scene } from 'three'
import type RAPIER from '@dimforge/rapier3d-compat'
import { COMMON, light, neon } from '../world/material'
import { Sculpt } from '../world/sculpt'
import type { Physics } from '../game/physics'

type RGB = [number, number, number]
const MAX = 900
/** 紋の種類：0 斬り筋　1 当たりの紋　2 受けの紋　3 地を走る輪　4 術の大曼荼羅　5 敵の予告　6 札の輪　7 宇宙の渦 */
export const SIGIL = { arc: 0, hit: 1, guard: 2, ring: 3, mandala: 4, warn: 5, charm: 6, spiral: 7 } as const

export class Effects {
  motes!: (k: number) => void
  scale = { value: 600 }; private pts: Points; private pos = new Float32Array(MAX * 3).fill(-999); private col = new Float32Array(MAX * 4); private vel = new Float32Array(MAX * 3); private life = new Float32Array(MAX); private span = new Float32Array(MAX).fill(1); private size = new Float32Array(MAX); private grav = new Float32Array(MAX); private kind = new Float32Array(MAX * 2); private n = 0
  private sig: { m: Mesh; t: number; len: number; follow: Vector3 | null }[] = []; private shards: { b: RAPIER.RigidBody; t: number }[] = []; private shardMesh: InstancedMesh; private si = 0
  constructor(scene: Scene, ph: Physics, private cam: PerspectiveCamera) {
    const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(this.pos, 3).setUsage(DynamicDrawUsage)); g.setAttribute('aC', new Float32BufferAttribute(this.col, 4).setUsage(DynamicDrawUsage))
    this.pos = g.getAttribute('position').array as Float32Array<ArrayBuffer>; this.col = g.getAttribute('aC').array as Float32Array<ArrayBuffer>
    g.setAttribute('aK', new Float32BufferAttribute(this.kind, 2).setUsage(DynamicDrawUsage)); this.kind = g.getAttribute('aK').array as Float32Array<ArrayBuffer>
    this.pts = new Points(g, light({ uniforms: { uS: this.scale }, vertexShader: 'attribute vec4 aC; attribute vec2 aK; uniform float uS; varying vec4 vC; varying vec2 vK; void main(){ vC=aC; vK=aK; vec4 v=viewMatrix*vec4(position,1.); gl_PointSize=clamp(aC.a*uS/-v.z,1.,220.); gl_Position=projectionMatrix*v; }', fragmentShader: `varying vec4 vC; varying vec2 vK; uniform float uTime; void main(){ vec2 p=gl_PointCoord-.5; if(vC.a<=.0) discard;
      if(vK.x>.5){ float t=uTime*(1.4+vK.y*2.2)+vK.y*40.,c=cos(t),s=sin(t); if(vK.x<2.5) p=mat2(c,-s,s,c)*p; float m=0.; vec3 o=vC.rgb;
        if(vK.x<1.5){ p.x/=.35+.65*abs(sin(t*1.7)); float y=p.y+.5; float w=.3*sin(3.14159*pow(clamp(y,0.,1.),.7)); m=smoothstep(w,w-.09,abs(p.x))*step(.02,y)*smoothstep(.0,.05,abs(p.x)+(.93-y)); m*=.4+.75*y; }
        else if(vK.x<2.5){ p.x/=.3+.7*abs(cos(t*.9)); vec2 a=abs(p); m=step(a.x,.17)*step(a.y,.45); float ed=step(.135,a.x)+step(.41,a.y); float ink=step(abs(p.x),.03+.07*step(.5,fract(p.y*7.+vK.y*9.)))*step(a.y,.33); o=mix(vec3(1.,.9,.78)*.62,vC.rgb,clamp(ed+ink,0.,1.)); }
        else { float r=length(p*vec2(1.25,1.)); vec2 a=abs(p); float b=smoothstep(.17,.14,a.x)*smoothstep(.21,.18,a.y); m=b*(.42+.14*cos(p.y*70.))+exp(-r*r*26.)*.38*smoothstep(.5,.3,length(p)); o=mix(vC.rgb,vec3(1.,.95,.8),b*exp(-r*r*40.)); }
        gl_FragColor=vec4(o*m*min(1.,vC.a*14.),1.); return; }
      float d=abs(p.x)+abs(p.y); float a=smoothstep(.5,.0,d); a=a*a+smoothstep(.12,.0,d); gl_FragColor=vec4(vC.rgb*a*step(.001,vC.a),1.); }` }))
    this.pts.frustumCulled = false; this.pts.renderOrder = 30; this.pts.userData.noMir = true; scene.add(this.pts)
    // 常に漂う光。カメラのまわりの箱の中を、尽きずに流れる
    const N = 420, a = new Float32Array(N * 3); for (let i = 0; i < N * 3; i++) a[i] = Math.random(); const mg = new BufferGeometry(); mg.setAttribute('position', new Float32BufferAttribute(a, 3))
    const mo = new Points(mg, light({ uniforms: { uS: this.scale }, vertexShader: `uniform float uTime,uS; uniform vec3 uB,uC,uG; varying vec3 vC; void main(){ vec3 B=vec3(46.,16.,46.); vec3 q=position*B+vec3(sin(uTime*.2+position.y*40.)*1.4,uTime*(.22+position.x*.35),cos(uTime*.17+position.x*40.)*1.4); vec3 c=vec3(cameraPosition.x,7.,cameraPosition.z); vec3 w=mod(q-c+B*.5,B)-B*.5+c; vec4 v=viewMatrix*vec4(w,1.); float tw=.5+.5*sin(uTime*(1.+position.z*2.)+position.x*90.); vC=(position.y<.33?uC:position.y<.66?uB:uG)*tw*smoothstep(24.,12.,length(w-c))*smoothstep(1.,3.,-v.z)*1.5; gl_PointSize=clamp((.035+.05*position.z)*uS/-v.z,1.,26.); gl_Position=projectionMatrix*v; }`, fragmentShader: 'varying vec3 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=max(0.,1.-d); gl_FragColor=vec4(vC*(a*a+step(d,.3)*.6),1.); }' })); mo.frustumCulled = false; mo.renderOrder = 23; mo.userData.noMir = true; scene.add(mo); this.motes = (k) => mg.setDrawRange(0, Math.round(N * k))
    for (let i = 0; i < 16; i++) { const m = new Mesh(new PlaneGeometry(2, 2), light({ side: DoubleSide, uniforms: { uK: { value: 0 }, uT: { value: 0 }, uV: { value: 0 } }, vertexShader: 'varying vec2 vU; void main(){ vU=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 vU; uniform float uK,uT,uV; ${COMMON}
      float L(float d,float w){ return smoothstep(w,0.,abs(d)); }
      void main(){ vec2 p=vU; float r=length(p),a=atan(p.y,p.x),f=1.-uT; vec3 c=vec3(0.); if(r>1.) discard;
        if(uK<.5){ float sw=a/3.14159; float hd=mix(-.95,1.15,1.-pow(1.-min(uT*2.6,1.),3.)); float tr=smoothstep(hd-1.25,hd,sw)*step(sw,hd); float w=.2*tr*(1.-uT*.6); float d=r-.8; float body=smoothstep(w,0.,-d)*step(d,0.)*step(-.62,-abs(sw)); float edge=L(d,.035)*tr*step(abs(sw),.62); float st=.45+.75*tn(vec2(a*2.5+uV*40.,r*34.)); c=iris(sw*.75+r*1.5+uV)*(body*st*1.25)+vec3(1.,.95,1.)*edge*1.7; c*=smoothstep(.62,.4,abs(sw))*pow(f,1.2); }
        else if(uK<1.5){ float R=.25+.7*(1.-pow(f,3.)); float q=a+uV*6.; float st=0.; for(int i=0;i<3;i++){ float n=3.+float(i); float k=3.14159/n; float aa=mod(q+float(i)*.4,2.*k)-k; st+=L(r*cos(aa)-R*(.5+.14*float(i)),.018); } st+=L(r-R,.02)+pow(max(0.,cos(q*6.)),40.)*smoothstep(R*1.1,.1,r)*.9; c=iris(r+uV)*st*pow(f,1.4)*1.5+vec3(1.,.9,1.)*exp(-r*r*70.)*pow(f,5.)*3.; }
        else if(uK<2.5){ float R=.5+.3*(1.-pow(f,2.)); float k=3.14159/6.; float aa=mod(a,2.*k)-k; float hx=r*cos(aa); vec2 g=vec2(p.x*7.,p.y*7.); float ce=L(abs(fract(g.x+floor(g.y)*.5)-.5)-.42,.09)+L(abs(fract(g.y)-.5)-.42,.09); c=mix(uC,uG,uV)*(L(hx-R,.03)*1.8+L(hx-R*.8,.015)+ce*.35*step(hx,R)*smoothstep(0.,R,hx))*f; }
        else if(uK<3.5){ float R=1.-pow(f,2.4); c=iris(a*.32+uV)*(L(r-R*.96,.05*f+.01)*1.6+L(r-R*.7,.02)*.6)*f; }
        else if(uK<4.5){ float o=smoothstep(0.,.25,uT)*smoothstep(1.,.75,uT); float s=smoothstep(0.,.4,uT); float g=0.; for(int i=0;i<4;i++){ float n=6.+float(i)*4.,an=a+uTime*(i%2==0?.5:-.4); float R=s*(.24+.2*float(i))+.05*s*abs(cos(an*n*.5)); g+=L(r-R,.012)+L(r-s*(.3+.2*float(i)),.006); } float k2=3.14159/3.; for(int i=0;i<2;i++){ float aa=mod(a+uTime*.3+float(i)*k2,2.*k2)-k2; g+=L(r*cos(aa)-s*.46,.009); } g+=L(sin(a*12.-uTime*.6)*r,.012)*step(s*.68,r)*step(r,s*.92); c=(mix(uG,iris(r*.8-uTime*.25+a*.16),.6)*g*1.15+iris(r-uTime*.3)*.03*smoothstep(s,s*.4,r))*o; }
        else if(uK>6.5){ float o=smoothstep(0.,.14,uT)*smoothstep(1.,.6,uT),s=.25+.75*(1.-pow(1.-min(uT*2.2,1.),3.)); float q=r/s; if(q>1.) discard; float lg=log(q+.05); float w=3.*a+lg*6.5-uTime*(5.+uV*2.); float arm=pow(.5+.5*cos(w),5.),thin=pow(.5+.5*cos(w*2.+1.4),16.); float dst=tn(vec2(a*2.6+lg*3.,lg*5.-uTime*1.4)); vec2 g=floor(p*26./s),h=fract(p*26./s)-.5; float st=step(.9,h21(g+7.))*smoothstep(.26,0.,length(h)); vec3 hue=mix(mix(vec3(.12,1.,1.05),vec3(.5,.22,1.2),smoothstep(.15,.6,q+dst*.2)),vec3(1.35,.42,.3),smoothstep(.55,1.05,q+dst*.35)); c=(hue*(arm*(.35+dst)*.95+thin*.5)+vec3(1.,.9,.8)*st*(.5+.5*sin(uTime*9.+h21(g)*40.))+vec3(1.,.9,.95)*exp(-q*q*60.)*.9)*smoothstep(1.,.72,q)*o; }
        else if(uK>5.5){ float o=smoothstep(0.,.12,uT)*smoothstep(1.,.7,uT),R=.78*(.6+.4*smoothstep(0.,.3,uT)); float g=L(r-R-.13,.01)+L(r-R+.13,.01)+L(r-R*.55,.007); float n=uV>.5?12.:8.,k=3.14159/n; float an=a+uTime*(uV>.5?1.6:.7); float id=floor((an+k)/(2.*k)); float aa=mod(an+k,2.*k)-k; vec2 q=vec2(sin(aa)*r,cos(aa)*r-R); vec2 h=abs(q); float card=step(h.x,.05)*step(h.y,.105); float ink=step(abs(q.x),.008+.022*step(.5,fract(q.y*34.+id*.37)))*step(h.y,.075); c=uG*g*1.1+mix(vec3(1.,.9,.75)*.75,mix(uB,uG,.4)*1.2,ink+step(.04,h.x)+step(.092,h.y))*card; c*=o; }
        else { float o=smoothstep(0.,.15,uT); float half_=uV; float an=abs(atan(p.x,-p.y)); float in_=smoothstep(half_+.02,half_-.02,an); float fill=step(r,uT*1.02); c=mix(uB,uG,uT)*in_*(L(r-.98,.02)*1.4+L(an-half_,.03)*.8+fill*.22+L(r-uT,.03)*1.2)*o*smoothstep(1.,.96,uT); }
        gl_FragColor=vec4(c,1.); }` })); m.visible = false; m.renderOrder = 28; m.userData.noMir = true; scene.add(m); this.sig.push({ m, t: 1, len: 1, follow: null }) }
    const k = new Sculpt(); k.column([[0.02, 0.02, -0.09], [0.16, 0.1, -0.02], [0.13, 0.13, 0.03], [0.01, 0.01, 0.1]], 0.03, { c: [0.3, 0.02, 0.14], e: [0, 0.7, 0.5], k: 0 }); this.shardMesh = new InstancedMesh(k.build(), neon({}), 48); this.shardMesh.frustumCulled = false; this.shardMesh.count = 48; this.shardMesh.userData.noMir = true
    // 破片は行列で動かすだけなので、専用の番号属性はいらない
    this.shardMesh.material = neon({ inst: true }); scene.add(this.shardMesh); for (let i = 0; i < 48; i++) this.shards.push({ b: ph.shard(0.08), t: 0 })
  }
  burst(x: number, y: number, z: number, n: number, sp: number, c: RGB[], o: { kind?: 0 | 1 | 2 | 3; ring?: number; up?: number; life?: number; size?: number; g?: number; dir?: Vector3 } = {}) {
    for (let i = 0; i < n; i++) { const j = this.n++ % MAX, u = Math.random() * 2 - 1, a = Math.random() * 6.283, q = Math.sqrt(1 - u * u), v = sp * (0.35 + Math.random() * 0.9), k = c[i % c.length]; const R = (o.ring ?? 0) * (0.5 + Math.random() * 0.7); this.pos.set([x + Math.cos(a) * R, y + u * R * 0.35, z + Math.sin(a) * R], j * 3); this.vel.set([Math.cos(a) * q * v + (o.dir?.x ?? 0) * sp, u * v + (o.up ?? 0), Math.sin(a) * q * v + (o.dir?.z ?? 0) * sp], j * 3); this.col.set([k[0], k[1], k[2], 0], j * 4); this.size[j] = (o.size ?? 0.09) * (0.5 + Math.random()); this.span[j] = this.life[j] = (o.life ?? 0.6) * (0.5 + Math.random() * 0.8); this.grav[j] = o.g ?? 6; this.kind[j * 2] = o.kind ?? 0; this.kind[j * 2 + 1] = Math.random() }
  }
  sigil(kind: number, at: Vector3, size: number, len: number, o: { q?: Quaternion; face?: boolean; flat?: boolean; v?: number; yaw?: number; follow?: Vector3 } = {}) {
    const s = this.sig.find((e) => !e.m.visible) ?? this.sig[this.si++ % this.sig.length], m = s.m, u = (m.material as ReturnType<typeof light>).uniforms; s.t = 0; s.len = len; s.follow = o.follow ?? null; m.visible = true; m.position.copy(at); m.scale.setScalar(size); u.uK.value = kind; u.uT.value = 0; u.uV.value = o.v ?? Math.random()
    if (o.flat) { m.rotation.set(-Math.PI / 2, 0, 0); m.quaternion.premultiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), o.yaw ?? 0)) } else if (o.q) m.quaternion.copy(o.q); else m.quaternion.copy(this.cam.quaternion)
    return () => { m.visible = false }
  }
  shatter(p: Vector3, n: number, f: number) { for (let i = 0; i < n; i++) { const s = this.shards[this.si++ % 48]; s.t = 3.2; s.b.setEnabled(true); s.b.setTranslation({ x: p.x + (Math.random() - 0.5) * 0.5, y: p.y + (Math.random() - 0.3) * 0.6, z: p.z + (Math.random() - 0.5) * 0.5 }, true); s.b.setLinvel({ x: (Math.random() - 0.5) * f, y: 2 + Math.random() * f * 0.7, z: (Math.random() - 0.5) * f }, true); s.b.setAngvel({ x: Math.random() * 20 - 10, y: Math.random() * 20 - 10, z: Math.random() * 20 - 10 }, true) } }
  update(dt: number) {
    for (let j = 0; j < MAX; j++) { if (this.life[j] <= 0) continue; this.life[j] -= dt; const k = Math.max(0, this.life[j] / this.span[j]), d = Math.exp(-2.2 * dt); this.vel[j * 3] *= d; this.vel[j * 3 + 1] = this.vel[j * 3 + 1] * d - this.grav[j] * dt; this.vel[j * 3 + 2] *= d; for (let a = 0; a < 3; a++) this.pos[j * 3 + a] += this.vel[j * 3 + a] * dt; if (this.pos[j * 3 + 1] < 0.03 && this.grav[j] > 0) { this.pos[j * 3 + 1] = 0.03; this.vel[j * 3 + 1] *= -0.4 } this.col[j * 4 + 3] = this.life[j] > 0 ? this.size[j] * (this.kind[j * 2] ? Math.min(1, k * 3, (1 - k) * 9 + 0.05) : k) : 0 }
    ;(this.pts.geometry.getAttribute('position') as BufferAttribute).needsUpdate = true; (this.pts.geometry.getAttribute('aC') as BufferAttribute).needsUpdate = true; (this.pts.geometry.getAttribute('aK') as BufferAttribute).needsUpdate = true
    for (const s of this.sig) if (s.m.visible) { s.t += dt / s.len; if (s.follow) { s.m.position.x = s.follow.x; s.m.position.z = s.follow.z } (s.m.material as ReturnType<typeof light>).uniforms.uT.value = Math.min(1, s.t); if (s.t >= 1) s.m.visible = false }
    const m = new Matrix4(), q = new Quaternion(), v = new Vector3(), sc = new Vector3(); this.shards.forEach((s, i) => { if (s.t > 0) { s.t -= dt; const p = s.b.translation(), r = s.b.rotation(); m.compose(v.set(p.x, p.y, p.z), q.set(r.x, r.y, r.z, r.w), sc.setScalar(Math.min(1, s.t) * (0.7 + (i % 5) * 0.2))); if (s.t <= 0) s.b.setEnabled(false) } else m.makeScale(0, 0, 0); this.shardMesh.setMatrixAt(i, m) }); this.shardMesh.instanceMatrix.needsUpdate = true
  }
}

/** 刃の通った跡に張る、虹の帯 */
export class Trail {
  mesh: Mesh; heat = 0; private N = 40; private a: Vector3[] = []; private b: Vector3[] = []; private w: number[] = []; private last = [new Vector3(), new Vector3()]
  constructor(scene: Scene, gold: boolean) {
    const n = this.N * 2, g = new BufferGeometry(), I: number[] = []; g.setAttribute('position', new Float32BufferAttribute(new Float32Array(n * 3), 3).setUsage(DynamicDrawUsage)); g.setAttribute('aT', new Float32BufferAttribute(new Float32Array(n * 3), 3).setUsage(DynamicDrawUsage)); for (let i = 0; i < this.N - 1; i++) I.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2); g.setIndex(I)
    this.mesh = new Mesh(g, light({ side: DoubleSide, uniforms: { uGold: { value: gold ? 1 : 0 } }, vertexShader: 'attribute vec3 aT; varying vec3 vT; void main(){ vT=aT; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 vT; uniform float uGold; ${COMMON} void main(){ float k=vT.z*pow(1.-vT.x,1.5)*smoothstep(0.,.07,vT.x); float st=.35+.8*tn(vec2(vT.x*3.+uTime*2.,vT.y*16.)); vec3 c=mix(iris(vT.x*.9+vT.y*.5-uTime*.6),mix(uB,uG,vT.y),uGold)*st*k*pow(vT.y,1.3)*1.5; c+=vec3(1.,.93,1.)*smoothstep(.9,1.,vT.y)*k*1.1; gl_FragColor=vec4(c,1.); }` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 27; this.mesh.userData.noMir = true; scene.add(this.mesh)
    for (let i = 0; i < this.N; i++) { this.a.push(new Vector3()); this.b.push(new Vector3()); this.w.push(0) }
  }
  /** pivot を中心に弧でつなぐので、速い振りでも角ばらない */
  update(base: Vector3, tip: Vector3, on: boolean, dt: number, pivot: Vector3) {
    const arc = (o: Vector3, a: Vector3, b: Vector3, k: number) => { const la = a.distanceTo(pivot), lb = b.distanceTo(pivot); o.lerpVectors(a, b, k).sub(pivot); const l = o.length(); return o.multiplyScalar(l > 0.05 ? (la + (lb - la) * k) / l : 1).add(pivot) }
    this.heat += ((on ? 1 : 0) - this.heat) * (1 - Math.exp(-(on ? 40 : 12) * dt)); const sub = 4
    for (let s = 1; s <= sub; s++) { this.a.unshift(this.a.pop()!); this.b.unshift(this.b.pop()!); this.w.pop(); this.w.unshift(this.heat); arc(this.a[0], this.last[0], base, s / sub); arc(this.b[0], this.last[1], tip, s / sub) } this.last[0].copy(base); this.last[1].copy(tip)
    this.mesh.visible = this.w.some((x) => x > 0.02); if (!this.mesh.visible) return
    const p = this.mesh.geometry.getAttribute('position') as BufferAttribute, t = this.mesh.geometry.getAttribute('aT') as BufferAttribute
    for (let i = 0; i < this.N; i++) { p.setXYZ(i * 2, ...this.a[i].toArray()); p.setXYZ(i * 2 + 1, ...this.b[i].toArray()); t.setXYZ(i * 2, i / this.N, 0, this.w[i]); t.setXYZ(i * 2 + 1, i / this.N, 1, this.w[i]) } p.needsUpdate = t.needsUpdate = true
  }
}

/** 必殺技などの演出を時刻表で組む土台。技を増やすときは steps と cam を渡すだけ */
export type Scene2 = { len: number; steps: [number, () => void][]; cam?: (t: number) => { yaw: number; pitch: number; dist: number; k: number } | null; slow?: (t: number) => number; end?: () => void }
export class Cinematic { now: Scene2 | null = null; t = 0; private i = 0
  play(s: Scene2) { this.now = s; this.t = 0; this.i = 0 }
  update(dt: number) { const s = this.now; if (!s) return; this.t += dt; while (this.i < s.steps.length && s.steps[this.i][0] <= this.t) s.steps[this.i++][1](); if (this.t >= s.len) { this.now = null; s.end?.() } }
}
