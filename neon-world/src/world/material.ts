import { AdditiveBlending, Color, DoubleSide, Matrix4, ShaderMaterial, Vector3, Vector4 } from 'three'
import type { IUniform, ShaderMaterialParameters } from 'three'

/** 全体で共有する光の値。ここを変えると街じゅうの色が変わる */
export const U: Record<string, IUniform> = {
  uTime: { value: 0 }, uBeat: { value: 0 }, uFlow: { value: 0 }, uCalm: { value: 0 },
  uFogA: { value: new Color() }, uFogB: { value: new Color() }, uLow: { value: new Color() }, uHigh: { value: new Color() }, uKey: { value: new Color() },
  uA: { value: new Color() }, uB: { value: new Color() }, uC: { value: new Color() }, uG: { value: new Color() }, uMir: { value: 0 }, uSh: { value: null }, uShM: { value: new Matrix4() }, uCap: { value: Array.from({ length: 10 }, () => new Vector4(0, -99, 0, 0)) },
  uMoonD: { value: new Vector3(0.34, 0.56, -0.76).normalize() }, uFogK: { value: 0.0088 }, uEnv: { value: null }, uSign: { value: null }, uHero: { value: new Vector3() },
}

export const NOISE = /* glsl */ `
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+1.),f.x),f.y),f.z); }
float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*n3(p); p=p*2.03+7.1; a*=.5; } return s; }
mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }`

