import { GreaterDepth, LessEqualDepth, BufferGeometry, CustomBlending, DoubleSide, Float32BufferAttribute, Mesh, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial, Vector3, Vector4 } from 'three'
import type { Scene } from 'three'
import type { C3 } from './build'
import { L } from './look'

/** 波動の形。0 三日月、1 地をはう輪、2 太い波動、3 空へのぼる柱、4 地面の予告。ここから人ごとの形：5 針と槍、6 星、7 波の壁、8 頁、9 筆のあと、10 葉と花びら、11 盾、12 立った音の輪、13 石の柱、14 三日の月 */
export type Form = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20
const grid = (nu: number, nv: number, f: (u: number, v: number) => [number, number, number]) => { const P: number[] = [], U: number[] = [], I: number[] = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { P.push(...f(i / nu, j / nv)); U.push(i / nu, j / nv); if (i < nu && j < nv) { const a = j * (nu + 1) + i; I.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1) } } const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(P, 3)); g.setAttribute('uv', new Float32BufferAttribute(U, 2)); g.setIndex(I); return g }
const TAU = 6.28318
const GEO = [
  grid(28, 4, (u, v) => { const a = (u - 0.5) * 2.7, w = 1 - Math.pow(Math.abs(u - 0.5) * 2, 2), r = 1 - (1 - v) * 0.62 * w; return [Math.sin(a) * r, Math.sin(v * 3.14) * 0.1, Math.cos(a) * r - 0.75] }),
  grid(48, 2, (u, v) => { const r = 0.55 + v * 0.45; return [Math.sin(u * TAU) * r, 0, Math.cos(u * TAU) * r] }),
  grid(20, 10, (u, v) => { const r = Math.min(1, 0.35 + v * 5) * (v > 0.94 ? Math.sqrt(Math.max(0, 1 - Math.pow((v - 0.94) / 0.06, 2))) : 1); return [Math.sin(u * TAU) * r, Math.cos(u * TAU) * r, v] }),
  grid(20, 6, (u, v) => { const r = 1 - v * 0.35; return [Math.sin(u * TAU) * r, v, Math.cos(u * TAU) * r] }),
  grid(48, 1, (u, v) => { const r = v; return [Math.sin(u * TAU) * r, 0, Math.cos(u * TAU) * r] }),
  grid(4, 6, (u, v) => { const w = 0.12 * (v < 0.72 ? v / 0.72 : (1 - v) / 0.28), a = u * TAU; return [Math.sin(a) * w, Math.cos(a) * w, v] }),
  grid(10, 2, (u, v) => { const i = Math.round(u * 10), r = (i % 2 ? 0.44 : 1) * v; return [Math.sin(u * TAU) * r, (1 - v) * 0.22, Math.cos(u * TAU) * r] }),
  grid(24, 8, (u, v) => { const a = (u - 0.5) * 2, h = 1 - a * a * 0.55, t = v * 1.9; return [a, Math.sin(Math.min(1.571, t)) * h * (v > 0.83 ? 1 - (v - 0.83) * 0.9 : 1), -a * a * 0.5 + (1 - Math.cos(t)) * 0.42] }),
  grid(6, 6, (u, v) => { const x = u - 0.5; return [x * 1.15, (v - 0.5) * 1.5, Math.sin(u * 3.14) * 0.16] }),
  grid(24, 4, (u, v) => { const x = (u - 0.5) * 2; return [x, 0, Math.sin(x * 2.2) * 0.22 + (v - 0.5) * 0.52 * (0.55 + 0.45 * Math.sin(u * 3.14)) ] }),
  grid(10, 4, (u, v) => { const x = (v - 0.5) * 2, w = Math.sin(Math.pow(u, 0.75) * 3.14) * 0.3; return [x * w, 0.1 * Math.sin(u * 3.14) + Math.abs(x) * 0.07, u] }),
  grid(6, 3, (u, v) => { const a = u * TAU + 0.5236; return [Math.sin(a) * v * 0.85, Math.cos(a) * v, (1 - v) * 0.28] }),
  grid(36, 4, (u, v) => { const a = u * TAU, t = (v - 0.5) * 6.28, r = 1 + Math.cos(t) * 0.07; return [Math.sin(a) * r, Math.cos(a) * r, Math.sin(t) * 0.07] }),
  grid(6, 4, (u, v) => { const a = u * TAU, r = v > 0.99 ? 0.001 : 0.5 * (1 - v * 0.42) * (Math.round(u * 6) % 2 ? 0.86 : 1); return [Math.sin(a) * r, v > 0.99 ? 0.82 : v * 1.05, Math.cos(a) * r] }),
  grid(24, 4, (u, v) => { const a = (u - 0.5) * 4.2, w = Math.cos((u - 0.5) * 3.14) * 0.42, r = 1 - w * (1 - v); return [Math.sin(a) * r, 0, Math.cos(a) * r] }),
  // 15 金と藍の、立つ輪　16 陰陽の床　17 まっすぐな予告の帯
  grid(64, 6, (u, v) => { const a = u * TAU, t = (v - 0.5) * 6.28, r = 1 + Math.cos(t) * 0.055; return [Math.sin(a) * r, Math.cos(a) * r, Math.sin(t) * 0.055] }),
  grid(64, 24, (u, v) => [Math.sin(u * TAU) * v, 0, Math.cos(u * TAU) * v]),
  grid(2, 12, (u, v) => [u - 0.5, 0, v]),
  // 18 モクの足あと　19 三日の月　20 当たったしるし
  grid(1, 1, (u, v) => [u - 0.5, 0, v - 0.5]),
  grid(1, 1, (u, v) => [u - 0.5, 0, v - 0.5]),
  grid(1, 1, (u, v) => [u - 0.5, 0, v - 0.5]),
]
const VS = 'varying vec2 vU; varying float vF; varying vec3 vP; void main(){ vU=uv; vP=(modelMatrix*vec4(position,1.)).xyz; vec4 q=modelViewMatrix*vec4(position,1.); vec3 c=(modelViewMatrix*vec4(0.,position.y*0.,position.z,1.)).xyz; vF=1.-clamp(length((q.xyz-c).xy)/max(length((modelViewMatrix*vec4(1.,0.,0.,0.)).xyz),.001),0.,1.); gl_Position=projectionMatrix*q; }'
const FS = `#define TT 6.28318
varying vec2 vU; varying float vF; varying vec3 vP; uniform vec3 uMan; uniform sampler2D uNz; uniform float uT,uK,uG,uS,uO; uniform vec3 uA,uB;
float n(vec2 p){ return texture2D(uNz,p/64.).r; }
void main(){ float u=vU.x,v=vU.y,a=0.; vec3 c=vec3(0.);
  if(uK<.5){ float tip=smoothstep(0.,.3,u)*smoothstep(1.,.7,u),s=n(vec2(u*9.+uS,v*3.-uT*9.)),s2=n(vec2(u*34.+uS,v*5.-uT*15.)); float body=pow(v,1.7)*tip*(.35+1.1*s*s2*1.7),core=smoothstep(.74,.93,v)*smoothstep(1.,.95,v)*tip; a=(body*1.25+core)*smoothstep(1.,.65,uG)*smoothstep(0.,.08,uG); c=mix(uB,uA,smoothstep(.2,.85,v))*1.5+vec3(1.)*core*.9; }
  else if(uK<1.5){ float s=n(vec2(u*40.+uS,v*3.-uT*5.)); float e=smoothstep(0.,.72,v)*smoothstep(1.,.84,v); a=e*(.35+1.05*s)*pow(1.-uG,1.3); c=mix(uB,uA,v)*1.7+vec3(1.)*smoothstep(.7,.86,v)*smoothstep(1.,.9,v)*.6; }
  else if(uK<2.5){ float s=n(vec2(u*12.+v*5.+uS,v*26.-uT*42.)),s2=n(vec2(u*26.-v*9.,v*44.-uT*64.)); float f=vF; float core=smoothstep(.42,.86,f); a=(smoothstep(.0,.42,f)*(.35+.9*s)+core)*smoothstep(0.,.10,uG)*smoothstep(1.,.86,uG); c=mix(uB,uA,smoothstep(.1,.7,f+s2*.35))*1.35+vec3(1.,.97,.93)*core*.75; }
  else if(uK<3.5){ float s=n(vec2(u*22.+uS,v*7.-uT*6.)); float s3=n(vec2(u*46.+uS*2.,v*1.6-uT*3.)); a=pow(1.-v,1.9)*smoothstep(0.,.12,v+.03)*smoothstep(.30,.80,s3*.7+s*.45)*smoothstep(0.,.2,uG)*pow(1.-uG,1.2)*1.05; c=mix(uA,uB,v)*1.6; }
  else if(uK>19.5){ vec2 p=(vU-.5)*2.; float r=length(p),t=atan(p.y,p.x),w=1.-uG,k=pow(abs(cos(t*2.+uS*.0)),26.)*.95+pow(abs(cos(t*2.+.785)),40.)*.55,e=smoothstep(.05,-.03,r-(.10+k*.88)*(.35+.65*w)*smoothstep(0.,.18,uG+.09)),q=smoothstep(.05,0.,abs(r-(.25+uG*.7)))*.55*w; a=(e+q)*smoothstep(1.,.45,uG); c=mix(uA,vec3(1.2),smoothstep(.55,.05,r))*1.5; }
  else if(uK>18.5){ vec2 p=(vU-.5)*2.; float o=length(p)-.72,k=max(o,.60-length(p-vec2(.26,-.16))),e=smoothstep(.012,-.012,k),h=exp(-max(o,0.)*7.)*.38+smoothstep(.0,-.7,o)*.12; h*=smoothstep(1.,.8,length(p)); a=(e+h)*smoothstep(0.,.12,uG)*smoothstep(1.,.75,uG); c=mix(uB*1.2,uA,e)*1.25+vec3(1.,.9,.7)*smoothstep(-.01,-.09,k)*.3; }
  else if(uK>17.5){ vec2 p=vU-.5; p.x=abs(p.x); float d=min(length((p-vec2(0.,-.14))*vec2(1.,1.25))-.19,min(length((p-vec2(.12,.22))*vec2(1.2,1.))-.10,length((p-vec2(.29,.06))*vec2(1.15,1.))-.09)); float e=smoothstep(.015,-.02,d),h=smoothstep(.10,0.,d)*.35; a=(e+h)*smoothstep(0.,.08,uG)*smoothstep(1.,.55,uG); c=mix(uB,uA,e)*1.35+vec3(1.)*smoothstep(-.02,-.12,d)*.25; }
  else if(uK>16.5){ float x=abs(u-.5)*2.,e=smoothstep(.86,.95,x)+smoothstep(.985,.995,v),ch=smoothstep(.35,.5,fract(v*7.-x*.6-uT*1.6))*.22; a=min(1.,e*.95+step(v,uG)*.34+.10+ch*step(v,uG)); c=mix(uB,uA,min(1.,e+.4)); }
  else if(uK>15.5){ vec2 p=v*vec2(sin(u*TT),cos(u*TT)); float h=.35-uG*1.2; p=mat2(cos(h),-sin(h),sin(h),cos(h))*p; float gd=length(p-vec2(0.,.5))<.5?1.:length(p+vec2(0.,.5))<.5?0.:step(p.x,0.); float ey=min(length(p-vec2(0.,.5)),length(p+vec2(0.,.5))); if(ey<.13) gd=1.-gd; float e=smoothstep(.90,.955,v)*smoothstep(1.,.975,v),s=n(vec2(p.x*22.+uS,p.y*22.-uT)); c=mix(uB,uA,gd)*(1.15+e*.9)+vec3(1.)*e*.18; a=(.26+.16*s+e*.8)*smoothstep(1.,.62,uG); }
  else if(uK>14.5){ float x=sin(u*TT),gd=smoothstep(.05,-.05,x),q=0.; for(int i=0;i<3;i++){ float w=abs(fract(u-uT*.16-float(i)*.333+.5)-.5); q+=smoothstep(.022,.004,w); } c=mix(uB,uA,gd)*1.5+vec3(1.,.8,.7)*q*.9; a=(.86+q*.3)*smoothstep(0.,.05,uG)*smoothstep(1.,.86,uG); }
  else if(uK>4.5){ float s=n(vec2(u*20.+uS,v*6.-uT*3.)),e;
    if(uK<5.5){ e=smoothstep(.2,.95,v); a=.45+.6*e; c=mix(uB,uA,e*.45)*1.5+vec3(1.)*smoothstep(.62,.86,v)*.32; }
    else if(uK>6.5&&uK<7.5){ e=smoothstep(.62,.86,v+(s-.5)*.35); a=(.34+.55*s*v+e*.7)*smoothstep(0.,.14,u)*smoothstep(1.,.86,u); c=mix(uB*.8,mix(uB,uA,.2),v)*1.25+vec3(1.)*e*.42; }
    else if(uK>7.5&&uK<8.5){ float m=step(.12,u)*step(u,.88)*step(.1,v)*step(v,.9),ln=step(.62,fract(u*7.))*m*step(.32,n(vec2(u*7.,v*26.+uS))); a=.95; c=mix(vec3(1.05,1.,.9),uA,(1.-m)*.75)-vec3(.55,.5,.38)*ln; }
    else if(uK>8.5&&uK<9.5){ float br=n(vec2(v*34.+uS,u*3.+uS)); a=smoothstep(.3,.55,br+.32-u*.25)*smoothstep(uG*9.,uG*9.-.12,u)*smoothstep(0.,.12,v)*smoothstep(1.,.88,v)*1.1; c=mix(uB,uA,smoothstep(.35,.7,br))*1.25; }
    else if(uK>9.5&&uK<10.5){ float x=abs(v-.5)*2.; e=1.-smoothstep(.0,.12,x); a=.72+.2*s; c=mix(uB,uA,smoothstep(.25,1.,x)*.75)*(.8+.45*u)+vec3(1.)*(e*.2+smoothstep(.8,1.,x)*.18); }
    else if(uK>12.5&&uK<13.5){ float k=floor(u*6.); e=smoothstep(.72,.95,v); a=1.; c=mix(uB*(.35+.22*mod(k,2.)+.25*s),uA*1.1,e)+uA*smoothstep(.86,1.,fract(u*6.))*.2; }
    else if(uK>13.5){ e=smoothstep(.0,.25,v); a=(.75+.25*s)*smoothstep(0.,.05,v); c=mix(uB,uA,.35)*1.2+vec3(1.)*smoothstep(.7,1.,v)*.35; }
    else if(uK>11.5){ a=.95; c=mix(uB,uA,.3+.3*s)*1.5+vec3(1.)*.08; }
    else { e=smoothstep(.60,1.,v); a=.42+.22*s+e*.6; c=mix(uB,uA,e*.6)*1.35+vec3(1.)*smoothstep(.85,.97,v)*.3; }
    a*=smoothstep(0.,.05,uG)*smoothstep(1.,.72,uG); }
  else { float e=smoothstep(.90,.95,v)*smoothstep(1.,.97,v); float f=step(v,uG)*.32; a=e*.95+f+.10; c=mix(uB,uA,e); a*=smoothstep(1.,.97,v); }
  if(uK<1.5) a*=mix(.16,1.,smoothstep(.45,1.7,length((vP-uMan).xz))); else if(uK>2.5&&uK<3.5) a*=mix(.35,1.,smoothstep(.3,1.4,length((vP-uMan).xz)));
  a=clamp(a,0.,1.)*uO; gl_FragColor=vec4(c*a,a*.72); }`
