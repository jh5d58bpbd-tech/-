import { AdditiveBlending, Color, DoubleSide, Matrix4, ShaderMaterial, Vector3, Vector4 } from 'three'
import type { IUniform, ShaderMaterialParameters } from 'three'

/** 全体で共有する光の値。ここを変えると街じゅうの色が変わる */
export const U: Record<string, IUniform> = {
  uTime: { value: 0 }, uBeat: { value: 0 }, uFlow: { value: 0 }, uCalm: { value: 0 },
  uFogA: { value: new Color() }, uFogB: { value: new Color() }, uLow: { value: new Color() }, uHigh: { value: new Color() }, uKey: { value: new Color() },
  uA: { value: new Color() }, uB: { value: new Color() }, uC: { value: new Color() }, uG: { value: new Color() }, uMir: { value: 0 }, uSh: { value: null }, uShM: { value: new Matrix4() }, uCap: { value: Array.from({ length: 10 }, () => new Vector4(0, -99, 0, 0)) },
  uMoonD: { value: new Vector3(0.14, 0.56, -0.82).normalize() }, uFogK: { value: 0.0092 }, uNoi: { value: null }, uFil: { value: null }, uFace: { value: null }, uEnv: { value: null }, uSign: { value: null }, uHero: { value: new Vector3() }, uBeamA: { value: new Vector4() }, uBeamB: { value: new Vector4() },
}

export const NOISE = /* glsl */ `
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+1.),f.x),f.y),f.z); }
float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*n3(p); p=p*2.03+7.1; a*=.5; } return s; }
mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }`

export const COMMON = /* glsl */ `
uniform float uTime,uBeat,uFlow,uCalm,uFogK; uniform vec3 uFogA,uFogB,uLow,uHigh,uKey,uA,uB,uC,uG,uMoonD,uHero; uniform float uMir; uniform vec4 uBeamA,uBeamB; uniform sampler2D uSh; uniform mat4 uShM; uniform vec4 uCap[10]; uniform samplerCube uEnv; uniform sampler2D uSign,uNoi,uFil,uFace;
// 焼いたむらを引く。n3 や fbm の代わりに使う
float tn(vec2 p){ return texture2D(uNoi,p/64.).r; } float cloud(vec2 p){ return texture2D(uNoi,p/8.).g; }
${NOISE}
// 波動が床や人を照らす光。筋までの近さで決まる
vec3 waveLight(vec3 w){ if(uBeamA.w<=0.) return vec3(0.); vec3 b=uBeamB.xyz-uBeamA.xyz,p=w-uBeamA.xyz; float h=clamp(dot(p,b)/max(dot(b,b),1e-3),0.,1.); vec3 d=p-b*h; return (uBeamB.w<0.?vec3(1.,.8,.66):mix(uC*1.1,uB+uG*.25,.5+.5*sin(h*9.-uTime*14.)))*uBeamA.w/(.35+dot(d,d)*.55); }
vec3 iris(float t){ return .5+.5*cos(6.28318*(t+vec3(.0,.36,.68))); }
// 建物の影は最初に一度だけ焼いた影絵を引く
float shade(vec3 w,float nl){ vec4 q=uShM*vec4(w,1.); vec3 p=q.xyz*.5+.5; if(p.x<0.||p.x>1.||p.y<0.||p.y>1.) return 1.; float z=p.z-.0018-.002*(1.-nl); vec2 g=p.xy*2048.-.5,f=smoothstep(0.,1.,fract(g)),b=(floor(g)+.5)/2048.; float t=1./2048.; return mix(mix(step(z,texture2D(uSh,b).r),step(z,texture2D(uSh,b+vec2(t,0.)).r),f.x),mix(step(z,texture2D(uSh,b+vec2(0.,t)).r),step(z,texture2D(uSh,b+t).r),f.x),f.y); }
// 人の影は、体を棒とみなしてその場で計算する
float bodies(vec3 w){ float k=1.; vec3 l=uMoonD; for(int i=0;i<10;i++){ vec4 c=uCap[i]; if(c.w<=0.) break; vec3 a=vec3(c.x,c.y+.15,c.z)-w; if(dot(a.xz,a.xz)>30.) continue; float h=c.w*1.75; vec2 L=normalize(l.xz+1e-4); float al=dot(a.xz,L),ac=dot(a.xz,vec2(-L.y,L.x)); float y=max(al,0.)*l.y/length(l.xz); float reach=step(-.35,al)*smoothstep(h*1.5,h*.4,y); float side=smoothstep(.2+al*.09,.02,abs(ac)-.2*c.w); float foot=smoothstep(.75*c.w,.1,length(a.xz)); k*=1.-max(reach*side*.62,foot*.72)*smoothstep(1.2,.2,abs(a.y)); } return k; }
// 奥（月の側）ほど明るく、足もとには桃色の霧がたまる
vec3 fogColor(vec3 d){ float m=pow(max(dot(d,vec3(0.,.12,-.993)),0.),4.); float hz=exp(-abs(d.y-.02)*4.); vec3 c=mix(uFogA,uFogB,(m*.62+.14)*hz); return c+mix(uB,uG,m)*.2*hz*hz*m; }
vec3 fogged(vec3 c,vec3 w){ vec3 r=w-cameraPosition; float L=length(r); vec3 d=r/L; float f=1.-exp(-pow(L*uFogK,1.35)); float low=exp(-max(w.y,0.)*.32)*smoothstep(8.,46.,L)*(.12+.5*cloud(w.xz*.05+uTime*.012)); return mix(c,fogColor(d)+uFogB*low*.12,max(f,low*.55)); }
float filigree(vec2 p){ return texture2D(uFil,p*.5).r*1.4; }`

