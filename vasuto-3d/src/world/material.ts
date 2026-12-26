import { AdditiveBlending, Color, DoubleSide, Matrix4, ShaderMaterial, Vector3, Vector4 } from 'three'
import type { IUniform, ShaderMaterialParameters } from 'three'

/** 全体で共有する光の値。ここを変えると街じゅうの色が変わる */
export const U: Record<string, IUniform> = {
  uTime: { value: 0 }, uBeat: { value: 0 }, uFlow: { value: 0 }, uCalm: { value: 0 },
  uFogA: { value: new Color() }, uFogB: { value: new Color() }, uLow: { value: new Color() }, uHigh: { value: new Color() }, uKey: { value: new Color() },
  uA: { value: new Color() }, uB: { value: new Color() }, uC: { value: new Color() }, uG: { value: new Color() }, uMir: { value: 0 }, uSh: { value: null }, uShM: { value: new Matrix4() }, uCap: { value: Array.from({ length: 10 }, () => new Vector4(0, -99, 0, 0)) },
  uMoonD: { value: new Vector3(0.14, 0.56, -0.82).normalize() }, uFogK: { value: 0.0062 }, uNoi: { value: null }, uEnv: { value: null }, uLit: { value: 1 }, uHero: { value: new Vector3() }, uBeamA: { value: new Vector4() }, uBeamB: { value: new Vector4() },
}

export const NOISE = /* glsl */ `
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+1.),f.x),f.y),f.z); }
float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*n3(p); p=p*2.03+7.1; a*=.5; } return s; }
mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }`

export const COMMON = /* glsl */ `
uniform float uTime,uBeat,uFlow,uCalm,uFogK; uniform vec3 uFogA,uFogB,uLow,uHigh,uKey,uA,uB,uC,uG,uMoonD,uHero; uniform float uMir; uniform vec4 uBeamA,uBeamB; uniform sampler2D uSh; uniform mat4 uShM; uniform vec4 uCap[10]; uniform samplerCube uEnv; uniform sampler2D uNoi; uniform float uLit;
// 焼いたむらを引く。n3 や fbm の代わりに使う
float tn(vec2 p){ return texture2D(uNoi,p/64.).r; } float cloud(vec2 p){ return texture2D(uNoi,p/8.).g; }
${NOISE}
// 波動が床や人を照らす光。筋までの近さで決まる
vec3 waveLight(vec3 w){ if(uBeamA.w<=0.) return vec3(0.); vec3 b=uBeamB.xyz-uBeamA.xyz,p=w-uBeamA.xyz; float h=clamp(dot(p,b)/max(dot(b,b),1e-3),0.,1.); vec3 d=p-b*h; return (uBeamB.w<0.?vec3(1.,.8,.66):mix(uC*1.1,uB+uG*.25,.5+.5*sin(h*9.-uTime*14.)))*uBeamA.w/(.35+dot(d,d)*.55); }
// 灯りの色のめぐり。青緑、桃、橙
vec3 iris(float t){ t=fract(t)*3.; vec3 c=t<1.?mix(uC,uB,t):t<2.?mix(uB,uG,t-1.):mix(uG,uC,t-2.); return c*.95; }
// 建物の影は最初に一度だけ焼いた影絵を引く
float shade(vec3 w,float nl){ vec4 q=uShM*vec4(w,1.); vec3 p=q.xyz*.5+.5; if(p.x<0.||p.x>1.||p.y<0.||p.y>1.) return 1.; float z=p.z-.0018-.002*(1.-nl); vec2 g=p.xy*2048.-.5,f=smoothstep(0.,1.,fract(g)),b=(floor(g)+.5)/2048.; float t=1./2048.; return mix(mix(step(z,texture2D(uSh,b).r),step(z,texture2D(uSh,b+vec2(t,0.)).r),f.x),mix(step(z,texture2D(uSh,b+vec2(0.,t)).r),step(z,texture2D(uSh,b+t).r),f.x),f.y); }
// 人の影は、体を棒とみなしてその場で計算する
float bodies(vec3 w){ float k=1.; vec3 l=uMoonD; for(int i=0;i<10;i++){ vec4 c=uCap[i]; if(c.w<=0.) break; vec3 a=vec3(c.x,c.y+.15,c.z)-w; if(dot(a.xz,a.xz)>30.) continue; float h=c.w*1.75; vec2 L=normalize(l.xz+1e-4); float al=dot(a.xz,L),ac=dot(a.xz,vec2(-L.y,L.x)); float y=max(al,0.)*l.y/length(l.xz); float reach=step(-.35,al)*smoothstep(h*1.5,h*.4,y); float side=smoothstep(.2+al*.09,.02,abs(ac)-.2*c.w); float foot=smoothstep(.75*c.w,.1,length(a.xz)); k*=1.-max(reach*side*.62,foot*.72)*smoothstep(1.2,.2,abs(a.y)); } return k; }
// 奥（月の側）ほど明るく、足もとには桃色の霧がたまる
vec3 fogColor(vec3 d){ float m=pow(max(dot(d,vec3(0.,.12,-.993)),0.),4.); float hz=exp(-abs(d.y-.02)*4.); vec3 c=mix(uFogA,uFogB,(m*.62+.14)*hz); return c+mix(uB,uG,m)*.2*hz*hz*m; }
vec3 fogged(vec3 c,vec3 w){ vec3 r=w-cameraPosition; float L=length(r); vec3 d=r/L; float f=1.-exp(-pow(L*uFogK,1.35)); float low=exp(-max(w.y,0.)*.32)*smoothstep(8.,46.,L)*(.12+.5*cloud(w.xz*.05+uTime*.012)); return mix(c,fogColor(d)+uFogB*low*.12,max(f,low*.55)); }
// 絵の色を光の量へ戻す。明るい所はすこし強めて、灯りとしてにじませる
vec3 ink(vec3 t){ return pow(t,vec3(2.2)); }`