/** 形ごとの濃さ。敵の赤い予告だけは、いつもそのまま濃く描く */
const VEIL = [0.72, 0.5, 0.82, 0.5, 1, 0.95, 0.95, 0.85, 0.95, 0.9, 0.92, 0.8, 0.85, 1, 0.9, 1, 1, 1, 1, 1, 1]
export type Blow = { m: Mesh<BufferGeometry, ShaderMaterial>; t: number; l: number; f?: (o: Blow, g: number) => void; on: boolean }
/** 波動や輪の見た目。使い終えたものを使い回す */
export class Blaze {
  private pool: Blow[] = []; lamps: { p: Vector3; k: number; c: C3; t: number; l: number }[] = []
  /** 仲間の技を描くあいだは小さくうすくして、自分の技と敵を目立たせる */
  dim = 1
  constructor(private scene: Scene) {}
  put(k: Form, a: C3, b: C3, l: number, f?: Blow['f']) {
    let o = this.pool.find((q) => !q.on); if (!o) { if (this.pool.length > 63) { o = this.pool.reduce((p, q) => (q.t / q.l > p.t / p.l ? q : p)) } else { o = { m: new Mesh(GEO[0], new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, uniforms: { uMan: L.uMan, uT: L.uT, uNz: L.uNz, uK: { value: 0 }, uG: { value: 0 }, uS: { value: 0 }, uO: { value: 1 }, uA: { value: new Vector3() }, uB: { value: new Vector3() } }, vertexShader: VS, fragmentShader: FS })), t: 0, l: 1, on: false }; o.m.frustumCulled = false; o.m.renderOrder = 4; this.pool.push(o); this.scene.add(o.m) } }
    const u = o.m.material.uniforms; o.on = true; o.t = 0; o.l = l; o.f = f; o.m.visible = true; o.m.geometry = GEO[k]; o.m.material.depthFunc = LessEqualDepth; o.m.rotation.set(0, 0, 0); o.m.rotation.order = 'YXZ'; o.m.scale.setScalar(1); u.uK.value = k; u.uO.value = a[0] === 1 && a[1] < 0.3 ? 1 : VEIL[k] * this.dim; u.uG.value = 0; u.uS.value = Math.random() * 40; u.uA.value.set(...a); u.uB.value.set(...b); return o
  }
  /** 木や物に隠れた所だけ、うすく透けて見せる写し。よける合図が見えなくならないように */
  suke(o: Blow, a: C3, b: C3, k = 0.5) { const q = this.put(17, a, b, o.l, (w) => { w.m.position.copy(o.m.position); w.m.rotation.copy(o.m.rotation); w.m.scale.copy(o.m.scale); w.m.material.uniforms.uG.value = o.m.material.uniforms.uG.value; if (!o.on) w.t = w.l }); q.m.material.depthFunc = GreaterDepth; q.m.material.uniforms.uO.value = k; q.m.position.copy(o.m.position); q.m.rotation.copy(o.m.rotation); q.m.scale.copy(o.m.scale) }
  ring(p: Vector3, r: number, a: C3, b: C3, l = 0.5, y = 0.12, from = 0.15) { if (!(a[0] === 1 && a[1] < 0.3)) r = Math.min(r, 3.8 + r * 0.32) * (0.62 + 0.25 * this.dim); const o = this.put(1, a, b, l, (q, g) => q.m.scale.setScalar(r * (from + (1 - from) * (1 - Math.pow(1 - g, 2.6))))); o.m.position.set(p.x, p.y + y, p.z); o.m.scale.setScalar(r * from); return o }
  pillar(p: Vector3, r: number, h: number, a: C3, b: C3, l = 1.3) { r *= 0.8; const o = this.put(3, a, b, l, (q, g) => q.m.scale.set(r * (1 - g * 0.5), h * Math.min(1, g * 4), r * (1 - g * 0.5))); o.m.position.copy(p); return o }
  lamp(p: Vector3, k: number, c: C3, l: number) { this.lamps.push({ p: p.clone(), k, c, t: 0, l }); if (this.lamps.length > 12) this.lamps.shift() }
  step(dt: number) {
    for (const o of this.pool) if (o.on) { o.t += dt; const g = Math.min(1, o.t / o.l); o.m.material.uniforms.uG.value = g; o.f?.(o, g); if (g >= 1) o.on = o.m.visible = false }
    this.lamps = this.lamps.filter((q) => (q.t += dt) < q.l); const F = L.uFx.value as Vector4[], C = L.uFc.value as Vector3[], a = [...this.lamps].sort((p, q) => q.k * (1 - q.t / q.l) - p.k * (1 - p.t / p.l)); for (let i = 0; i < 3; i++) { const q = a[i]; if (q) { F[i].set(q.p.x, q.p.y + 0.8, q.p.z, q.k * (1 - q.t / q.l)); C[i].set(...q.c) } else F[i].w = 0 }
  }
  clear() { for (const o of this.pool) o.on = o.m.visible = false; this.lamps = [] }
}
