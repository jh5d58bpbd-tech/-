/** 技の光。小さく、形のはっきりした光だけ。血や残酷な表現は出さない */
import { AdditiveBlending, Mesh, PlaneGeometry, ShaderMaterial, Vector3 } from 'three'
import type { Scene } from 'three'
/** 0 輪 ・ 1 当たりの花 ・ 2 ふりぬいた弧 ・ 3 波の玉 ・ 4 糸の結び目 ・ 5 まっすぐな光 ・ 6 まもりの面 */
export type Kata_ = 0 | 1 | 2 | 3 | 4 | 5 | 6
const geo = new PlaneGeometry(2, 2)
const mat = () => new ShaderMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { k: { value: 0 }, t: { value: 0 }, c: { value: new Vector3(1, 1, 1) }, s: { value: 1 } }, vertexShader: 'varying vec2 v; void main(){ v=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec2 v; uniform float k,t,s; uniform vec3 c; float g(float x,float w){ return exp(-x*x/(w*w)); }
  void main(){ vec2 p=vec2(v.x*s,v.y); float r=length(p),a=atan(p.y,p.x),f=1.-t,o=0.,w=0.;
  if(k<.5){ o=g(r-.25-.65*t,.05+.05*f)*f; w=o*.5; }
  else if(k<1.5){ float h=.34+.5*t; float q=r-h*(.55+.45*pow(abs(cos(a*2.5)),.6)); o=(g(q,.05)+.22*step(q,0.))*f; w=g(r,.14)*f*f; }
  else if(k<2.5){ float e=a-(1.5-3.4*min(1.,t*1.7)); o=g(r-.72,.05+.10*smoothstep(-1.6,0.,e))*smoothstep(-2.1,-.1,e)*step(e,.12)*f; w=o*.7; }
  else if(k<3.5){ o=g(r,.42)*.8+g(r-.62-.05*sin(a*3.+t*26.),.05)*.9; w=g(r,.26); }
  else if(k<4.5){ float q=.34+.20*cos(a*2.+t*2.)*cos(a*3.); o=g(r-q,.035)+g(r-.14,.03); w=o*.35; }
  else if(k<5.5){ float h=.30*sin(3.14*min(1.,t*1.15+.06)); o=g(v.y,h+.02)*smoothstep(-1.,-.9,v.x)*smoothstep(1.,.86,v.x)*step(t,.98); w=g(v.y,h*.45+.005)*o; }
  else { o=g(r-.7,.06)*f*smoothstep(-.2,.5,cos(a)); w=o*.4; }
  vec3 q=pow(c,vec3(2.2))*o*1.7+vec3(1.)*w; gl_FragColor=vec4(q*smoothstep(1.,.93,max(abs(v.x),abs(v.y))),1.); }` })
export class Hikari {
  private a: { m: Mesh<PlaneGeometry, ShaderMaterial>; t: number; l: number }[] = []
  constructor(private sc: Scene) {}
  private get() { let o = this.a.find((q) => q.t >= q.l); if (!o) { const m = new Mesh(geo, mat()); m.renderOrder = 7; m.frustumCulled = false; this.sc.add(m); this.a.push((o = { m, t: 1, l: 0 })) } return o }
  dasu(k: Kata_, c: readonly number[], x: number, y: number, z: number, size: number, life: number, muki = 1, wide = 1) { const o = this.get(), u = o.m.material.uniforms; o.t = 0; o.l = life; u.k.value = k; u.t.value = 0; u.s.value = k === 5 ? 1 : wide; (u.c.value as Vector3).set(c[0], c[1], c[2]); o.m.position.set(x, y, z); o.m.scale.set(size * wide * muki, size, 1); o.m.visible = true }
  step(dt: number) { for (const o of this.a) { o.t += dt; o.m.visible = o.t < o.l; o.m.material.uniforms.t.value = Math.min(1, o.t / o.l) } }
}