export const COMMON = /* glsl */ `
uniform float uTime,uBeat,uFlow,uCalm,uFogK; uniform vec3 uFogA,uFogB,uLow,uHigh,uKey,uA,uB,uC,uG,uMoonD,uHero; uniform float uMir; uniform sampler2D uSh; uniform mat4 uShM; uniform vec4 uCap[10]; uniform samplerCube uEnv; uniform sampler2D uSign;
${NOISE}
vec3 iris(float t){ return .5+.5*cos(6.28318*(t+vec3(.0,.36,.68))); }
// 建物の影は最初に一度だけ焼いた影絵を引く
float shade(vec3 w,float nl){ vec4 q=uShM*vec4(w,1.); vec3 p=q.xyz*.5+.5; if(p.x<0.||p.x>1.||p.y<0.||p.y>1.) return 1.; float s=0.,z=p.z-.0016-.002*(1.-nl); vec2 g=p.xy*2048.-.5,f=fract(g),b=(floor(g)+.5)/2048.; float t=1./2048.; for(int i=0;i<4;i++) for(int j=0;j<4;j++){ float wx=i==0?1.-f.x:i==3?f.x:1.,wy=j==0?1.-f.y:j==3?f.y:1.; s+=wx*wy*step(z,texture2D(uSh,b+vec2(float(i)-1.,float(j)-1.)*t).r); } return s/9.; }
// 人の影は、体を棒とみなしてその場で計算する
float bodies(vec3 w){ float k=1.; vec3 l=uMoonD; for(int i=0;i<10;i++){ vec4 c=uCap[i]; if(c.w<=0.) continue; vec3 a=vec3(c.x,c.y+.15,c.z)-w; if(dot(a.xz,a.xz)>30.) continue; float h=c.w*1.75; vec2 L=normalize(l.xz+1e-4); float al=dot(a.xz,L),ac=dot(a.xz,vec2(-L.y,L.x)); float y=max(al,0.)*l.y/length(l.xz); float reach=step(-.35,al)*smoothstep(h*1.5,h*.4,y); float side=smoothstep(.2+al*.09,.02,abs(ac)-.2*c.w); float foot=smoothstep(.75*c.w,.1,length(a.xz)); k*=1.-max(reach*side*.62,foot*.72)*smoothstep(1.2,.2,abs(a.y)); } return k; }
vec3 fogColor(vec3 d){ float m=pow(max(dot(d,vec3(0.,.12,-.993)),0.),4.); float hz=exp(-abs(d.y-.02)*4.5); return mix(uFogA,uFogB,(m*.7+.1)*hz)*(.9+.2*sin(d.y*9.+uTime*.1)); }
vec3 fogged(vec3 c,vec3 w){ vec3 r=w-cameraPosition; float L=length(r); float f=1.-exp(-pow(L*uFogK,1.35)); return mix(c,fogColor(r/L),f); }
// 折りたたみを重ねた線。細部は遠くで消して、ちらつきを防ぐ
float filigree(vec2 p,float t){ float s=1.,g=0.; float w=fwidth(p.x)+fwidth(p.y); for(int i=0;i<4;i++){ p=abs(fract(p*.5+.5)*2.-1.); p-=vec2(.52,.31); p*=rot(.785+.05*sin(t*.2+float(i))); p*=1.62; s*=1.62; float d=abs(length(p)-.72)/s; float a=max(w*.6,.012/s*3.); g+=smoothstep(a*1.6,0.,d)*min(1.,.02/(w+.001)); } return min(g,1.4); }`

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
varying vec3 vN,vW,vC; varying vec4 vE,vI; varying vec2 vUv; varying float vH; uniform float uGlow,uHit,uDis;
${COMMON}
void main(){
  if(uMir>.5&&vW.y<.0) discard;
  vec3 v=normalize(cameraPosition-vW), n=normalize(vN); if(dot(n,v)<0.) n=-n;
  float dist=length(cameraPosition-vW), fr=pow(1.-max(dot(n,v),0.),4.);
  vec3 em=mix(vE.xyz,vE.yxz,step(.5,fract(vI.x*3.)));
  float k=vE.w, g=1.; vec3 third=uC; if(k>9.5){ k-=10.; third=uG; em=vE.xyz; } vec3 ec=em.x*uA+em.y*uB+em.z*third; vec3 base=vC;
  if(k>.5&&k<1.5){ // 窓あかり
    vec2 q=vUv, c=floor(q), f=fract(q); float r=h21(c+floor(vI.y*91.)), w=fwidth(q.x)+fwidth(q.y);
    float pane=smoothstep(.5,.42,abs(f.x-.5)*1.18)*smoothstep(.5,.4,abs(f.y-.5)*1.3);
    float lit=step(.66,r)*(.35+.65*h21(c+3.3))*(.85+.15*sin(uTime*(.4+r)+r*40.)); float far=smoothstep(.5,1.6,w);
    g=mix(pane*lit,.1,far); ec=mix(ec,mix(uB,uC,step(.9,r)),step(.84,r)); ec=mix(ec,uG*.85,step(.76,r)*step(r,.84)); g*=.55+.6*f.y; base*=mix(1.,.55,pane*(1.-far));
  } else if(k>1.5&&k<2.5){ // 曼荼羅の線刻
    float z=filigree(vUv,uTime); float run=.5+.5*sin(vUv.y*2.2-uTime*2.+vI.y*20.); g=z*(.25+.9*run*run)+.02;
  } else if(k>2.5&&k<3.5){ // 看板
    vec2 q=vUv; float cell=floor(vI.z*8.); vec4 t=texture2D(uSign,vec2((cell+q.x)/8.,q.y)); float fl=1.-.5*step(.985,h21(vec2(floor(uTime*9.),vI.y*77.)))*(1.-uCalm); float sc=.88+.12*sin(q.y*190.);
    vec3 a=mix(uB,uC,step(.5,fract(vI.y*5.))); ec=(a*t.g*1.1+mix(a,vec3(1.),.72)*t.r*1.5+a*.07)*fl*sc; 
  } else if(k>3.5&&k<4.5){ // 花びらの脈
    float e=abs(fract(vUv.x*.9999)*2.-1.); float vein=pow(abs(sin(vUv.x*22.+vUv.y*3.)),14.)*.5; g=.18+vein+pow(e,5.)*1.3+pow(vUv.y,3.)*1.1; g*=.8+.25*sin(uTime*1.3+vI.y*30.+vUv.y*4.);
  } else if(k>4.5&&k<5.5){ // 背の紋
    vec2 q=(vUv-.5)*2.; float r=length(q),a=atan(q.y,q.x); float p=cos(a*8.); float d=abs(r-.62-.13*p); g=smoothstep(.07,.0,d)+smoothstep(.05,0.,abs(r-.3-.07*cos(a*8.+uTime)))+smoothstep(.13,.05,r)+smoothstep(.035,0.,abs(r-.93)); g*=1.4;
  }
  else if(k>5.5&&k<6.5){ ec=iris(vUv.y*.9-uTime*.35)*dot(em,vec3(1.)); }
  vec3 hemi=mix(uLow,uHigh,n.y*.5+.5); float kd=max(dot(n,uMoonD),0.); if(kd>0.) kd*=shade(vW+n*.05,kd);
  vec3 c=base*(hemi*1.15+uKey*kd*4.2);
  vec3 env=textureCube(uEnv,reflect(-v,n)).rgb; c+=env*(.06+fr*.95)*(base*4.+.1);
  float back=pow(1.-max(dot(n,v),0.),2.6)*max(dot(-v,uMoonD),0.); c+=mix(uKey,uA,.35)*back*.8*uGlow;
  float hero=exp(-length(vW-uHero)*.16); c+=base*mix(uC,vec3(1.),.45)*hero*1.1;
  c+=ec*g*(1.+.3*uBeat)*uGlow; c=mix(c,vec3(1.,.75,.95)*1.6,uHit*(.35+.65*fr));
  if(uDis>0.){ float q=n3(vW*5.)+.0; if(q<uDis) discard; c+=mix(uB,uG,q)*smoothstep(.12,.0,q-uDis)*3.; }
  gl_FragColor=vec4(fogged(c,vW),1.);
}`

export const BONES = 19
export const neon = (o: { inst?: boolean; hero?: boolean; glow?: number } = {}) => new ShaderMaterial({
  vertexShader: VERT, fragmentShader: FRAG, side: DoubleSide,
  defines: { ...(o.inst ? { INST: 1 } : {}), ...(o.hero ? { HERO: 1 } : {}) },
  uniforms: { ...U, uGlow: { value: o.glow ?? 1 }, uHit: { value: 0 }, uDis: { value: 0 }, uWind: { value: new Vector3() }, uBones: { value: Array.from({ length: BONES }, () => new Matrix4()) } },
})
export const raw = (p: ShaderMaterialParameters) => new ShaderMaterial({ ...p, uniforms: { ...U, ...p.uniforms } })
export const light = (p: ShaderMaterialParameters) => raw({ transparent: true, depthWrite: false, blending: AdditiveBlending, ...p })
