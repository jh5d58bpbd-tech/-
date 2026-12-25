import { BackSide, CubeCamera, CustomBlending, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Mesh, OneFactor, OneMinusSrcAlphaFactor, OrthographicCamera, PlaneGeometry, Scene, SphereGeometry, Vector3, WebGLCubeRenderTarget, WebGLRenderTarget } from 'three'
import type { WebGLRenderer } from 'three'
import { NOISE, U, light, raw } from './material'

const DIR = `varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`

/** 宇宙の空。重い計算は最初の一度だけ立方体の絵に焼き、毎回はそれを揺らして見せる */
export const buildSky = (r: WebGLRenderer, scene: Scene) => {
  const rt = new WebGLCubeRenderTarget(512, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter })
  const bake = new Scene(), ball = new SphereGeometry(10, 32, 24)
  bake.add(new Mesh(ball, raw({ side: BackSide, depthWrite: false, vertexShader: DIR, fragmentShader: `varying vec3 vD; ${NOISE}
    void main(){ vec3 d=normalize(vD); vec3 q=vec3(fbm(d*2.1),fbm(d*2.1+5.2),fbm(d*2.1+9.7)); vec3 w=vec3(fbm(d*2.6+q*2.4+1.7),fbm(d*2.6+q*2.4+8.3),0.);
      float f=fbm(d*2.2+w*2.2), v=smoothstep(.42,.86,f), ridge=pow(1.-abs(f*2.-1.),7.);
      vec3 c=mix(vec3(.004,.003,.03),vec3(.012,.02,.11),smoothstep(-.6,.7,d.y+q.x*.5));
      c+=vec3(.1,.07,.55)*v*.55*q.x*2.+vec3(.7,.12,.34)*pow(smoothstep(.45,.95,w.x+q.y*.4),2.)*.55+vec3(.0,.38,.7)*pow(smoothstep(.5,.95,w.y+q.z*.3),2.)*.4+vec3(.45,.2,1.)*ridge*.12;
      for(int i=0;i<3;i++){ float s=70.+float(i)*85.; vec3 g=d*s,id=floor(g); float r=h31(id); vec3 o=fract(g)-.5-(vec3(h31(id+3.),h31(id+5.),h31(id+7.))-.5)*.5; float a=smoothstep(.16,.0,length(o))*step(.984,r); c+=a*mix(vec3(.6,.75,1.),vec3(1.,.6,.95),h31(id+11.))*(1.5+4.*fract(r*991.)); }
      gl_FragColor=vec4(c,1.); }` })))
  const cam = new CubeCamera(0.1, 50, rt); cam.update(r, bake)
  U.uEnv.value = rt.texture
  const sky = new Mesh(ball, raw({ side: BackSide, depthWrite: false, depthTest: true, vertexShader: DIR, fragmentShader: `varying vec3 vD; uniform samplerCube uEnv; uniform float uTime; uniform vec3 uFogA,uFogB,uA,uB,uC,uMoonD; ${NOISE}
    void main(){ vec3 d=normalize(vD); vec3 o=vec3(sin(d.y*4.+uTime*.05),sin(d.z*5.+uTime*.04),sin(d.x*4.-uTime*.05))*.02; vec3 c=textureCube(uEnv,d+o).rgb; vec3 s=textureCube(uEnv,d).rgb; c=mix(c,s,.5)*1.55;
      float m=max(dot(d,vec3(0.,.2,-.98)),0.); c=mix(c,mix(uFogA,uFogB,pow(m,4.)),.9*exp(-abs(d.y+.02)*6.5)); c+=mix(uFogB,uB,.35)*pow(m,16.)*.3+uA*pow(m,6.)*.1;
      gl_FragColor=vec4(c,1.); }` }))
  sky.frustumCulled = false; sky.renderOrder = 5; sky.layers.enable(1); scene.add(sky)
  return rt
}