const VERT = /* glsl */ `
#ifdef HULL
attribute vec4 aK,aWt; attribute float aS;
#else
attribute vec3 aC; attribute vec4 aE;
#endif
attribute float aW;
#ifdef INST
attribute vec4 aI;
#endif
varying vec3 vN,vW,vC,vP,vM; varying vec4 vE,vI; varying vec2 vUv; varying float vS; uniform float uTime;
#ifdef HERO
uniform mat4 uBones[19]; uniform vec3 uWind;
#ifndef HULL
attribute vec3 aB;
#endif
#endif
void main(){
  vec3 p=position; vec4 I=vec4(0.,0.,0.,1.);
  #ifdef INST
  I=aI;
  #endif
  float ph=I.y*6.28;
  #ifdef HERO
  p+=aW*(uWind+vec3(sin(uTime*7.+p.y*3.+p.x*4.)*.05,cos(uTime*8.3+p.x*5.)*.035,sin(uTime*9.+p.y*5.)*.05));
  #ifdef THREAD
  float q=uTime*1.7+aE.w*6.; p+=vec3(sin(q+p.y*5.),sin(q*1.3+p.x*6.)*.8,cos(q*.9+p.y*4.))*(.035+aW*.1);
  #endif
  #else
  p+=aW*vec3(sin(uTime*.9+ph+p.y*.5),sin(uTime*.7+ph*2.+p.x*.4)*.5,cos(uTime*.8+ph+p.y*.4));
  #endif
  vec4 w=vec4(p,1.); vec3 n=normal;
  #ifdef INST
  w=instanceMatrix*w; n=mat3(instanceMatrix)*n;
  #endif
  #ifdef HERO
  #ifdef HULL
  mat4 B=uBones[int(aK.x+.5)]*aWt.x+uBones[int(aK.y+.5)]*aWt.y+uBones[int(aK.z+.5)]*aWt.z+uBones[int(aK.w+.5)]*aWt.w; B/=max(aWt.x+aWt.y+aWt.z+aWt.w,.001);
  #else
  mat4 B=uBones[int(aB.x+.5)]*(1.-aB.z)+uBones[int(aB.y+.5)]*aB.z;
  #endif
  w=B*vec4(position,1.); w.xyz+=p-position; n=mat3(B)*n;
  #else
  w=modelMatrix*w; n=mat3(modelMatrix)*n;
  #endif
  vN=n; vW=w.xyz; vI=I; vUv=uv; vP=position; vM=normal;
  #ifdef HULL
  vC=vec3(0.); vE=vec4(0.); vS=aS*2.;
  #else
  vC=aC; vE=aE; vS=1.;
  #endif
  gl_Position=projectionMatrix*viewMatrix*w;
}`

