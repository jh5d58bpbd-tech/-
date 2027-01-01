import { AdditiveBlending, Color, DoubleSide, Matrix4, ShaderMaterial, Vector2, Vector3, Vector4 } from 'three'
import type { IUniform, ShaderMaterialParameters } from 'three'

/** 全体で共有する光の値。ここを変えると街じゅうの色が変わる */
export const U: Record<string, IUniform> = {
  uTime: { value: 0 }, uBeat: { value: 0 }, uFlow: { value: 0 }, uCalm: { value: 0 },
  uFogA: { value: new Color() }, uFogB: { value: new Color() }, uLow: { value: new Color() }, uHigh: { value: new Color() }, uKey: { value: new Color() },
  uA: { value: new Color() }, uB: { value: new Color() }, uC: { value: new Color() }, uG: { value: new Color() }, uMir: { value: 0 }, uSh: { value: null }, uShM: { value: new Matrix4() }, uCap: { value: Array.from({ length: 10 }, () => new Vector4(0, -99, 0, 0)) },
  uMoonD: { value: new Vector3(0.14, 0.56, -0.82).normalize() }, uFogK: { value: 0.0062 }, uNoi: { value: null }, uEnv: { value: null }, uLit: { value: 1 }, uHero: { value: new Vector3() }, uBeamA: { value: new Vector4(0, 0, 0, 0) }, uBeamB: { value: new Vector4() },
  // 人物に乗る、まわりの灯りの色（左、右、上）。足の裏の場所。細かな質感を出すか
  uRimL: { value: new Color(1, 0.42, 0.42) }, uRimR: { value: new Color(0.22, 0.75, 0.95) }, uRimT: { value: new Color(0.6, 0.55, 0.8) }, uFeet: { value: Array.from({ length: 8 }, () => new Vector4(0, -99, 0, 0)) }, uFine: { value: 1 }, uRimK: { value: 1 },
  // 街を墨と藍へ寄せる強さ。人物と灯りには、かけない
  uSumi: { value: 1 },
}

export const NOISE = /* glsl */ `
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+1.),f.x),f.y),f.z); }
float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*n3(p); p=p*2.03+7.1; a*=.5; } return s; }
mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }`

export const COMMON = /* glsl */ `
uniform float uTime,uBeat,uFlow,uCalm,uFogK; uniform vec3 uFogA,uFogB,uLow,uHigh,uKey,uA,uB,uC,uG,uMoonD,uHero; uniform float uMir; uniform vec4 uBeamA,uBeamB; uniform sampler2D uSh; uniform mat4 uShM; uniform vec4 uCap[10]; uniform samplerCube uEnv; uniform sampler2D uNoi; uniform float uLit; uniform vec4 uFeet[8]; uniform vec3 uRimL,uRimR,uRimT; uniform float uFine,uSumi,uRimK;
float keep_=0.; // 1 なら、色を寄せない（人物と怨霊）
// 墨・藍・深紫へ寄せる。灯り、夕焼け、行灯の暖かい色は残す
vec3 sumi(vec3 c){ float l=dot(c,vec3(.25,.6,.15)),mx=max(c.r,max(c.g,c.b)),k=max(smoothstep(.3,.95,mx),smoothstep(.05,.45,(c.r-c.b)/max(mx,.01))*.75); return mix(mix(vec3(l)*vec3(.82,.86,1.5),c,.42)*.7,c,k); }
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
float touch_=1.; // 足が触れている所の暗さ。映り込みにもかける
float bodies(vec3 w){ float k=1.; vec3 l=uMoonD; for(int i=0;i<10;i++){ vec4 c=uCap[i]; if(c.w<=0.) break; vec3 a=vec3(c.x,c.y+.15,c.z)-w; if(dot(a.xz,a.xz)>30.) continue; float h=c.w*1.75; vec2 L=normalize(l.xz+1e-4); float al=dot(a.xz,L),ac=dot(a.xz,vec2(-L.y,L.x)); float y=max(al,0.)*l.y/length(l.xz); float reach=step(-.35,al)*smoothstep(h*1.5,h*.4,y); float side=smoothstep(.2+al*.09,.02,abs(ac)-.2*c.w); float foot=smoothstep(.75*c.w,.1,length(a.xz)); k*=1.-max(reach*side*.62,foot*.72)*smoothstep(1.2,.2,abs(a.y)); }
  // 足の裏が触れている所だけ、濃く小さく
  vec2 hd=w.xz-uHero.xz; if(dot(hd,hd)<36.) for(int i=0;i<8;i++){ vec4 f=uFeet[i]; if(f.w<=0.) continue; vec2 e=w.xz-f.xz; float up=max(f.y-w.y,0.); touch_*=1.-.9*exp(-dot(e,e)/(.05*f.w+up*.16))*smoothstep(.4,.03,abs(f.y-w.y)); } return k*touch_; }
// 奥（月の側）ほど明るく、足もとには桃色の霧がたまる
vec3 fogColor(vec3 d){ float m=pow(max(dot(d,vec3(0.,.12,-.993)),0.),4.); float hz=exp(-abs(d.y-.02)*4.); vec3 c=mix(uFogA,uFogB,(m*.62+.14)*hz); return c+mix(uB,uG,m)*.2*hz*hz*m; }
vec3 fogged(vec3 c,vec3 w){ if(keep_<.5) c=mix(c,sumi(c),uSumi); vec3 r=w-cameraPosition; float L=length(r); vec3 d=r/L; float f=1.-exp(-pow(L*uFogK,1.35)); float low=exp(-max(w.y,0.)*.32)*smoothstep(8.,46.,L)*(.12+.5*cloud(w.xz*.05+uTime*.012)); return mix(c,fogColor(d)+uFogB*low*.12,max(f,low*.55*step(1e-5,uFogK))); }
// カメラと人物のあいだに入った物と、カメラに触れそうな物は、細かな点で透かす。人物の足もとより奥は透かさない
bool veil(vec3 w){ if(uMir>.5) return false; vec3 b=uHero-cameraPosition,p=w-cameraPosition; float L=length(b); if(L>9.) return false; float h=dot(p,b)/max(L,.01),e=length(p-b*(h/max(L,.01))),k=max((1.-smoothstep(.34,.78,e))*step(.05,h)*(1.-smoothstep(L-1.05,L-.6,h)),1.-smoothstep(.25,.6,length(p))); return k*1.02>fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))); }
// 絵の色を光の量へ戻す。明るい所はすこし強めて、灯りとしてにじませる
vec3 ink(vec3 t){ return pow(t,vec3(2.2)); }`