/** 神殿の上に浮かぶ電子曼荼羅。蓮弁・星形・目盛りの輪を重ねて一枚の絵に描き、空に置く */
export class Mandala {
  open = 0.15; at = new Vector3(0, 45, -140); size = 92; mesh: Mesh
  private rt: WebGLRenderTarget; private scene = new Scene(); private cam: OrthographicCamera; private mat; private skip = 0; every = 1
  constructor(scene: Scene, size: number) {
    this.rt = new WebGLRenderTarget(size, size, { type: HalfFloatType, depthBuffer: false }); this.cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
    this.mat = raw({ depthTest: false, depthWrite: false, uniforms: { uOpen: { value: 0 } }, vertexShader: 'varying vec2 vP; void main(){ vP=position.xy; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `varying vec2 vP; uniform float uTime,uOpen,uBeat; uniform vec3 uA,uB,uC,uG,uKey; ${NOISE}
      const float PI=3.14159265; float AA; vec3 iris(float t){ return .5+.5*cos(6.28318*(t+vec3(.0,.36,.68))); }
      float ln(float d,float w){ return smoothstep(w+AA,w-AA*.5,abs(d)); }
      float glow(float d,float w){ return w/(abs(d)+w*1.6); }
      vec2 fold(vec2 p,float n,float r){ float a=atan(p.y,p.x)+r,k=PI/n; a=mod(a+k,2.*k)-k; return vec2(length(p),a); }
      // 蓮弁の一重。x=縁までの距離 y=根元から先への位置 z=中心線からの位置
      vec3 leaf(vec2 p,float n,float r,float r0,float r1,float w){ vec2 q=fold(p,n,r); float t=clamp((q.x-r0)/(r1-r0),0.,1.); float h=w*pow(sin(PI*pow(t,.72)),.75)*(1.-.25*t); float d=max(abs(q.y)*q.x-h,max(r0-q.x,q.x-r1)); return vec3(d,t,abs(q.y)*q.x/max(h,.001)); }
      void layer(inout vec4 c,vec3 l,vec3 c0,vec3 c1,vec3 rim,float o){ float in_=smoothstep(AA,-AA,l.x)*o; float vein=pow(abs(cos(l.z*PI*2.5)),12.)*.35*(1.-l.y)+ln(l.z,.03)*.5; vec3 f=mix(c0,c1,l.y)*(.35+.75*l.y*l.y+vein); f=mix(f*.6,f,smoothstep(0.,-.02,l.x)); c.rgb=mix(c.rgb,f,in_); c.a=max(c.a,in_); c.rgb+=rim*(ln(l.x,.0022)*1.3+glow(l.x,.0035)*.16)*o; }
      void main(){ vec2 p=vP*1.04; float r=length(p); AA=fwidth(p.x)*1.1; if(r>1.03){ gl_FragColor=vec4(0.); return; } float T=uTime,op=.35+.65*uOpen,br=1.+.02*sin(T*.7); vec4 c=vec4(0.);
        c.rgb+=mix(uB,uA,r)*exp(-r*2.6)*.34; c.a=smoothstep(1.,.55,r)*.55;
        layer(c,leaf(p,24.,T*.03,.74,.985*mix(.93,1.,uOpen),.055),uB*.35,uG*.95,uG,1.); layer(c,leaf(p,16.,-T*.045,.555,.70,.05),uA*.3,uC*.75,uC,1.);
        for(int i=0;i<2;i++){ float R=i==0?.735:.60; float s=i==0?1.:-1.; float a=atan(p.y,p.x)+s*T*.05; c.rgb+=(i==0?uC:uG)*(ln(r-R,.003)+glow(r-R,.004)*.2+ln(r-R+.045,.0016)); float n=i==0?72.:48.; float u=a*n/(2.*PI),id=floor(u); float b=step(.35,h21(vec2(id,float(i)+floor(T*.6+h21(vec2(id,2.))))))*smoothstep(.36,.3,abs(fract(u)-.5))*step(abs(r-R+.0225),.012); c.rgb+=mix(uC,iris(id/n+T*.05),.6)*b*.9; }
        // 大きな月。海のむらと、縁の光
        float R0=.545; vec2 mp=p/R0; float mr=length(mp); float disc=smoothstep(1.+AA*2.,1.-AA*2.,mr); float sea=fbm(vec3(mp*1.35+3.,2.)),fine=fbm(vec3(mp*5.,7.)); float mare=smoothstep(.4,.62,sea);
        vec3 moon=mix(vec3(1.,.93,.82),vec3(1.,.72,.66),smoothstep(.5,-1.,mp.y)*.75); moon*=mix(1.,.72,mare)*(.88+.24*fine); moon=mix(moon,moon*vec3(.86,.8,1.08),mare*.6); moon*=mix(1.,.8,pow(mr,6.)); moon*=.98;
        float y=0.; for(int i=0;i<6;i++){ float n=PI*float(i)/3.; float k=.27+.085*float(i>2?i-3:i); vec2 q=p*rot(T*.03+(i>2?PI:0.)); float t=max(abs(q.x)*.866+q.y*.5,-q.y)-k*.5; y+=ln(t,.0012); } y+=ln(r-.47,.0014)+ln(r-.2,.0012); for(int i=0;i<6;i++){ float a=float(i)*PI/3.+T*.05; y+=ln(length(p-.1*vec2(cos(a),sin(a)))-.1,.001); }
        moon=mix(moon,moon*mix(uB,uG,.5)*1.1,min(y,1.)*(.18+.6*uOpen)); c.rgb=mix(c.rgb,moon,disc); c.a=max(c.a,disc); c.rgb+=(uKey*.5+uB*.25)*exp(-max(mr-1.,0.)*9.)*(1.-disc)*.6;
        float sh=n3(vec3(p*5.,T*.2)); c.rgb*=mix(.72+.5*sh,.96,disc)*(1.+.22*uBeat)*mix(.85,1.25,uOpen); c.rgb+=iris(r*1.6-T*.12+atan(p.y,p.x)/PI)*pow(sh,4.)*.3*op*(1.-disc);
        float e=smoothstep(1.02,.97,r); gl_FragColor=vec4(c.rgb*e,clamp(c.a,0.,1.)*e); }` })
    const q = new Mesh(new PlaneGeometry(2, 2), this.mat); q.frustumCulled = false; this.scene.add(q)
    this.mesh = new Mesh(new PlaneGeometry(1, 1), light({ depthTest: true, uniforms: { t: { value: this.rt.texture }, uSize: { value: 0.4 }, uPos: { value: new Vector3() } }, vertexShader: `varying vec2 vU; uniform float uSize; uniform vec3 uPos; void main(){ vU=uv; vec4 c=projectionMatrix*viewMatrix*vec4(uPos,1.); vec4 v=viewMatrix*vec4(uPos,1.); v.xy+=position.xy*uSize; gl_Position=projectionMatrix*v; }`, fragmentShader: `varying vec2 vU; uniform sampler2D t; uniform vec3 uFogB; void main(){ vec4 c=texture2D(t,vU); gl_FragColor=vec4(c.rgb*1.15,1.); }` }))
    // 後ろの星を隠し、図形の輪郭を立てる
    const m = this.mesh.material as ReturnType<typeof light>; m.blending = CustomBlending; m.blendSrc = OneFactor; m.blendDst = OneMinusSrcAlphaFactor; m.fragmentShader = m.fragmentShader.replace('c.rgb*1.15,1.', 'c.rgb*1.15,c.a'); m.needsUpdate = true
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; this.mesh.layers.enable(1); scene.add(this.mesh)
  }
  setSize(n: number) { if (this.rt.width !== n) this.rt.setSize(n, n); this.skip = 0 }
  render(r: WebGLRenderer) {
    const u = (this.mesh.material as ReturnType<typeof light>).uniforms
    u.uPos.value.copy(this.at); u.uSize.value = this.size
    if (this.skip++ % this.every) return
    this.mat.uniforms.uOpen.value = this.open; const o = r.getRenderTarget(); r.setRenderTarget(this.rt); r.render(this.scene, this.cam); r.setRenderTarget(o)
  }
}