const FRAG = /* glsl */ `
varying vec3 vN,vW,vC,vP,vM; varying vec4 vE,vI; varying vec2 vUv; varying float vS; uniform float uGlow,uHit,uDis,uSil; uniform vec3 uTint,uPx;
uniform sampler2D uTexC,uTexN,uTexR;
${COMMON}
void main(){
  if(uMir>.5&&vW.y<.0) discard;
  vec3 v=normalize(cameraPosition-vW), n=dot(vN,vN)>1e-6?normalize(vN):v;
  #ifdef SCAN
  // 絵から細かな凹凸を起こす。r=すきまの暗さ、g=粗さ、b=髪(1)・肌(.5)・布(0)
  vec3 orm=texture2D(uTexR,vUv).rgb; if(uMir<.5){ vec3 q0=dFdx(vW),q1=dFdy(vW); vec2 a=dFdx(vUv),b=dFdy(vUv); a.y=-a.y; b.y=-b.y; vec3 c1=cross(q1,n),c0=cross(n,q0),T=c1*a.x+c0*b.x,Bt=c1*a.y+c0*b.y; float dt=max(dot(T,T),dot(Bt,Bt)); vec3 m=texture2D(uTexN,vUv).xyz*2.-1.; if(dt>0.) n=normalize((T*m.x+Bt*m.y)*inversesqrt(dt)+n*m.z); }
  #endif
  if(dot(n,v)<0.) n=-n;
  float dist=length(cameraPosition-vW), nv=max(dot(n,v),0.), fr=pow(clamp(1.-nv,1e-4,1.),4.), form=n.y*.5+.5; vec3 c,base;
  vec3 rt=normalize(cross(vec3(0.,1.,0.),v)); float side=dot(n,rt);
  #ifdef HULL
  // 設定画を、前・右・後ろ・左の四方から、元の立ち姿の位置のまま写す。描き直しはしない
  vec3 m=normalize(vM); vec4 k4=pow(vec4(max(m.z,0.),max(-m.x,0.)*vS,max(-m.z,0.),max(m.x,0.)*vS)+1e-3,vec4(7.)); k4/=dot(k4,vec4(1.)); float ty=1.-uPx.z-vP.y*uPx.y; vec4 tx=(clamp(vec4(vP.x,vP.z,-vP.x,-vP.z)*uPx.x+.5,.004,.996)+vec4(0.,1.,2.,3.))*.25;
  vec2 gx=dFdx(vP.xy)*uPx.xy*vec2(.25,1.),gy=dFdy(vP.xy)*uPx.xy*vec2(.25,1.); float gl=max(length(gx),length(gy))+length(fwidth(vP.z))*uPx.x*.12; vec2 G=vec2(gl*.5,0.),H=vec2(0.,gl);
  vec3 t0=vec3(0.); if(k4.x>.004) t0+=textureGrad(uTexC,vec2(tx.x,ty),G,H).rgb*k4.x; if(k4.y>.004) t0+=textureGrad(uTexC,vec2(tx.y,ty),G,H).rgb*k4.y; if(k4.z>.004) t0+=textureGrad(uTexC,vec2(tx.z,ty),G,H).rgb*k4.z; if(k4.w>.004) t0+=textureGrad(uTexC,vec2(tx.w,ty),G,H).rgb*k4.w;
  base=ink(t0); c=base*(.72+.3*form)*mix(vec3(.93,.92,1.06),vec3(1.06,1.,.95),form);
  #elif defined(SCAN)
  base=pow(texture2D(uTexC,vUv).rgb,vec3(2.1))*.95;
  float hair=smoothstep(.75,.95,orm.b),skin=1.-smoothstep(.1,.3,abs(orm.b-.5)),ao=mix(.42,1.,smoothstep(0.,.75,orm.r)),hard=1.-orm.g; vec3 fd=normalize(rt*-.5+vec3(0.,.75,0.)+v*.6); float fo=dot(n,fd)*.5+.5;
  // 絵の人物とおなじに、影は藍、明るい面は灯りの色へ寄せる
  c=base*mix(vec3(.38,.34,.62),vec3(1.02,.96,.92),smoothstep(.2,.95,fo))*ao; c=mix(c,base*mix(vec3(.62,.58,.86),vec3(1.02,.98,.98),smoothstep(.2,.9,fo))*mix(ao,1.,.5),max(hair,skin)*.8);
  vec3 hv=normalize(v+normalize(vec3(-.4,.8,.3))),env=textureCube(uEnv,reflect(-v,n)).rgb; c+=env*mix(.05+fr*.5,.02+fr*.2,max(skin,hair*.7))*(base*3.+.05)*ao*(.3+hard);
  c+=vec3(1.,.9,.8)*pow(max(dot(n,hv),0.),mix(10.,80.,hard*hard*1.6))*hard*hard*.55*(1.-hair)*(1.-skin*.8)*ao;
  if(hair>0.){ vec3 td=normalize(vec3(-.25,-1.,0.)-n*dot(vec3(-.25,-1.,0.),n)); float th=dot(td,normalize(v+vec3(.2,.9,.1))),st=.7+.6*tn(vec2(vUv.x*300.,vUv.y*300.)); c+=hair*base*pow(max(0.,1.-th*th),24.)*.26*st; }
  if(skin>0.) c+=skin*base*vec3(.4,.14,.08)*pow(1.-nv,1.6)*.4;
  #else
  // 壁の裏や柱。筆のむらをのせた、平らな塗り
  base=vC*(.78+.44*cloud(vec2(vW.x+vW.z,vW.y)*.22)+.1*tn(vec2(vW.x+vW.z,vW.y*3.)*2.)); vec3 em=vE.xyz; float g=1.;
  if(vE.w>.5&&vE.w<1.5){ vec2 q=floor(vUv),f=fract(vUv); float r=h21(q+floor(vC.r*917.)),w=fwidth(vUv.x)+fwidth(vUv.y); float pane=smoothstep(.36,.33,abs(f.x-.5))*smoothstep(.40,.37,abs(f.y-.5)); float bar=smoothstep(.02,.035+w*.5,abs(f.x-.5))*smoothstep(.015,.03+w*.5,abs(f.y-.55)); g=pane*bar*step(.5,r)*(1.-smoothstep(.7,2.,w)*.6); base=mix(base,vec3(.03,.035,.16),pane*(1.-g)); em=mix(vec3(1.,.62,.26),vec3(.28,.75,.85),step(.86,r))*(.45+.5*h21(q+4.7))*(.6+.5*f.y); }
  if(vE.w>1.5&&vE.w<2.5){ float q=vUv.x,w=fwidth(q); float e=abs(fract(q)-.5); base*=(.75+.5*h21(vec2(floor(q),2.)))*mix(1.,.35,smoothstep(.5-.05-w,.5-.02,e)*smoothstep(1.,.3,w))*(.85+.3*tn(vec2(q*3.,vUv.y*40.))); em=vec3(0.); }
  c=base*(.55+.6*form)+base*uKey*max(dot(n,uMoonD),0.)*.7; c+=em*g*uGlow*mix(1.,uLit,step(.5,vE.w));
  #endif
  // ふちの光。月と水の青緑、灯りの桃と橙
  float rim=pow(1.-nv,2.6);
  #ifdef HERO
  float ed=rim; 
  #ifdef SCAN
  ed*=ao*mix(1.,.6,hair);
  #endif
  #ifdef HULL
  ed*=.62;
  #endif
  c+=ed*(vec3(1.,.42,.42)*max(-side,0.)*.6+vec3(.22,.75,.95)*max(side,0.)*.6)*(base*1.5+.1);
  float back=pow(1.-nv,2.2)*smoothstep(-.35,.75,dot(-v,uMoonD)); c+=uKey*back*.5*(base+.06)*uGlow; vec3 wl=waveLight(vW); c+=base*wl*.55;
  #else
  c+=base*waveLight(vW)*.95+base*uKey*exp(-length(vW-uHero)*.3)*.35;
  #endif
  c+=uTint*(.12+.5*fr)*uGlow;
  if(uSil>0.) c=mix(c,vec3(.02,.016,.075)+mix(uC,uB,.5+.5*sin(vW.y*5.+uTime))*pow(1.-nv,2.6)*.6,uSil);
  c=mix(c,vec3(1.,.86,.78)*1.5,uHit*(.3+.6*fr));
  if(uDis>0.){ float q=tn(vec2(vW.x+vW.z,vW.y*1.2)*5.); if(q<uDis) discard; c+=mix(uB,uG,q)*smoothstep(.12,.0,q-uDis)*2.; }
  gl_FragColor=vec4(fogged(c,vW),1.);
}`

