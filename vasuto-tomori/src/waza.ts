import { BufferGeometry, CustomBlending, DoubleSide, Float32BufferAttribute, Mesh, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial, Vector3, Vector4 } from 'three'
import type { Scene } from 'three'
import type { C3 } from './build'
import { L } from './look'

/** 波動の形。0 三日月、1 地をはう輪、2 太い波動、3 空へのぼる柱、4 地面の予告 */
export type Form = 0 | 1 | 2 | 3 | 4
const grid = (nu: number, nv: number, f: (u: number, v: number) => [number, number, number]) => { const P: number[] = [], U: number[] = [], I: number[] = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { P.push(...f(i / nu, j / nv)); U.push(i / nu, j / nv); if (i < nu && j < nv) { const a = j * (nu + 1) + i; I.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1) } } const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(P, 3)); g.setAttribute('uv', new Float32BufferAttribute(U, 2)); g.setIndex(I); return g }
const TAU = 6.28318
const GEO = [
  grid(28, 4, (u, v) => { const a = (u - 0.5) * 2.7, w = 1 - Math.pow(Math.abs(u - 0.5) * 2, 2), r = 1 - (1 - v) * 0.62 * w; return [Math.sin(a) * r, Math.sin(v * 3.14) * 0.1, Math.cos(a) * r - 0.75] }),
  grid(48, 2, (u, v) => { const r = 0.55 + v * 0.45; return [Math.sin(u * TAU) * r, 0, Math.cos(u * TAU) * r] }),
  grid(20, 10, (u, v) => { const r = Math.min(1, 0.35 + v * 5) * (v > 0.94 ? Math.sqrt(Math.max(0, 1 - Math.pow((v - 0.94) / 0.06, 2))) : 1); return [Math.sin(u * TAU) * r, Math.cos(u * TAU) * r, v] }),
  grid(20, 6, (u, v) => { const r = 1 - v * 0.35; return [Math.sin(u * TAU) * r, v, Math.cos(u * TAU) * r] }),
  grid(48, 1, (u, v) => { const r = v; return [Math.sin(u * TAU) * r, 0, Math.cos(u * TAU) * r] }),
]
const VS = 'varying vec2 vU; varying float vF; varying vec3 vP; void main(){ vU=uv; vP=(modelMatrix*vec4(position,1.)).xyz; vec4 q=modelViewMatrix*vec4(position,1.); vec3 c=(modelViewMatrix*vec4(0.,position.y*0.,position.z,1.)).xyz; vF=1.-clamp(length((q.xyz-c).xy)/max(length((modelViewMatrix*vec4(1.,0.,0.,0.)).xyz),.001),0.,1.); gl_Position=projectionMatrix*q; }'
const FS = `varying vec2 vU; varying float vF; varying vec3 vP; uniform vec3 uMan; uniform sampler2D uNz; uniform float uT,uK,uG,uS,uO; uniform vec3 uA,uB;
float n(vec2 p){ return texture2D(uNz,p/64.).r; }
void main(){ float u=vU.x,v=vU.y,a=0.; vec3 c=vec3(0.);
  if(uK<.5){ float tip=smoothstep(0.,.3,u)*smoothstep(1.,.7,u),s=n(vec2(u*9.+uS,v*3.-uT*9.)),s2=n(vec2(u*34.+uS,v*5.-uT*15.)); float body=pow(v,1.7)*tip*(.35+1.1*s*s2*1.7),core=smoothstep(.74,.93,v)*smoothstep(1.,.95,v)*tip; a=(body*1.25+core)*smoothstep(1.,.65,uG)*smoothstep(0.,.08,uG); c=mix(uB,uA,smoothstep(.2,.85,v))*1.5+vec3(1.)*core*.9; }
  else if(uK<1.5){ float s=n(vec2(u*40.+uS,v*3.-uT*5.)); float e=smoothstep(0.,.72,v)*smoothstep(1.,.84,v); a=e*(.35+1.05*s)*pow(1.-uG,1.3); c=mix(uB,uA,v)*1.7+vec3(1.)*smoothstep(.7,.86,v)*smoothstep(1.,.9,v)*.6; }
  else if(uK<2.5){ float s=n(vec2(u*12.+v*5.+uS,v*26.-uT*42.)),s2=n(vec2(u*26.-v*9.,v*44.-uT*64.)); float f=vF; float core=smoothstep(.42,.86,f); a=(smoothstep(.0,.42,f)*(.35+.9*s)+core)*smoothstep(0.,.10,uG)*smoothstep(1.,.86,uG); c=mix(uB,uA,smoothstep(.1,.7,f+s2*.35))*1.35+vec3(1.,.97,.93)*core*.75; }
  else if(uK<3.5){ float s=n(vec2(u*22.+uS,v*7.-uT*6.)); float s3=n(vec2(u*46.+uS*2.,v*1.6-uT*3.)); a=pow(1.-v,1.9)*smoothstep(0.,.12,v+.03)*smoothstep(.30,.80,s3*.7+s*.45)*smoothstep(0.,.2,uG)*pow(1.-uG,1.2)*1.05; c=mix(uA,uB,v)*1.6; }
  else { float e=smoothstep(.90,.95,v)*smoothstep(1.,.97,v); float f=step(v,uG)*.32; a=e*.95+f+.10; c=mix(uB,uA,e); a*=smoothstep(1.,.97,v); }
  if(uK<1.5) a*=mix(.16,1.,smoothstep(.45,1.7,length((vP-uMan).xz))); else if(uK>2.5&&uK<3.5) a*=mix(.35,1.,smoothstep(.3,1.4,length((vP-uMan).xz)));
  a=clamp(a,0.,1.)*uO; gl_FragColor=vec4(c*a,a*.72); }`