const VERT = /* glsl */ `
attribute vec3 aC; attribute vec4 aE; attribute float aW;
#ifdef INST
attribute vec4 aI;
#endif
varying vec3 vN,vW,vC; varying vec4 vE,vI; varying vec2 vUv; varying float vH; uniform float uTime;
#ifdef HERO
attribute vec3 aB; uniform mat4 uBones[19]; uniform vec3 uWind;
#endif
void main(){
  vec3 p=position; vec4 I=vec4(0.,0.,0.,1.);
  #ifdef INST
  I=aI;
  #endif
  float ph=I.y*6.28;
  #ifdef HERO
  p+=aW*(uWind+vec3(sin(uTime*7.+p.y*3.+p.x*4.)*.05,cos(uTime*8.3+p.x*5.)*.035,sin(uTime*9.+p.y*5.)*.05));
  #else
  p+=aW*vec3(sin(uTime*.9+ph+p.y*.5),sin(uTime*.7+ph*2.+p.x*.4)*.5,cos(uTime*.8+ph+p.y*.4));
  #endif
  vec4 w=vec4(p,1.); vec3 n=normal;
  #ifdef INST
  w=instanceMatrix*w; n=mat3(instanceMatrix)*n;
  #endif
  #ifdef HERO
  mat4 B=uBones[int(aB.x+.5)]*(1.-aB.z)+uBones[int(aB.y+.5)]*aB.z; w=B*vec4(position,1.); w.xyz+=p-position; n=mat3(B)*n;
  #else
  w=modelMatrix*w; n=mat3(modelMatrix)*n;
  #endif
  vN=n; vW=w.xyz; vC=aC; vE=aE; vI=I; vUv=uv; vH=position.y;
  gl_Position=projectionMatrix*viewMatrix*w;
}`