const VERT = /* glsl */ `
#ifdef HULL
attribute vec4 aK,aWt; attribute float aS;
#ifdef MAP
attribute vec2 aT; varying vec2 vT; varying float vKi,vLo; uniform float uKiri,uNana;
#endif
#else
attribute vec3 aC; attribute vec4 aE;
#endif
attribute float aW;
#ifdef INST
attribute vec4 aI;
#endif
varying vec3 vN,vW,vC,vP,vM; varying vec4 vE,vI; varying vec2 vUv; varying float vS,vH; uniform float uTime;
#ifdef HERO
uniform mat4 uBones[19]; uniform vec3 uWind; uniform float uLoose,uSil,uDroop;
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
  float q=uTime*1.7+aE.w*6.; p+=vec3(sin(q+p.y*5.),sin(q*1.3+p.x*6.)*.8,cos(q*.9+p.y*4.))*(.035+aW*.1)*(1.+uLoose*2.4); p.y+=uLoose*(.06+aW*.3)*(.5+.5*sin(q*.6));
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
  p+=uSil*vec3(sin(uTime*1.3+p.y*9.),0.,cos(uTime*1.1+p.y*8.))*.011*smoothstep(1.5,.2,p.y);
  mat4 B=uBones[int(aK.x+.5)]*aWt.x+uBones[int(aK.y+.5)]*aWt.y+uBones[int(aK.z+.5)]*aWt.z+uBones[int(aK.w+.5)]*aWt.w; B/=max(aWt.x+aWt.y+aWt.z+aWt.w,.001);
  #else
  mat4 B=uBones[int(aB.x+.5)]*(1.-aB.z)+uBones[int(aB.y+.5)]*aB.z;
  #endif
  w=B*vec4(position,1.); w.xyz+=p-position;
  #ifdef MAP
  if(uKiri>.5&&uv.y<.5&&aS>.55&&aS<.7){ vec3 kf=normalize(mat3(B)*vec3(0.,0.,1.)),kv=cameraPosition-(B*vec4(0.,1.52,0.,1.)).xyz; w.xyz-=kf*(.03+.05*uNana)*step(.85,length(cross(vec3(normalize(kv.xz+1e-5),0.).xzy,vec3(normalize(kf.xz+1e-5),0.).xzy))); } // 真横では、横顔の絵が前に出るように、顔の立体を少し引く
  #endif
  #ifdef MAP
  vec3 nr_=normal; if(uv.y>.5) nr_=normalize(mix(normalize(normal),normalize(vec3(position.x-.012,(position.y-1.575)*.8,position.z+.03)),smoothstep(1.34,1.5,position.y)*.92)); n=mat3(B)*nr_; // 頭のまわりの髪は、帯ごとの向きでなく、頭の丸みで光を受ける
  #else
  n=mat3(B)*n;
  #endif
  #else
  w=modelMatrix*w; n=mat3(modelMatrix)*n;
  #endif
  vN=n; vW=w.xyz; vI=I; vUv=uv; vP=position; vM=normal;
  #ifdef HULL
  vC=vec3(0.); vE=vec4(0.); vS=aS*2.;
  #ifdef MAP
  // 切り抜き髪の四枚（前・左・後ろ・右）は、見ている側の面だけを出す
  vLo=0.; vKi=1.; if(uKiri>.5&&uv.y>.5){ float ky=uNana>.5?aT.y*1.5:aT.y; vec3 kd=ky<.5?(aT.x<.5?vec3(0.,0.,1.):vec3(1.,0.,0.)):(aT.x<.5?vec3(0.,0.,-1.):vec3(-1.,0.,0.)); vec3 kd0=kd; float ke=clamp(1.-dot(normalize(normal.xz+1e-5),kd.xz)/.65,0.,1.); vec3 kn_=mat3(B)*normal; kd=mat3(B)*kd; vec3 kv=cameraPosition-(B*vec4(0.,1.52,0.,1.)).xyz; vec2 k2=normalize(kv.xz+1e-5); vKi=dot(normalize(kd.xz+1e-5),k2); vec2 k3=vec2(dot(normalize((mat3(B)*vec3(1.,0.,0.)).xz+1e-5),k2),dot(normalize((mat3(B)*vec3(0.,0.,1.)).xz+1e-5),k2)); float kn3=dot(vec2(abs(k3.x),k3.y),vec2(.616,.788)); if(ky>1.) vKi=aT.x<.5==k3.x>0.?smoothstep(.938,.95,kn3):0.; else if(aS>.9) vKi=step(.85,vKi); else { float kq=dot(normalize(kn_.xz+1e-5),k2); vLo=aT.x<.5?smoothstep(.95,.88,vKi)*smoothstep(.30,.50,kq):0.; float ko=mix(.16,-.18,smoothstep(.8,.97,vKi)); if(aT.x<.5) vKi-=.8*smoothstep(1.575,1.635,position.y)*smoothstep(.80,.60,dot(normalize(normal.xz+1e-5),kd0.xz))*smoothstep(.97,.88,vKi)*smoothstep(.0,.3,kq); vKi-=.95*ke*smoothstep(.0,.45,kq)+.8*(1.-smoothstep(ko-.24,ko,kq)); } if(uNana>.5&&ky<1.) vKi*=(1.-smoothstep(.942,.954,kn3))*(aT.x<.5&&ky<.5?1.-smoothstep(.76,.84,abs(k3.x)):1.); } // となりの面の受け持ちの所は、ゆずる
  vT=aT; vM=nr_;
  #endif
  { vec4 e=1.-min(abs(aK-17.),1.); vH=dot(e,aWt); float d=max(uDroop>=0.?1.62-position.y:0.,0.); w.xyz+=vH*(vec3(0.,-1.,0.)*d*d*uDroop+vec3(sin(uTime*2.3-d*5.),0.,cos(uTime*1.9-d*4.))*d*d*(.02+.1*max(uDroop,0.))); } // 髪は一枚板でなく、先ほど垂れて、うねる
  // ユキの右腕は、髪に隠れていない左腕の絵を鏡うつしで写す
  #ifndef MAP
  if(uv.x>.5){ vP.x=-vP.x; vM.x=-vM.x; }
  #endif
  #else
  vC=aC; vE=aE; vS=1.; vH=0.;
  #endif
  gl_Position=projectionMatrix*viewMatrix*w;
  #ifdef MAP
  if(uv.y>.5){ vec4 q=projectionMatrix*viewMatrix*vec4(w.xyz+normalize(cameraPosition-w.xyz)*(uKiri>.5?max(vKi,0.)*.055-.042:uv.x*.020-.004),1.); gl_Position.z=q.z/q.w*gl_Position.w; } // 髪の帯は、どれが手前かを帯ごとに決めて、食い込みを見せない
  #endif
}`