export const BONES = 19
export const neon = (o: { scan?: boolean; hull?: boolean; inst?: boolean; hero?: boolean; thread?: boolean; glow?: number; tint?: Color } = {}) => new ShaderMaterial({
  vertexShader: VERT, fragmentShader: FRAG, side: DoubleSide,
  defines: { ...(o.inst ? { INST: 1 } : {}), ...(o.hero ? { HERO: 1 } : {}), ...(o.scan ? { SCAN: 1 } : {}), ...(o.hull ? { HULL: 1 } : {}), ...(o.thread ? { THREAD: 1 } : {}) },
  uniforms: { ...U, uGlow: { value: o.glow ?? 1 }, uHit: { value: 0 }, uDis: { value: 0 }, uSil: { value: 0 }, uTint: { value: o.tint ?? new Color(0, 0, 0) }, uWind: { value: new Vector3() }, uPx: { value: new Vector3() }, uTexC: { value: null }, uTexN: { value: null }, uTexR: { value: null }, uBones: { value: Array.from({ length: BONES }, () => new Matrix4()) } },
})
export const raw = (p: ShaderMaterialParameters) => new ShaderMaterial({ ...p, uniforms: { ...U, ...p.uniforms } })
export const light = (p: ShaderMaterialParameters) => raw({ transparent: true, depthWrite: false, blending: AdditiveBlending, ...p })