const FRAG = /* glsl */ `
varying vec3 vN,vW,vC; varying vec4 vE,vI; varying vec2 vUv; varying float vH; uniform float uGlow,uHit,uDis,uSil; uniform vec3 uTint;
#ifdef SCAN
uniform sampler2D uTexC,uTexN,uTexR;
#endif
${COMMON}
void main(){
  if(uMir>.5&&vW.y<.0) discard;
  vec3 v=normalize(cameraPosition-vW), n=normalize(vN);
  #ifdef SCAN
  // 絵から細かな凹凸を起こす。r=すきまの暗さ、g=粗さ、b=髪(1)・肌(.5)・布(0)
  vec3 orm=texture2D(uTexR,vUv).rgb; if(uMir<.5){ vec3 q0=dFdx(vW),q1=dFdy(vW); vec2 a=dFdx(vUv),b=dFdy(vUv); a.y=-a.y; b.y=-b.y; vec3 c1=cross(q1,n),c0=cross(n,q0),T=c1*a.x+c0*b.x,Bt=c1*a.y+c0*b.y; float dt=max(dot(T,T),dot(Bt,Bt)); vec3 m=texture2D(uTexN,vUv).xyz*2.-1.; if(dt>0.) n=normalize((T*m.x+Bt*m.y)*inversesqrt(dt)+n*m.z); }
  #endif
  if(dot(n,v)<0.) n=-n;
  float dist=length(cameraPosition-vW), fr=pow(1.-max(dot(n,v),0.),4.);
  vec3 em=mix(vE.xyz,vE.yxz,step(.5,fract(vI.x*3.)));
  #ifdef SCAN
  em=vec3(0.);
  float k=0., g=1.; vec3 t0=texture2D(uTexC,vUv).rgb; vec3 third=uC, ec=vec3(0.), base=pow(t0,vec3(2.1))*.86;
  #else
  float k=vE.w, g=1.; vec3 third=uC; if(k>9.5){ k-=10.; third=uG; em=vE.xyz; } vec3 ec=em.x*uA+em.y*uB+em.z*third; vec3 base=vC;
  #endif
  if(k>.5&&k<1.5){ // 窓あかり
    vec2 q=vUv, c=floor(q), f=fract(q); float r=h21(c+floor(vI.y*91.)), w=fwidth(q.x)+fwidth(q.y);
    float pane=smoothstep(.5,.42,abs(f.x-.5)*1.18)*smoothstep(.5,.4,abs(f.y-.5)*1.3);
    float lit=step(.66,r)*(.35+.65*h21(c+3.3))*(.85+.15*sin(uTime*(.4+r)+r*40.)); float far=smoothstep(.5,1.6,w);
    g=mix(pane*lit,.1,far); ec=mix(ec,mix(uB,uC,step(.9,r)),step(.84,r)); ec=mix(ec,uG*.85,step(.76,r)*step(r,.84)); g*=.55+.6*f.y; base*=mix(1.,.55,pane*(1.-far));
  } else if(k>1.5&&k<2.5){ // 曼荼羅の線刻
    float z=filigree(vUv); float run=.5+.5*sin(vUv.y*2.2-uTime*2.+vI.y*20.); g=z*(.25+.9*run*run)+.02;
  } else if(k>2.5&&k<3.5){ // 看板
    vec2 q=vUv; float cell=floor(vI.z*8.); vec4 t=texture2D(uSign,vec2((cell+q.x)/8.,q.y)); float fl=1.-.5*step(.985,h21(vec2(floor(uTime*9.),vI.y*77.)))*(1.-uCalm); float sc=.88+.12*sin(q.y*190.);
    vec3 a=mix(uB,uC,step(.5,fract(vI.y*5.))); ec=(a*t.g*1.1+mix(a,vec3(1.),.72)*t.r*1.5+a*.07)*fl*sc; 
  } else if(k>3.5&&k<4.5){ // 花びらの脈
    float e=abs(fract(vUv.x*.9999)*2.-1.); float vein=pow(abs(sin(vUv.x*22.+vUv.y*3.)),14.)*.5; g=.18+vein+pow(e,5.)*1.3+pow(vUv.y,3.)*1.1; g*=.8+.25*sin(uTime*1.3+vI.y*30.+vUv.y*4.);
  } else if(k>4.5&&k<5.5){ // 背の紋
    vec2 q=(vUv-.5)*2.; float r=length(q),a=atan(q.y,q.x); float p=cos(a*8.); float d=abs(r-.62-.13*p); g=smoothstep(.07,.0,d)+smoothstep(.05,0.,abs(r-.3-.07*cos(a*8.+uTime)))+smoothstep(.13,.05,r)+smoothstep(.035,0.,abs(r-.93)); g*=1.4;
  }
  else if(k>5.5&&k<6.5){ ec=iris(vUv.y*.9-uTime*.35)*dot(em,vec3(1.)); }
  else if(k>6.5&&k<7.5){ vec4 t=texture2D(uFace,vUv); base=mix(base,t.rgb*t.rgb*.8,t.a); }
  vec3 hemi=mix(uLow,uHigh,n.y*.5+.5); float kd=max(dot(n,uMoonD),0.); if(kd>0.&&dist<90.) kd*=shade(vW+n*.05,kd);
  #ifdef HERO
  // 人物は、夜の色かぶりを抑えて、設定画の色を守る
  hemi=mix(hemi,vec3(dot(hemi,vec3(.36,.4,.24))),.6); vec3 c=base*(hemi*1.45+mix(uKey,vec3(dot(uKey,vec3(.34))),.35)*kd*1.9);
  #else
  vec3 c=base*(hemi*1.2+uKey*kd*3.);
  #endif
  #ifdef SCAN
  // 質感。髪は光が透け、肌はつやを抑え、上着は布と革のあいだ、靴は硬く光る
  float hair=smoothstep(.75,.95,orm.b),skin=1.-smoothstep(.1,.3,abs(orm.b-.5)),ao=mix(.42,1.,smoothstep(0.,.75,orm.r)),hard=1.-orm.g; vec3 fd=normalize(cross(vec3(0.,1.,0.),v)*-.55+vec3(0.,.75,0.)+v*.55); float form=dot(n,fd)*.5+.5; c*=ao*mix(1.,mix(.44,.80,ao),hair)*mix(.52,1.16,smoothstep(.15,1.,form)); c*=mix(vec3(1.),mix(vec3(.80,.78,1.02),vec3(1.05,1.,.97),form),hair*.8);
  vec3 hv=normalize(v+uMoonD),env=textureCube(uEnv,reflect(-v,n)).rgb; c+=env*mix(.05+fr*.8,.02+fr*.25,max(skin,hair*.7))*(base*3.+.08)*ao*(.35+hard*1.3);
  c+=mix(uKey,vec3(1.),.3)*pow(max(dot(n,hv),0.),mix(10.,90.,hard*hard*1.6))*hard*hard*.8*(1.-hair)*(1.-skin*.8)*ao;
  if(hair>0.){ vec3 td=normalize(vec3(-.25,-1.,0.)-n*dot(vec3(-.25,-1.,0.),n)); float th=dot(td,normalize(v+vec3(.2,.9,.1))),st=.7+.6*tn(vec2(vUv.x*300.,vUv.y*300.)); c+=hair*base*(pow(max(0.,1.-th*th),24.)*.32*st+vec3(1.,.9,1.05)*pow(max(dot(-v,uMoonD),0.),2.)*(1.-abs(dot(n,v))*.6)*.3); }
  if(skin>0.) c+=skin*base*vec3(.5,.14,.08)*pow(1.-max(dot(n,v),0.),1.6)*.5;
  // 夕方の光と夜の光。左右から色のちがう光をふちに当てる
  vec3 rt=normalize(cross(vec3(0.,1.,0.),v)); float ed=pow(1.-max(dot(n,v),0.),2.6)*ao; c+=ed*(vec3(1.,.36,.5)*max(dot(n,-rt),0.)*.55+vec3(.16,.8,1.)*max(dot(n,rt),0.)*.6)*(base*1.6+.12);
  #else
  vec3 env=textureCube(uEnv,reflect(-v,n)).rgb; c+=env*(.06+fr*.95)*(base*4.+.1);
  #endif
  #ifdef HERO
  // 逆光。月を背にすると、輪郭が燃えるように光る
  float back=pow(1.-max(dot(n,v),0.),2.2)*smoothstep(-.35,.75,dot(-v,uMoonD))*smoothstep(-.5,.5,dot(n,uMoonD)+n.y*.4); 
  #ifdef SCAN
  back*=mix(.55,.26,hair)*ao;
  #endif
  c+=mix(uKey,uC,.22)*back*1.9*uGlow;
  #else
  float back=pow(1.-max(dot(n,v),0.),2.8)*max(dot(-v,uMoonD),0.); c+=mix(uKey,uB,.3)*back*.7;
  #endif
  float hero=exp(-length(vW-uHero)*.16);
  #ifdef HERO
  #ifdef SCAN
  hero*=mix(.8,.46,hair)*ao*mix(.6,1.1,form);
  #endif
  c+=base*vec3(1.05,.99,.95)*hero*1.05; vec3 wl=waveLight(vW); c+=base*mix(wl,vec3(dot(wl,vec3(.34))),.5)*.6;
  // 金属と宝石。まわりの明暗を帯にして映す
  if(k>7.5&&k<9.5){ vec3 q=reflect(-v,n); float s=smoothstep(.1,.55,q.y)*.9+pow(max(0.,sin(q.x*5.+q.y*7.+q.z*3.)),6.)*.8; if(k<8.5) c=base*(.32+s*2.1)*(.6+hero*.7)+vec3(1.,.86,.6)*pow(s*.58,5.)*.55+env*base*3.; else c=c*.75+base*(pow(max(0.,dot(n,normalize(v+vec3(.3,.8,.2)))),3.)*1.6)+vec3(.9,1.,1.)*pow(max(0.,dot(n,normalize(v+vec3(.3,.8,.2)))),42.)*1.2; }
  #else
  c+=base*mix(uC,vec3(1.),.45)*hero*1.1; c+=base*waveLight(vW)*.95;
  #endif
  c+=ec*g*(1.+.3*uBeat)*uGlow;
  #ifdef HERO
  c+=uTint*(.12+.5*fr)*uGlow;
  #endif
  if(uSil>0.) c=mix(c,vec3(.006,.005,.02)+mix(uC,uB,.5+.5*sin(vW.y*5.+uTime))*pow(1.-max(dot(n,v),0.),2.6)*.75,uSil);
  c=mix(c,vec3(1.,.75,.95)*1.6,uHit*(.35+.65*fr));
  if(uDis>0.){ float q=tn(vec2(vW.x+vW.z,vW.y*1.2)*5.); if(q<uDis) discard; c+=mix(uB,uG,q)*smoothstep(.12,.0,q-uDis)*3.; }
  gl_FragColor=vec4(fogged(c,vW),1.);
}`