const FRAG = /* glsl */ `
#ifdef MAP
#define k_weave .03
#else
#define k_weave .085
#endif
varying vec3 vN,vW,vC,vP,vM; varying vec4 vE,vI; varying vec2 vUv; varying float vS,vH; uniform float uGlow,uHit,uDis,uSil,uFade; uniform float uTsuya,uLoose,uFur,uAura,uBlink,uKiri,uNana; uniform vec4 uEyeL,uEyeR,uLidL,uLidR,uMouth; uniform vec2 uGaze,uTalk; uniform vec3 uTint,uPx;
uniform sampler2D uTexC,uKami;
#ifdef MAP
varying vec2 vT; varying float vKi,vLo;
#endif
${COMMON}
void main(){
  if(uMir>.5&&vW.y<.0) discard;
  #ifdef HERO
  keep_=1.;
  if(uFade>.01&&uMir<.5&&uFade>fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))) discard;
  #else
  if(veil(vW)) discard;
  #endif
  vec3 v=normalize(cameraPosition-vW), n=dot(vN,vN)>1e-6?normalize(vN):v;
  #ifdef MAP
  float hc_=step(.5,vUv.y);
  float hw_=hc_*smoothstep(1.34,1.5,vP.y)*.9;
  if(hc_>.5){ float d=dot(n,v); if(d<.2) n=normalize(n+v*(.2-d)); } else
  #endif
  if(dot(n,v)<0.) n=-n;
  float dist=length(cameraPosition-vW), nv=max(dot(n,v),0.), fr=pow(clamp(1.-nv,1e-4,1.),4.), form=n.y*.5+.5; vec3 c,base;
  vec3 rt=normalize(cross(vec3(0.,1.,0.),v)); float side=dot(n,rt);
  #ifdef HULL
  #ifdef MAP
  // 設定画を焼きつけた一枚を、そのまま巻く
  if(hc_<.5&&vS<.98&&vS<.08+.9*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))) discard; // 毛先だけ透かす
  vec4 t4=texture2D(uTexC,vT); vec3 t0=t4.rgb;
  if(hc_>.5&&uKiri>.5){ // 設定画から切り抜いた髪の面。毛先の一本まで、絵の輪郭で抜く
    float nz_=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))); if(vKi<.10) discard; // ななめから見た時は、手前がわのほつれ毛を隠す（横の絵の上に、線がちらばらない）
    vec2 tz=vT*vec2(textureSize(uKami,0)); float lod=clamp(log2(max(length(dFdx(tz)),length(dFdy(tz)))+1e-6)-.35,0.,5.); t4=textureLod(uKami,vT,lod); if(vKi<.34+clamp(dot(t4.rgb-textureLod(uKami,vT,6.).rgb,vec3(.333)),-.2,.2)*.5*step(1.58,vP.y)) discard; if(t4.a*(1.+lod*.22)<.42+.12*nz_) discard; if(vLo>.5&&lod<2.5&&t4.a<.86) discard; t0=t4.rgb; } else {
  if(hc_>.5&&vT.x<.9167&&abs(dot(normalize(cross(dFdx(vW),dFdy(vW))+1e-12),v))<.13) discard; // 真横を向いた帯は、線のように見えるので描かない
  if(hc_>.5){ // 髪：毛のない所を抜く。遠くでは抜きすぎないように太らせる
    vec2 tz=vT*vec2(textureSize(uTexC,0)); float lod=clamp(log2(max(length(dFdx(tz)),length(dFdy(tz)))+1e-6),0.,4.); t4=textureLod(uTexC,vT,lod); float str_=dot(t4.rgb,vec3(.333)); if(t4.a*(1.+lod*.35)<.40+.10*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))) discard;
    float low=smoothstep(1.5,1.0,vP.y); t0*=mix(vec3(1.),mix(vec3(.90,.93,1.),vec3(1.,.83,.91),smoothstep(-.02,-.24,vP.x+vP.z*.15)),low*.9); t0*=mix(vec3(.95,.94,1.01),vec3(1.),smoothstep(.80,1.,vS))*vS*0.+1.;
    // 色は、設定画の髪を四方向からそのまま写す。帯ごとに貼らないので、継ぎ目が出ない
    vec3 hm=normalize(vM*vec3(1.,.2,1.)+1e-4); vec4 hk=pow(vec4(max(hm.z,0.),max(-hm.x,0.),max(-hm.z,0.),max(hm.x,0.))+.02,vec4(5.)); hk/=dot(hk,vec4(1.)); hk=max(hk-.06,0.); hk/=dot(hk,vec4(1.)); // 効いている向きだけ読む
    vec3 dq=max(abs(dFdx(vP)),abs(dFdy(vP))); float kl_=clamp(log2(max(dq.x,max(dq.y,dq.z))*1428.+1e-6),0.,5.); float hy=(1.72-vP.y)/.00071666667; hy=(hy+20.)/1240.; vec4 hx=(vec4(vP.x,vP.z,-vP.x,-vP.z)/.00071666667+vec4(1000.,944.,830.,701.)-vec4(220.,300.,620.,400.))/1000.; hx=clamp(hx,.004,.996); hy=clamp(hy,.004,.996);
    #define KM(X,a,b) textureLod(uKami,vec2((X+a)*.5,(hy+b)*(uNana>.5?.3333333:.5)),kl_).rgb
    vec3 hp=vec3(0.); if(hk.x>0.) hp+=KM(hx.x,0.,0.)*hk.x; if(hk.y>0.) hp+=KM(hx.y,1.,0.)*hk.y; if(hk.z>0.) hp+=KM(hx.z,0.,1.)*hk.z; if(hk.w>0.) hp+=KM(hx.w,1.,1.)*hk.w; float hl_=dot(hp,vec3(.3,.5,.2)); hp=mix(vec3(hl_),hp,1.12); hp*=mix(1.,.80/max(hl_,.3),.30)*.985; t0=hp*mix(mix(.70,.97,hw_),1.04,smoothstep(.62,.95,str_))*mix(mix(.72,1.,hw_),1.04,smoothstep(.62,1.02,vS)); }
  }
  #ifdef FINE
  // 視線。目の中の絵だけを、見る向きへわずかに寄せる
  { vec2 dx=dFdx(vP.xy),dy=dFdy(vP.xy),tx=dFdx(vT),ty=dFdy(vT); float D=dx.x*dy.y-dx.y*dy.x; if(hc_<.5&&dist<7.&&abs(D)>1e-13) for(int i=0;i<2;i++){ vec4 e=i==0?uEyeL:uEyeR; if(e.w<=0.||abs(vP.z-e.z)>.05) continue; vec2 q=(vP.xy-e.xy)/vec2(e.w,e.w*.72); float r=1.-min(dot(q,q),1.); if(r<=0.) continue; vec2 o=-uGaze*vec2(.24,.13)*e.w*r*(2.-r); vec2 uo=(o.x*dy.y-o.y*dy.x)/D*tx+(dx.x*o.y-dx.y*o.x)/D*ty; if(length(uo)<.03) t0=textureGrad(uTexC,vT+uo,tx,ty).rgb; } }
  if(uBlink>.01&&dist<9.) for(int i=0;i<2;i++){ vec4 e=i==0?uEyeL:uEyeR; vec2 d=vP.xz-e.xz; if(abs(d.x)>.06||abs(d.y)>.05) continue; vec2 q=vec2(d.x,e.y-vP.y+d.x*(i==0?uLidL.w:uLidR.w))/vec2(e.w,e.w*.72); float r=dot(q,q); if(r<1.){ float lid=mix(-.72,.50,uBlink)-q.x*q.x*.38,in_=smoothstep(1.,.62,r)*smoothstep(lid+.1,lid-.1,q.y); t0=mix(t0,(i==0?uLidL.rgb:uLidR.rgb)*vec3(.95,.885,.87)*(1.-.14*q.y),in_); t0*=1.-.72*smoothstep(.17,.03,abs(q.y-lid))*smoothstep(1.,.6,r)*smoothstep(.15,.5,uBlink); } }
  // 口。閉じた口の線から下へ開く。閉じている時は、絵のまま
  if(uTalk.x>.01&&uMouth.w>0.&&dist<9.&&hc_<.5&&abs(vP.z-uMouth.z)<.05){ vec2 d=vP.xy-uMouth.xy; d.y-=d.x*uTalk.y; float w=uMouth.w*(.72-.10*uTalk.x),h=uMouth.w*.33*uTalk.x+.0002; d.y+=h*.70+d.x*d.x/uMouth.w*.10*uTalk.x; vec2 q=d/vec2(w,h); float r=dot(q,q),in_=smoothstep(1.12,.86,r); t0*=1.-.45*smoothstep(1.6,1.,r)*(1.-in_); t0=mix(t0,mix(vec3(.30,.11,.12),vec3(.60,.32,.32),smoothstep(-.05,-.75,q.y)),in_); }
  #endif
  #else
  // 設定画を、前・右・後ろ・左の四方から、元の立ち姿の位置のまま写す。描き直しはしない
  vec3 m=normalize(vM); // 顔は正面の絵を広めに使い、境目は細くして、二重に写らないようにする
  vec4 k4=pow(vec4(max(m.z,0.)*(1.+.55*smoothstep(1.38,1.5,vP.y)*(1.-step(.5,uFur))),max(-m.x,0.)*vS,max(-m.z,0.),max(m.x,0.)*vS)+1e-3,vec4(mix(12.,8.,step(.5,uFur)))); k4/=dot(k4,vec4(1.)); float ty=1.-uPx.z-vP.y*uPx.y; vec4 tx=(clamp(vec4(vP.x,vP.z,-vP.x,-vP.z)*uPx.x+.5,.004,.996)+vec4(0.,1.,2.,3.))*.25; if(vUv.y>.5) tx.w=tx.y; // ユキの胴は、腕のない側の絵を両わきに使う
 
  vec2 gx=dFdx(vP.xy)*uPx.xy*vec2(.25,1.),gy=dFdy(vP.xy)*uPx.xy*vec2(.25,1.); float gl=max(length(gx),length(gy))+length(fwidth(vP.z))*uPx.x*.12; vec2 G=vec2(gl*.5,0.),H=vec2(0.,gl);
  #ifdef FINE
  // 視線。目の中だけを、ごくわずかにずらす
  if(k4.x>.5&&dist<6.) for(int i=0;i<2;i++){ vec4 e=i==0?uEyeL:uEyeR; if(e.z<=0.) continue; vec2 q=(vec2(tx.x*4.,ty)-e.xy)/e.zw; float r=1.-min(dot(q,q)*.9,1.); vec2 o=uGaze*r*r*e.zw*.3; tx.x-=o.x*.25; ty-=o.y; }
  #endif
  vec3 t0=vec3(0.); if(k4.x>.004) t0+=textureGrad(uTexC,vec2(tx.x,ty),G,H).rgb*k4.x; if(k4.y>.004) t0+=textureGrad(uTexC,vec2(tx.y,ty),G,H).rgb*k4.y; if(k4.z>.004) t0+=textureGrad(uTexC,vec2(tx.z,ty),G,H).rgb*k4.z; if(k4.w>.004) t0+=textureGrad(uTexC,vec2(tx.w,ty),G,H).rgb*k4.w;
  #ifdef FINE
  // まばたき。目の上から、すぐ下の肌の色を引きおろす。絵そのものは描き変えない
  if(uBlink>.01&&k4.x>.5) for(int i=0;i<2;i++){ vec4 e=i==0?uEyeL:uEyeR; if(e.z<=0.) continue; vec2 q=(vec2(tx.x*4.,ty)-e.xy)/e.zw; float r=dot(q,q); if(r<1.){ float lid=mix(-1.1,.55,uBlink)-q.x*q.x*.25; vec3 sk=textureGrad(uTexC,vec2(tx.x,e.y+e.w*1.25),G,H).rgb; float in_=smoothstep(1.,.7,r)*smoothstep(lid+.12,lid-.12,q.y); t0=mix(t0,sk*.93,in_); t0*=1.-.62*smoothstep(.2,.04,abs(q.y-lid))*smoothstep(1.,.6,r)*uBlink; } }
  #endif
  // 髪の束が、絵の上着や背負い袋に重なる所は、髪の色で描く
  if(vH>.02&&uFur<.5){ float mn=min(t0.r,min(t0.g,t0.b)),st=tn(vec2((vP.x+vP.z*.8)*90.,vP.y*3.)); float lk=clamp((vS-.7)/.6,0.,1.); vec3 hc=mix(vec3(.60,.59,.74),vec3(.96,.94,.98),lk*.75+st*.25); hc*=mix(vec3(1.),vec3(1.,.93,.985),smoothstep(1.2,.85,vP.y)); t0=mix(hc,t0*mix(.8,1.04,lk),smoothstep(.45,.66,mn)*.5); }
  #endif
  base=ink(t0);
  float skin0=smoothstep(.1,.24,base.r-base.b)*smoothstep(.12,.3,base.g)*step(base.b,base.g)*max(smoothstep(1.2,1.4,vP.y),smoothstep(.96,.92,vP.y)*smoothstep(.64,.70,vP.y)*smoothstep(.2,.32,base.g/(base.r+.01)))*(1.-step(.5,uFur)); skin0=max(skin0,step(vP.y,.845)*step(.64,vP.y)*step(.155,abs(vP.x))*step(base.b,base.g)*(1.-step(.5,uFur))); // 顔・首と、手
  // 絵のような光。月と、横から差す行灯。影は黒にせず、藍と深紫へ落とす
  vec3 lamp=normalize(v*.42+rt*.95+vec3(0.,.6,0.)); float lit=smoothstep(-.2,.78,max(dot(n,lamp),dot(n,uMoonD)*.8)); lit=mix(lit,.5+.5*lit,skin0);
  #ifdef MAP
  lit=mix(lit,.62+.38*lit,uKiri); // 設定画の塗りを写した人は、絵の陰影を生かして、光は薄く重ねる
  #endif
  vec3 dark=mix(vec3(.36,.33,.66),vec3(.74,.5,.6),skin0),glow_=mix(vec3(1.02,1.02,1.04),vec3(1.05,1.02,.97),uRimK); dark=mix(mix(dark,vec3(.7,.68,.8),.6),dark,uRimK); 
  #ifdef MAP
  { float hr=smoothstep(.02,.2,vH)*(1.-skin0); dark=mix(dark,vec3(.62,.62,.76),hr*.75); glow_*=mix(vec3(1.),vec3(.84,.78,.76),skin0); dark*=mix(vec3(1.),vec3(.88,.86,.84),skin0); }
  #endif
  c=base*mix(dark,glow_,lit);
  c+=base*vec3(.12,.035,.04)*skin0*lit*(1.-lit)*2.; // 光と影の境ににじむ、肌の赤み
  c*=mix(1.3,mix(.7,1.06,smoothstep(.0,1.45,vP.y)),smoothstep(.1,1.,uRimK)); // 顔へ目が行くよう、足もとへ静かに沈める
  #if defined(FINE) && !defined(MAP)
  if(k4.x>.5&&dist<7.) for(int i=0;i<2;i++){ vec4 e=i==0?uEyeL:uEyeR; if(e.z<=0.) continue; vec2 q=(vec2(tx.x*4.,ty)-e.xy)/e.zw; float op=1.-smoothstep(.1,.5,uBlink); vec2 h=q-vec2(.2,-.3)-uGaze*.2,h2=q-vec2(-.2,.24)-uGaze*.2; c+=vec3(1.,.95,.88)*smoothstep(.17,.07,length(h))*op*.8+vec3(.5,.62,.9)*smoothstep(.26,.05,length(h2))*op*.16; c*=1.-.4*smoothstep(.16,.03,abs(q.y+.62-q.x*q.x*.42))*smoothstep(1.15,.7,abs(q.x))*op; vec2 b=q-vec2(i==0?-.35:.35,2.35); c*=mix(vec3(1.),vec3(1.05,.9,.92),exp(-dot(b,b)*vec2(1.).x*.75)*skin0*.75); }
  #endif
  #else
  // 壁の裏や柱。筆のむらをのせた、平らな塗り
  base=vC*(.78+.44*cloud(vec2(vW.x+vW.z,vW.y)*.22)+.1*tn(vec2(vW.x+vW.z,vW.y*3.)*2.)); vec3 em=vE.xyz; float g=1.;
  if(vE.w>.5&&vE.w<1.5){ vec2 q=floor(vUv),f=fract(vUv); float r=h21(q+floor(vC.r*917.)),w=fwidth(vUv.x)+fwidth(vUv.y); float pane=smoothstep(.36,.33,abs(f.x-.5))*smoothstep(.40,.37,abs(f.y-.5)); float bar=smoothstep(.02,.035+w*.5,abs(f.x-.5))*smoothstep(.015,.03+w*.5,abs(f.y-.55)); g=pane*bar*step(.5,r)*(1.-smoothstep(.7,2.,w)*.6); base=mix(base,vec3(.03,.035,.16),pane*(1.-g)); em=mix(vec3(1.,.62,.26),vec3(.28,.75,.85),step(.86,r))*(.45+.5*h21(q+4.7))*(.6+.5*f.y); }
  if(vE.w>1.5&&vE.w<2.5){ float q=vUv.x,w=fwidth(q); float e=abs(fract(q)-.5); base*=(.75+.5*h21(vec2(floor(q),2.)))*mix(1.,.35,smoothstep(.5-.05-w,.5-.02,e)*smoothstep(1.,.3,w))*(.85+.3*tn(vec2(q*3.,vUv.y*40.))); em=vec3(0.); }
  c=base*(.55+.6*form)+base*uKey*max(dot(n,uMoonD),0.)*.7; c+=em*g*uGlow*mix(1.,uLit,step(.5,vE.w));
  #endif
  #ifdef HERO
  #ifdef FINE
  float sheen=0.;
  #ifdef HULL
  if(uFur>.5){ // 毛並み。細い筋と、光が毛の中でにじむ明るさ
    if(uFine>.5&&dist<14.){ float st=tn(vec2((vP.x+vP.z*.8)*62.+sin(vP.y*30.)*1.2,vP.y*13.)); c*=.8+.4*st; }
    float wr=pow(1.-nv,1.45); vec3 sc=mix(uRimL,uRimR,smoothstep(-.6,.6,side)); c+=(base*1.25+vec3(.02,.022,.05))*sc*wr*(.42+1.1*uAura)*uRimK; c+=base*uKey*pow(max(dot(-v,uMoonD),0.),2.)*(.35+.4*wr);
    c+=mix(uC,uB,.5+.5*sin(uTime*1.7+vP.y*8.))*uAura*.05;
    if(nv<.34&&dist<9.&&uMir<.5&&(1.-nv/.34)*.72*tn(vec2((vP.x-vP.z)*80.,vP.y*46.))>.27) discard;
  } else {
    float mx=max(base.r,max(base.g,base.b)),mn=min(base.r,min(base.g,base.b)),sat=(mx-mn)/max(mx,.02);
    float skin=smoothstep(.1,.24,base.r-base.b)*smoothstep(.12,.3,base.g)*step(base.b,base.g),pale=smoothstep(.3,.5,mn),cloth=(1.-skin)*(1.-pale),metal=smoothstep(.55,.85,sat)*smoothstep(.22,.5,mx)*(1.-skin);
    if(uFine>.5&&dist<14.){ // 布の織り目。遠くではちらつかないように消える
      vec2 q=vec2(vP.x+vP.z*.8,vP.y)*430.; float aa=1.-smoothstep(.5,1.5,max(fwidth(q.x),fwidth(q.y))); c*=1.+(sin(q.x)*sin(q.y)+.45*sin(q.x+q.y))*(k_weave)*aa*cloth*(1.-metal);
      vec3 env=textureLod(uEnv,reflect(-v,n),mix(4.5,1.5,metal)).rgb; c+=env*(.02*cloth+.16*metal+.03*pale)*(.3+.7*fr); }
    // 白い髪。明るさの天井を下げ、束のあいだに藍の影を残す。絵の色みは変えない
    float hair=smoothstep(.2,.42,mn)*(1.-smoothstep(.14,.3,sat))*(1.-skin); if(hair>.01){ float u=(vP.x+vP.z*.8)+sin(vP.y*7.)*.03; float wide=tn(vec2(u*44.,vP.y*2.2)),st=tn(vec2(u*150.,vP.y*3.4)+9.)*.6+tn(vec2(u*330.,vP.y*5.)+31.)*.4,lock=smoothstep(.22,.74,wide*.42+st*.58),ring=exp(-pow((n.y-.42+(st-.5)*.3)*4.2,2.)); 
    #ifdef MAP
    vec3 low_=vec3(.93,.93,.96); // 束の筋は絵に描いてあるので、ここでは足さない
    #else
    vec3 low_=vec3(.42,.42,.66);
    #endif
    vec3 hc=c*mix(low_,vec3(1.02,1.,1.),lock)*(.78+.22*nv)*(1.+ring*st*.5); hc=hc/(1.+max(max(hc.r,hc.g),hc.b)*.34)*1.08; c=mix(c,hc,hair); pale*=1.-hair*.7; }
    float hl=max(dot(n,normalize(v+uMoonD)),0.); sheen=.05*cloth*pow(hl,6.)+.55*metal*pow(hl,42.)+.16*pale*pow(hl,16.)*uTsuya; c+=uKey*sheen*(base+.12)+base*metal*.22*(.8+.2*sin(uTime*1.9));
  }
  c+=base*uRimT*pow(max(n.y,0.),2.)*.34;
  // 毛先。うしろの光が透け、輪郭は細い束にほどける
  if(vH>.15&&uFur<.5){ float tr=pow(1.-nv,1.4)*smoothstep(-.3,.8,dot(-v,uMoonD)); c+=(base*1.5+.03)*mix(uKey,uRimL,.35)*tr*vH*.8*uRimK; if(
  #ifdef MAP
  hc_<.5&&
  #endif
  uMir<.5&&dist<10.&&nv<.42&&(1.-nv/.42)*vH*tn(vec2((vP.x+vP.z)*120.,vP.y*3.))>.34) discard; }
  #endif
  #ifdef THREAD
  { float pu=.5+.5*sin(vP.y*6.-uTime*2.1+vE.w*6.3),fl=tn(vec2(vW.x+vW.z,vW.y)*2.6+vec2(uTime*.12,-uTime*.3)); c*=.62+.75*pu; c+=mix(uC,uG,pu)*pow(1.-nv,2.4)*(.22+.3*uLoose); if(uMir<.5&&smoothstep(.62,.28,fl)*(.42+.5*uLoose)>fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))) discard; }
  #endif
  #endif
  #endif
  // ふちの光。月と水の青緑、灯りの桃と橙
  float rim=pow(1.-nv,2.6);
  #ifdef HERO
  float ed=rim; 
  #ifdef HULL
  ed*=.8;
  // 夕方の逆光。髪と肩に、細く強い縁をのせる
  { float e=smoothstep(.5,.93,1.-nv),bk=smoothstep(-.45,.6,dot(-v,uMoonD)),up=.3+.7*smoothstep(-.5,.6,n.y); c+=mix(vec3(1.,.66,.42),uRimL,.4)*e*up*(.42+1.05*bk)*(base*.8+.17)*(1.-skin0*.5)*uGlow*uRimK*uTsuya; }
  #endif
  c+=ed*(uRimL*max(-side,0.)*.6+uRimR*max(side,0.)*.6)*(base*1.5+.1)*uRimK*uTsuya;
  float back=pow(1.-nv,2.2)*smoothstep(-.35,.75,dot(-v,uMoonD)); c+=uKey*back*.5*(base+.06)*uGlow*uRimK*uTsuya; vec3 wl=waveLight(vW); c+=base*wl*.55;
  #else
  c+=base*waveLight(vW)*.95+base*uKey*exp(-length(vW-uHero)*.3)*.35;
  #endif
  #ifdef MAP
  float fk_=(1.-skin0)*max(smoothstep(1.46,1.42,vP.y),smoothstep(-.06,-.10,vP.z))*(1.-uKiri*step(1.40,vP.y)); // 服だけ。顔と首には足さない
  if(hc_<.5&&fk_>0.){ c*=mix(vec3(1.),clamp(pow(max(base,vec3(.004))*4.5,vec3(.16)),.72,1.12),fk_); float w1=smoothstep(.42,.95,1.-nv); c+=mix(vec3(1.,.42,.46),vec3(.12,.80,.98),step(0.,side))*w1*smoothstep(.08,.55,abs(side))*(.14+base*1.5)*fk_*1.5*uTsuya; } // 設定画の縁の光：左は桃、右は水色
  if(hc_>.5&&uKiri>.5){ float l_=smoothstep(-.45,.75,dot(n,normalize(v*.55+vec3(0.,.8,0.)+rt*.2))); c=mix(base*mix(vec3(.78,.78,.92),vec3(1.06,1.05,1.04),l_),c,.22); } else // 濃い髪は、絵の色のまま、上からの光だけを足す
  if(hc_>.5){ // 設定画の髪：白い地に藤色の影、左の縁は桃、右の縁は水色
    float w0=pow(1.-nv,1.7),l_=smoothstep(-.45,.75,dot(n,normalize(v*.55+vec3(0.,.8,0.)+rt*.2))); vec3 h_=base*mix(mix(vec3(.66,.64,.78),vec3(.93,.74,.88),smoothstep(1.36,1.02,vP.y)*(1.-uRimK*.6)),vec3(.96,.95,.98)*mix(1.,.80,smoothstep(.1,1.,uRimK)),l_); h_*=mix(vec3(1.),mix(vec3(1.04,.80,.90),vec3(.70,.98,1.05),smoothstep(-.35,.35,side)),clamp(w0*.9,0.,.6)); h_+=mix(vec3(1.,.62,.74),vec3(.35,.9,1.),step(0.,side))*pow(1.-nv,3.)*.22*uGlow; c=mix(h_,min(c,vec3(1.)),.12); }
  #endif
  c+=uTint*(.12+.5*fr)*uGlow;
  if(uSil>0.) c=mix(c,vec3(.02,.016,.075)+mix(uC,uB,.5+.5*sin(vW.y*5.+uTime))*pow(1.-nv,2.6)*.6,uSil);
  #ifdef FINE
  #ifdef HULL
  // 影の人。輪郭がほつれ、内がわで灯りがゆっくり明滅する
  if(uSil>.02){ float fl=tn(vec2(vW.x+vW.z*.7,vW.y*.8)*4.+vec2(0.,-uTime*.22)); c+=uSil*mix(uC,uG,fl)*smoothstep(.62,.95,fl)*(.13+.08*sin(uTime*1.1+vW.y*3.)); if(uMir<.5&&uSil*(pow(1.-nv,1.8)*.7*smoothstep(.65,.3,fl))>fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))) discard; }
  #endif
  #endif
  c=mix(c,vec3(1.,.86,.78)*1.5,uHit*(.3+.6*fr));
  if(uDis>0.){ float q=tn(vec2(vW.x+vW.z,vW.y*1.2)*5.); if(q<uDis) discard; c+=mix(uB,uG,q)*smoothstep(.12,.0,q-uDis)*2.; }
  gl_FragColor=vec4(fogged(c,vW),1.);
  #include <colorspace_fragment>
}`

