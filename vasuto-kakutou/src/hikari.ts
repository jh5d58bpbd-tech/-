/** 技の光。体より小さく、形のはっきりした光だけ。血や残酷な表現は出さない。
 *  何が起きたかは、形で見分ける：当たり＝花、まもり＝半円の面、つかみ＝閉じる二つの輪、耐えた＝ひし形 */
import { CustomBlending, Group, Mesh, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry, ShaderMaterial, Vector3 } from 'three'
/** 0 輪 ・ 1 当たりの花 ・ 2 ふりぬいた弧 ・ 3 波の玉 ・ 4 糸の結び目 ・ 5 まっすぐな光 ・ 6 まもりの面 ・ 7 糸 ・ 8 つかみの輪 ・ 9 耐えたひし形 ・ 10 分ける灯り ・ 11 当たる範囲（練習用） */
export type Kata_ = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11
const geo = new PlaneGeometry(2, 2)
// 明るい国でも見えるように、光の下へうすく色を敷く（a）。光だけだと、白い空に消える
const mat = () => new ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, uniforms: { k: { value: 0 }, t: { value: 0 }, c: { value: new Vector3(1, 1, 1) }, s: { value: 1 } }, vertexShader: 'varying vec2 v; void main(){ v=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec2 v; uniform float k,t,s; uniform vec3 c; float g(float x,float w){ return exp(-x*x/(w*w)); }
  void main(){ vec2 p=vec2(v.x*s,v.y); float r=length(p),a=atan(p.y,p.x),f=1.-t,o=0.,w=0.,d=.62,m=smoothstep(1.,.93,max(abs(v.x),abs(v.y)));
  if(k<.5){ o=g(r-.25-.65*t,.05+.05*f)*f; w=o*.4; }
  else if(k<1.5){ float h=.40+.45*t,q=r-h*(.50+.50*pow(abs(cos(a*2.5+.3)),.6)); o=(g(q,.055)+.30*smoothstep(.03,-.03,q))*f; w=g(r,.16)*f*f; }
  else if(k<2.5){ float e=a-(1.5-3.4*min(1.,t*1.7)); o=g(r-.72,.03+.07*smoothstep(-1.6,0.,e))*smoothstep(-2.1,-.1,e)*step(e,.12)*f; w=o*.5; }
  else if(k<3.5){ o=g(r,.42)*.7+g(r-.62-.05*sin(a*3.+t*26.),.05)*.9; w=g(r,.24); }
  else if(k<4.5){ float q=.34+.20*cos(a*2.+t*2.)*cos(a*3.); o=g(r-q,.035)+g(r-.14,.03); w=o*.3; d=.8; }
  else if(k<5.5){ float h=.30*sin(3.14*min(1.,t*1.15+.06)); o=g(v.y,h+.02)*smoothstep(-1.,-.97,v.x)*smoothstep(1.,.9,v.x)*step(t,.98); w=g(v.y,h*.45+.005)*o; d=.4; }
  else if(k<6.5){ float e=cos(a); o=(g(r-.74,.05)+.18*smoothstep(.74,.5,r)*smoothstep(.1,.6,r)*(.5+.5*cos(r*40.)))*smoothstep(.05,.55,e)*f; w=g(r-.74,.022)*smoothstep(.2,.7,e)*f; d=.8; }
  else if(k<7.5){ float x=v.x*.5+.5,u=min(1.,t*3.2),l=smoothstep(u+.02,u-.02,x),b=sin(x*3.14); for(float i=-1.;i<1.5;i+=1.) o+=g(v.y-i*.42*b*cos(x*9.+t*5.+i),.085)*l; o*=min(1.,f*2.); w=o*.25; d=.9; m=1.; }
  else if(k<8.5){ float h=.85-.55*min(1.,t*1.8); o=(g(length(p-vec2(h*.55,0.))-.34,.045)+g(length(p+vec2(h*.55,0.))-.34,.045))*min(1.,f*1.6); w=o*.45; d=.8; }
  else if(k<9.5){ float q=abs(p.x)*1.25+abs(p.y)-.45-.35*t; o=(g(q,.05)+g(q+.18,.03)*.6)*f; w=g(q,.022)*f; d=.8; }
  else if(k<10.5){ o=g(r,.34)*.9+g(r,.75)*.28; w=g(r,.17); d=.25; }
  else { vec2 e=(1.-abs(v))/fwidth(v); o=max(smoothstep(2.5,1.5,min(e.x,e.y)),.20); d=.55; m=1.; }
  vec3 q=pow(c,vec3(2.2))*o*1.5+vec3(1.)*w; gl_FragColor=vec4(q*m,min(1.,o)*d*m); }` })
type Hi = { m: Mesh<PlaneGeometry, ShaderMaterial>; t: number; l: number }
export class Hikari {
  /** 戦う線に合わせて向きを変える台。中の x は線にそって、y は上、z は手前 */
  root = new Group(); private a: Hi[] = []
  private get() { let o = this.a.find((q) => q.t >= q.l); if (!o) { const m = new Mesh(geo, mat()); m.renderOrder = 7; m.frustumCulled = false; this.root.add(m); this.a.push((o = { m, t: 1, l: 0 })) } return o }
  dasu(k: Kata_, c: readonly number[], x: number, y: number, z: number, size: number, life: number, muki = 1, wide = 1, kata = 0) { const o = this.get(), u = o.m.material.uniforms; o.t = 0; o.l = life; u.k.value = k; u.t.value = 0; u.s.value = k === 5 || k === 7 || k === 11 ? 1 : wide; (u.c.value as Vector3).set(c[0], c[1], c[2]); o.m.position.set(x, y, z); o.m.rotation.z = kata; o.m.scale.set(size * wide * muki, size, 1); o.m.visible = true }
  /** 二つの点のあいだに、糸をはる */
  ito(c: readonly number[], x0: number, y0: number, x1: number, y1: number, z: number, futo: number, life: number) { const l = Math.hypot(x1 - x0, y1 - y0) / 2; if (l > 0.05) this.dasu(7, c, (x0 + x1) / 2, (y0 + y1) / 2, z, futo, life, 1, l / futo, Math.atan2(y1 - y0, x1 - x0)) }
  step(dt: number) { for (const o of this.a) { o.t += dt; o.m.visible = o.t < o.l; o.m.material.uniforms.t.value = Math.min(1, o.t / o.l) } }
}