/** 遠くの物。形と色だけを残し、細かな計算はしない */
const FAR = /* glsl */ `
varying vec3 vN,vW,vC; varying vec4 vE,vI; varying vec2 vUv; varying float vH; uniform float uIn,uFolk;
${COMMON}
void main(){
  if(uMir>.5&&vW.y<.0) discard;
  vec3 v=cameraPosition-vW; float L=length(v); v/=L; vec3 n=normalize(vN); if(dot(n,v)<0.) n=-n;
  vec3 em=mix(vE.xyz,vE.yxz,step(.5,fract(vI.x*3.))); float k=vE.w,g=1.; vec3 third=uC; if(k>9.5){ k-=10.; third=uG; em=vE.xyz; } vec3 ec=em.x*uA+em.y*uB+em.z*third;
  if(k>.5&&k<1.5){ vec2 c=floor(vUv*vec2(.5,1.)),f=fract(vUv*vec2(.5,1.)); float r=h21(c+floor(vI.y*91.)),w=fwidth(vUv.x)+fwidth(vUv.y); float lit=step(.72,r)*smoothstep(.5,.3,abs(f.x-.5))*smoothstep(.5,.3,abs(f.y-.5)); g=mix(lit*.75,.13,smoothstep(.5,1.4,w)); ec=mix(ec,mix(uC,uG,step(.86,r)),step(.8,r)); }
  else if(k>1.5&&k<2.5) g=.1; else if(k>2.5&&k<3.5){ float cell=floor(vI.z*8.); vec4 t=texture2D(uSign,vec2((cell+vUv.x)/8.,vUv.y)); ec=mix(uB,uC,step(.5,fract(vI.y*5.)))*(t.g+t.r+.07); } else if(k>3.5&&k<4.5) g=.25+pow(vUv.y,3.)*.9; else if(k>4.5) g=.4;
  float kd=max(dot(n,uMoonD),0.); vec3 c=vC*(mix(uLow,uHigh,n.y*.5+.5)*1.15+uKey*kd*1.5);
  c+=mix(uKey,uB,.3)*pow(1.-max(dot(n,v),0.),3.)*max(dot(-v,uMoonD),0.)*.45; c+=ec*g*(1.+.2*uBeat);
  if(uFolk>.5){ float near=smoothstep(13.,6.,length(vW-uHero)); if(tn(vec2(vW.x+vW.z,vW.y)*7.+vI.y*30.)<near*1.1) discard; c+=mix(uC,uB,vI.x)*near*.5; }
  gl_FragColor=vec4(mix(fogColor(-v),fogged(c,vW),uIn),1.);
}`