export const BONES = 19
/** 人物の細かな質感が使えない端末では、元の描き方へ戻す */
let coarse = false; const people = new Set<ShaderMaterial>()
export const plainPeople = () => { if (coarse) return false; coarse = true; for (const m of people) { delete m.defines.FINE; m.needsUpdate = true } return true }
export const neon = (o: Parameters<typeof make>[0] = {}) => { const m = make(o); if (o.hero) people.add(m); return m }
const make = (o: { hull?: boolean; map?: boolean; inst?: boolean; hero?: boolean; thread?: boolean; glow?: number; tint?: Color } = {}) => new ShaderMaterial({
  vertexShader: VERT, fragmentShader: FRAG, side: DoubleSide,
  defines: { ...(o.inst ? { INST: 1 } : {}), ...(o.hero ? { HERO: 1, ...(coarse ? {} : { FINE: 1 }) } : {}), ...(o.hull ? { HULL: 1 } : {}), ...(o.map ? { MAP: 1 } : {}), ...(o.thread ? { THREAD: 1 } : {}) },
  uniforms: { ...U, uGlow: { value: o.glow ?? 1 }, uHit: { value: 0 }, uDis: { value: 0 }, uSil: { value: 0 }, uFade: { value: 0 }, /** ふちの光の強さ。布がガラスに見える人は下げる */ uTsuya: { value: 1 }, uLoose: { value: 0 }, uFur: { value: 0 }, uAura: { value: 0.2 }, uBlink: { value: 0 }, uGaze: { value: new Vector2() }, uMouth: { value: new Vector4() }, uTalk: { value: new Vector2() }, uDroop: { value: 0 }, uEyeL: { value: new Vector4() }, uEyeR: { value: new Vector4() }, uLidL: { value: new Vector4(0.74, 0.46, 0.38, 0) }, uLidR: { value: new Vector4(0.9, 0.65, 0.55, 0.5) }, uTint: { value: o.tint ?? new Color(0, 0, 0) }, uWind: { value: new Vector3() }, uPx: { value: new Vector3() }, uTexC: { value: null }, uKami: { value: null }, uKiri: { value: 0 }, /** ななめ前の髪の絵を持つ */ uNana: { value: 0 }, uBones: { value: Array.from({ length: BONES }, () => new Matrix4()) } },
})
export const raw = (p: ShaderMaterialParameters) => new ShaderMaterial({ ...p, uniforms: { ...U, ...p.uniforms } })
export const light = (p: ShaderMaterialParameters) => raw({ transparent: true, depthWrite: false, blending: AdditiveBlending, ...p })