/** 形ごとの濃さ。敵の赤い予告だけは、いつもそのまま濃く描く */
const VEIL = [0.72, 0.5, 0.82, 0.5, 1]
export type Blow = { m: Mesh<BufferGeometry, ShaderMaterial>; t: number; l: number; f?: (o: Blow, g: number) => void; on: boolean }
/** 波動や輪の見た目。使い終えたものを使い回す */
export class Blaze {
  private pool: Blow[] = []; lamps: { p: Vector3; k: number; c: C3; t: number; l: number }[] = []
  /** 仲間の技を描くあいだは小さくうすくして、自分の技と敵を目立たせる */
  dim = 1
  constructor(private scene: Scene) {}
  put(k: Form, a: C3, b: C3, l: number, f?: Blow['f']) {
    let o = this.pool.find((q) => !q.on); if (!o) { if (this.pool.length > 63) { o = this.pool.reduce((p, q) => (q.t / q.l > p.t / p.l ? q : p)) } else { o = { m: new Mesh(GEO[0], new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, uniforms: { uMan: L.uMan, uT: L.uT, uNz: L.uNz, uK: { value: 0 }, uG: { value: 0 }, uS: { value: 0 }, uO: { value: 1 }, uA: { value: new Vector3() }, uB: { value: new Vector3() } }, vertexShader: VS, fragmentShader: FS })), t: 0, l: 1, on: false }; o.m.frustumCulled = false; o.m.renderOrder = 4; this.pool.push(o); this.scene.add(o.m) } }
    const u = o.m.material.uniforms; o.on = true; o.t = 0; o.l = l; o.f = f; o.m.visible = true; o.m.geometry = GEO[k]; o.m.rotation.set(0, 0, 0); o.m.rotation.order = 'YXZ'; o.m.scale.setScalar(1); u.uK.value = k; u.uO.value = a[0] === 1 && a[1] < 0.3 ? 1 : VEIL[k] * this.dim; u.uG.value = 0; u.uS.value = Math.random() * 40; u.uA.value.set(...a); u.uB.value.set(...b); return o
  }
  ring(p: Vector3, r: number, a: C3, b: C3, l = 0.5, y = 0.12, from = 0.15) { if (!(a[0] === 1 && a[1] < 0.3)) r = Math.min(r, 3 + r * 0.25) * (0.62 + 0.2 * this.dim); const o = this.put(1, a, b, l, (q, g) => q.m.scale.setScalar(r * (from + (1 - from) * (1 - Math.pow(1 - g, 2.6))))); o.m.position.set(p.x, p.y + y, p.z); o.m.scale.setScalar(r * from); return o }
  pillar(p: Vector3, r: number, h: number, a: C3, b: C3, l = 1.3) { r *= 0.8; const o = this.put(3, a, b, l, (q, g) => q.m.scale.set(r * (1 - g * 0.5), h * Math.min(1, g * 4), r * (1 - g * 0.5))); o.m.position.copy(p); return o }
  lamp(p: Vector3, k: number, c: C3, l: number) { this.lamps.push({ p: p.clone(), k, c, t: 0, l }); if (this.lamps.length > 12) this.lamps.shift() }
  step(dt: number) {
    for (const o of this.pool) if (o.on) { o.t += dt; const g = Math.min(1, o.t / o.l); o.m.material.uniforms.uG.value = g; o.f?.(o, g); if (g >= 1) o.on = o.m.visible = false }
    this.lamps = this.lamps.filter((q) => (q.t += dt) < q.l); const F = L.uFx.value as Vector4[], C = L.uFc.value as Vector3[], a = [...this.lamps].sort((p, q) => q.k * (1 - q.t / q.l) - p.k * (1 - p.t / p.l)); for (let i = 0; i < 3; i++) { const q = a[i]; if (q) { F[i].set(q.p.x, q.p.y + 0.8, q.p.z, q.k * (1 - q.t / q.l)); C[i].set(...q.c) } else F[i].w = 0 }
  }
  clear() { for (const o of this.pool) o.on = o.m.visible = false; this.lamps = [] }
}