export const BONES = 19
export const neon = (o: { scan?: boolean; inst?: boolean; hero?: boolean; glow?: number; far?: boolean; folk?: boolean; tint?: Color } = {}) => new ShaderMaterial({
  vertexShader: VERT, fragmentShader: o.far ? FAR : FRAG, side: DoubleSide,
  defines: { ...(o.inst ? { INST: 1 } : {}), ...(o.hero ? { HERO: 1 } : {}), ...(o.scan ? { SCAN: 1 } : {}) },
  uniforms: { ...U, uGlow: { value: o.glow ?? 1 }, uHit: { value: 0 }, uDis: { value: 0 }, uSil: { value: 0 }, uIn: { value: 1 }, uFolk: { value: o.folk ? 1 : 0 }, uTint: { value: o.tint ?? new Color(0, 0, 0) }, uWind: { value: new Vector3() }, ...(o.hero ? { uTexC: { value: null }, uTexN: { value: null }, uTexR: { value: null } } : {}), uBones: { value: Array.from({ length: BONES }, () => new Matrix4()) } },
})
export const raw = (p: ShaderMaterialParameters) => new ShaderMaterial({ ...p, uniforms: { ...U, ...p.uniforms } })
export const light = (p: ShaderMaterialParameters) => raw({ transparent: true, depthWrite: false, blending: AdditiveBlending, ...p })
